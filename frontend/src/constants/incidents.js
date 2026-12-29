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

export const SLA_LABELS = {
  Critical: '4h SLA',
  High: '24h SLA',
  Medium: '72h SLA',
  Low: '7d SLA',
};

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'priority', label: 'Highest priority' },
  { value: 'dueSoon', label: 'Due soonest' },
];

export const DEMO_EMAILS = [
  { role: 'Admin', email: 'admin@example.test' },
  { role: 'Engineer', email: 'engineer@example.test' },
  { role: 'Engineer 2', email: 'engineer2@example.test' },
  { role: 'Employee', email: 'employee@example.test' },
];
