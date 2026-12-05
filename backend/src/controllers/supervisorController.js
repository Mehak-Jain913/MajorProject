import { Supervisor } from '../models/SupervisorModel.js';
import { Project } from '../models/ProjectModels.js';
import { Site } from '../models/SiteModel.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueId } from '../utils/idGenerator.js';
import { createManagerNotification } from '../utils/notificationService.js';

export const getSupervisors = asyncHandler(async (req, res) => {
  const supervisors = await Supervisor.find({ managerId: req.user.id }).sort({ createdAt: -1 });
  res.json({ success: true, data: supervisors });
});

export const createSupervisor = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};

  if (!data.name || !String(data.name).trim()) {
    return res.status(400).json({ success: false, error: 'Supervisor name is required.' });
  }

  const assignedProjectIds = Array.isArray(data.assignedProjectIds) ? data.assignedProjectIds : [];
  const assignedSiteIds = Array.isArray(data.assignedSiteIds) ? data.assignedSiteIds : [];

  if (assignedProjectIds.length > 0) {
    const ownedProjects = await Project.find({ managerId, id: { $in: assignedProjectIds } });
    if (ownedProjects.length !== assignedProjectIds.length) {
      return res.status(403).json({
        success: false,
        error: 'One or more assigned projects do not belong to your workspace.',
      });
    }
  }

  if (assignedSiteIds.length > 0) {
    const ownedSites = await Site.find({ managerId, id: { $in: assignedSiteIds } });
    if (ownedSites.length !== assignedSiteIds.length) {
      return res.status(403).json({
        success: false,
        error: 'One or more assigned sites do not belong to your workspace.',
      });
    }
  }

  const count = await Supervisor.countDocuments({ managerId });
  const id = generateUniqueId('SUPV');
  const employeeCode = String(
    data.employeeCode || `SUPV-${String(count + 1).padStart(3, '0')}`
  ).trim();

  const supervisor = await Supervisor.create({
    id,
    managerId,
    employeeCode,
    name: String(data.name).trim(),
    email: String(data.email || '').trim().toLowerCase(),
    phone: String(data.phone || '').trim(),
    specialization: data.specialization || 'Civil & Structural',
    assignedProjectIds,
    assignedSiteIds,
    responsibilities: String(data.responsibilities || '').trim(),
    status: data.status === 'Inactive' ? 'Inactive' : 'Active',
    joiningDate: data.joiningDate || new Date().toISOString().split('T')[0],
  });

  if (assignedProjectIds.length > 0) {
    await Project.updateMany(
      { managerId, id: { $in: assignedProjectIds } },
      { $addToSet: { supervisorIds: supervisor.id } }
    );
  }
  if (assignedSiteIds.length > 0) {
    await Site.updateMany(
      { managerId, id: { $in: assignedSiteIds } },
      { $set: { supervisorId: supervisor.id, supervisorName: supervisor.name } }
    );
  }

  await createManagerNotification({
    managerId,
    title: 'Supervisor Added',
    message: `Supervisor ${supervisor.name} (${employeeCode}) has been added to your team.`,
    type: 'success',
    category: 'supervisor',
    link: '/labour/supervisors',
  });

  res.status(201).json({ success: true, data: supervisor });
});

export const updateSupervisor = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  const existing = await Supervisor.findOne({ id, managerId });
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Supervisor not found.' });
  }

  if (Array.isArray(updates.assignedProjectIds)) {
    const ownedProjects = await Project.find({
      managerId,
      id: { $in: updates.assignedProjectIds },
    });
    if (ownedProjects.length !== updates.assignedProjectIds.length) {
      return res.status(403).json({
        success: false,
        error: 'One or more assigned projects do not belong to your workspace.',
      });
    }
  }

  if (Array.isArray(updates.assignedSiteIds)) {
    const ownedSites = await Site.find({
      managerId,
      id: { $in: updates.assignedSiteIds },
    });
    if (ownedSites.length !== updates.assignedSiteIds.length) {
      return res.status(403).json({
        success: false,
        error: 'One or more assigned sites do not belong to your workspace.',
      });
    }
  }

  const supervisor = await Supervisor.findOneAndUpdate(
    { id, managerId },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (Array.isArray(updates.assignedProjectIds)) {
    await Project.updateMany(
      { managerId, supervisorIds: supervisor.id, id: { $nin: updates.assignedProjectIds } },
      { $pull: { supervisorIds: supervisor.id } }
    );
    if (updates.assignedProjectIds.length > 0) {
      await Project.updateMany(
        { managerId, id: { $in: updates.assignedProjectIds } },
        { $addToSet: { supervisorIds: supervisor.id } }
      );
    }
  }

  if (Array.isArray(updates.assignedSiteIds)) {
    await Site.updateMany(
      { managerId, supervisorId: supervisor.id, id: { $nin: updates.assignedSiteIds } },
      { $set: { supervisorId: '', supervisorName: '' } }
    );
    if (updates.assignedSiteIds.length > 0) {
      await Site.updateMany(
        { managerId, id: { $in: updates.assignedSiteIds } },
        { $set: { supervisorId: supervisor.id, supervisorName: supervisor.name } }
      );
    }
  }

  res.json({ success: true, data: supervisor });
});

export const toggleSupervisorStatus = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { status } = req.body || {};

  const supervisor = await Supervisor.findOne({ id, managerId });
  if (!supervisor) {
    return res.status(404).json({ success: false, error: 'Supervisor not found.' });
  }

  const nextStatus = status === 'Active' || status === 'Inactive'
    ? status
    : supervisor.status === 'Active'
      ? 'Inactive'
      : 'Active';

  supervisor.status = nextStatus;
  await supervisor.save();

  await createManagerNotification({
    managerId,
    title: `Supervisor ${nextStatus === 'Active' ? 'Activated' : 'Deactivated'}`,
    message: `Supervisor ${supervisor.name} is now ${nextStatus}.`,
    type: nextStatus === 'Active' ? 'info' : 'warning',
    category: 'supervisor',
    link: '/labour/supervisors',
  });

  res.json({ success: true, data: supervisor });
});

export const deleteSupervisor = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;

  const supervisor = await Supervisor.findOneAndDelete({ id, managerId });
  if (!supervisor) {
    return res.status(404).json({ success: false, error: 'Supervisor not found.' });
  }

  await Promise.all([
    Project.updateMany({ managerId }, { $pull: { supervisorIds: supervisor.id } }),
    Site.updateMany(
      { managerId, supervisorId: supervisor.id },
      { $set: { supervisorId: '', supervisorName: '' } }
    ),
  ]);

  res.json({ success: true, data: { deletedId: supervisor.id } });
});
