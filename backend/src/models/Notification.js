import mongoose from 'mongoose';
import { createSchemaOptions } from './schemaOptions.js';

const notificationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    time: { type: String, default: 'Just now' },
    read: { type: Boolean, default: false, index: true },
    type: { type: String, default: 'info' },
    category: { type: String, default: 'system' },
    link: { type: String, default: '' },
    eventKey: { type: String, default: '', index: true },
  },
  createSchemaOptions()
);

notificationSchema.index({ managerId: 1, read: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
