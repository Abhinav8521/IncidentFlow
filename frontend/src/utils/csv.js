import { formatDateTime, formatSlaLabel, formatStatus, formatTicketId } from './format.js';

/**
 * Neutralizes CSV formula injection (e.g. values starting with =, +, -, @)
 * and safely quotes cells containing commas, quotes, or newlines.
 */
function csvCell(value) {
  let text = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    text = `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function exportIncidentsCsv(incidents) {
  const headers = [
    'Ticket ID',
    'Title',
    'Category',
    'Priority',
    'Status',
    'SLA',
    'Reported By',
    'Assigned To',
    'Created At',
    'Resolved At',
  ];

  const rows = incidents.map((item) => [
    formatTicketId(item),
    item.title,
    item.category,
    item.priority,
    formatStatus(item.status),
    formatSlaLabel(item.sla),
    item.reportedBy?.name || '—',
    item.assignedTo?.name || 'Unassigned',
    formatDateTime(item.createdAt),
    formatDateTime(item.resolvedAt),
  ]);

  const content = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `incidentflow-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
