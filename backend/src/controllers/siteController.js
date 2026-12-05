import { Site } from '../models/SiteModel.js';
import { Project } from '../models/ProjectModels.js';
import { Supervisor } from '../models/SupervisorModel.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueId } from '../utils/idGenerator.js';
import { createManagerNotification } from '../utils/notificationService.js';

export const getSites = asyncHandler(async (req, res) => {
  const sites = await Site.find({ managerId: req.user.id }).sort({ createdAt: -1 });
  res.json({ success: true, data: sites });
});

export const createSite = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};

  if (!data.name || !String(data.name).trim()) {
    return res.status(400).json({ success: false, error: 'Site name is required.' });
  }
  if (!data.location || !String(data.location).trim()) {
    return res.status(400).json({ success: false, error: 'Site location is required.' });
  }

  let projectName = '';
  if (data.projectId) {
    const project = await Project.findOne({ id: data.projectId, managerId });
    if (!project) {
      return res.status(404).json({ success: false, error: 'Associated project not found in your workspace.' });
    }
    projectName = project.name;
  }

  let supervisorName = '';
  if (data.supervisorId) {
    const supervisor = await Supervisor.findOne({ id: data.supervisorId, managerId });
    if (!supervisor) {
      return res.status(404).json({ success: false, error: 'Assigned supervisor not found in your workspace.' });
    }
    supervisorName = supervisor.name;
  }

  const count = await Site.countDocuments({ managerId });
  const id = generateUniqueId('SIT');
  const code = String(data.code || `SITE-${String(count + 1).padStart(3, '0')}`).trim();

  const site = await Site.create({
    id,
    managerId,
    code,
    name: String(data.name).trim(),
    projectId: data.projectId || '',
    projectName,
    location: String(data.location).trim(),
    siteType: data.siteType || 'Construction Site',
    supervisorId: data.supervisorId || '',
    supervisorName,
    status: data.status || 'Active',
    areaSqFt: parseFloat(data.areaSqFt) || 0,
    progress: parseFloat(data.progress) || 0,
    startDate: data.startDate || '',
    targetDate: data.targetDate || '',
    description: data.description || '',
  });

  if (data.supervisorId) {
    await Supervisor.updateOne(
      { id: data.supervisorId, managerId },
      { $addToSet: { assignedSiteIds: site.id } }
    );
  }

  await createManagerNotification({
    managerId,
    title: 'Construction Site Added',
    message: `Site "${site.name}" (${code}) has been created${projectName ? ` under ${projectName}` : ''}.`,
    type: 'success',
    category: 'site',
    link: '/sites',
  });

  res.status(201).json({ success: true, data: site });
});

export const updateSite = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  const existing = await Site.findOne({ id, managerId });
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Site not found.' });
  }

  if (updates.projectId !== undefined) {
    if (updates.projectId) {
      const project = await Project.findOne({ id: updates.projectId, managerId });
      if (!project) {
        return res.status(404).json({ success: false, error: 'Associated project not found in your workspace.' });
      }
      updates.projectName = project.name;
    } else {
      updates.projectName = '';
    }
  }

  if (updates.supervisorId !== undefined) {
    if (updates.supervisorId) {
      const supervisor = await Supervisor.findOne({ id: updates.supervisorId, managerId });
      if (!supervisor) {
        return res.status(404).json({ success: false, error: 'Assigned supervisor not found in your workspace.' });
      }
      updates.supervisorName = supervisor.name;
    } else {
      updates.supervisorName = '';
    }
  }

  const site = await Site.findOneAndUpdate(
    { id, managerId },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (updates.supervisorId !== undefined && existing.supervisorId !== site.supervisorId) {
    if (existing.supervisorId) {
      await Supervisor.updateOne(
        { id: existing.supervisorId, managerId },
        { $pull: { assignedSiteIds: site.id } }
      );
    }
    if (site.supervisorId) {
      await Supervisor.updateOne(
        { id: site.supervisorId, managerId },
        { $addToSet: { assignedSiteIds: site.id } }
      );
    }
  }

  res.json({ success: true, data: site });
});

export const deleteSite = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;

  const site = await Site.findOneAndDelete({ id, managerId });
  if (!site) {
    return res.status(404).json({ success: false, error: 'Site not found.' });
  }

  await Supervisor.updateMany({ managerId }, { $pull: { assignedSiteIds: site.id } });

  res.json({ success: true, data: { deletedId: site.id } });
});
