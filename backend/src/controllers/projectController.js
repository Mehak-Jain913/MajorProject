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

  const startDate = payload.startDate || '';
  const targetDate = payload.expectedCompletion || payload.targetDate || '';
  let daysRemaining = 180;
  if (targetDate) {
    const diff = Math.ceil((new Date(targetDate).getTime() - Date.now()) / 86400000);
    daysRemaining = Number.isFinite(diff) ? Math.max(0, diff) : 180;
  }

  const project = await Project.create({
    id,
    managerId,
    code,
    name: String(payload.name).trim(),
    client: String(payload.client || 'Client N/A').trim(),
    location: String(payload.location || '').trim(),
    type: payload.type || 'Residential',
    manager: String(payload.manager || req.user.name).trim(),
    supervisorIds: validSupervisorIds,
    startDate,
    targetDate,
    budget: parseFloat(payload.budget) || 0,
    spent: parseFloat(payload.spent) || 0,
    progress: parseFloat(payload.progress) || 0,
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
  const { managerId: _ignoredManager, id: _ignoredId, ...updatedFields } = req.body || {};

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

  const project = await Project.findOneAndUpdate(
    { $or: [{ id }, { code: id }], managerId },
    { $set: updatedFields },
    { new: true }
  );

  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found.' });
  }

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
