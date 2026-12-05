import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatDateTime,
  formatStatus,
  priorityClass,
  shortTicketId,
  statusClass,
} from '../utils/format';

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const role = user?.role || 'EMPLOYEE';

  const [ticket, setTicket] = useState(null);
  const [sla, setSla] = useState(null);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [updatingAction, setUpdatingAction] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ticketData, slaData, commentData, historyData] = await Promise.all([
        api.getTicketById(id),
        api.getSlaByTicketId(id).catch(() => null),
        api.getComments(id),
        api.getHistory(id),
      ]);
      setTicket(ticketData);
      setSla(slaData);
      setComments(commentData || []);
      setHistory(historyData || []);

      if (role === 'ADMIN') {
        const agentStats = await api.getAdminAgentStats();
        setAgents(agentStats || []);
      }
    } catch (err) {
      setError(err.message || 'Unable to load ticket details');
    } finally {
      setLoading(false);
    }
  }, [id, role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setPostingComment(true);
    try {
      await api.addComment(id, newComment.trim());
      setNewComment('');
      showToast('Comment posted', 'success');
      const updated = await api.getComments(id);
      setComments(updated || []);
    } catch (err) {
      showToast(err.message || 'Failed to add comment', 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleStatusUpdate = async (status) => {
    setUpdatingAction(true);
    try {
      await api.updateTicketStatus(id, status);
      showToast(`Ticket status changed to ${formatStatus(status)}`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
    } finally {
      setUpdatingAction(false);
    }
  };

  const handleAssignAgent = async (agentId) => {
    if (!agentId) return;
    setUpdatingAction(true);
    try {
      await api.assignTicket(id, agentId);
      showToast('Ticket assigned successfully', 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Assignment failed', 'error');
    } finally {
      setUpdatingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <p>Loading ticket details...</p>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="panel">
        <div className="alert-error">{error || 'Ticket not found'}</div>
        <button type="button" className="btn-secondary" onClick={() => navigate('/tickets')}>
          ← Back to Tickets
        </button>
      </div>
    );
  }

  return (
    <div className="detail-stack">
      <div className="detail-top-bar">
        <button type="button" className="btn-secondary" onClick={() => navigate('/tickets')}>
          ← Back to Tickets
        </button>
        <div className="inline-actions">
          {role === 'AGENT' && ticket.status === 'OPEN' && (
            <button
              type="button"
              className="btn-info-solid"
              disabled={updatingAction}
              onClick={() => handleStatusUpdate('IN_PROGRESS')}
            >
              Start Working (In Progress)
            </button>
          )}
          {role === 'AGENT' && ticket.status !== 'RESOLVED' && (
            <button
              type="button"
              className="btn-success-solid"
              disabled={updatingAction}
              onClick={() => handleStatusUpdate('RESOLVED')}
            >
              Mark Resolved
            </button>
          )}
          {role === 'EMPLOYEE' && ticket.status === 'RESOLVED' && ticket.assignedAgentId && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/feedback')}
            >
              ★ Give Feedback
            </button>
          )}
        </div>
      </div>

      {/* Main Info + SLA */}
      <div className="dashboard-grid">
        <div className="panel">
          <div className="detail-badges">
            <span className="ticket-code">{shortTicketId(ticket.id)}</span>
            <span className={`priority ${priorityClass(ticket.priority)}`}>{ticket.priority}</span>
            <span className={`status ${statusClass(ticket.status)}`}>
              {formatStatus(ticket.status)}
            </span>
          </div>

          <h2 className="detail-title">{ticket.title}</h2>
          <p className="detail-description">{ticket.description}</p>

          <div className="meta-grid">
            <div>
              <span className="meta-label">Raised By</span>
              <strong>{ticket.employeeName || shortTicketId(ticket.employeeId)}</strong>
            </div>
            <div>
              <span className="meta-label">Assigned Agent</span>
              <strong>
                {ticket.assignedAgentName ||
                  (ticket.assignedAgentId ? shortTicketId(ticket.assignedAgentId) : 'Unassigned')}
              </strong>
            </div>
            <div>
              <span className="meta-label">Created At</span>
              <strong>{formatDateTime(ticket.createdAt)}</strong>
            </div>
            <div>
              <span className="meta-label">Last Updated</span>
              <strong>{formatDateTime(ticket.updatedAt)}</strong>
            </div>
          </div>

          {role === 'ADMIN' && (
            <div className="assign-box">
              <label htmlFor="assign-agent-select">Assign / Reassign Support Agent</label>
              <select
                id="assign-agent-select"
                value={ticket.assignedAgentId || ''}
                disabled={updatingAction}
                onChange={(e) => handleAssignAgent(e.target.value)}
              >
                <option value="">-- Select Agent --</option>
                {agents.map((ag) => (
                  <option key={ag.agentId} value={ag.agentId}>
                    {ag.agentName} ({ag.agentEmail}) — {ag.assignedTickets} tickets
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* SLA Panel */}
        <div className="panel">
          <div className="panel-heading">
            <h3>SLA Status</h3>
            {sla && (
              <span
                className={`status ${
                  sla.responseBreached || sla.resolutionBreached ? 'breached' : 'resolved'
                }`}
              >
                {sla.responseBreached || sla.resolutionBreached ? 'Breached' : 'On Track'}
              </span>
            )}
          </div>

          {!sla ? (
            <p className="muted-text">No SLA record found for this ticket.</p>
          ) : (
            <div className="sla-detail-rows">
              <div className="sla-metric-card">
                <div className="sla-metric-head">
                  <span>First Response SLA</span>
                  <span className={`status ${sla.responseBreached ? 'breached' : 'resolved'}`}>
                    {sla.responseBreached ? 'Breached' : sla.respondedAt ? 'Met' : 'Active'}
                  </span>
                </div>
                <p>Deadline: {formatDateTime(sla.responseDeadline)}</p>
                <p>Responded: {sla.respondedAt ? formatDateTime(sla.respondedAt) : 'Pending'}</p>
              </div>

              <div className="sla-metric-card">
                <div className="sla-metric-head">
                  <span>Resolution SLA</span>
                  <span className={`status ${sla.resolutionBreached ? 'breached' : 'resolved'}`}>
                    {sla.resolutionBreached ? 'Breached' : sla.resolvedAt ? 'Met' : 'Active'}
                  </span>
                </div>
                <p>Deadline: {formatDateTime(sla.resolutionDeadline)}</p>
                <p>Resolved: {sla.resolvedAt ? formatDateTime(sla.resolvedAt) : 'Pending'}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Comments & History */}
      <div className="dashboard-grid">
        <div className="panel">
          <div className="panel-heading">
            <h3>Discussion ({comments.length})</h3>
          </div>

          <div className="comments-list">
            {comments.length === 0 ? (
              <p className="muted-text">No comments yet. Start the conversation below.</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="comment-card">
                  <div className="comment-head">
                    <div>
                      <strong>{c.userName || shortTicketId(c.userId)}</strong>
                      <span className={`role-pill role-pill-${(c.userRole || '').toLowerCase()}`}>
                        {c.userRole}
                      </span>
                    </div>
                    <small>{formatDateTime(c.createdAt)}</small>
                  </div>
                  <p>{c.message}</p>
                </div>
              ))
            )}
          </div>

          <form className="comment-form" onSubmit={handleAddComment}>
            <textarea
              rows={3}
              placeholder="Write a comment or update..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary" disabled={postingComment}>
              {postingComment ? 'Posting...' : 'Post Comment'}
            </button>
          </form>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <h3>Audit History</h3>
          </div>
          {history.length === 0 ? (
            <p className="muted-text">No history events recorded.</p>
          ) : (
            <div className="history-list">
              {history.map((h) => (
                <div key={h.id} className="activity-item">
                  <span className="activity-dot" />
                  <div>
                    <strong>{formatStatus(h.action)}</strong>
                    <p>{h.description}</p>
                    <small className="muted-text">
                      By {h.userName || h.userRole} • {formatDateTime(h.createdAt)}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
