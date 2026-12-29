import mongoose from 'mongoose';
import Incident from '../models/Incident.js';
import User from '../models/User.js';
import { fail } from '../middleware/errors.js';
import { nextIncidentKey } from '../services/incidentKey.js';
import { calculateDueAt, evaluateSla } from '../services/sla.js';
import {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  getAvailableActions,
  transitionAllowed,
} from '../services/workflow.js';
import {
  escapeRegex,
  isNonEmptyString,
  isValidObjectId,
  parsePositiveInt,
} from '../utils/validation.js';

const USER_FIELDS = 'name email role';
const PRIORITY_RANK = { Critical: 1, High: 2, Medium: 3, Low: 4 };
const DEFAULT_PAGE_SIZE = 15;
const MAX_PAGE_SIZE = 50;

function getRoleScope(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'employee') return { reportedBy: user.id };
  return { assignedTo: user.id };
}

function getAggregationMatch(user) {
  if (user.role === 'admin') return {};
  const userObjectId = new mongoose.Types.ObjectId(user.id);
  if (user.role === 'employee') return { reportedBy: userObjectId };
  return { assignedTo: userObjectId };
}

function populateIncident(query) {
  return query.populate([
    { path: 'reportedBy', select: USER_FIELDS },
    { path: 'assignedTo', select: USER_FIELDS },
    { path: 'comments.author', select: 'name role' },
    { path: 'activity.actor', select: 'name role' },
  ]);
}

function serializeIncident(doc, user) {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    ...plain,
    sla: evaluateSla(plain),
    availableActions: getAvailableActions(plain, user),
  };
}

function makeActivity(req, action) {
  return {
    actor: req.user.id,
    action,
    createdAt: new Date(),
  };
}

async function findScopedIncident(req, { populated = false } = {}) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    fail(400, 'Invalid incident ID');
  }

  let query = Incident.findOne({ _id: id, ...getRoleScope(req.user) });
  if (populated) {
    query = populateIncident(query);
  }

  const incident = await query;
  if (!incident) {
    fail(404, 'Incident not found');
  }
  return incident;
}

async function applyConcurrentUpdate(req, incident, updates, action, pushFields = {}) {
  const currentAssignee = incident.assignedTo?._id || incident.assignedTo || null;

  const updated = await populateIncident(
    Incident.findOneAndUpdate(
      {
        _id: incident._id,
        status: incident.status,
        assignedTo: currentAssignee,
      },
      {
        ...(Object.keys(updates).length ? { $set: updates } : {}),
        $push: {
          activity: makeActivity(req, action),
          ...pushFields,
        },
      },
      { new: true, runValidators: true }
    )
  );

  if (!updated) {
    fail(409, 'This incident was updated by someone else. Refresh and try again.');
  }
  return updated;
}

export async function create(req, res) {
  const { title, description, category, priority } = req.body || {};

  if (!isNonEmptyString(title, 3, 120)) {
    fail(400, 'Title is required (3–120 characters)');
  }
  if (!isNonEmptyString(description, 10, 4000)) {
    fail(400, 'Description is required (10–4000 characters)');
  }
  if (!CATEGORIES.includes(category)) {
    fail(400, 'Select a valid incident category');
  }
  if (!PRIORITIES.includes(priority)) {
    fail(400, 'Select a valid incident priority');
  }

  const now = new Date();
  const incidentKey = await nextIncidentKey();
  const dueAt = calculateDueAt(priority, now);

  const created = await Incident.create({
    incidentKey,
    title: title.trim(),
    description: description.trim(),
    category,
    priority,
    status: 'OPEN',
    reportedBy: req.user.id,
    dueAt,
    activity: [makeActivity(req, 'Incident reported')],
  });

  const populated = await populateIncident(Incident.findById(created._id));
  res.status(201).json(serializeIncident(populated, req.user));
}

export async function list(req, res) {
  const query = getRoleScope(req.user);

  const enumFilters = [
    ['status', STATUSES],
    ['priority', PRIORITIES],
    ['category', CATEGORIES],
  ];

  for (const [param, allowed] of enumFilters) {
    const value = req.query[param];
    if (value === undefined || value === '') continue;
    if (typeof value !== 'string' || !allowed.includes(value)) {
      fail(400, `Invalid ${param} filter`);
    }
    query[param] = value;
  }

  if (req.query.assigned === 'unassigned') {
    query.assignedTo = null;
  } else if (req.query.assigned === 'assigned') {
    query.assignedTo = { $ne: null };
  }

  if (req.query.overdue === 'true') {
    query.status = query.status || { $nin: ['RESOLVED', 'CLOSED'] };
    query.dueAt = { $lt: new Date() };
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safePattern = escapeRegex(req.query.search.trim().slice(0, 100));
    query.$or = [
      { title: { $regex: safePattern, $options: 'i' } },
      { incidentKey: { $regex: safePattern, $options: 'i' } },
      { description: { $regex: safePattern, $options: 'i' } },
    ];
  }

  const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
  const page = parsePositiveInt(req.query.page, 1, 10000);
  const limit = parsePositiveInt(req.query.limit, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  const skip = (page - 1) * limit;

  let items;
  let total;

  if (sortParam === 'priority') {
    const match = { ...query };
    if (match.reportedBy) match.reportedBy = new mongoose.Types.ObjectId(match.reportedBy);
    if (match.assignedTo && typeof match.assignedTo === 'string') {
      match.assignedTo = new mongoose.Types.ObjectId(match.assignedTo);
    }

    const [rows, count] = await Promise.all([
      Incident.aggregate([
        { $match: match },
        {
          $addFields: {
            priorityOrder: {
              $switch: {
                branches: [
                  { case: { $eq: ['$priority', 'Critical'] }, then: 1 },
                  { case: { $eq: ['$priority', 'High'] }, then: 2 },
                  { case: { $eq: ['$priority', 'Medium'] }, then: 3 },
                  { case: { $eq: ['$priority', 'Low'] }, then: 4 },
                ],
                default: 5,
              },
            },
          },
        },
        { $sort: { priorityOrder: 1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ]),
      Incident.countDocuments(query),
    ]);

    items = await Incident.populate(rows, [
      { path: 'reportedBy', select: USER_FIELDS },
      { path: 'assignedTo', select: USER_FIELDS },
    ]);
    total = count;
  } else {
    let sortSpec = { createdAt: -1 };
    if (sortParam === 'oldest') sortSpec = { createdAt: 1 };
    else if (sortParam === 'dueSoon') sortSpec = { dueAt: 1, createdAt: -1 };
    else if (sortParam !== 'newest') fail(400, 'Invalid sort option');

    [items, total] = await Promise.all([
      populateIncident(Incident.find(query).sort(sortSpec).skip(skip).limit(limit)),
      Incident.countDocuments(query),
    ]);
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  res.json({
    items: items.map((item) => serializeIncident(item, req.user)),
    total,
    page,
    limit,
    totalPages,
  });
}

export async function detail(req, res) {
  const incident = await findScopedIncident(req, { populated: true });
  res.json(serializeIncident(incident, req.user));
}

export async function update(req, res) {
  const incident = await findScopedIncident(req);
  const { title, description, category, priority } = req.body || {};

  const isOwner = String(incident.reportedBy) === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (incident.status === 'CLOSED') {
    fail(409, 'Closed incidents cannot be edited');
  }
  if (!isAdmin && !(req.user.role === 'employee' && isOwner && incident.status === 'OPEN')) {
    fail(403, 'Only open incidents can be edited by the reporter, or triaged by an administrator');
  }

  const changes = {};
  const changedLabels = [];

  if (isAdmin && !isOwner) {
    // Admin triage can update priority/category without rewriting the employee's report.
    if (priority !== undefined) {
      if (!PRIORITIES.includes(priority)) fail(400, 'Select a valid incident priority');
      if (priority !== incident.priority) {
        changes.priority = priority;
        changes.dueAt = calculateDueAt(priority, incident.createdAt);
        changedLabels.push(`priority to ${priority}`);
      }
    }
    if (category !== undefined) {
      if (!CATEGORIES.includes(category)) fail(400, 'Select a valid incident category');
      if (category !== incident.category) {
        changes.category = category;
        changedLabels.push(`category to ${category}`);
      }
    }
    if (title !== undefined) {
      if (!isNonEmptyString(title, 3, 120)) fail(400, 'Title must be 3–120 characters');
      if (title.trim() !== incident.title) {
        changes.title = title.trim();
        changedLabels.push('title');
      }
    }
    if (description !== undefined) {
      if (!isNonEmptyString(description, 10, 4000)) {
        fail(400, 'Description must be 10–4000 characters');
      }
      if (description.trim() !== incident.description) {
        changes.description = description.trim();
        changedLabels.push('description');
      }
    }
  } else {
    if (title !== undefined) {
      if (!isNonEmptyString(title, 3, 120)) fail(400, 'Title must be 3–120 characters');
      if (title.trim() !== incident.title) {
        changes.title = title.trim();
        changedLabels.push('title');
      }
    }
    if (description !== undefined) {
      if (!isNonEmptyString(description, 10, 4000)) {
        fail(400, 'Description must be 10–4000 characters');
      }
      if (description.trim() !== incident.description) {
        changes.description = description.trim();
        changedLabels.push('description');
      }
    }
    if (category !== undefined) {
      if (!CATEGORIES.includes(category)) fail(400, 'Select a valid incident category');
      if (category !== incident.category) {
        changes.category = category;
        changedLabels.push(`category to ${category}`);
      }
    }
    if (priority !== undefined) {
      if (!PRIORITIES.includes(priority)) fail(400, 'Select a valid incident priority');
      if (priority !== incident.priority) {
        changes.priority = priority;
        changes.dueAt = calculateDueAt(priority, incident.createdAt);
        changedLabels.push(`priority to ${priority}`);
      }
    }
  }

  if (!changedLabels.length) {
    const populated = await populateIncident(Incident.findById(incident._id));
    return res.json(serializeIncident(populated, req.user));
  }

  const updated = await applyConcurrentUpdate(
    req,
    incident,
    changes,
    `Updated ${changedLabels.join(', ')}`
  );

  return res.json(serializeIncident(updated, req.user));
}

export async function remove(req, res) {
  const incident = await findScopedIncident(req);
  const isOwner = String(incident.reportedBy) === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isAdmin && !(req.user.role === 'employee' && isOwner && incident.status === 'OPEN')) {
    fail(403, 'Only open incidents can be withdrawn by the reporter, or removed by an administrator');
  }

  await Incident.deleteOne({ _id: incident._id });
  res.json({
    message: 'Incident deleted',
    id: incident.id,
    incidentKey: incident.incidentKey,
  });
}

export async function assign(req, res) {
  const incident = await findScopedIncident(req);

  if (!['OPEN', 'ASSIGNED'].includes(incident.status)) {
    fail(409, 'Only OPEN or ASSIGNED incidents can be assigned or reassigned');
  }

  const { engineerId } = req.body || {};
  if (!isValidObjectId(engineerId)) {
    fail(400, 'Select a valid engineer');
  }

  if (incident.assignedTo && String(incident.assignedTo) === engineerId) {
    fail(409, 'Incident is already assigned to this engineer');
  }

  const engineer = await User.findOne({ _id: engineerId, role: 'engineer' });
  if (!engineer) {
    fail(400, 'Select a valid engineer');
  }

  const action = incident.assignedTo
    ? `Reassigned to ${engineer.name}`
    : `Assigned to ${engineer.name}`;

  const updated = await applyConcurrentUpdate(
    req,
    incident,
    { assignedTo: engineer._id, status: 'ASSIGNED' },
    action
  );

  res.json(serializeIncident(updated, req.user));
}

export async function updateStatus(req, res) {
  const incident = await findScopedIncident(req);
  const nextStatus = req.body?.status;
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';

  if (!STATUSES.includes(nextStatus)) {
    fail(400, 'Invalid target status');
  }
  if (notes.length > 4000) {
    fail(400, 'Notes cannot exceed 4000 characters');
  }

  const isOwner = String(incident.reportedBy) === req.user.id;
  const isAssignee =
    incident.assignedTo != null && String(incident.assignedTo) === req.user.id;

  if (!transitionAllowed(incident.status, nextStatus, req.user.role, isOwner, isAssignee, notes)) {
    if (incident.status === 'IN_PROGRESS' && nextStatus === 'RESOLVED' && !notes) {
      fail(400, 'Resolution notes are required when resolving an incident');
    }
    if (incident.status === 'RESOLVED' && nextStatus === 'IN_PROGRESS' && !notes) {
      fail(400, 'Please provide a reason when reopening an incident');
    }
    fail(409, `Cannot change status from ${incident.status} to ${nextStatus}`);
  }

  const updates = { status: nextStatus };
  let action = `Status changed to ${nextStatus}`;

  if (nextStatus === 'RESOLVED') {
    updates.resolutionNotes = notes;
    updates.resolvedAt = new Date();
    action = 'Incident resolved';
  } else if (nextStatus === 'CLOSED') {
    updates.closedAt = new Date();
    action = 'Incident confirmed and closed';
  } else if (incident.status === 'RESOLVED' && nextStatus === 'IN_PROGRESS') {
    updates.resolvedAt = null;
    updates.reopenedCount = (incident.reopenedCount || 0) + 1;
    action = `Incident reopened: ${notes.slice(0, 220)}`;
  } else if (nextStatus === 'IN_PROGRESS') {
    action = 'Investigation started';
  }

  const pushFields =
    incident.status === 'RESOLVED' && nextStatus === 'IN_PROGRESS'
      ? { comments: { author: req.user.id, message: `[Reopened] ${notes}` } }
      : {};

  const updated = await applyConcurrentUpdate(req, incident, updates, action, pushFields);
  res.json(serializeIncident(updated, req.user));
}

export async function addComment(req, res) {
  const incident = await findScopedIncident(req);

  if (incident.status === 'CLOSED') {
    fail(409, 'Comments cannot be added to a closed incident');
  }

  const { message } = req.body || {};
  if (!isNonEmptyString(message, 1, 2000)) {
    fail(400, 'Comment is required (max 2000 characters)');
  }

  const updated = await applyConcurrentUpdate(
    req,
    incident,
    {},
    'Comment added',
    {
      comments: {
        author: req.user.id,
        message: message.trim(),
        createdAt: new Date(),
      },
    }
  );

  res.status(201).json(serializeIncident(updated, req.user));
}

export async function stats(req, res) {
  const match = getAggregationMatch(req.user);
  const now = new Date();

  const [statusCounts, priorityCounts, categoryCounts, criticalActive, unassigned, activeDocs, resolvedDocs] =
    await Promise.all([
      Incident.aggregate([
        { $match: match },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $match: match },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $match: match },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Incident.countDocuments({
        ...match,
        priority: 'Critical',
        status: { $nin: ['RESOLVED', 'CLOSED'] },
      }),
      Incident.countDocuments({
        ...match,
        assignedTo: null,
        status: 'OPEN',
      }),
      Incident.find({
        ...match,
        status: { $nin: ['RESOLVED', 'CLOSED'] },
      })
        .select('priority dueAt createdAt status')
        .lean(),
      Incident.find({
        ...match,
        resolvedAt: { $ne: null },
      })
        .select('createdAt resolvedAt')
        .lean(),
    ]);

  const overdue = activeDocs.filter((doc) => evaluateSla(doc, now).isBreached).length;

  let avgResolutionHours = null;
  if (resolvedDocs.length > 0) {
    const totalHours = resolvedDocs.reduce((sum, doc) => {
      const diffMs = new Date(doc.resolvedAt).getTime() - new Date(doc.createdAt).getTime();
      return sum + Math.max(0, diffMs / 3600000);
    }, 0);
    avgResolutionHours = Math.round((totalHours / resolvedDocs.length) * 10) / 10;
  }

  const total = statusCounts.reduce((acc, row) => acc + row.count, 0);

  // Order priority counts consistently for display.
  priorityCounts.sort((a, b) => (PRIORITY_RANK[a._id] || 99) - (PRIORITY_RANK[b._id] || 99));

  res.json({
    total,
    critical: criticalActive,
    unassigned,
    overdue,
    avgResolutionHours,
    status: statusCounts,
    priority: priorityCounts,
    category: categoryCounts,
  });
}
