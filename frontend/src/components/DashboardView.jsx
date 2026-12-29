import React from 'react';
import { PRIORITIES, STATUSES } from '../constants/incidents.js';
import { formatDurationHours, formatStatus } from '../utils/format.js';
import { AlertIcon, CircleIcon, ClockIcon, DashboardIcon } from './Icons.jsx';
import IncidentTable from './IncidentTable.jsx';

export default function DashboardView({
  user,
  stats,
  recentItems,
  onOpenIncident,
  onQuickFilter,
  onReport,
}) {
  const statusCount = (key) => stats.status?.find((x) => x._id === key)?.count || 0;
  const priorityCount = (key) => stats.priority?.find((x) => x._id === key)?.count || 0;
  const categories = stats.category || [];
  const total = stats.total || 0;

  const kpis = [
    {
      label: 'Total incidents',
      value: total,
      icon: <DashboardIcon />,
      accent: 'indigo',
      onClick: () => onQuickFilter({}),
    },
    {
      label: user.role === 'admin' ? 'Open (unassigned)' : 'Open',
      value: user.role === 'admin' ? stats.unassigned || 0 : statusCount('OPEN'),
      icon: <CircleIcon />,
      accent: 'blue',
      onClick: () =>
        onQuickFilter(
          user.role === 'admin' ? { status: 'OPEN', assigned: 'unassigned' } : { status: 'OPEN' }
        ),
    },
    {
      label: 'In progress',
      value: statusCount('IN_PROGRESS'),
      icon: <ClockIcon />,
      accent: 'amber',
      onClick: () => onQuickFilter({ status: 'IN_PROGRESS' }),
    },
    {
      label: 'Active critical',
      value: stats.critical || 0,
      icon: <AlertIcon />,
      accent: 'red',
      onClick: () => onQuickFilter({ priority: 'Critical' }),
    },
  ];

  return (
    <>
      <div className="cards">
        {kpis.map((card) => (
          <button
            key={card.label}
            type="button"
            className={`panel kpi-card kpi-${card.accent}`}
            onClick={card.onClick}
          >
            <div className="kpi-top">
              <small>{card.label}</small>
              <span className="kpi-icon" aria-hidden="true">
                {card.icon}
              </span>
            </div>
            <strong>{card.value}</strong>
          </button>
        ))}
      </div>

      <div className="metric-strip panel">
        <div className="metric-item">
          <small>SLA breached (active)</small>
          <button
            type="button"
            className="link metric-value"
            onClick={() => onQuickFilter({ overdue: 'true' })}
          >
            <span className={stats.overdue > 0 ? 'text-danger' : ''}>{stats.overdue || 0}</span>
          </button>
        </div>
        <div className="metric-item">
          <small>Awaiting closure (resolved)</small>
          <button
            type="button"
            className="link metric-value"
            onClick={() => onQuickFilter({ status: 'RESOLVED' })}
          >
            {statusCount('RESOLVED')}
          </button>
        </div>
        <div className="metric-item">
          <small>Closed</small>
          <span className="metric-value">{statusCount('CLOSED')}</span>
        </div>
        <div className="metric-item">
          <small>Avg. resolution time</small>
          <span className="metric-value">{formatDurationHours(stats.avgResolutionHours)}</span>
        </div>
      </div>

      <div className="charts">
        <section className="panel">
          <h2>Status breakdown</h2>
          {STATUSES.map((key) => {
            const count = statusCount(key);
            const pct = total ? (count / total) * 100 : 0;
            return (
              <div
                className="barrow barrow-clickable"
                key={key}
                role="button"
                tabIndex={0}
                onClick={() => onQuickFilter({ status: key })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onQuickFilter({ status: key });
                  }
                }}
              >
                <span>{formatStatus(key)}</span>
                <div className="track">
                  <div className={`bar-status-${key}`} style={{ width: `${pct}%` }} />
                </div>
                <b>{count}</b>
              </div>
            );
          })}
        </section>

        <section className="panel">
          <h2>Priority breakdown</h2>
          {PRIORITIES.map((key) => {
            const count = priorityCount(key);
            const pct = total ? (count / total) * 100 : 0;
            return (
              <div
                className="barrow barrow-clickable"
                key={key}
                role="button"
                tabIndex={0}
                onClick={() => onQuickFilter({ priority: key })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onQuickFilter({ priority: key });
                  }
                }}
              >
                <span>{key}</span>
                <div className="track">
                  <div className={`bar-priority-${key}`} style={{ width: `${pct}%` }} />
                </div>
                <b>{count}</b>
              </div>
            );
          })}
        </section>
      </div>

      {categories.length > 0 && (
        <section className="panel category-strip">
          <h2>By category</h2>
          <div className="category-grid">
            {categories.map((entry) => (
              <button
                key={entry._id}
                type="button"
                className="category-chip"
                onClick={() => onQuickFilter({ category: entry._id })}
              >
                <span>{entry._id}</span>
                <b>{entry.count}</b>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="section-header">
        <h2>Recent incidents</h2>
        <button type="button" className="link" onClick={() => onQuickFilter({})}>
          View all →
        </button>
      </div>

      <IncidentTable
        items={recentItems.slice(0, 8)}
        onSelect={onOpenIncident}
        showUpdated
        emptyTitle="No incidents yet"
        emptyDescription={
          user.role === 'employee'
            ? 'Report an IT issue to start tracking it with the support team.'
            : 'Assigned or reported incidents will appear here once created.'
        }
        emptyAction={
          user.role === 'employee' ? (
            <button type="button" onClick={onReport}>
              + Report your first incident
            </button>
          ) : null
        }
      />
    </>
  );
}
