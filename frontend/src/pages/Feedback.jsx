import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime, shortTicketId } from '../utils/format';

function StarDisplay({ rating }) {
  return (
    <span className="stars-display" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= rating ? 'star filled' : 'star'}>
          ★
        </span>
      ))}
    </span>
  );
}

export default function Feedback() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const role = user?.role || 'EMPLOYEE';

  const [feedbacks, setFeedbacks] = useState([]);
  const [eligibleTickets, setEligibleTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (role === 'EMPLOYEE') {
        const [myFeedback, myTickets] = await Promise.all([
          api.getMyFeedback(),
          api.getMyTickets(),
        ]);
        const fbList = myFeedback || [];
        setFeedbacks(fbList);
        const ratedIds = new Set(fbList.map((f) => f.ticketId));
        const eligible = (myTickets || []).filter(
          (t) => t.status === 'RESOLVED' && t.assignedAgentId && !ratedIds.has(t.id),
        );
        setEligibleTickets(eligible);
        setSelectedTicketId((prev) => {
          if (eligible.length === 0) return '';
          if (prev && eligible.some((t) => t.id === prev)) return prev;
          return eligible[0].id;
        });
      } else if (role === 'AGENT') {
        const data = await api.getAgentFeedback();
        setFeedbacks(data || []);
      } else if (role === 'ADMIN') {
        const data = await api.getAllFeedback();
        setFeedbacks(data || []);
      }
    } catch (err) {
      showToast(err.message || 'Failed to load feedback', 'error');
    } finally {
      setLoading(false);
    }
  }, [role, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const avgRating = useMemo(() => {
    if (feedbacks.length === 0) return '0.0';
    const sum = feedbacks.reduce((acc, f) => acc + (f.rating || 0), 0);
    return (sum / feedbacks.length).toFixed(1);
  }, [feedbacks]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTicketId) return;
    setSubmitting(true);
    try {
      await api.addFeedback(selectedTicketId, { rating, message: message.trim() });
      showToast('Thank you for your feedback!', 'success');
      setMessage('');
      setRating(5);
      setSelectedTicketId('');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to submit feedback', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <p>Loading feedback...</p>
      </div>
    );
  }

  return (
    <div className={role === 'EMPLOYEE' ? 'page-grid-2' : 'detail-stack'}>
      {role === 'EMPLOYEE' && (
        <div className="panel">
          <div className="panel-heading">
            <h3>Submit Ticket Feedback</h3>
          </div>

          {eligibleTickets.length === 0 ? (
            <div className="empty-box">
              <p>
                You have no resolved tickets awaiting feedback right now. Feedback can be submitted
                once an assigned agent marks your ticket as Resolved.
              </p>
              <button type="button" className="btn-secondary" onClick={() => navigate('/tickets')}>
                View My Tickets
              </button>
            </div>
          ) : (
            <form className="form-stack" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="fb-ticket">Resolved Ticket</label>
                <select
                  id="fb-ticket"
                  value={selectedTicketId}
                  onChange={(e) => setSelectedTicketId(e.target.value)}
                  required
                >
                  {eligibleTickets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {shortTicketId(t.id)} — {t.title} (Agent: {t.assignedAgentName || 'Assigned'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Rating</label>
                <div className="star-picker">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`star-btn ${n <= rating ? 'active' : ''}`}
                      onClick={() => setRating(n)}
                      aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="muted-text">{rating} / 5</span>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="fb-msg">Comments</label>
                <textarea
                  id="fb-msg"
                  rows={4}
                  placeholder="Share how well the IT support agent resolved your issue..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </form>
          )}
        </div>
      )}

      {role !== 'EMPLOYEE' && (
        <section className="stats-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(220px, 320px))' }}>
          <div className="stat-card purple">
            <div className="stat-icon">★</div>
            <div>
              <h2>{avgRating}</h2>
              <p>Average Rating (out of 5)</p>
            </div>
          </div>
          <div className="stat-card green">
            <div className="stat-icon">▤</div>
            <div>
              <h2>{feedbacks.length}</h2>
              <p>Total Feedback Entries</p>
            </div>
          </div>
        </section>
      )}

      <div className="panel">
        <div className="panel-heading">
          <h3>
            {role === 'EMPLOYEE'
              ? `Submitted Feedback (${feedbacks.length})`
              : role === 'AGENT'
                ? `Feedback Received (${feedbacks.length})`
                : `All System Feedback (${feedbacks.length})`}
          </h3>
        </div>

        {feedbacks.length === 0 ? (
          <div className="empty-box">
            <p>No feedback records available yet.</p>
          </div>
        ) : (
          <div className="feedback-list">
            {feedbacks
              .slice()
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
              .map((fb) => (
                <div key={fb.id} className="comment-card">
                  <div className="comment-head">
                    <div>
                      <button
                        type="button"
                        className="link-btn title-link"
                        onClick={() => navigate(`/tickets/${fb.ticketId}`)}
                      >
                        {shortTicketId(fb.ticketId)} — {fb.ticketTitle || 'View Ticket'}
                      </button>
                      <StarDisplay rating={fb.rating} />
                    </div>
                    <small>{formatDateTime(fb.createdAt)}</small>
                  </div>
                  <p>{fb.message}</p>
                  <div className="feedback-meta">
                    {fb.employeeName && <span>By: {fb.employeeName}</span>}
                    {fb.agentName && <span>Agent: {fb.agentName}</span>}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
