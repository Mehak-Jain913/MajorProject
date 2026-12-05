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
import { Project } from '../models/ProjectModels.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueId } from '../utils/idGenerator.js';
import { createManagerNotification } from '../utils/notificationService.js';
import { parseFiniteNumber } from '../utils/validation.js';

const resolveOwnedProject = async (managerId, projectId) => {
  if (!projectId) return null;
  return Project.findOne({ id: projectId, managerId });
};

export const getSiteOperationsBootstrap = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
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
    DailyReport.find({ managerId }).sort({ date: -1 }),
    WorkProgress.find({ managerId }).sort({ date: -1 }),
    SiteIssue.find({ managerId }).sort({ createdAt: -1 }),
    SafetyIncident.find({ managerId }).sort({ createdAt: -1 }),
    SiteActivity.find({ managerId }).sort({ createdAt: -1 }),
    SiteEvidence.find({ managerId }).sort({ createdAt: -1 }),
    TomorrowPlan.find({ managerId }).sort({ createdAt: -1 }),
    SiteAlert.find({ managerId }),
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
  const managerId = req.user.id;
  const reportData = req.body || {};

  const projectObj = await resolveOwnedProject(managerId, reportData.projectId);
  if (reportData.projectId && !projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const wfPresent = reportData.workforcePresent !== undefined && reportData.workforcePresent !== '' ? parseFiniteNumber(reportData.workforcePresent) : 0;
  const wfReq = reportData.workforceRequired !== undefined && reportData.workforceRequired !== '' ? parseFiniteNumber(reportData.workforceRequired) : 0;
  const progVal = reportData.overallProgress !== undefined && reportData.overallProgress !== '' ? parseFiniteNumber(reportData.overallProgress) : 0;

  if (Number.isNaN(wfPresent) || wfPresent < 0 || Number.isNaN(wfReq) || wfReq < 0) {
    return res.status(400).json({ success: false, error: 'Workforce counts cannot be negative.' });
  }
  if (Number.isNaN(progVal) || progVal < 0 || progVal > 100) {
    return res.status(400).json({ success: false, error: 'Overall progress must be between 0 and 100%.' });
  }

  const dateStr = reportData.date || new Date().toISOString().split('T')[0];
  const reportNum = reportData.reportNumber || `DSR-${dateStr.replace(/-/g, '')}`;
  const openIssues = await SiteIssue.countDocuments({ managerId, status: { $nin: ['Closed', 'Resolved'] } });

  const report = await DailyReport.create({
    id: generateUniqueId('DSR'),
    managerId,
    reportNumber: reportNum,
    projectId: projectObj?.id || '',
    projectName: projectObj?.name || reportData.projectName || 'Site',
    date: dateStr,
    supervisorId: reportData.supervisorId || req.user.name,
    supervisorName: reportData.supervisorName || req.user.name,
    weather: reportData.weather || 'Partly Cloudy',
    siteStatus: reportData.siteStatus || 'Operational',
    workforcePresent: Math.round(wfPresent),
    workforceRequired: Math.round(wfReq),
    majorActivities: reportData.majorActivities || 'Daily construction activities execution.',
    completedWork: reportData.completedWork || '',
    materialConsumption: reportData.materialConsumption || [],
    equipmentUsed: reportData.equipmentUsed || '',
    openIssues,
    safetySummary: reportData.safetySummary || 'Daily TBT conducted.',
    overallProgress: progVal,
    remarks: reportData.remarks || '',
    tomorrowPlan: reportData.tomorrowPlan || '',
    status: 'Submitted',
  });

  const activity = await SiteActivity.create({
    id: generateUniqueId('ACT'),
    managerId,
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
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  const report = await DailyReport.findOneAndUpdate(
    { $or: [{ id }, { reportNumber: id }], managerId },
    { $set: updates },
    { new: true }
  );

  if (!report) {
    return res.status(404).json({ success: false, error: 'Daily report not found.' });
  }

  res.json({ success: true, data: { report } });
});

export const upsertWorkProgress = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const progressData = req.body || {};
  const projectObj = await resolveOwnedProject(managerId, progressData.projectId);
  if (progressData.projectId && !projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const planned = parseFiniteNumber(progressData.plannedQuantity);
  const completed = progressData.completedQuantity !== undefined && progressData.completedQuantity !== '' ? parseFiniteNumber(progressData.completedQuantity) : 0;
  if (Number.isNaN(planned) || planned <= 0) {
    return res.status(400).json({ success: false, error: 'Planned quantity must be greater than 0.' });
  }
  if (Number.isNaN(completed) || completed < 0) {
    return res.status(400).json({ success: false, error: 'Completed quantity cannot be negative.' });
  }
  const pct = Math.min(100, Math.round((completed / planned) * 100));
  const status = pct === 100 ? 'Completed' : progressData.status || 'In Progress';
  const date = progressData.date || new Date().toISOString().split('T')[0];

  let progress = progressData.taskId
    ? await WorkProgress.findOne({ managerId, taskId: progressData.taskId, date })
    : null;

  if (progress) {
    progress.completedQuantity = completed;
    progress.progressPercentage = pct;
    progress.status = status;
    progress.remarks = progressData.remarks || progress.remarks;
    await progress.save();
  } else {
    progress = await WorkProgress.create({
      id: generateUniqueId('WPR'),
      managerId,
      projectId: projectObj?.id || '',
      projectName: projectObj?.name || '',
      blockId: progressData.blockId || '',
      blockName: progressData.blockName || 'Block A',
      levelId: progressData.levelId || '',
      levelName: progressData.levelName || 'Level 1',
      taskId: progressData.taskId || generateUniqueId('TSK'),
      taskName: progressData.taskName || 'Site Task',
      date,
      plannedQuantity: planned,
      completedQuantity: completed,
      unit: progressData.unit || 'sq.ft.',
      progressPercentage: pct,
      status,
      supervisorId: progressData.supervisorId || req.user.name,
      remarks: progressData.remarks || '',
    });
  }

  res.status(201).json({ success: true, data: { progress } });
});

export const createSiteIssue = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const issueData = req.body || {};
  if (!issueData.title || !issueData.description) {
    return res.status(400).json({ success: false, error: 'Title and description are required.' });
  }

  const projectObj = await resolveOwnedProject(managerId, issueData.projectId);
  if (issueData.projectId && !projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const count = await SiteIssue.countDocuments({ managerId });
  const nextNum = 100 + count + 1;
  const issue = await SiteIssue.create({
    id: generateUniqueId('ISS'),
    managerId,
    issueCode: `ISS-${new Date().getFullYear()}-${nextNum}`,
    projectId: projectObj?.id || '',
    projectName: projectObj?.name || '',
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
    reportedBy: issueData.reportedBy || req.user.name,
    assignedTo: issueData.assignedTo || 'Unassigned',
    reportedDate: new Date().toISOString().split('T')[0],
    dueDate: issueData.dueDate || new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    resolvedDate: '',
    impact: issueData.impact || 'Schedule',
    resolution: '',
    remarks: issueData.remarks || '',
  });

  const activity = await SiteActivity.create({
    id: generateUniqueId('ACT'),
    managerId,
    projectId: issue.projectId,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
    type: 'Issue Reported',
    title: `New Site Issue Logged: ${issue.title}`,
    description: `[${issue.type}] Priority: ${issue.priority}. ${issue.description}`,
    actor: issue.reportedBy,
  });

  if (issue.priority === 'High' || issue.priority === 'Critical') {
    await createManagerNotification({
      managerId,
      title: `${issue.priority} Priority Site Issue`,
      message: `${issue.title}${projectObj ? ` at ${projectObj.name}` : ''}.`,
      type: 'warning',
      category: 'site',
      link: '/site/issues',
    });
  }

  res.status(201).json({ success: true, data: { issue, activity } });
});

export const updateSiteIssue = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  const issue = await SiteIssue.findOneAndUpdate(
    { $or: [{ id }, { issueCode: id }], managerId },
    { $set: updates },
    { new: true }
  );

  if (!issue) {
    return res.status(404).json({ success: false, error: 'Site issue not found.' });
  }

  res.json({ success: true, data: { issue } });
});

export const createSafetyIncident = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const incidentData = req.body || {};
  if (!incidentData.type || !incidentData.description) {
    return res.status(400).json({ success: false, error: 'Type and description are required.' });
  }

  const projectObj = await resolveOwnedProject(managerId, incidentData.projectId);
  if (incidentData.projectId && !projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const count = await SafetyIncident.countDocuments({ managerId });
  const nextNum = 100 + count + 1;
  const incident = await SafetyIncident.create({
    id: generateUniqueId('SAF'),
    managerId,
    incidentCode: `SAF-${new Date().getFullYear()}-${nextNum}`,
    projectId: projectObj?.id || '',
    projectName: projectObj?.name || '',
    blockId: incidentData.blockId || '',
    blockName: incidentData.blockName || 'Block A',
    levelId: incidentData.levelId || '',
    levelName: incidentData.levelName || '',
    date: incidentData.date || new Date().toISOString().split('T')[0],
    time: incidentData.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    type: incidentData.type || 'Unsafe Condition',
    severity: incidentData.severity || 'Medium',
    description: incidentData.description,
    reportedBy: incidentData.reportedBy || req.user.name,
    affectedWorkers: incidentData.affectedWorkers || 'None',
    immediateAction: incidentData.immediateAction || '',
    correctiveAction: incidentData.correctiveAction || '',
    status: 'Open',
    closedDate: '',
  });

  const activity = await SiteActivity.create({
    id: generateUniqueId('ACT'),
    managerId,
    projectId: incident.projectId,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 16),
    type: 'Inspection',
    title: `Safety Incident Logged: ${incident.type}`,
    description: `Severity: ${incident.severity}. ${incident.description}`,
    actor: incident.reportedBy,
  });

  await createManagerNotification({
    managerId,
    title: `Safety Incident: ${incident.type}`,
    message: `Severity ${incident.severity}: ${incident.description.slice(0, 100)}`,
    type: 'warning',
    category: 'safety',
    link: '/site/safety',
  });

  res.status(201).json({ success: true, data: { incident, activity } });
});

export const updateSafetyIncident = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  const incident = await SafetyIncident.findOneAndUpdate(
    { $or: [{ id }, { incidentCode: id }], managerId },
    { $set: updates },
    { new: true }
  );

  if (!incident) {
    return res.status(404).json({ success: false, error: 'Safety incident not found.' });
  }

  res.json({ success: true, data: { incident } });
});

export const createSiteActivity = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const activityData = req.body || {};
  const projectObj = await resolveOwnedProject(managerId, activityData.projectId);
  if (activityData.projectId && !projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const activity = await SiteActivity.create({
    id: generateUniqueId('ACT'),
    managerId,
    projectId: projectObj?.id || '',
    timestamp: activityData.timestamp || new Date().toISOString().replace('T', ' ').slice(0, 16),
    type: activityData.type || 'Other',
    title: activityData.title || 'Site Event',
    description: activityData.description || '',
    actor: activityData.actor || req.user.name,
    relatedEntityType: activityData.relatedEntityType || '',
    relatedEntityId: activityData.relatedEntityId || '',
  });

  res.status(201).json({ success: true, data: { activity } });
});

export const addSiteEvidence = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const evidenceData = req.body || {};
  const projectObj = await resolveOwnedProject(managerId, evidenceData.projectId);
  if (evidenceData.projectId && !projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const evidence = await SiteEvidence.create({
    id: generateUniqueId('EVI'),
    managerId,
    projectId: projectObj?.id || '',
    projectName: projectObj?.name || '',
    blockId: evidenceData.blockId || '',
    blockName: evidenceData.blockName || 'Block A',
    levelId: evidenceData.levelId || '',
    levelName: evidenceData.levelName || 'Level 1',
    taskId: evidenceData.taskId || '',
    taskName: evidenceData.taskName || '',
    type: evidenceData.type || 'Progress',
    title: evidenceData.title || 'Site Progress Photo',
    description: evidenceData.description || '',
    imageUrl: evidenceData.imageUrl || '',
    capturedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    capturedBy: evidenceData.capturedBy || req.user.name,
    tags: evidenceData.tags || ['Progress', 'Site Photo'],
  });

  res.status(201).json({ success: true, data: { evidence } });
});

export const createTomorrowPlan = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const planData = req.body || {};
  const projectObj = await resolveOwnedProject(managerId, planData.projectId);
  if (planData.projectId && !projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const plan = await TomorrowPlan.create({
    id: generateUniqueId('TMP'),
    managerId,
    projectId: projectObj?.id || '',
    projectName: projectObj?.name || '',
    blockId: planData.blockId || '',
    blockName: planData.blockName || 'Block A',
    levelId: planData.levelId || '',
    levelName: planData.levelName || '',
    taskId: planData.taskId || '',
    taskName: planData.taskName || 'Planned Task',
    date: planData.date || new Date(Date.now() + 86400000).toISOString().split('T')[0],
    requiredWorkforce: parseInt(planData.requiredWorkforce, 10) || 0,
    availableWorkforce: parseInt(planData.availableWorkforce, 10) || 0,
    labourReadiness: planData.labourReadiness || '100%',
    requiredMaterial: planData.requiredMaterial || '',
    expectedMaterial: planData.expectedMaterial || 'In Stock',
    materialReadiness: planData.materialReadiness || '100%',
    openDependency: planData.openDependency || 'None',
    overallReadiness: planData.overallReadiness || 'Ready',
    supervisor: planData.supervisor || req.user.name,
  });

  res.status(201).json({ success: true, data: { plan } });
});
