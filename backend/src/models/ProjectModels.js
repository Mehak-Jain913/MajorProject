import mongoose from 'mongoose';
import { createSchemaOptions } from './schemaOptions.js';

const projectSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    code: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    client: { type: String, default: 'Client N/A' },
    location: { type: String, default: '' },
    type: { type: String, default: 'Residential' },
    manager: { type: String, default: '' },
    supervisorIds: { type: [String], default: [] },
    startDate: { type: String, default: '' },
    targetDate: { type: String, default: '' },
    durationDays: { type: Number, default: 0, min: 0 },
    budget: { type: Number, default: 0, min: 0 },
    spent: { type: Number, default: 0, min: 0 },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    healthScore: { type: Number, default: 95 },
    status: { type: String, default: 'Planning' },
    description: { type: String, default: '' },
  },
  createSchemaOptions()
);

const blockSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    type: { type: String, default: 'Main Structure' },
  },
  createSchemaOptions()
);

const levelSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    blockId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    order: { type: Number, default: 1 },
    usage: { type: String, default: '' },
  },
  createSchemaOptions()
);

const phaseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    plannedProgress: { type: Number, default: 0 },
    actualProgress: { type: Number, default: 0 },
    variance: { type: Number, default: 0 },
    status: { type: String, default: 'Scheduled' },
  },
  createSchemaOptions()
);

const milestoneSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    status: { type: String, default: 'Upcoming' },
    date: { type: String, default: '' },
    targetDate: { type: String, default: '' },
    description: { type: String, default: '' },
  },
  createSchemaOptions()
);

const taskSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    blockId: { type: String, default: '' },
    levelId: { type: String, default: '' },
    phaseId: { type: String, default: '' },
    name: { type: String, required: true },
    status: { type: String, default: 'Not Started' },
    priority: { type: String, default: 'Medium' },
    progress: { type: Number, default: 0 },
  },
  createSchemaOptions()
);

const projectActivitySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    timestamp: { type: String, default: '' },
    actor: { type: String, default: 'System' },
    action: { type: String, required: true },
    type: { type: String, default: 'info' },
  },
  createSchemaOptions()
);

export const Project = mongoose.model('Project', projectSchema);
export const Block = mongoose.model('Block', blockSchema);
export const Level = mongoose.model('Level', levelSchema);
export const Phase = mongoose.model('Phase', phaseSchema);
export const Milestone = mongoose.model('Milestone', milestoneSchema);
export const Task = mongoose.model('Task', taskSchema);
export const ProjectActivity = mongoose.model('ProjectActivity', projectActivitySchema);
