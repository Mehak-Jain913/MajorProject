import mongoose from 'mongoose';
import { createSchemaOptions } from './schemaOptions.js';

const supervisorSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    employeeCode: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    phone: { type: String, default: '', trim: true },
    specialization: { type: String, default: 'Civil & Structural' },
    assignedProjectIds: { type: [String], default: [] },
    assignedSiteIds: { type: [String], default: [] },
    responsibilities: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
    joiningDate: { type: String, default: '' },
  },
  createSchemaOptions()
);

export const Supervisor = mongoose.model('Supervisor', supervisorSchema);
