import {
  DailyReport,
  WorkProgress,
  SiteIssue,
  SafetyIncident,
  SiteActivity,
  SiteEvidence,
  TomorrowPlan,
  SiteAlert,
} from '../models/SiteOperationsModels.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSiteOperationsBootstrap = asyncHandler(async (_req, res) => {
  const [
    dailyReports,
    workProgress,
    siteIssues,
    safetyIncidents,
    siteActivities,
    siteEvidence,
    tomorrowPlans,
    siteAlerts,
  ] = await Promise.all([
    DailyReport.find().sort({ date: -1 }),
    WorkProgress.find().sort({ date: -1 }),
    SiteIssue.find().sort({ createdAt: -1 }),
    SafetyIncident.find().sort({ createdAt: -1 }),
    SiteActivity.find().sort({ createdAt: -1 }),
    SiteEvidence.find().sort({ createdAt: -1 }),
    TomorrowPlan.find().sort({ createdAt: -1 }),
    SiteAlert.find(),
  ]);

  res.json({
    success: true,
    data: {
      dailyReports,
      workProgress,
      siteIssues,
      safetyIncidents,
      siteActivities,
      siteEvidence,
      tomorrowPlans,
      siteAlerts,
    },
  });
});

export const createDailyReport = asyncHandler(async (req, res) => {
  const reportData = req.body || {};
  const dateStr = reportData.date || new Date().toISOString().split('T')[0];
  const reportNum = reportData.reportNumber || `DSR-${dateStr.replace(/-/g, '')}`;
  const openIssues = await SiteIssue.countDocuments({ status: { $nin: ['Closed', 'Resolved'] } });

  const report = await DailyReport.create({
    id: reportData.id || `DSR-${Date.now()}`,
    reportNumber: reportNum,
    projectId: reportData.projectId || 'PRJ-001',
    projectName: reportData.projectName || 'Sunrise Heights',
    date: dateStr,
    supervisorId: reportData.supervisorId || 'David Miller',
    supervisorName: reportData.supervisorName || 'David Miller',
    weather: reportData.weather || 'Partly Cloudy',
    siteStatus: reportData.siteStatus || 'Operational',
    workforcePresent: parseInt(reportData.workforcePresent, 10) || 103,
    workforceRequired: parseInt(reportData.workforceRequired, 10) || 118,
    majorActivities: reportData.majorActivities || 'Daily construction activities execution.',
    completedWork: reportData.completedWork || '',
    materialConsumption: reportData.materialConsumption || [],
    equipmentUsed: reportData.equipmentUsed || '',
    openIssues,
    safetySummary: reportData.safetySummary || 'Daily TBT conducted; zero major accidents.',
    overallProgress: parseInt(reportData.overallProgress, 10) || 68,
    remarks: reportData.remarks || '',
    tomorrowPlan: reportData.tomorrowPlan || '',
    status: 'Submitted',
  });

  const activity = await SiteActivity.create({
    id: `ACT-${Date.now()}`,
    projectId: report.projectId,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
    type: 'Task Completed',
    title: `Daily Site Report ${reportNum} Submitted`,
    description: `Report filed by ${report.supervisorName} for ${dateStr}.`,
    actor: report.supervisorName,
  });

  res.status(201).json({ success: true, data: { report, activity } });
});

export const updateDailyReport = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const report = await DailyReport.findOneAndUpdate(
    { $or: [{ id }, { reportNumber: id }] },
    { $set: req.body || {} },
    { new: true }
  );

  if (!report) {
    return res.status(404).json({ success: false, error: 'Daily report not found.' });
  }

  res.json({ success: true, data: { report } });
});

export const upsertWorkProgress = asyncHandler(async (req, res) => {
  const progressData = req.body || {};
  const planned = parseFloat(progressData.plannedQuantity) || 0;
  const completed = parseFloat(progressData.completedQuantity) || 0;
  const pct = planned > 0 ? Math.min(100, Math.round((completed / planned) * 100)) : 0;
  const status = pct === 100 ? 'Completed' : progressData.status || 'In Progress';
  const date = progressData.date || new Date().toISOString().split('T')[0];

  let progress = await WorkProgress.findOne({ taskId: progressData.taskId, date });
  if (progress) {
    progress.completedQuantity = completed;
    progress.progressPercentage = pct;
    progress.status = status;
    progress.remarks = progressData.remarks || progress.remarks;
    await progress.save();
  } else {
    progress = await WorkProgress.create({
      id: progressData.id || `WPR-${Date.now()}`,
      projectId: progressData.projectId || 'PRJ-001',
      projectName: progressData.projectName || 'Sunrise Heights',
      blockId: progressData.blockId || '',
      blockName: progressData.blockName || 'Block A',
      levelId: progressData.levelId || '',
      levelName: progressData.levelName || 'Level 1',
      taskId: progressData.taskId || `TSK-${Date.now()}`,
      taskName: progressData.taskName || 'Site Task',
      date,
      plannedQuantity: planned,
      completedQuantity: completed,
      unit: progressData.unit || 'sq.ft.',
      progressPercentage: pct,
      status,
      supervisorId: progressData.supervisorId || 'David Miller',
      remarks: progressData.remarks || '',
    });
  }

  res.status(201).json({ success: true, data: { progress } });
});

export const createSiteIssue = asyncHandler(async (req, res) => {
  const issueData = req.body || {};
  if (!issueData.title || !issueData.description) {
    return res.status(400).json({ success: false, error: 'Title and description are required.' });
  }

  const count = await SiteIssue.countDocuments();
  const nextNum = 100 + count + 1;
  const issue = await SiteIssue.create({
    id: issueData.id || `ISS-${nextNum}`,
    issueCode: issueData.issueCode || `ISS-2026-${nextNum}`,
    projectId: issueData.projectId || 'PRJ-001',
    projectName: issueData.projectName || 'Sunrise Heights',
    blockId: issueData.blockId || '',
    blockName: issueData.blockName || 'Block A',
    levelId: issueData.levelId || '',
    levelName: issueData.levelName || '',
    taskId: issueData.taskId || '',
    taskName: issueData.taskName || '',
    type: issueData.type || 'Other',
    title: issueData.title,
    description: issueData.description,
    priority: issueData.priority || 'Medium',
    status: 'Open',
    reportedBy: issueData.reportedBy || 'Site Supervisor',
    assignedTo: issueData.assignedTo || 'Unassigned',
    reportedDate: new Date().toISOString().split('T')[0],
    dueDate: issueData.dueDate || new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    resolvedDate: '',
    impact: issueData.impact || 'Schedule',
    resolution: '',
    remarks: issueData.remarks || '',
  });

  const activity = await SiteActivity.create({
    id: `ACT-${Date.now()}`,
    projectId: issue.projectId,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
    type: 'Issue Reported',
    title: `New Site Issue Logged: ${issue.title}`,
    description: `[${issue.type}] Priority: ${issue.priority}. ${issue.description}`,
    actor: issue.reportedBy,
  });

  res.status(201).json({ success: true, data: { issue, activity } });
});

export const updateSiteIssue = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const issue = await SiteIssue.findOneAndUpdate(
    { $or: [{ id }, { issueCode: id }] },
    { $set: req.body || {} },
    { new: true }
  );

  if (!issue) {
    return res.status(404).json({ success: false, error: 'Site issue not found.' });
  }

  res.json({ success: true, data: { issue } });
});

export const createSafetyIncident = asyncHandler(async (req, res) => {
  const incidentData = req.body || {};
  if (!incidentData.type || !incidentData.description) {
    return res.status(400).json({ success: false, error: 'Type and description are required.' });
  }

  const count = await SafetyIncident.countDocuments();
  const nextNum = 100 + count + 1;
  const incident = await SafetyIncident.create({
    id: incidentData.id || `SAF-${nextNum}`,
    incidentCode: incidentData.incidentCode || `SAF-2026-${nextNum}`,
    projectId: incidentData.projectId || 'PRJ-001',
    projectName: incidentData.projectName || 'Sunrise Heights',
    blockId: incidentData.blockId || '',
    blockName: incidentData.blockName || 'Block A',
    levelId: incidentData.levelId || '',
    levelName: incidentData.levelName || '',
    date: incidentData.date || new Date().toISOString().split('T')[0],
    time: incidentData.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    type: incidentData.type || 'Unsafe Condition',
    severity: incidentData.severity || 'Medium',
    description: incidentData.description,
    reportedBy: incidentData.reportedBy || 'Safety Inspector',
    affectedWorkers: incidentData.affectedWorkers || 'None',
    immediateAction: incidentData.immediateAction || '',
    correctiveAction: incidentData.correctiveAction || '',
    status: 'Open',
    closedDate: '',
  });

  const activity = await SiteActivity.create({
    id: `ACT-${Date.now()}`,
    projectId: incident.projectId,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
    type: 'Inspection',
    title: `Safety Incident Logged: ${incident.type}`,
    description: `Severity: ${incident.severity}. ${incident.description}`,
    actor: incident.reportedBy,
  });

  res.status(201).json({ success: true, data: { incident, activity } });
});

export const updateSafetyIncident = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const incident = await SafetyIncident.findOneAndUpdate(
    { $or: [{ id }, { incidentCode: id }] },
    { $set: req.body || {} },
    { new: true }
  );

  if (!incident) {
    return res.status(404).json({ success: false, error: 'Safety incident not found.' });
  }

  res.json({ success: true, data: { incident } });
});

export const createSiteActivity = asyncHandler(async (req, res) => {
  const activityData = req.body || {};
  const activity = await SiteActivity.create({
    id: activityData.id || `ACT-${Date.now()}`,
    projectId: activityData.projectId || 'PRJ-001',
    timestamp: activityData.timestamp || new Date().toISOString().replace('T', ' ').slice(0, 16),
    type: activityData.type || 'Other',
    title: activityData.title || 'Site Event',
    description: activityData.description || '',
    actor: activityData.actor || 'Site Supervisor',
    relatedEntityType: activityData.relatedEntityType || '',
    relatedEntityId: activityData.relatedEntityId || '',
  });

  res.status(201).json({ success: true, data: { activity } });
});

export const addSiteEvidence = asyncHandler(async (req, res) => {
  const evidenceData = req.body || {};
  const evidence = await SiteEvidence.create({
    id: evidenceData.id || `EVI-${Date.now()}`,
    projectId: evidenceData.projectId || 'PRJ-001',
    projectName: evidenceData.projectName || 'Sunrise Heights',
    blockId: evidenceData.blockId || '',
    blockName: evidenceData.blockName || 'Block A',
    levelId: evidenceData.levelId || '',
    levelName: evidenceData.levelName || 'Level 1',
    taskId: evidenceData.taskId || '',
    taskName: evidenceData.taskName || '',
    type: evidenceData.type || 'Progress',
    title: evidenceData.title || 'Site Progress Photo',
    description: evidenceData.description || '',
    imageUrl:
      evidenceData.imageUrl ||
      'https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?auto=format&fit=crop&w=800&q=80',
    capturedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    capturedBy: evidenceData.capturedBy || 'Site Inspector',
    tags: evidenceData.tags || ['Progress', 'Site Photo'],
  });

  res.status(201).json({ success: true, data: { evidence } });
});

export const createTomorrowPlan = asyncHandler(async (req, res) => {
  const planData = req.body || {};
  const plan = await TomorrowPlan.create({
    id: planData.id || `TMP-${Date.now()}`,
    projectId: planData.projectId || 'PRJ-001',
    projectName: planData.projectName || 'Sunrise Heights',
    blockId: planData.blockId || '',
    blockName: planData.blockName || 'Block A',
    levelId: planData.levelId || '',
    levelName: planData.levelName || '',
    taskId: planData.taskId || '',
    taskName: planData.taskName || 'Planned Task',
    date: planData.date || new Date(Date.now() + 86400000).toISOString().split('T')[0],
    requiredWorkforce: parseInt(planData.requiredWorkforce, 10) || 25,
    availableWorkforce: parseInt(planData.availableWorkforce, 10) || 25,
    labourReadiness: planData.labourReadiness || '100%',
    requiredMaterial: planData.requiredMaterial || 'Cement 200 bags',
    expectedMaterial: planData.expectedMaterial || 'In Stock',
    materialReadiness: planData.materialReadiness || '100%',
    openDependency: planData.openDependency || 'None',
    overallReadiness: planData.overallReadiness || 'Ready',
    supervisor: planData.supervisor || 'David Miller',
  });

  res.status(201).json({ success: true, data: { plan } });
});
