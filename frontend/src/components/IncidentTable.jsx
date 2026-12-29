import React from 'react';
import { formatRelativeTime, formatTicketId } from '../utils/format.js';
import { PriorityBadge, SlaBadge, StatusBadge } from './StatusBadge.jsx';

export default function IncidentTable({
  items,
  onSelect,
  emptyTitle = 'No incidents found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  emptyAction = null,
  showUpdated = false,
}) {
  if (!items.length) {
    return (
      <div className="panel empty-state">
        <strong>{emptyTitle}</strong>
        <p className="muted">{emptyDescription}</p>
        {emptyAction}
      </div>
    );
  }

  const handleRowKeyDown = (event, id) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(id);
    }
  };

  return (
    <div className="panel table-wrap">
      <table>
        <thead>
          <tr>
            <th>Incident</th>
            <th>Priority</th>
            <th>Status</th>
            <th>SLA</th>
            <th>Assigned to</th>
            {showUpdated && <th>Updated</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((incident) => (
            <tr
              key={incident._id}
              tabIndex={0}
              onClick={() => onSelect(incident._id)}
              onKeyDown={(e) => handleRowKeyDown(e, incident._id)}
              aria-label={`Open incident ${formatTicketId(incident)}: ${incident.title}`}
            >
              <td>
                <div className="incident-cell">
                  <button
                    type="button"
                    className="link incident-title-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(incident._id);
                    }}
                  >
                    {incident.title}
                  </button>
                  <small className="incident-meta">
                    <span className="ticket-key">{formatTicketId(incident)}</span>
                    {' · '}
                    {incident.category}
                  </small>
                </div>
              </td>
              <td>
                <PriorityBadge priority={incident.priority} />
              </td>
              <td>
                <StatusBadge status={incident.status} />
              </td>
              <td>
                <SlaBadge sla={incident.sla} />
              </td>
              <td className={incident.assignedTo?.name ? '' : 'muted'}>
                {incident.assignedTo?.name || 'Unassigned'}
              </td>
              {showUpdated && (
                <td className="muted nowrap">{formatRelativeTime(incident.updatedAt)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
