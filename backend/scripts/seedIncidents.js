
import 'dotenv/config';
import mongoose from 'mongoose';
import { connect } from '../src/config/db.js';
import User from '../src/models/User.js';
import Incident from '../src/models/Incident.js';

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
    ['Incorrect application permissions', 'Software', 'High', 'RESOLVED']
];

async function seedIncidents() {
    try {
        await connect();

        const employee = await User.findOne({
            email: 'employee@example.test',
            role: 'employee'
        });

        const engineer = await User.findOne({
            email: 'engineer@example.test',
            role: 'engineer'
        });

        const admin = await User.findOne({
            email: 'admin@example.test',
            role: 'admin'
        });

        if (!employee || !engineer || !admin) {
            throw new Error('Run npm run seed first.');
        }

        let inserted = 0;

        for (const [title, category, priority, status] of samples) {
            const description = `[DEMO] ${title}. Reported by an employee for investigation by the IT support team.`;

            const exists = await Incident.exists({
                title,
                description,
                reportedBy: employee._id
            });

            if (exists) continue;

            const createdAt = new Date(
                Date.now() - (samples.length - inserted) * 86400000
            );

            const eventTime = hours =>
                new Date(createdAt.getTime() + hours * 3600000);

            const activity = [
                {
                    actor: employee._id,
                    action: 'Incident reported',
                    createdAt
                }
            ];

            const comments = [];
            const assigned = status !== 'OPEN';

            const started = [
                'IN_PROGRESS', 'RESOLVED', 'CLOSED'
            ].includes(status);

            const resolved = [
                'RESOLVED', 'CLOSED'
            ].includes(status);

            if (assigned) {
                activity.push({
                    actor: admin._id,
                    action: 'Assigned to Demo engineer',
                    createdAt: eventTime(1)
                });
            }

            if (started) {
                activity.push({
                    actor: engineer._id,
                    action: 'Status changed to IN_PROGRESS',
                    createdAt: eventTime(2)
                });

                comments.push({
                    author: engineer._id,
                    message: 'Investigation started. Checking the affected service.',
                    createdAt: eventTime(3)
                });

                activity.push({
                    actor: engineer._id,
                    action: 'Comment added',
                    createdAt: eventTime(3)
                });
            }

            if (resolved) {
                activity.push({
                    actor: engineer._id,
                    action: 'Status changed to RESOLVED',
                    createdAt: eventTime(5)
                });
            }

            if (status === 'CLOSED') {
                activity.push({
                    actor: employee._id,
                    action: 'Status changed to CLOSED',
                    createdAt: eventTime(6)
                });
            }

            await Incident.create({
                title,
                description,
                category,
                priority,
                status,
                reportedBy: employee._id,
                assignedTo: assigned ? engineer._id : null,
                resolutionNotes: resolved
                    ? 'Demo resolution: issue investigated, corrected and service functionality verified.'
                    : '',
                resolvedAt: resolved ? eventTime(5) : undefined,
                closedAt: status === 'CLOSED'
                    ? eventTime(6)
                    : undefined,
                comments,
                activity,
                createdAt,
                updatedAt: activity[activity.length - 1].createdAt
            });

            inserted++;
            console.log(`Created: ${title}`);
        }

        console.log(`Successfully inserted ${inserted} demo incidents.`);

    } catch (error) {
        console.error('Seeding failed:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seedIncidents();
