import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatShortDate,
  formatStatus,
  priorityClass,
  shortTicketId,
  statusClass,
} from '../utils/format';

export default function Tickets() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const role = user?.role || 'EMPLOYEE';

  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // Edit modal state (Employee)
  const [editingTicket, setEditingTicket] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState('MEDIUM');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirmation state (Employee)
  const [deletingTicket, setDeletingTicket] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (role === 'EMPLOYEE') {
        const data = await api.getMyTickets();
        setTickets((data || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      } else if (role === 'AGENT') {
        const data = await api.getAssignedTickets();
        setTickets((data || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      } else if (role === 'ADMIN') {
        const [allTickets, agentStats] = await Promise.all([
          api.getAllTickets(),
          api.getAdminAgentStats(),
        ]);
        setTickets((allTickets || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        setAgents(agentStats || []);
      }
    } catch (err) {
      showToast(err.message || 'Failed to load tickets', 'error');
    } finally {
      setLoading(false);
    }
  }, [role, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (unassignedOnly && t.assignedAgentId) return false;
      if (!q) return true;
      return (
        t.title?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.id?.toLowerCase().includes(q) ||
        t.employeeName?.toLowerCase().includes(q) ||
        t.assignedAgentName?.toLowerCase().includes(q)
      );
    });
  }, [tickets, search, statusFilter, priorityFilter, unassignedOnly]);

  const handleAssign = async (ticketId, agentId) => {
    if (!agentId) return;
    setBusyId(ticketId);
    try {
      await api.assignTicket(ticketId, agentId);
      showToast('Ticket assigned to agent', 'success');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Assignment failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (ticketId, status) => {
    setBusyId(ticketId);
    try {
      await api.updateTicketStatus(ticketId, status);
      showToast(`Ticket updated to ${formatStatus(status)}`, 'success');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const openEdit = (ticket) => {
    setEditingTicket(ticket);
    setEditTitle(ticket.title);
    setEditDesc(ticket.description);
    setEditPriority(ticket.priority);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingTicket) return;
    setSavingEdit(true);
    try {
      await api.updateTicket(editingTicket.id, {
        title: editTitle.trim(),
        description: editDesc.trim(),
        priority: editPriority,
      });
      showToast('Ticket updated successfully', 'success');
      setEditingTicket(null);
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to update ticket', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTicket) return;
    setBusyId(deletingTicket.id);
    try {
      await api.deleteTicket(deletingTicket.id);
      showToast('Ticket deleted', 'success');
      setDeletingTicket(null);
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to delete ticket', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h3>
            {role === 'ADMIN'
              ? 'All System Tickets'
              : role === 'AGENT'
                ? 'My Assigned Tickets'
                : 'My Support Tickets'}
          </h3>
          <p className="muted-text" style={{ marginTop: 4 }}>
            Showing {filteredTickets.length} of {tickets.length} ticket{tickets.length === 1 ? '' : 's'}
          </p>
        </div>
        {role === 'EMPLOYEE' && (
          <button type="button" className="btn-primary" onClick={() => navigate('/tickets/new')}>
            + Create Ticket
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <input
          type="text"
          className="filter-search"
          placeholder="Search by ID, title, description, or user..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
          <option value="ALL">All Priorities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
        {role === 'ADMIN' && (
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={unassignedOnly}
              onChange={(e) => setUnassignedOnly(e.target.checked)}
            />
            Unassigned only
          </label>
        )}
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading tickets...</p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="empty-box">
          <p>No tickets match your current filters.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                {role !== 'EMPLOYEE' && <th>Employee</th>}
                <th>Priority</th>
                <th>Status</th>
                <th>Assigned Agent</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map((ticket) => (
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
                  {role !== 'EMPLOYEE' && (
                    <td>{ticket.employeeName || shortTicketId(ticket.employeeId)}</td>
                  )}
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
                  <td>
                    {role === 'ADMIN' ? (
                      <select
                        className="inline-select"
                        value={ticket.assignedAgentId || ''}
                        disabled={busyId === ticket.id}
                        onChange={(e) => handleAssign(ticket.id, e.target.value)}
                      >
                        <option value="">Unassigned</option>
                        {agents.map((ag) => (
                          <option key={ag.agentId} value={ag.agentId}>
                            {ag.agentName}
                          </option>
                        ))}
                      </select>
                    ) : (
                      ticket.assignedAgentName ||
                      (ticket.assignedAgentId ? shortTicketId(ticket.assignedAgentId) : 'Unassigned')
                    )}
                  </td>
                  <td>{formatShortDate(ticket.createdAt)}</td>
                  <td>
                    <div className="inline-actions">
                      <button
                        type="button"
                        className="btn-xs btn-secondary"
                        onClick={() => navigate(`/tickets/${ticket.id}`)}
                      >
                        View
                      </button>

                      {role === 'EMPLOYEE' && (
                        <>
                          <button
                            type="button"
                            className="btn-xs btn-info"
                            onClick={() => openEdit(ticket)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-xs btn-danger"
                            onClick={() => setDeletingTicket(ticket)}
                          >
                            Delete
                          </button>
                        </>
                      )}

                      {role === 'AGENT' && ticket.status === 'OPEN' && (
                        <button
                          type="button"
                          className="btn-xs btn-info"
                          disabled={busyId === ticket.id}
                          onClick={() => handleStatusChange(ticket.id, 'IN_PROGRESS')}
                        >
                          Start
                        </button>
                      )}
                      {role === 'AGENT' && ticket.status !== 'RESOLVED' && (
                        <button
                          type="button"
                          className="btn-xs btn-success"
                          disabled={busyId === ticket.id}
                          onClick={() => handleStatusChange(ticket.id, 'RESOLVED')}
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal */}
      {editingTicket && (
        <div className="modal-backdrop" onClick={() => setEditingTicket(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="panel-heading">
              <h3>Edit Ticket {shortTicketId(editingTicket.id)}</h3>
              <button type="button" onClick={() => setEditingTicket(null)}>
                ✕
              </button>
            </div>
            <form className="form-stack" onSubmit={handleSaveEdit}>
              <div className="form-group">
                <label htmlFor="edit-title">Title</label>
                <input
                  id="edit-title"
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="edit-desc">Description</label>
                <textarea
                  id="edit-desc"
                  rows={4}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="edit-priority">Priority</label>
                <select
                  id="edit-priority"
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value)}
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setEditingTicket(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingTicket && (
        <div className="modal-backdrop" onClick={() => setDeletingTicket(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Ticket {shortTicketId(deletingTicket.id)}?</h3>
            <p className="muted-text" style={{ margin: '14px 0 22px' }}>
              Are you sure you want to delete <strong>{deletingTicket.title}</strong>? This action
              cannot be undone.
            </p>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setDeletingTicket(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger-solid"
                disabled={busyId === deletingTicket.id}
                onClick={handleConfirmDelete}
              >
                {busyId === deletingTicket.id ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
