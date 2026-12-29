import React from 'react';
import { CATEGORIES, PRIORITIES, SORT_OPTIONS, STATUSES } from '../constants/incidents.js';
import { exportIncidentsCsv } from '../utils/csv.js';
import { formatStatus } from '../utils/format.js';
import { DownloadIcon, SearchIcon } from './Icons.jsx';
import IncidentTable from './IncidentTable.jsx';

export default function IncidentListView({
  user,
  items,
  total,
  page,
  limit,
  totalPages,
  searchInput,
  filters,
  onSearchChange,
  onFilterChange,
  onClearFilters,
  onPageChange,
  onOpenIncident,
}) {
  const hasActiveFilters = Boolean(
    searchInput ||
      filters.status ||
      filters.priority ||
      filters.category ||
      filters.overdue ||
      filters.assigned
  );

  const rangeStart = total === 0 ? 0 : (page - 1) * limit + 1;
  const rangeEnd = Math.min(page * limit, total);

  return (
    <>
      <div className="panel toolbar">
        <div className="toolbar-row">
          <div className="search-box">
            <SearchIcon />
            <input
              type="search"
              aria-label="Search incidents by ticket ID, title, or description"
              placeholder="Search ticket ID, title, or description…"
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => onFilterChange({ status: e.target.value })}
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {formatStatus(status)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => onFilterChange({ priority: e.target.value })}
          >
            <option value="">All priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => onFilterChange({ category: e.target.value })}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort incidents"
            value={filters.sort}
            onChange={(e) => onFilterChange({ sort: e.target.value })}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar-subrow">
          <div className="chip-group">
            <button
              type="button"
              className={`filter-chip ${!filters.overdue && !filters.assigned ? 'active' : ''}`}
              onClick={() => onFilterChange({ overdue: '', assigned: '' })}
            >
              All
            </button>
            <button
              type="button"
              className={`filter-chip ${filters.overdue === 'true' ? 'active' : ''}`}
              onClick={() =>
                onFilterChange({ overdue: filters.overdue === 'true' ? '' : 'true' })
              }
            >
              SLA Breached
            </button>
            {user.role === 'admin' && (
              <button
                type="button"
                className={`filter-chip ${filters.assigned === 'unassigned' ? 'active' : ''}`}
                onClick={() =>
                  onFilterChange({
                    assigned: filters.assigned === 'unassigned' ? '' : 'unassigned',
                  })
                }
              >
                Unassigned
              </button>
            )}
          </div>

          <div className="toolbar-actions">
            {hasActiveFilters && (
              <button type="button" className="btn-secondary btn-sm" onClick={onClearFilters}>
                Clear filters
              </button>
            )}
            <button
              type="button"
              className="btn-secondary btn-sm"
              disabled={!items.length}
              onClick={() => exportIncidentsCsv(items)}
            >
              <DownloadIcon />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      <IncidentTable
        items={items}
        onSelect={onOpenIncident}
        showUpdated
        emptyTitle="No matching incidents"
        emptyDescription="No incidents matched your current filters. Adjust them or clear filters to see more."
        emptyAction={
          hasActiveFilters ? (
            <button type="button" className="btn-secondary" onClick={onClearFilters}>
              Clear all filters
            </button>
          ) : null
        }
      />

      <div className="pagination">
        <span className="muted">
          Showing {rangeStart}–{rangeEnd} of {total} incident{total === 1 ? '' : 's'}
        </span>
        <div className="pagination-controls">
          <button
            type="button"
            className="btn-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </button>
          <span className="page-indicator">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary btn-sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </>
  );
}
