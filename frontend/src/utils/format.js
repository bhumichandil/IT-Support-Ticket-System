export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function shortTicketId(id) {
  if (!id) return '—';
  return `#${id.slice(-6).toUpperCase()}`;
}

export function formatStatus(status) {
  if (!status) return 'Unknown';
  return status
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function statusClass(status) {
  return (status || '').toLowerCase().replace(/_/g, '-');
}

export function priorityClass(priority) {
  return (priority || '').toLowerCase();
}

export function computeSlaCompliance(slas) {
  if (!slas || slas.length === 0) {
    return { percentage: 100, withinSla: 0, breached: 0, total: 0 };
  }
  const breached = slas.filter((s) => s.responseBreached || s.resolutionBreached).length;
  const total = slas.length;
  const withinSla = total - breached;
  const percentage = Math.round((withinSla / total) * 100);
  return { percentage, withinSla, breached, total };
}

export const SLA_TARGETS = {
  CRITICAL: { response: '15 mins', resolution: '2 hours' },
  HIGH: { response: '30 mins', resolution: '4 hours' },
  MEDIUM: { response: '2 hours', resolution: '8 hours' },
  LOW: { response: '4 hours', resolution: '24 hours' },
};
