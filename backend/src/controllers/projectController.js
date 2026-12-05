import {
  Project,
  Block,
  Level,
  Phase,
  Milestone,
  Task,
  ProjectActivity,
} from '../models/ProjectModels.js';
import { Supervisor } from '../models/SupervisorModel.js';
import { Site } from '../models/SiteModel.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueId } from '../utils/idGenerator.js';
import { createManagerNotification } from '../utils/notificationService.js';
import {
  getTodayLocalISO,
  isValidISODate,
  calculateDurationDays,
  parseFiniteNumber,
} from '../utils/validation.js';

export const getProjectsBootstrap = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const [projects, blocks, levels, phases, milestones, tasks, activities] = await Promise.all([
    Project.find({ managerId }).sort({ createdAt: -1 }),
    Block.find({ managerId }),
    Level.find({ managerId }).sort({ order: 1 }),
    Phase.find({ managerId }),
    Milestone.find({ managerId }),
    Task.find({ managerId }).sort({ createdAt: -1 }),
    ProjectActivity.find({ managerId }).sort({ createdAt: -1 }),
  ]);

  res.json({
    success: true,
    data: { projects, blocks, levels, phases, milestones, tasks, activities },
  });
});

export const createProject = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const payload = req.body || {};

  if (!payload.name || !String(payload.name).trim()) {
    return res.status(400).json({ success: false, error: 'Project name is required.' });
  }

  let validSupervisorIds = [];
  if (Array.isArray(payload.supervisorIds) && payload.supervisorIds.length > 0) {
    const ownedSupervisors = await Supervisor.find({
      managerId,
      id: { $in: payload.supervisorIds },
    });
    if (ownedSupervisors.length !== payload.supervisorIds.length) {
      return res.status(403).json({
        success: false,
        error: 'One or more selected supervisors do not belong to your workspace.',
      });
    }
    validSupervisorIds = ownedSupervisors.map((s) => s.id);
  }

  const count = await Project.countDocuments({ managerId });
  const nextNum = count + 1;
  const id = generateUniqueId('PRJ');
  const code = String(payload.code || `PRJ-${String(nextNum).padStart(3, '0')}`).trim();

  const startDate = String(payload.startDate || '').trim();
  const targetDate = String(payload.expectedCompletion || payload.targetDate || '').trim();
  const today = getTodayLocalISO();

  if (!isValidISODate(startDate)) {
    return res.status(400).json({ success: false, error: 'A valid project start date is required.' });
  }
  if (startDate < today) {
    return res.status(400).json({
      success: false,
      error: 'Start date cannot be earlier than today for a new project.',
    });
  }
  if (!isValidISODate(targetDate)) {
    return res.status(400).json({ success: false, error: 'A valid expected completion date is required.' });
  }
  if (targetDate < today || targetDate <= startDate) {
    return res.status(400).json({
      success: false,
      error: 'End date must be later than the start date and cannot be in the past.',
    });
  }

  const budgetVal = parseFiniteNumber(payload.budget);
  if (Number.isNaN(budgetVal) || budgetVal < 0) {
    return res.status(400).json({
      success: false,
      error: 'Project budget must be a valid non-negative amount.',
    });
  }

  const spentVal = payload.spent !== undefined && payload.spent !== '' ? parseFiniteNumber(payload.spent) : 0;
  if (Number.isNaN(spentVal) || spentVal < 0) {
    return res.status(400).json({ success: false, error: 'Spent amount cannot be negative.' });
  }

  const progressVal = payload.progress !== undefined && payload.progress !== '' ? parseFiniteNumber(payload.progress) : 0;
  if (Number.isNaN(progressVal) || progressVal < 0 || progressVal > 100) {
    return res.status(400).json({ success: false, error: 'Progress must be between 0 and 100.' });
  }

  const durationDays = Math.max(1, calculateDurationDays(startDate, targetDate) || 1);
  const daysRemaining = Math.max(0, calculateDurationDays(today, targetDate) ?? durationDays);

  const project = await Project.create({
    id,
    managerId,
    code,
    name: String(payload.name).trim(),
    client: String(payload.client || 'Client N/A').trim(),
    location: String(payload.location || '').trim(),
    type: payload.type || 'Residential',
    manager: req.user.name,
    supervisorIds: validSupervisorIds,
    startDate,
    targetDate,
    durationDays,
    budget: budgetVal,
    spent: spentVal,
    progress: progressVal,
    healthScore: payload.healthScore ?? 95,
    status: payload.status || 'Planning',
    description: payload.description || '',
    workersOnSite: 0,
    daysRemaining,
    activeIssues: 0,
    upcomingMilestones: 3,
  });

  if (validSupervisorIds.length > 0) {
    await Supervisor.updateMany(
      { managerId, id: { $in: validSupervisorIds } },
      { $addToSet: { assignedProjectIds: id } }
    );
  }

  const blockA = {
    id: generateUniqueId('BLK'),
    managerId,
    projectId: id,
    name: 'Block A',
    type: 'Main Structure',
  };
  const blockB = {
    id: generateUniqueId('BLK'),
    managerId,
    projectId: id,
    name: 'Block B',
    type: 'Auxiliary Building',
  };
  const blocks = await Block.insertMany([blockA, blockB]);

  const levels = await Level.insertMany([
    { id: generateUniqueId('LVL'), managerId, blockId: blockA.id, name: 'Ground Floor', order: 1, usage: 'Entry & Reception' },
    { id: generateUniqueId('LVL'), managerId, blockId: blockA.id, name: 'Level 1', order: 2, usage: 'Main Floor' },
    { id: generateUniqueId('LVL'), managerId, blockId: blockB.id, name: 'Ground Floor', order: 1, usage: 'Storage & Utility' },
  ]);

  const phases = await Phase.insertMany([
    { id: generateUniqueId('PHS'), managerId, projectId: id, name: 'Foundation & Substructure', plannedProgress: 100, actualProgress: 0, variance: 0, status: 'Scheduled' },
    { id: generateUniqueId('PHS'), managerId, projectId: id, name: 'Superstructure Framing', plannedProgress: 0, actualProgress: 0, variance: 0, status: 'Scheduled' },
    { id: generateUniqueId('PHS'), managerId, projectId: id, name: 'Brickwork & Masonry', plannedProgress: 0, actualProgress: 0, variance: 0, status: 'Scheduled' },
    { id: generateUniqueId('PHS'), managerId, projectId: id, name: 'MEP & Finishing', plannedProgress: 0, actualProgress: 0, variance: 0, status: 'Scheduled' },
  ]);

  const milestones = await Milestone.insertMany([
    { id: generateUniqueId('MLS'), managerId, projectId: id, name: 'Site Mobilization', status: 'In Progress', date: startDate, targetDate: startDate, description: 'Initial site setup and layout.' },
    { id: generateUniqueId('MLS'), managerId, projectId: id, name: 'Foundation Complete', status: 'Upcoming', targetDate: targetDate, description: 'Substructure excavation and slab casting.' },
  ]);

  const activity = await ProjectActivity.create({
    id: generateUniqueId('ACT'),
    managerId,
    projectId: id,
    timestamp: 'Just now',
    actor: req.user.name,
    action: `created new project "${project.name}".`,
    type: 'project_created',
  });

  await createManagerNotification({
    managerId,
    title: 'Project Created',
    message: `Project "${project.name}" (${code}) has been created in your workspace.`,
    type: 'success',
    category: 'project',
    link: `/projects/${project.id}`,
  });

  res.status(201).json({
    success: true,
    data: { project, blocks, levels, phases, milestones, activity },
  });
});

export const updateProject = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const {
    managerId: _ignoredManager,
    id: _ignoredId,
    manager: _ignoredManagerName,
    ...updatedFields
  } = req.body || {};

  const existingProject = await Project.findOne({ $or: [{ id }, { code: id }], managerId });
  if (!existingProject) {
    return res.status(404).json({ success: false, error: 'Project not found.' });
  }

  if (Array.isArray(updatedFields.supervisorIds)) {
    const ownedSupervisors = await Supervisor.find({
      managerId,
      id: { $in: updatedFields.supervisorIds },
    });
    if (ownedSupervisors.length !== updatedFields.supervisorIds.length) {
      return res.status(403).json({
        success: false,
        error: 'One or more selected supervisors do not belong to your workspace.',
      });
    }
  }

  if (updatedFields.expectedCompletion && !updatedFields.targetDate) {
    updatedFields.targetDate = updatedFields.expectedCompletion;
  }
  delete updatedFields.expectedCompletion;

  const today = getTodayLocalISO();
  const nextStart = updatedFields.startDate !== undefined ? String(updatedFields.startDate).trim() : existingProject.startDate;
  const nextTarget = updatedFields.targetDate !== undefined ? String(updatedFields.targetDate).trim() : existingProject.targetDate;

  if (updatedFields.startDate !== undefined && nextStart !== existingProject.startDate) {
    if (!isValidISODate(nextStart) || nextStart < today) {
      return res.status(400).json({
        success: false,
        error: 'Updated start date must be valid and cannot be moved into the past.',
      });
    }
  }

  if (updatedFields.targetDate !== undefined && nextTarget !== existingProject.targetDate) {
    if (!isValidISODate(nextTarget) || nextTarget < today) {
      return res.status(400).json({
        success: false,
        error: 'Updated completion date must be valid and cannot be in the past.',
      });
    }
  }

  if (nextStart && nextTarget) {
    const duration = calculateDurationDays(nextStart, nextTarget);
    if (duration === null || duration <= 0) {
      return res.status(400).json({
        success: false,
        error: 'End date must be later than the start date.',
      });
    }
    updatedFields.durationDays = duration;
    updatedFields.daysRemaining = Math.max(0, calculateDurationDays(today, nextTarget) ?? 0);
  }

  if (updatedFields.budget !== undefined) {
    const bVal = parseFiniteNumber(updatedFields.budget);
    if (Number.isNaN(bVal) || bVal < 0) {
      return res.status(400).json({ success: false, error: 'Project budget cannot be negative.' });
    }
    updatedFields.budget = bVal;
  }

  if (updatedFields.spent !== undefined) {
    const sVal = parseFiniteNumber(updatedFields.spent);
    if (Number.isNaN(sVal) || sVal < 0) {
      return res.status(400).json({ success: false, error: 'Spent amount cannot be negative.' });
    }
    updatedFields.spent = sVal;
  }

  if (updatedFields.progress !== undefined) {
    const pVal = parseFiniteNumber(updatedFields.progress);
    if (Number.isNaN(pVal) || pVal < 0 || pVal > 100) {
      return res.status(400).json({ success: false, error: 'Progress must be between 0 and 100.' });
    }
    updatedFields.progress = pVal;
  }

  updatedFields.manager = req.user.name;

  const project = await Project.findOneAndUpdate(
    { $or: [{ id }, { code: id }], managerId },
    { $set: updatedFields },
    { new: true, runValidators: true }
  );

  if (Array.isArray(updatedFields.supervisorIds)) {
    await Supervisor.updateMany(
      { managerId, assignedProjectIds: project.id, id: { $nin: updatedFields.supervisorIds } },
      { $pull: { assignedProjectIds: project.id } }
    );
    if (updatedFields.supervisorIds.length > 0) {
      await Supervisor.updateMany(
        { managerId, id: { $in: updatedFields.supervisorIds } },
        { $addToSet: { assignedProjectIds: project.id } }
      );
    }
  }

  const activity = await ProjectActivity.create({
    id: generateUniqueId('ACT'),
    managerId,
    projectId: project.id,
    timestamp: 'Just now',
    actor: req.user.name,
    action: `updated project "${project.name}".`,
    type: 'project_updated',
  });

  res.json({ success: true, data: { project, activity } });
});

export const assignSupervisorsToProject = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { supervisorIds = [] } = req.body || {};

  if (!Array.isArray(supervisorIds)) {
    return res.status(400).json({ success: false, error: 'supervisorIds must be an array.' });
  }

  const project = await Project.findOne({ $or: [{ id }, { code: id }], managerId });
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found.' });
  }

  const ownedSupervisors = await Supervisor.find({ managerId, id: { $in: supervisorIds } });
  if (ownedSupervisors.length !== supervisorIds.length) {
    return res.status(403).json({
      success: false,
      error: 'One or more supervisors do not belong to your workspace.',
    });
  }

  project.supervisorIds = supervisorIds;
  await project.save();

  await Supervisor.updateMany(
    { managerId, assignedProjectIds: project.id, id: { $nin: supervisorIds } },
    { $pull: { assignedProjectIds: project.id } }
  );
  if (supervisorIds.length > 0) {
    await Supervisor.updateMany(
      { managerId, id: { $in: supervisorIds } },
      { $addToSet: { assignedProjectIds: project.id } }
    );
  }

  const activity = await ProjectActivity.create({
    id: generateUniqueId('ACT'),
    managerId,
    projectId: project.id,
    timestamp: 'Just now',
    actor: req.user.name,
    action: `assigned ${supervisorIds.length} supervisor(s) to project "${project.name}".`,
    type: 'supervisor_assigned',
  });

  res.json({ success: true, data: { project, activity } });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;

  const project = await Project.findOne({ $or: [{ id }, { code: id }], managerId });
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found.' });
  }

  const blocks = await Block.find({ managerId, projectId: project.id });
  const blockIds = blocks.map((b) => b.id);

  await Promise.all([
    Project.deleteOne({ id: project.id, managerId }),
    Block.deleteMany({ managerId, projectId: project.id }),
    blockIds.length > 0 ? Level.deleteMany({ managerId, blockId: { $in: blockIds } }) : Promise.resolve(),
    Phase.deleteMany({ managerId, projectId: project.id }),
    Milestone.deleteMany({ managerId, projectId: project.id }),
    Task.deleteMany({ managerId, projectId: project.id }),
    ProjectActivity.deleteMany({ managerId, projectId: project.id }),
    Supervisor.updateMany({ managerId }, { $pull: { assignedProjectIds: project.id } }),
    Site.updateMany({ managerId, projectId: project.id }, { $set: { projectId: '', projectName: '' } }),
  ]);

  await createManagerNotification({
    managerId,
    title: 'Project Deleted',
    message: `Project "${project.name}" (${project.code}) has been removed from your workspace.`,
    type: 'warning',
    category: 'project',
    link: '/projects',
  });

  res.json({ success: true, data: { deletedId: project.id } });
});

export const createTask = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const payload = req.body || {};

  if (!payload.name || !String(payload.name).trim()) {
    return res.status(400).json({ success: false, error: 'Task name is required.' });
  }
  if (!payload.projectId) {
    return res.status(400).json({ success: false, error: 'Project is required.' });
  }

  const project = await Project.findOne({ id: payload.projectId, managerId });
  if (!project) {
    return res.status(404).json({ success: false, error: 'Target project not found in your workspace.' });
  }

  const task = await Task.create({
    id: generateUniqueId('TSK'),
    managerId,
    projectId: project.id,
    blockId: payload.blockId || '',
    levelId: payload.levelId || '',
    phaseId: payload.phaseId || '',
    name: String(payload.name).trim(),
    location: payload.location || `${payload.blockName || 'Site'} • ${payload.levelName || 'General'}`,
    blockName: payload.blockName || 'General Block',
    levelName: payload.levelName || 'General Level',
    phaseName: payload.phaseName || 'Construction',
    supervisor: payload.supervisor || req.user.name,
    priority: payload.priority || 'Medium',
    status: payload.status || 'Not Started',
    progress: payload.status === 'Completed' ? 100 : payload.progress || 0,
    startDate: payload.startDate || new Date().toISOString().split('T')[0],
    dueDate: payload.dueDate || new Date().toISOString().split('T')[0],
    description: payload.description || '',
  });

  const activity = await ProjectActivity.create({
    id: generateUniqueId('ACT'),
    managerId,
    projectId: task.projectId,
    timestamp: 'Just now',
    actor: req.user.name,
    action: `created task "${task.name}".`,
    type: 'task_created',
  });

  res.status(201).json({ success: true, data: { task, activity } });
});

export const updateTask = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  const task = await Task.findOneAndUpdate(
    { id, managerId },
    { $set: updates },
    { new: true }
  );

  if (!task) {
    return res.status(404).json({ success: false, error: 'Task not found.' });
  }

  res.json({ success: true, data: { task } });
});
