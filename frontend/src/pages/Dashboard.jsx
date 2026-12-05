import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  computeSlaCompliance,
  formatShortDate,
  formatStatus,
  priorityClass,
  shortTicketId,
  statusClass,
} from '../utils/format';

function SlaRingPanel({ slas, onViewAll }) {
  const { percentage, withinSla, breached, total } = computeSlaCompliance(slas);
  const ringStyle = {
    background: `conic-gradient(#12d69b 0% ${percentage}%, #293456 ${percentage}% 100%)`,
  };

  return (
    <div className="panel sla-panel">
      <div className="panel-heading">
        <h3>SLA Monitoring</h3>
        <button type="button" onClick={onViewAll}>
          Details →
        </button>
      </div>

      <div className="sla-circle" style={ringStyle}>
        <div>
          <strong>{percentage}%</strong>
          <span>{total === 0 ? 'No Tickets' : 'On Track'}</span>
        </div>
      </div>

      <div className="sla-details">
        <p>
          <span className="dot green-dot" /> Within SLA ({withinSla})
        </p>
        <p>
          <span className="dot red-dot" /> Breached ({breached})
        </p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const role = user?.role || 'EMPLOYEE';

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [tickets, setTickets] = useState([]);
  const [slas, setSlas] = useState([]);
  const [agents, setAgents] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      if (role === 'EMPLOYEE') {
        const [empStats, myTickets, mySlas] = await Promise.all([
          api.getEmployeeStats(),
          api.getMyTickets(),
          api.getAllSlas(),
        ]);
        setStats(empStats || {});
        setTickets((myTickets || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        setSlas(mySlas || []);
      } else if (role === 'AGENT') {
        const [assigned, agentSlas, agentFeedback] = await Promise.all([
          api.getAssignedTickets(),
          api.getAllSlas(),
          api.getAgentFeedback(),
        ]);
        const list = (assigned || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setTickets(list);
        setSlas(agentSlas || []);
        setFeedbacks(agentFeedback || []);
        setStats({
          totalTickets: list.length,
          openTickets: list.filter((t) => t.status === 'OPEN').length,
          inProgressTickets: list.filter((t) => t.status === 'IN_PROGRESS').length,
          resolvedTickets: list.filter((t) => t.status === 'RESOLVED').length,
        });
      } else if (role === 'ADMIN') {
        const [adminStats, allTickets, agentStats, allSlas, allFeedback] = await Promise.all([
          api.getAdminStats(),
          api.getAllTickets(),
          api.getAdminAgentStats(),
          api.getAllSlas(),
          api.getAllFeedback(),
        ]);
        setStats(adminStats || {});
        setTickets((allTickets || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        setAgents(agentStats || []);
        setSlas(allSlas || []);
        setFeedbacks(allFeedback || []);
      }
    } catch (err) {
      showToast(err.message || 'Failed to load dashboard data', 'error');
    } finally {
      setLoading(false);
    }
  }, [role, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleAgentStatusChange = async (ticketId, status) => {
    setBusyId(ticketId);
    try {
      await api.updateTicketStatus(ticketId, status);
      showToast(`Ticket marked as ${formatStatus(status)}`, 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Could not update status', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAssignAgent = async (ticketId, agentId) => {
    if (!agentId) return;
    setBusyId(ticketId);
    try {
      await api.assignTicket(ticketId, agentId);
      showToast('Ticket assigned successfully', 'success');
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'Assignment failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const pad2 = (n) => String(n ?? 0).padStart(2, '0');

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <p>Loading your workspace...</p>
      </div>
    );
  }

  return (
    <>
      <section className="welcome-banner">
        <div>
          <span className="welcome-tag">{role} PORTAL</span>
          <h1>Welcome Back, {user?.name}! 👋</h1>
          <p>
            {role === 'ADMIN'
              ? 'Monitor ticket queues, assign support agents, and track SLA health.'
              : role === 'AGENT'
                ? 'Manage your assigned support queue and meet response & resolution SLAs.'
                : 'Your IT Support, Our Priority. Raise tickets and track resolutions in real time.'}
          </p>
        </div>
        <div className="welcome-actions">
          {role === 'EMPLOYEE' && (
            <button type="button" className="btn-primary" onClick={() => navigate('/tickets/new')}>
              + Raise New Ticket
            </button>
          )}
          {role === 'ADMIN' && (
            <button type="button" className="btn-primary" onClick={() => navigate('/agents')}>
              + Onboard Agent
            </button>
          )}
          <div className="welcome-illustration">{role === 'ADMIN' ? '🛡️' : role === 'AGENT' ? '⚡' : '💻'}</div>
        </div>
      </section>

      {/* Stat Cards */}
      <section className="stats-grid">
        <div className="stat-card purple">
          <div className="stat-icon">▤</div>
          <div>
            <h2>{pad2(stats.totalTickets)}</h2>
            <p>{role === 'AGENT' ? 'Assigned Tickets' : 'Total Tickets'}</p>
          </div>
        </div>

        <div className="stat-card green">
          <div className="stat-icon">✓</div>
          <div>
            <h2>{pad2(stats.resolvedTickets)}</h2>
            <p>Resolved</p>
          </div>
        </div>

        <div className="stat-card orange">
          <div className="stat-icon">◷</div>
          <div>
            <h2>{pad2(stats.inProgressTickets)}</h2>
            <p>In Progress</p>
          </div>
        </div>

        <div className="stat-card red">
          <div className="stat-icon">!</div>
          <div>
            <h2>{pad2(role === 'ADMIN' ? stats.unassignedTickets : stats.openTickets)}</h2>
            <p>{role === 'ADMIN' ? 'Unassigned Tickets' : 'Open Tickets'}</p>
          </div>
        </div>
      </section>

      {role === 'ADMIN' && (
        <section className="priority-strip">
          <span className="strip-label">By Priority:</span>
          <span className="priority critical">CRITICAL: {stats.criticalTickets ?? 0}</span>
          <span className="priority high">HIGH: {stats.highTickets ?? 0}</span>
          <span className="priority medium">MEDIUM: {stats.mediumTickets ?? 0}</span>
          <span className="priority low">LOW: {stats.lowTickets ?? 0}</span>
          <span className="status open">OPEN: {stats.openTickets ?? 0}</span>
        </section>
      )}

      {/* Main Dashboard Grid */}
      <section className="dashboard-grid">
        <div className="panel ticket-panel">
          <div className="panel-heading">
            <h3>
              {role === 'ADMIN'
                ? 'Recent & Unassigned Tickets'
                : role === 'AGENT'
                  ? 'Assigned Queue'
                  : 'Recent Tickets'}
            </h3>
            <button type="button" onClick={() => navigate('/tickets')}>
              View All →
            </button>
          </div>

          {tickets.length === 0 ? (
            <div className="empty-box">
              <p>No tickets found yet.</p>
              {role === 'EMPLOYEE' && (
                <button type="button" className="btn-secondary" onClick={() => navigate('/tickets/new')}>
                  Create Your First Ticket
                </button>
              )}
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Priority</th>
                    <th>Status</th>
                    {role === 'ADMIN' && <th>Assign Agent</th>}
                    {role === 'AGENT' && <th>Quick Action</th>}
                    {role === 'EMPLOYEE' && <th>Created</th>}
                  </tr>
                </thead>
                <tbody>
                  {tickets.slice(0, 6).map((ticket) => (
                    <tr key={ticket.id}>
                      <td>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => navigate(`/tickets/${ticket.id}`)}
                        >
                          {shortTicketId(ticket.id)}
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="link-btn title-link"
                          onClick={() => navigate(`/tickets/${ticket.id}`)}
                        >
                          {ticket.title}
                        </button>
                      </td>
                      <td>
                        <span className={`priority ${priorityClass(ticket.priority)}`}>
                          {ticket.priority}
                        </span>
                      </td>
                      <td>
                        <span className={`status ${statusClass(ticket.status)}`}>
                          {formatStatus(ticket.status)}
                        </span>
                      </td>
                      {role === 'ADMIN' && (
                        <td>
                          <select
                            className="inline-select"
                            value={ticket.assignedAgentId || ''}
                            disabled={busyId === ticket.id}
                            onChange={(e) => handleAssignAgent(ticket.id, e.target.value)}
                          >
                            <option value="">Unassigned</option>
                            {agents.map((ag) => (
                              <option key={ag.agentId} value={ag.agentId}>
                                {ag.agentName} ({ag.assignedTickets} tickets)
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                      {role === 'AGENT' && (
                        <td>
                          <div className="inline-actions">
                            {ticket.status === 'OPEN' && (
                              <button
                                type="button"
                                className="btn-xs btn-info"
                                disabled={busyId === ticket.id}
                                onClick={() => handleAgentStatusChange(ticket.id, 'IN_PROGRESS')}
                              >
                                Start
                              </button>
                            )}
                            {ticket.status !== 'RESOLVED' && (
                              <button
                                type="button"
                                className="btn-xs btn-success"
                                disabled={busyId === ticket.id}
                                onClick={() => handleAgentStatusChange(ticket.id, 'RESOLVED')}
                              >
                                Resolve
                              </button>
                            )}
                            {ticket.status === 'RESOLVED' && <span className="muted-text">Completed</span>}
                          </div>
                        </td>
                      )}
                      {role === 'EMPLOYEE' && <td>{formatShortDate(ticket.createdAt)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <SlaRingPanel slas={slas} onViewAll={() => navigate('/sla')} />
      </section>

      {/* Bottom Grid */}
      <section className="bottom-grid">
        {role === 'ADMIN' ? (
          <div className="panel activity-panel">
            <div className="panel-heading">
              <h3>Agent Workload</h3>
              <button type="button" onClick={() => navigate('/agents')}>
                Manage Agents →
              </button>
            </div>
            {agents.length === 0 ? (
              <p className="muted-text">No support agents registered yet.</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Agent</th>
                      <th>Email</th>
                      <th>Assigned Tickets</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agents.map((ag) => (
                      <tr key={ag.agentId}>
                        <td>{ag.agentName}</td>
                        <td>{ag.agentEmail}</td>
                        <td>
                          <span className="status in-progress">{ag.assignedTickets}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="panel activity-panel">
            <h3>Recent Ticket Updates</h3>
            {tickets.length === 0 ? (
              <p className="muted-text" style={{ marginTop: 14 }}>
                Updates on your tickets will appear here.
              </p>
            ) : (
              tickets.slice(0, 4).map((t) => (
                <div key={t.id} className="activity-item">
                  <span className="activity-dot" />
                  <div>
                    <strong>
                      {shortTicketId(t.id)} — {t.title}
                    </strong>
                    <p>
                      Status: {formatStatus(t.status)} • Priority: {t.priority} • Updated{' '}
                      {formatShortDate(t.updatedAt || t.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        <div className="panel feedback-panel">
          <div className="feedback-icon">⭐</div>
          <h3>
            {role === 'EMPLOYEE'
              ? 'Your Feedback Matters!'
              : role === 'AGENT'
                ? 'Customer Satisfaction'
                : 'Feedback Reports'}
          </h3>
          <p>
            {role === 'EMPLOYEE'
              ? 'Rate resolved tickets to help us improve our IT support response.'
              : `${feedbacks.length} feedback submission${feedbacks.length === 1 ? '' : 's'} recorded.`}
          </p>
          <button type="button" onClick={() => navigate('/feedback')}>
            {role === 'EMPLOYEE' ? 'Give Feedback →' : 'View Feedback →'}
          </button>
        </div>
      </section>
    </>
  );
}
