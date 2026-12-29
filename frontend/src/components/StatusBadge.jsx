import React from 'react';
import { formatSlaLabel, formatStatus } from '../utils/format.js';

export function PriorityBadge({ priority }) {
  return <span className={`pill priority-${priority}`}>{priority}</span>;
}

export function StatusBadge({ status }) {
  return <span className={`pill status-${status}`}>{formatStatus(status)}</span>;
}

export function SlaBadge({ sla }) {
  if (!sla) return <span className="muted">—</span>;
  return (
    <span className={`sla-pill sla-${sla.state}`} title={`SLA target: ${sla.targetHours}h`}>
      {formatSlaLabel(sla)}
    </span>
  );
}
