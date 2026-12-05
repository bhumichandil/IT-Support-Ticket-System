import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { SLA_TARGETS } from '../utils/format';

const PRIORITIES = [
  { value: 'LOW', label: 'Low', desc: 'Minor inconvenience or general inquiry' },
  { value: 'MEDIUM', label: 'Medium', desc: 'Standard issue affecting single user workflow' },
  { value: 'HIGH', label: 'High', desc: 'Major disruption needing urgent IT attention' },
  { value: 'CRITICAL', label: 'Critical', desc: 'System outage or work-stopping emergency' },
];

export default function CreateTicket() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await api.createTicket({
        title: title.trim(),
        description: description.trim(),
        priority,
      });
      showToast('Ticket created and SLA timer started!', 'success');
      navigate(`/tickets/${created.id}`);
    } catch (err) {
      setError(err.message || 'Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-grid-2">
      <div className="panel">
        <div className="panel-heading">
          <h3>Submit a New Support Ticket</h3>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="ticket-title">Ticket Title</label>
            <input
              id="ticket-title"
              type="text"
              placeholder="e.g., VPN disconnects every 10 minutes"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="ticket-desc">Detailed Description</label>
            <textarea
              id="ticket-desc"
              rows={5}
              placeholder="Describe what happened, error messages, device/OS, and steps to reproduce..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Priority Level</label>
            <div className="priority-picker">
              {PRIORITIES.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  className={`priority-option ${priority === p.value ? 'selected' : ''}`}
                  onClick={() => setPriority(p.value)}
                >
                  <div className="priority-option-head">
                    <span className={`priority ${p.value.toLowerCase()}`}>{p.label}</span>
                    <small>SLA: {SLA_TARGETS[p.value].resolution}</small>
                  </div>
                  <p>{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={() => navigate('/tickets')}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <h3>SLA Response & Resolution Policy</h3>
        </div>
        <p className="muted-text" style={{ marginBottom: 16 }}>
          Every ticket automatically generates an SLA target based on its priority:
        </p>

        <div className="sla-policy-list">
          {Object.entries(SLA_TARGETS).map(([key, targets]) => (
            <div
              key={key}
              className={`sla-policy-item ${priority === key ? 'highlighted' : ''}`}
            >
              <span className={`priority ${key.toLowerCase()}`}>{key}</span>
              <div>
                <strong>First Response: {targets.response}</strong>
                <p>Resolution Target: {targets.resolution}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
