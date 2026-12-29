export function formatStatus(status) {
  if (!status) return '';
  return status.replaceAll('_', ' ');
}

export function formatTicketId(incident) {
  if (incident?.incidentKey) return incident.incidentKey;
  if (incident?._id) return String(incident._id).slice(-6).toUpperCase();
  return '—';
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatSlaLabel(sla) {
  if (!sla) return '—';
  if (sla.state === 'MET') return 'SLA met';
  if (sla.state === 'MISSED') return 'SLA missed';
  if (sla.state === 'BREACHED') {
    const overdueHours = Math.abs(sla.remainingHours || 0);
    if (overdueHours < 0.05) return 'Just breached';
    if (overdueHours >= 24) {
      return `Overdue ${Math.round(overdueHours / 24)}d`;
    }
    return `Overdue ${overdueHours.toFixed(overdueHours < 10 ? 1 : 0)}h`;
  }
  const left = Math.max(0, sla.remainingHours || 0);
  if (left < 0.05) return 'Due now';
  if (left >= 24) return `${Math.round(left / 24)}d left`;
  return `${left.toFixed(left < 10 ? 1 : 0)}h left`;
}

export function formatDurationHours(hours) {
  if (hours === null || hours === undefined) return '—';
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  if (hours >= 48) return `${(hours / 24).toFixed(1)}d`;
  return `${hours.toFixed(1)}h`;
}
