import mongoose from 'mongoose';
import { createSchemaOptions } from './schemaOptions.js';

const notificationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    time: { type: String, default: 'Just now' },
    read: { type: Boolean, default: false },
    type: { type: String, default: 'info' },
  },
  createSchemaOptions()
);

export const Notification = mongoose.model('Notification', notificationSchema);
