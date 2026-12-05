import mongoose from 'mongoose';
import { createSchemaOptions } from './schemaOptions.js';

const workerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    employeeCode: { type: String, required: true, index: true },
    name: { type: String, required: true },
    trade: { type: String, default: 'Mason' },
    projectId: { type: String, default: '', index: true },
    siteId: { type: String, default: '', index: true },
    siteName: { type: String, default: '' },
    dailyRate: { type: Number, default: 850, min: 1 },
    overtimeRate: { type: Number, default: 140, min: 0 },
    status: { type: String, default: 'Active' },
  },
  createSchemaOptions()
);

const contractorSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    status: { type: String, default: 'Active' },
  },
  createSchemaOptions()
);

const attendanceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    workerId: { type: String, required: true, index: true },
    workerName: { type: String, default: '' },
    trade: { type: String, default: '' },
    projectId: { type: String, default: '', index: true },
    projectName: { type: String, default: '' },
    siteId: { type: String, default: '' },
    date: { type: String, required: true, index: true },
    status: { type: String, default: 'Present' },
    workingHours: { type: Number, default: 8, min: 0, max: 24 },
    overtime: { type: Number, default: 0, min: 0 },
    payableDays: { type: Number, default: 1, min: 0, max: 1 },
  },
  createSchemaOptions()
);

const allocationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    blockId: { type: String, default: '' },
    levelId: { type: String, default: '' },
    shift: { type: String, default: 'Morning' },
    trade: { type: String, required: true },
  },
  createSchemaOptions()
);

const productivitySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, default: '', index: true },
  },
  createSchemaOptions()
);

const labourMetaSchema = new mongoose.Schema(
  {
    managerId: { type: String, required: true, index: true },
    key: { type: String, required: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  createSchemaOptions()
);

labourMetaSchema.index({ managerId: 1, key: 1 }, { unique: true });

export const Worker = mongoose.model('Worker', workerSchema);
export const Contractor = mongoose.model('Contractor', contractorSchema);
export const Attendance = mongoose.model('Attendance', attendanceSchema);
export const Allocation = mongoose.model('Allocation', allocationSchema);
export const Productivity = mongoose.model('Productivity', productivitySchema);
export const LabourMeta = mongoose.model('LabourMeta', labourMetaSchema);
