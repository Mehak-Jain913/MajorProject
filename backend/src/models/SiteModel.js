import mongoose from 'mongoose';
import { createSchemaOptions } from './schemaOptions.js';

const siteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    code: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    projectId: { type: String, default: '', index: true },
    projectName: { type: String, default: '' },
    location: { type: String, required: true, trim: true },
    siteType: { type: String, default: 'Construction Site' },
    supervisorId: { type: String, default: '', index: true },
    supervisorName: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Planning', 'Active', 'On Hold', 'Completed'],
      default: 'Active',
    },
    areaSqFt: { type: Number, default: 0, min: 0 },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    startDate: { type: String, default: '' },
    targetDate: { type: String, default: '' },
    durationDays: { type: Number, default: 0, min: 0 },
    description: { type: String, default: '' },
  },
  createSchemaOptions()
);

export const Site = mongoose.model('Site', siteSchema);
