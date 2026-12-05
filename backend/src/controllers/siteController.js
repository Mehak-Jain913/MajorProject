import { Site } from '../models/SiteModel.js';
import { Project } from '../models/ProjectModels.js';
import { Supervisor } from '../models/SupervisorModel.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueId } from '../utils/idGenerator.js';
import { createManagerNotification } from '../utils/notificationService.js';
import {
  getTodayLocalISO,
  isValidISODate,
  calculateDurationDays,
  parseFiniteNumber,
} from '../utils/validation.js';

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

  const today = getTodayLocalISO();
  const startDate = String(data.startDate || '').trim();
  const targetDate = String(data.targetDate || '').trim();

  if (startDate) {
    if (!isValidISODate(startDate) || startDate < today) {
      return res.status(400).json({
        success: false,
        error: 'Site start date cannot be earlier than today.',
      });
    }
  }
  if (targetDate) {
    if (!isValidISODate(targetDate) || targetDate < today) {
      return res.status(400).json({
        success: false,
        error: 'Site target completion date cannot be in the past.',
      });
    }
    if (startDate && targetDate <= startDate) {
      return res.status(400).json({
        success: false,
        error: 'Site target date must be later than the start date.',
      });
    }
  }

  const areaVal = data.areaSqFt !== undefined && data.areaSqFt !== '' ? parseFiniteNumber(data.areaSqFt) : 0;
  if (Number.isNaN(areaVal) || areaVal < 0) {
    return res.status(400).json({ success: false, error: 'Site area cannot be negative.' });
  }

  const progressVal = data.progress !== undefined && data.progress !== '' ? parseFiniteNumber(data.progress) : 0;
  if (Number.isNaN(progressVal) || progressVal < 0 || progressVal > 100) {
    return res.status(400).json({ success: false, error: 'Progress must be between 0 and 100.' });
  }

  const durationDays =
    startDate && targetDate ? Math.max(0, calculateDurationDays(startDate, targetDate) || 0) : 0;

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
    areaSqFt: areaVal,
    progress: progressVal,
    startDate,
    targetDate,
    durationDays,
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

  const today = getTodayLocalISO();
  const nextStart = updates.startDate !== undefined ? String(updates.startDate).trim() : existing.startDate;
  const nextTarget = updates.targetDate !== undefined ? String(updates.targetDate).trim() : existing.targetDate;

  if (updates.startDate !== undefined && nextStart && nextStart !== existing.startDate) {
    if (!isValidISODate(nextStart) || nextStart < today) {
      return res.status(400).json({ success: false, error: 'Updated site start date cannot be in the past.' });
    }
  }
  if (updates.targetDate !== undefined && nextTarget && nextTarget !== existing.targetDate) {
    if (!isValidISODate(nextTarget) || nextTarget < today) {
      return res.status(400).json({ success: false, error: 'Updated site target date cannot be in the past.' });
    }
  }
  if (nextStart && nextTarget) {
    const duration = calculateDurationDays(nextStart, nextTarget);
    if (duration === null || duration <= 0) {
      return res.status(400).json({ success: false, error: 'Site target date must be later than the start date.' });
    }
    updates.durationDays = duration;
  }

  if (updates.areaSqFt !== undefined) {
    const aVal = updates.areaSqFt === '' ? 0 : parseFiniteNumber(updates.areaSqFt);
    if (Number.isNaN(aVal) || aVal < 0) {
      return res.status(400).json({ success: false, error: 'Site area cannot be negative.' });
    }
    updates.areaSqFt = aVal;
  }
  if (updates.progress !== undefined) {
    const pVal = updates.progress === '' ? 0 : parseFiniteNumber(updates.progress);
    if (Number.isNaN(pVal) || pVal < 0 || pVal > 100) {
      return res.status(400).json({ success: false, error: 'Progress must be between 0 and 100.' });
    }
    updates.progress = pVal;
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
