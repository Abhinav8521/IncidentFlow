export const STATUSES = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export const CATEGORIES = [
  'Website',
  'API',
  'Database',
  'Network',
  'Authentication',
  'Hardware',
  'Software',
  'Other',
];

export const ROLES = ['employee', 'engineer', 'admin'];

/**
 * Valid incident status transitions:
 * - OPEN -> ASSIGNED        (handled by the assign endpoint, admin only)
 * - ASSIGNED -> IN_PROGRESS (assigned engineer starts investigation)
 * - IN_PROGRESS -> RESOLVED (assigned engineer resolves with non-empty notes)
 * - RESOLVED -> CLOSED      (reporter or admin confirms closure)
 * - RESOLVED -> IN_PROGRESS (reporter or admin reopens with a reason)
 */
export function transitionAllowed(
  currentStatus,
  nextStatus,
  role,
  isOwner,
  isAssignee,
  notes = ''
) {
  const cleanNotes = typeof notes === 'string' ? notes.trim() : '';

  if (currentStatus === 'ASSIGNED' && nextStatus === 'IN_PROGRESS') {
    return role === 'engineer' && isAssignee;
  }

  if (currentStatus === 'IN_PROGRESS' && nextStatus === 'RESOLVED') {
    return role === 'engineer' && isAssignee && cleanNotes.length > 0;
  }

  if (currentStatus === 'RESOLVED' && nextStatus === 'CLOSED') {
    return role === 'admin' || (role === 'employee' && isOwner);
  }

  if (currentStatus === 'RESOLVED' && nextStatus === 'IN_PROGRESS') {
    return (
      (role === 'admin' || (role === 'employee' && isOwner)) &&
      cleanNotes.length > 0
    );
  }

  return false;
}

/**
 * Returns the lifecycle actions the current user is allowed to perform
 * for a given incident. Useful for API responses and UI affordances.
 */
export function getAvailableActions(incident, user) {
  const isOwner = String(incident.reportedBy?._id || incident.reportedBy) === String(user.id);
  const isAssignee =
    incident.assignedTo != null &&
    String(incident.assignedTo?._id || incident.assignedTo) === String(user.id);

  return {
    canEdit:
      (user.role === 'employee' && isOwner && incident.status === 'OPEN') ||
      (user.role === 'admin' && incident.status !== 'CLOSED'),
    canDelete:
      (user.role === 'employee' && isOwner && incident.status === 'OPEN') ||
      user.role === 'admin',
    canAssign: user.role === 'admin' && ['OPEN', 'ASSIGNED'].includes(incident.status),
    canStart:
      user.role === 'engineer' && isAssignee && incident.status === 'ASSIGNED',
    canResolve:
      user.role === 'engineer' && isAssignee && incident.status === 'IN_PROGRESS',
    canClose:
      incident.status === 'RESOLVED' &&
      (user.role === 'admin' || (user.role === 'employee' && isOwner)),
    canReopen:
      incident.status === 'RESOLVED' &&
      (user.role === 'admin' || (user.role === 'employee' && isOwner)),
    canComment: incident.status !== 'CLOSED',
  };
}
