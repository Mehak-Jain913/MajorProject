import {
  Project,
  Block,
  Level,
  Phase,
  Milestone,
  Task,
  ProjectActivity,
} from '../models/ProjectModels.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProjectsBootstrap = asyncHandler(async (_req, res) => {
  const [projects, blocks, levels, phases, milestones, tasks, activities] = await Promise.all([
    Project.find().sort({ createdAt: -1 }),
    Block.find(),
    Level.find().sort({ order: 1 }),
    Phase.find(),
    Milestone.find(),
    Task.find().sort({ createdAt: -1 }),
    ProjectActivity.find().sort({ createdAt: -1 }),
  ]);

  res.json({
    success: true,
    data: { projects, blocks, levels, phases, milestones, tasks, activities },
  });
});

export const createProject = asyncHandler(async (req, res) => {
  const payload = req.body || {};
  if (!payload.name) {
    return res.status(400).json({ success: false, error: 'Project name is required.' });
  }

  const count = await Project.countDocuments();
  const nextNum = count + 1;
  const id = payload.id || `PRJ-${String(nextNum).padStart(3, '0')}`;
  const code = payload.code || `PRJ-${String(nextNum).padStart(3, '0')}`;

  const project = await Project.create({
    ...payload,
    id,
    code,
    client: payload.client || 'Client N/A',
    type: payload.type || 'Residential',
    manager: payload.manager || 'Sarah Jenkins',
    targetDate: payload.expectedCompletion || payload.targetDate || '',
    budget: parseFloat(payload.budget) || 0,
    spent: parseFloat(payload.spent) || 0,
    progress: parseFloat(payload.progress) || 0,
    healthScore: payload.healthScore ?? 95,
    status: payload.status || 'Planning',
    description: payload.description || 'Newly initialized construction project.',
    workersOnSite: payload.workersOnSite ?? 0,
    daysRemaining: payload.daysRemaining ?? 180,
    activeIssues: payload.activeIssues ?? 0,
    upcomingMilestones: payload.upcomingMilestones ?? 3,
  });

  const blockA = { id: `BLK-${id}-A`, projectId: id, name: 'Block A', type: 'Main Structure' };
  const blockB = { id: `BLK-${id}-B`, projectId: id, name: 'Block B', type: 'Auxiliary Building' };
  const blocks = await Block.insertMany([blockA, blockB]);

  const levels = await Level.insertMany([
    { id: `LVL-${id}-A1`, blockId: blockA.id, name: 'Ground Floor', order: 1, usage: 'Entry & Reception' },
    { id: `LVL-${id}-A2`, blockId: blockA.id, name: 'Level 1', order: 2, usage: 'Main Floor' },
    { id: `LVL-${id}-B1`, blockId: blockB.id, name: 'Ground Floor', order: 1, usage: 'Storage & Utility' },
  ]);

  const activity = await ProjectActivity.create({
    id: `ACT-${Date.now()}`,
    projectId: id,
    timestamp: 'Just now',
    actor: payload.manager || req.user?.name || 'Admin',
    action: `created new project "${payload.name}".`,
    type: 'project_created',
  });

  res.status(201).json({
    success: true,
    data: { project, blocks, levels, activity },
  });
});

export const updateProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updatedFields = req.body || {};

  const project = await Project.findOneAndUpdate(
    { $or: [{ id }, { code: id }] },
    { $set: updatedFields },
    { new: true }
  );

  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found.' });
  }

  const activity = await ProjectActivity.create({
    id: `ACT-${Date.now()}`,
    projectId: project.id,
    timestamp: 'Just now',
    actor: req.user?.name || 'Project Manager',
    action: 'updated project metadata.',
    type: 'project_updated',
  });

  res.json({ success: true, data: { project, activity } });
});

export const createTask = asyncHandler(async (req, res) => {
  const payload = req.body || {};
  if (!payload.name) {
    return res.status(400).json({ success: false, error: 'Task name is required.' });
  }

  const task = await Task.create({
    ...payload,
    id: payload.id || `TSK-${Date.now()}`,
    projectId: payload.projectId || 'PRJ-001',
    location: payload.location || `${payload.blockName || 'Site'} • ${payload.levelName || 'General'}`,
    blockName: payload.blockName || 'General Block',
    levelName: payload.levelName || 'General Level',
    phaseName: payload.phaseName || 'Construction',
    supervisor: payload.supervisor || 'David Miller',
    priority: payload.priority || 'Medium',
    status: payload.status || 'Not Started',
    progress: payload.status === 'Completed' ? 100 : payload.progress || 0,
    startDate: payload.startDate || new Date().toISOString().split('T')[0],
    dueDate: payload.dueDate || new Date().toISOString().split('T')[0],
  });

  const activity = await ProjectActivity.create({
    id: `ACT-${Date.now()}`,
    projectId: task.projectId,
    timestamp: 'Just now',
    actor: task.supervisor,
    action: `created task "${task.name}".`,
    type: 'task_created',
  });

  res.status(201).json({ success: true, data: { task, activity } });
});

export const updateTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const task = await Task.findOneAndUpdate({ id }, { $set: req.body || {} }, { new: true });

  if (!task) {
    return res.status(404).json({ success: false, error: 'Task not found.' });
  }

  res.json({ success: true, data: { task } });
});
