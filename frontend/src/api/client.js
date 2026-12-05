const API_BASE = import.meta.env.VITE_API_URL || '';

const TOKEN_KEY = 'itsupport_token';
const USER_KEY = 'itsupport_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthStorage(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthStorage() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

let onUnauthorizedHandler = null;
export function registerUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

function extractErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data === 'string') return data || fallback;
  if (data.error) return data.error;
  if (data.message) return data.message;
  if (typeof data === 'object') {
    const entries = Object.entries(data);
    if (entries.length > 0) {
      return entries.map(([, msg]) => msg).join(' • ');
    }
  }
  return fallback;
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body !== undefined && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && !path.includes('/api/users/login')) {
      clearAuthStorage();
      if (onUnauthorizedHandler) onUnauthorizedHandler();
    }
    const message = extractErrorMessage(data, `Request failed (${response.status})`);
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Auth & Users
  login: (payload) => apiRequest('/api/users/login', { method: 'POST', body: payload }),
  register: (payload) => apiRequest('/api/users/register', { method: 'POST', body: payload }),
  getMe: () => apiRequest('/api/users/me'),
  getAllUsers: () => apiRequest('/api/users'),
  createAgent: (payload) => apiRequest('/api/users/agents', { method: 'POST', body: payload }),

  // Tickets
  createTicket: (payload) => apiRequest('/api/tickets', { method: 'POST', body: payload }),
  getMyTickets: () => apiRequest('/api/tickets'),
  getAssignedTickets: () => apiRequest('/api/tickets/assigned'),
  getAllTickets: () => apiRequest('/api/tickets/all'),
  getTicketById: (id) => apiRequest(`/api/tickets/${id}`),
  updateTicket: (id, payload) => apiRequest(`/api/tickets/${id}`, { method: 'PUT', body: payload }),
  deleteTicket: (id) => apiRequest(`/api/tickets/${id}`, { method: 'DELETE' }),
  updateTicketStatus: (id, status) =>
    apiRequest(`/api/tickets/${id}/status`, { method: 'PUT', body: { status } }),
  assignTicket: (id, agentId) =>
    apiRequest(`/api/tickets/${id}/assign/${agentId}`, { method: 'PUT' }),

  // Comments & History
  getComments: (ticketId) => apiRequest(`/api/tickets/${ticketId}/comments`),
  addComment: (ticketId, message) =>
    apiRequest(`/api/tickets/${ticketId}/comments`, { method: 'POST', body: { message } }),
  getHistory: (ticketId) => apiRequest(`/api/tickets/${ticketId}/history`),

  // SLA
  getAllSlas: () => apiRequest('/api/sla'),
  getSlaByTicketId: (ticketId) => apiRequest(`/api/sla/${ticketId}`),

  // Feedback
  addFeedback: (ticketId, payload) =>
    apiRequest(`/api/feedback/${ticketId}`, { method: 'POST', body: payload }),
  getMyFeedback: () => apiRequest('/api/feedback/my'),
  getAgentFeedback: () => apiRequest('/api/feedback/agent'),
  getAllFeedback: () => apiRequest('/api/feedback/all'),

  // Dashboards
  getEmployeeStats: () => apiRequest('/api/employee/dashboard/stats'),
  getAdminStats: () => apiRequest('/api/admin/dashboard/stats'),
  getAdminAgentStats: () => apiRequest('/api/admin/dashboard/agents'),
};
