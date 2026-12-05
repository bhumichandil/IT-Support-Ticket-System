import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  computeSlaCompliance,
  formatDateTime,
  formatStatus,
  priorityClass,
  shortTicketId,
  statusClass,
} from '../utils/format';

export default function SlaMonitor() {
  const [slas, setSlas] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadSlas = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAllSlas();
      setSlas((data || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (err) {
      showToast(err.message || 'Failed to load SLA records', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadSlas();
  }, [loadSlas]);

  const metrics = useMemo(() => {
    const base = computeSlaCompliance(slas);
    const responseBreached = slas.filter((s) => s.responseBreached).length;
    const resolutionBreached = slas.filter((s) => s.resolutionBreached).length;
    return { ...base, responseBreached, resolutionBreached };
  }, [slas]);

  const filtered = useMemo(() => {
    if (filter === 'ON_TRACK') {
      return slas.filter((s) => !s.responseBreached && !s.resolutionBreached);
    }
    if (filter === 'BREACHED') {
      return slas.filter((s) => s.responseBreached || s.resolutionBreached);
    }
    return slas;
  }, [slas, filter]);

  return (
    <>
      <section className="stats-grid">
        <div className="stat-card purple">
          <div className="stat-icon">◷</div>
          <div>
            <h2>{metrics.percentage}%</h2>
            <p>SLA Compliance</p>
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-icon">✓</div>
          <div>
            <h2>{metrics.withinSla}</h2>
            <p>Within SLA</p>
          </div>
        </div>
        <div className="stat-card orange">
          <div className="stat-icon">⏱</div>
          <div>
            <h2>{metrics.responseBreached}</h2>
            <p>Response Breached</p>
          </div>
        </div>
        <div className="stat-card red">
          <div className="stat-icon">!</div>
          <div>
            <h2>{metrics.resolutionBreached}</h2>
            <p>Resolution Breached</p>
          </div>
        </div>
      </section>

      <div className="panel">
        <div className="panel-heading">
          <h3>SLA Tracker ({filtered.length})</h3>
          <div className="tab-pills">
            <button
              type="button"
              className={`tab-pill ${filter === 'ALL' ? 'active' : ''}`}
              onClick={() => setFilter('ALL')}
            >
              All ({slas.length})
            </button>
            <button
              type="button"
              className={`tab-pill ${filter === 'ON_TRACK' ? 'active' : ''}`}
              onClick={() => setFilter('ON_TRACK')}
            >
              Within SLA ({metrics.withinSla})
            </button>
            <button
              type="button"
              className={`tab-pill ${filter === 'BREACHED' ? 'active' : ''}`}
              onClick={() => setFilter('BREACHED')}
            >
              Breached ({metrics.breached})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading SLA data...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-box">
            <p>No SLA records found for this filter.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Priority</th>
                  <th>Ticket Status</th>
                  <th>Response Deadline</th>
                  <th>Response SLA</th>
                  <th>Resolution Deadline</th>
                  <th>Resolution SLA</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((sla) => (
                  <tr key={sla.id}>
                    <td>
                      <button
                        type="button"
                        className="link-btn title-link"
                        onClick={() => navigate(`/tickets/${sla.ticketId}`)}
                      >
                        {shortTicketId(sla.ticketId)} — {sla.ticketTitle || 'View Ticket'}
                      </button>
                    </td>
                    <td>
                      <span className={`priority ${priorityClass(sla.priority)}`}>{sla.priority}</span>
                    </td>
                    <td>
                      <span className={`status ${statusClass(sla.ticketStatus)}`}>
                        {formatStatus(sla.ticketStatus)}
                      </span>
                    </td>
                    <td>{formatDateTime(sla.responseDeadline)}</td>
                    <td>
                      <span className={`status ${sla.responseBreached ? 'breached' : 'resolved'}`}>
                        {sla.responseBreached
                          ? 'Breached'
                          : sla.respondedAt
                            ? 'Met'
                            : 'Active'}
                      </span>
                    </td>
                    <td>{formatDateTime(sla.resolutionDeadline)}</td>
                    <td>
                      <span className={`status ${sla.resolutionBreached ? 'breached' : 'resolved'}`}>
                        {sla.resolutionBreached
                          ? 'Breached'
                          : sla.resolvedAt
                            ? 'Met'
                            : 'Active'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
