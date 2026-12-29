/**
 * Target resolution windows (in hours) by incident priority.
 */
export const SLA_HOURS_BY_PRIORITY = {
  Critical: 4,
  High: 24,
  Medium: 72,
  Low: 168,
};

const HOUR_MS = 3600 * 1000;
const AT_RISK_RATIO = 0.25;

export function getSlaTargetHours(priority) {
  return SLA_HOURS_BY_PRIORITY[priority] ?? SLA_HOURS_BY_PRIORITY.Medium;
}

export function calculateDueAt(priority, createdAt = new Date()) {
  const baseTime = createdAt instanceof Date ? createdAt.getTime() : new Date(createdAt).getTime();
  return new Date(baseTime + getSlaTargetHours(priority) * HOUR_MS);
}

/**
 * Evaluates SLA health for an incident relative to `now`.
 * Returns: { targetHours, dueAt, state, isBreached, remainingHours }
 * state is one of: 'MET' | 'MISSED' | 'BREACHED' | 'AT_RISK' | 'ON_TRACK'
 */
export function evaluateSla(incident, now = new Date()) {
  const targetHours = getSlaTargetHours(incident.priority);
  const dueDate = incident.dueAt
    ? new Date(incident.dueAt)
    : calculateDueAt(incident.priority, incident.createdAt || now);

  const isCompleted = incident.status === 'RESOLVED' || incident.status === 'CLOSED';
  if (isCompleted) {
    const completedAt = incident.resolvedAt || incident.closedAt || incident.updatedAt || now;
    const completedTime = new Date(completedAt).getTime();
    const isBreached = completedTime > dueDate.getTime();
    return {
      targetHours,
      dueAt: dueDate.toISOString(),
      state: isBreached ? 'MISSED' : 'MET',
      isBreached,
      remainingHours: 0,
    };
  }

  const remainingMs = dueDate.getTime() - now.getTime();
  const remainingHours = Math.round((remainingMs / HOUR_MS) * 10) / 10;

  if (remainingMs < 0) {
    return {
      targetHours,
      dueAt: dueDate.toISOString(),
      state: 'BREACHED',
      isBreached: true,
      remainingHours,
    };
  }

  const totalWindowMs = targetHours * HOUR_MS;
  const state = remainingMs <= totalWindowMs * AT_RISK_RATIO ? 'AT_RISK' : 'ON_TRACK';

  return {
    targetHours,
    dueAt: dueDate.toISOString(),
    state,
    isBreached: false,
    remainingHours,
  };
}
