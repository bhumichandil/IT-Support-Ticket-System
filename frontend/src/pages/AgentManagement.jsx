import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function AgentManagement() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  const { showToast } = useToast();

  const loadAgents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminAgentStats();
      setAgents(data || []);
    } catch (err) {
      showToast(err.message || 'Failed to load agents', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const handleCreateAgent = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setCreating(true);
    try {
      await api.createAgent({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      showToast(`Support agent ${name.trim()} created!`, 'success');
      setName('');
      setEmail('');
      setPassword('');
      await loadAgents();
    } catch (err) {
      setError(err.message || 'Failed to create agent');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="page-grid-2">
      <div className="panel">
        <div className="panel-heading">
          <h3>Onboard New Support Agent</h3>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form className="form-stack" onSubmit={handleCreateAgent}>
          <div className="form-group">
            <label htmlFor="agent-name">Agent Full Name</label>
            <input
              id="agent-name"
              type="text"
              placeholder="e.g., Priya Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="agent-email">Work Email</label>
            <input
              id="agent-email"
              type="email"
              placeholder="agent@itsupport.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="agent-pass">Initial Password (min 8 chars)</label>
            <input
              id="agent-pass"
              type="password"
              placeholder="Set temporary password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={creating}>
            {creating ? 'Creating Agent...' : '+ Create Support Agent'}
          </button>
        </form>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <h3>Active Support Agents ({agents.length})</h3>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading agents...</p>
          </div>
        ) : agents.length === 0 ? (
          <div className="empty-box">
            <p>No support agents found. Create one on the left.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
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
    </div>
  );
}
