import 'dotenv/config';
import mongoose from 'mongoose';
import { connect } from '../src/config/db.js';
import Counter from '../src/models/Counter.js';
import Incident from '../src/models/Incident.js';
import User from '../src/models/User.js';
import { nextIncidentKey } from '../src/services/incidentKey.js';
import { calculateDueAt } from '../src/services/sla.js';

const samples = [
  ['Company website unavailable', 'Website', 'Critical', 'IN_PROGRESS'],
  ['Employee unable to log in', 'Authentication', 'High', 'ASSIGNED'],
  ['Payment API returning 500', 'API', 'Critical', 'IN_PROGRESS'],
  ['Database connection timeout', 'Database', 'Critical', 'RESOLVED'],
  ['Office Wi-Fi disconnected', 'Network', 'High', 'OPEN'],
  ['Employee dashboard loading slowly', 'Software', 'Medium', 'ASSIGNED'],
  ['Printer not responding', 'Hardware', 'Low', 'CLOSED'],
  ['Password reset not working', 'Authentication', 'High', 'RESOLVED'],
  ['Incorrect dashboard statistics', 'Software', 'Medium', 'IN_PROGRESS'],
  ['Profile image not loading', 'Website', 'Low', 'CLOSED'],
  ['Internal API authentication failure', 'API', 'High', 'ASSIGNED'],
  ['Database storage limit warning', 'Database', 'High', 'IN_PROGRESS'],
  ['Employee laptop overheating', 'Hardware', 'Medium', 'OPEN'],
  ['VPN connection failure', 'Network', 'High', 'RESOLVED'],
  ['Attendance portal unavailable', 'Website', 'Critical', 'ASSIGNED'],
  ['Email notification failure', 'Software', 'Medium', 'OPEN'],
  ['Report download not working', 'Software', 'Medium', 'CLOSED'],
  ['Network packet loss', 'Network', 'High', 'IN_PROGRESS'],
  ['Duplicate database records', 'Database', 'Medium', 'RESOLVED'],
  ['Broken navigation links', 'Website', 'Low', 'CLOSED'],
  ['Expired authentication session', 'Authentication', 'Medium', 'ASSIGNED'],
  ['Server response time increased', 'API', 'High', 'IN_PROGRESS'],
  ['Keyboard malfunction', 'Hardware', 'Low', 'OPEN'],
  ['File upload service failure', 'API', 'Critical', 'ASSIGNED'],
  ['Incorrect application permissions', 'Software', 'High', 'RESOLVED'],
];

async function syncCounterToExistingKeys() {
  const withKeys = await Incident.find({ incidentKey: /^INC-\d+$/ })
    .select('incidentKey')
    .lean();

  let maxSeq = 1000;
  for (const doc of withKeys) {
    const num = Number.parseInt(doc.incidentKey.slice(4), 10);
    if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
  }

  const counter = await Counter.findById('incident');
  if (!counter || counter.seq < maxSeq) {
    await Counter.findByIdAndUpdate(
      'incident',
      { $set: { seq: maxSeq } },
      { upsert: true }
    );
  }
}

async function seedIncidents() {
  try {
    await connect();

    const [employee, engineer, admin] = await Promise.all([
      User.findOne({ email: 'employee@example.test', role: 'employee' }),
      User.findOne({ email: 'engineer@example.test', role: 'engineer' }),
      User.findOne({ email: 'admin@example.test', role: 'admin' }),
    ]);

    if (!employee || !engineer || !admin) {
      throw new Error('Demo users not found. Run "npm run seed" first.');
    }

    await syncCounterToExistingKeys();

    let inserted = 0;
    let backfilled = 0;

    for (let index = 0; index < samples.length; index++) {
      const [title, category, priority, status] = samples[index];
      const description = `[DEMO] ${title}. Reported by an employee for investigation by the IT support team.`;

      const existing = await Incident.findOne({
        title,
        description,
        reportedBy: employee._id,
      });

      if (existing) {
        const patch = {};
        if (!existing.incidentKey) patch.incidentKey = await nextIncidentKey();
        if (!existing.dueAt) patch.dueAt = calculateDueAt(existing.priority, existing.createdAt);
        if (Object.keys(patch).length > 0) {
          await Incident.updateOne({ _id: existing._id }, { $set: patch });
          backfilled++;
        }
        continue;
      }

      // Spread creation timestamps so active Critical/High items illustrate both on-track and breached SLAs.
      const daysAgo = samples.length - index;
      const createdAt = new Date(Date.now() - daysAgo * 86400000);
      const eventTime = (hours) => new Date(createdAt.getTime() + hours * 3600000);
      const dueAt = calculateDueAt(priority, createdAt);
      const incidentKey = await nextIncidentKey();

      const activity = [
        {
          actor: employee._id,
          action: 'Incident reported',
          createdAt,
        },
      ];

      const comments = [];
      const assigned = status !== 'OPEN';
      const started = ['IN_PROGRESS', 'RESOLVED', 'CLOSED'].includes(status);
      const resolved = ['RESOLVED', 'CLOSED'].includes(status);

      if (assigned) {
        activity.push({
          actor: admin._id,
          action: `Assigned to ${engineer.name}`,
          createdAt: eventTime(1),
        });
      }

      if (started) {
        activity.push({
          actor: engineer._id,
          action: 'Investigation started',
          createdAt: eventTime(2),
        });

        comments.push({
          author: engineer._id,
          message: 'Investigation started. Reviewing logs and checking the affected service.',
          createdAt: eventTime(3),
        });

        activity.push({
          actor: engineer._id,
          action: 'Comment added',
          createdAt: eventTime(3),
        });
      }

      if (resolved) {
        activity.push({
          actor: engineer._id,
          action: 'Incident resolved',
          createdAt: eventTime(5),
        });
      }

      if (status === 'CLOSED') {
        activity.push({
          actor: employee._id,
          action: 'Incident confirmed and closed',
          createdAt: eventTime(6),
        });
      }

      await Incident.create({
        incidentKey,
        title,
        description,
        category,
        priority,
        status,
        reportedBy: employee._id,
        assignedTo: assigned ? engineer._id : null,
        dueAt,
        resolutionNotes: resolved
          ? 'Demo resolution: root cause identified, fix applied, and service functionality verified.'
          : '',
        resolvedAt: resolved ? eventTime(5) : null,
        closedAt: status === 'CLOSED' ? eventTime(6) : null,
        comments,
        activity,
        createdAt,
        updatedAt: activity[activity.length - 1].createdAt,
      });

      inserted++;
      console.log(`Created ${incidentKey}: ${title}`);
    }

    console.log(
      `Seeding complete: ${inserted} inserted, ${backfilled} backfilled with keys/SLA dates.`
    );
  } catch (error) {
    console.error('Incident seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedIncidents();
