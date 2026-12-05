import mongoose from 'mongoose';
import { createSchemaOptions } from './schemaOptions.js';

const dailyReportSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    reportNumber: { type: String, required: true, index: true },
    projectId: { type: String, default: '', index: true },
    status: { type: String, default: 'Submitted' },
  },
  createSchemaOptions()
);

const workProgressSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, default: '', index: true },
    taskId: { type: String, default: '', index: true },
    date: { type: String, default: '' },
    status: { type: String, default: 'In Progress' },
  },
  createSchemaOptions()
);

const siteIssueSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    issueCode: { type: String, required: true, index: true },
    projectId: { type: String, default: '', index: true },
    status: { type: String, default: 'Open' },
  },
  createSchemaOptions()
);

const safetyIncidentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    incidentCode: { type: String, required: true, index: true },
    projectId: { type: String, default: '', index: true },
    status: { type: String, default: 'Open' },
  },
  createSchemaOptions()
);

const siteActivitySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, default: '', index: true },
  },
  createSchemaOptions()
);

const siteEvidenceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, default: '', index: true },
  },
  createSchemaOptions()
);

const tomorrowPlanSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, default: '', index: true },
  },
  createSchemaOptions()
);

const siteAlertSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    severity: { type: String, default: 'warning' },
  },
  createSchemaOptions()
);

export const DailyReport = mongoose.model('DailyReport', dailyReportSchema);
export const WorkProgress = mongoose.model('WorkProgress', workProgressSchema);
export const SiteIssue = mongoose.model('SiteIssue', siteIssueSchema);
export const SafetyIncident = mongoose.model('SafetyIncident', safetyIncidentSchema);
export const SiteActivity = mongoose.model('SiteActivity', siteActivitySchema);
export const SiteEvidence = mongoose.model('SiteEvidence', siteEvidenceSchema);
export const TomorrowPlan = mongoose.model('TomorrowPlan', tomorrowPlanSchema);
export const SiteAlert = mongoose.model('SiteAlert', siteAlertSchema);
