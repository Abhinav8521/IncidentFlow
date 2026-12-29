import mongoose from 'mongoose';
import { STATUSES, PRIORITIES, CATEGORIES } from '../services/workflow.js';

const userRef = {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User',
};

const commentSchema = new mongoose.Schema({
  author: { ...userRef, required: true },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  createdAt: { type: Date, default: Date.now },
});

const activitySchema = new mongoose.Schema({
  actor: { ...userRef, required: true },
  action: { type: String, required: true, trim: true, maxlength: 300 },
  createdAt: { type: Date, default: Date.now },
});

const incidentSchema = new mongoose.Schema(
  {
    incidentKey: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 4000,
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: true,
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      required: true,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'OPEN',
    },
    reportedBy: {
      ...userRef,
      required: true,
    },
    assignedTo: {
      ...userRef,
      default: null,
    },
    dueAt: {
      type: Date,
      default: null,
    },
    resolutionNotes: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    reopenedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    comments: [commentSchema],
    activity: [activitySchema],
  },
  { timestamps: true }
);

incidentSchema.index({ reportedBy: 1, createdAt: -1 });
incidentSchema.index({ assignedTo: 1, status: 1, createdAt: -1 });
incidentSchema.index({ status: 1, priority: 1, createdAt: -1 });
incidentSchema.index({ dueAt: 1, status: 1 });

export default mongoose.model('Incident', incidentSchema);
