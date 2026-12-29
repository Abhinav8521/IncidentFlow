import React, { useEffect, useState } from 'react';
import { CATEGORIES, PRIORITIES, SLA_LABELS, STATUSES } from '../constants/incidents.js';
import { formatDateTime, formatStatus, formatTicketId } from '../utils/format.js';
import ConfirmModal from './ConfirmModal.jsx';
import { PriorityBadge, SlaBadge, StatusBadge } from './StatusBadge.jsx';

export default function IncidentDetailView({
  incident,
  engineers,
  busy,
  onBack,
  onMutate,
  onDelete,
}) {
  const [selectedEngineer, setSelectedEngineer] = useState(incident.assignedTo?._id || '');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [showReopenForm, setShowReopenForm] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: incident.title,
    description: incident.description,
    category: incident.category,
    priority: incident.priority,
  });
  const [localError, setLocalError] = useState('');
  const [confirmState, setConfirmState] = useState(null);

  useEffect(() => {
    setSelectedEngineer(incident.assignedTo?._id || '');
    setEditForm({
      title: incident.title,
      description: incident.description,
      category: incident.category,
      priority: incident.priority,
    });
    setIsEditing(false);
    setShowReopenForm(false);
    setReopenReason('');
    setLocalError('');
  }, [incident._id, incident.status, incident.assignedTo?._id]);

  const actions = incident.availableActions || {};
  const stepIndex = STATUSES.indexOf(incident.status);

  const handleAssign = async (event) => {
    event.preventDefault();
    setLocalError('');
    if (!selectedEngineer) {
      setLocalError('Please select an engineer to assign.');
      return;
    }
    await onMutate('/assign', 'PATCH', { engineerId: selectedEngineer }, 'Engineer assigned');
  };

  const handleResolve = async (event) => {
    event.preventDefault();
    setLocalError('');
    const cleanNotes = resolutionNotes.trim();
    if (!cleanNotes) {
      setLocalError('Resolution notes are required before resolving an incident.');
      return;
    }
    const ok = await onMutate(
      '/status',
      'PATCH',
      { status: 'RESOLVED', notes: cleanNotes },
      'Incident marked as resolved'
    );
    if (ok) setResolutionNotes('');
  };

  const handleReopen = async (event) => {
    event.preventDefault();
    setLocalError('');
    const cleanReason = reopenReason.trim();
    if (!cleanReason) {
      setLocalError('Please explain why this incident needs to be reopened.');
      return;
    }
    const ok = await onMutate(
      '/status',
      'PATCH',
      { status: 'IN_PROGRESS', notes: cleanReason },
      'Incident reopened for further investigation'
    );
    if (ok) {
      setShowReopenForm(false);
      setReopenReason('');
    }
  };

  const handleComment = async (event) => {
    event.preventDefault();
    setLocalError('');
    const cleanMessage = commentText.trim();
    if (!cleanMessage) {
      setLocalError('Comment cannot be empty.');
      return;
    }
    const ok = await onMutate('/comments', 'POST', { message: cleanMessage }, 'Comment added');
    if (ok) setCommentText('');
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    setLocalError('');
    if (editForm.title.trim().length < 3) {
      setLocalError('Title must be at least 3 characters.');
      return;
    }
    if (editForm.description.trim().length < 10) {
      setLocalError('Description must be at least 10 characters.');
      return;
    }
    const ok = await onMutate(
      '',
      'PATCH',
      {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category,
        priority: editForm.priority,
      },
      'Incident details updated'
    );
    if (ok) setIsEditing(false);
  };

  return (
    <>
      <section className="panel detail-header-panel">
        <div className="detail-topbar">
          <button type="button" className="link" onClick={onBack}>
            ← Back to incidents
          </button>
          <div className="detail-topbar-actions">
            {actions.canEdit && !isEditing && (
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => setIsEditing(true)}
                disabled={busy}
              >
                Edit details
              </button>
            )}
            {actions.canDelete && (
              <button
                type="button"
                className="btn-danger-outline btn-sm"
                disabled={busy}
                onClick={() =>
                  setConfirmState({
                    title: 'Delete incident?',
                    message: `Are you sure you want to permanently remove ${formatTicketId(
                      incident
                    )} ("${incident.title}")? This action cannot be undone.`,
                    confirmLabel: 'Delete incident',
                    variant: 'danger',
                    onConfirm: async () => {
                      setConfirmState(null);
                      await onDelete(incident._id);
                    },
                  })
                }
              >
                Delete
              </button>
            )}
          </div>
        </div>

        <div className="detail-badges">
          <span className="ticket-key-lg">{formatTicketId(incident)}</span>
          <PriorityBadge priority={incident.priority} />
          <StatusBadge status={incident.status} />
          <SlaBadge sla={incident.sla} />
          {incident.reopenedCount > 0 && (
            <span className="sla-pill sla-AT_RISK">
              Reopened {incident.reopenedCount}×
            </span>
          )}
        </div>

        {isEditing ? (
          <form className="edit-form" onSubmit={handleSaveEdit} noValidate>
            <label htmlFor="edit-title">
              Title
              <input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
                maxLength={120}
                required
              />
            </label>
            <label htmlFor="edit-description">
              Description
              <textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
                maxLength={4000}
                required
              />
            </label>
            <div className="form-grid-2">
              <label htmlFor="edit-category">
                Category
                <select
                  id="edit-category"
                  value={editForm.category}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, category: e.target.value }))}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor="edit-priority">
                Priority
                <select
                  id="edit-priority"
                  value={editForm.priority}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, priority: e.target.value }))}
                >
                  {PRIORITIES.map((item) => (
                    <option key={item} value={item}>
                      {item} — {SLA_LABELS[item]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" disabled={busy}>
                Save changes
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsEditing(false)}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <h2 className="detail-title">{incident.title}</h2>
            <p className="detail-description">{incident.description}</p>
          </>
        )}

        <div className="meta-grid">
          <div>
            <small>Category</small>
            <strong>{incident.category}</strong>
          </div>
          <div>
            <small>Reported by</small>
            <strong>{incident.reportedBy?.name || '—'}</strong>
          </div>
          <div>
            <small>Assigned to</small>
            <strong>{incident.assignedTo?.name || 'Unassigned'}</strong>
          </div>
          <div>
            <small>Reported on</small>
            <strong>{formatDateTime(incident.createdAt)}</strong>
          </div>
          <div>
            <small>SLA target due</small>
            <strong>{formatDateTime(incident.sla?.dueAt || incident.dueAt)}</strong>
          </div>
          {incident.resolvedAt && (
            <div>
              <small>Resolved on</small>
              <strong>{formatDateTime(incident.resolvedAt)}</strong>
            </div>
          )}
          {incident.closedAt && (
            <div>
              <small>Closed on</small>
              <strong>{formatDateTime(incident.closedAt)}</strong>
            </div>
          )}
        </div>

        <div className="steps" aria-label="Incident lifecycle progress">
          {STATUSES.map((step, index) => (
            <span
              key={step}
              className={
                index < stepIndex ? 'complete' : index === stepIndex ? 'current' : ''
              }
            >
              {formatStatus(step)}
            </span>
          ))}
        </div>

        {localError && (
          <div className="banner banner-error" role="alert">
            {localError}
          </div>
        )}

        {incident.resolutionNotes && (
          <div className="resolution-box">
            <small>RESOLUTION NOTES</small>
            <p>{incident.resolutionNotes}</p>
          </div>
        )}

        {/* Role-gated workflow action controls (enforced on backend as well) */}
        <div className="workflow-actions">
          {actions.canAssign && (
            <form className="inline-form" onSubmit={handleAssign}>
              <label htmlFor="assign-engineer" className="inline-label">
                {incident.assignedTo ? 'Reassign engineer' : 'Assign engineer'}
                <select
                  id="assign-engineer"
                  value={selectedEngineer}
                  onChange={(e) => setSelectedEngineer(e.target.value)}
                  required
                >
                  <option value="">Select engineer…</option>
                  {engineers.map((eng) => (
                    <option key={eng._id} value={eng._id}>
                      {eng.name} ({eng.email})
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" disabled={busy || !selectedEngineer}>
                {incident.assignedTo ? 'Reassign' : 'Assign'}
              </button>
            </form>
          )}

          {actions.canStart && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onMutate(
                  '/status',
                  'PATCH',
                  { status: 'IN_PROGRESS' },
                  'Investigation started'
                )
              }
            >
              Start investigation
            </button>
          )}

          {actions.canResolve && (
            <form className="resolve-form" onSubmit={handleResolve}>
              <label htmlFor="resolution-notes">
                <span className="label-row">
                  <span>Resolution notes (required)</span>
                  <span className="char-count">{resolutionNotes.length}/4000</span>
                </span>
                <textarea
                  id="resolution-notes"
                  placeholder="Describe the root cause, fix applied, and how you verified recovery."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  maxLength={4000}
                  required
                />
              </label>
              <button type="submit" disabled={busy}>
                Mark as resolved
              </button>
            </form>
          )}

          {(actions.canClose || actions.canReopen) && !showReopenForm && (
            <div className="form-actions">
              {actions.canClose && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    setConfirmState({
                      title: 'Confirm and close incident?',
                      message:
                        'Closing marks this issue as verified and complete. Comments will be locked afterwards.',
                      confirmLabel: 'Confirm & close',
                      variant: 'primary',
                      onConfirm: async () => {
                        setConfirmState(null);
                        await onMutate(
                          '/status',
                          'PATCH',
                          { status: 'CLOSED' },
                          'Incident confirmed and closed'
                        );
                      },
                    })
                  }
                >
                  Confirm &amp; close
                </button>
              )}
              {actions.canReopen && (
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={busy}
                  onClick={() => setShowReopenForm(true)}
                >
                  Reopen incident
                </button>
              )}
            </div>
          )}

          {actions.canReopen && showReopenForm && (
            <form className="resolve-form" onSubmit={handleReopen}>
              <label htmlFor="reopen-reason">
                Reason for reopening (required)
                <textarea
                  id="reopen-reason"
                  placeholder="Explain what is still broken or needs follow-up."
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  maxLength={4000}
                  required
                />
              </label>
              <div className="form-actions">
                <button type="submit" disabled={busy}>
                  Submit reopen
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowReopenForm(false)}
                  disabled={busy}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      <div className="charts">
        <section className="panel">
          <h2>Discussion ({incident.comments?.length || 0})</h2>
          {!incident.comments?.length && (
            <p className="muted">No comments yet. Share updates or questions below.</p>
          )}
          <div className="timeline">
            {(incident.comments || []).map((entry) => (
              <div className="entry" key={entry._id}>
                <div className="entry-head">
                  <strong>{entry.author?.name || 'User'}</strong>
                  {entry.author?.role && (
                    <span className="role-tag">{entry.author.role}</span>
                  )}
                  <small>{formatDateTime(entry.createdAt)}</small>
                </div>
                <p>{entry.message}</p>
              </div>
            ))}
          </div>

          {actions.canComment ? (
            <form onSubmit={handleComment} className="comment-form">
              <label htmlFor="new-comment">
                <span className="label-row">
                  <span>Add a comment</span>
                  <span className="char-count">{commentText.length}/2000</span>
                </span>
                <textarea
                  id="new-comment"
                  placeholder="Write an update, log snippet, or follow-up question…"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  maxLength={2000}
                  required
                />
              </label>
              <button type="submit" disabled={busy}>
                Post comment
              </button>
            </form>
          ) : (
            <p className="muted closed-note">
              This incident is closed. Comments are locked.
            </p>
          )}
        </section>

        <section className="panel">
          <h2>Activity timeline ({incident.activity?.length || 0})</h2>
          <div className="timeline">
            {[...(incident.activity || [])].reverse().map((event) => (
              <div className="entry entry-activity" key={event._id}>
                <strong>{event.action}</strong>
                <small>
                  {event.actor?.name || 'System'}
                  {event.actor?.role ? ` (${event.actor.role})` : ''}
                  {' · '}
                  {formatDateTime(event.createdAt)}
                </small>
              </div>
            ))}
          </div>
        </section>
      </div>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        variant={confirmState?.variant || 'danger'}
        busy={busy}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </>
  );
}
