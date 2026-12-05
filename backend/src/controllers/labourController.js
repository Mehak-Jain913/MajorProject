import {
  Worker,
  Contractor,
  Attendance,
  Allocation,
  Productivity,
  LabourMeta,
} from '../models/LabourModels.js';
import { Project } from '../models/ProjectModels.js';
import { Site } from '../models/SiteModel.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueId } from '../utils/idGenerator.js';
import { createManagerNotification } from '../utils/notificationService.js';
import { computeLabourCosts, getPayableAttendanceFactor } from '../utils/labourCostCalculator.js';
import { getTodayLocalISO, isValidISODate, parseFiniteNumber } from '../utils/validation.js';

export const getLabourBootstrap = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const [workers, contractors, attendance, allocations, productivity, projects, alertsDoc, intelDoc] =
    await Promise.all([
      Worker.find({ managerId }).sort({ createdAt: -1 }),
      Contractor.find({ managerId }).sort({ createdAt: -1 }),
      Attendance.find({ managerId }).sort({ date: -1 }),
      Allocation.find({ managerId }).sort({ createdAt: -1 }),
      Productivity.find({ managerId }),
      Project.find({ managerId }),
      LabourMeta.findOne({ managerId, key: 'alerts' }),
      LabourMeta.findOne({ managerId, key: 'intelligence' }),
    ]);

  const costs = computeLabourCosts({ workers, attendance, projects });

  res.json({
    success: true,
    data: {
      workers,
      contractors,
      attendance,
      allocations,
      productivity,
      costs,
      alerts: alertsDoc?.data || [],
      intelligence: intelDoc?.data || [],
    },
  });
});

export const getLabourCosts = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { projectId = 'ALL', siteId = 'ALL', startDate = '', endDate = '' } = req.query || {};

  const [workers, attendance, projects] = await Promise.all([
    Worker.find({ managerId }),
    Attendance.find({ managerId }).sort({ date: -1 }),
    Project.find({ managerId }),
  ]);

  const costs = computeLabourCosts({
    workers,
    attendance,
    projects,
    filters: { projectId, siteId, startDate, endDate },
  });

  res.json({ success: true, data: costs });
});

export const createContractor = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};
  if (!data.name || !String(data.name).trim()) {
    return res.status(400).json({ success: false, error: 'Contractor name is required.' });
  }

  const contractor = await Contractor.create({
    id: generateUniqueId('CTR'),
    managerId,
    name: String(data.name).trim(),
    contactPerson: String(data.contactPerson || '').trim(),
    phone: String(data.phone || '').trim(),
    specialty: String(data.specialty || 'General Civil').trim(),
    status: data.status || 'Active',
  });

  res.status(201).json({ success: true, data: { contractor } });
});

export const createWorker = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};
  if (!data.name || !String(data.name).trim()) {
    return res.status(400).json({ success: false, error: 'Worker name is required.' });
  }

  let projectObj = null;
  if (data.projectId) {
    projectObj = await Project.findOne({ id: data.projectId, managerId });
    if (!projectObj) {
      return res.status(404).json({ success: false, error: 'Assigned project not found in your workspace.' });
    }
  }

  let siteObj = null;
  if (data.siteId) {
    siteObj = await Site.findOne({ id: data.siteId, managerId });
    if (!siteObj) {
      return res.status(404).json({ success: false, error: 'Assigned site not found in your workspace.' });
    }
  }

  let contractorObj = null;
  if (data.contractorId) {
    contractorObj = await Contractor.findOne({ id: data.contractorId, managerId });
    if (!contractorObj) {
      return res.status(404).json({ success: false, error: 'Contractor not found in your workspace.' });
    }
  }

  const dailyRateVal = data.dailyRate !== undefined && data.dailyRate !== '' ? parseFiniteNumber(data.dailyRate) : 850;
  if (Number.isNaN(dailyRateVal) || dailyRateVal <= 0) {
    return res.status(400).json({ success: false, error: 'Daily wage rate must be greater than 0.' });
  }
  const otRateVal =
    data.overtimeRate !== undefined && data.overtimeRate !== ''
      ? parseFiniteNumber(data.overtimeRate)
      : Math.round(dailyRateVal / 6);
  if (Number.isNaN(otRateVal) || otRateVal < 0) {
    return res.status(400).json({ success: false, error: 'Overtime rate cannot be negative.' });
  }

  const count = await Worker.countDocuments({ managerId });
  const id = generateUniqueId('WRK');
  const employeeCode = String(data.employeeCode || `WRK-${1000 + count + 1}`).trim();

  const worker = await Worker.create({
    id,
    managerId,
    employeeCode,
    name: String(data.name).trim(),
    phone: String(data.phone || '').trim(),
    trade: data.trade || 'Mason',
    skillLevel: data.skillLevel || 'Skilled',
    contractorId: contractorObj?.id || '',
    contractorName: contractorObj?.name || data.contractorName || 'Direct Hire',
    projectId: projectObj?.id || '',
    projectName: projectObj?.name || '',
    siteId: siteObj?.id || '',
    siteName: siteObj?.name || '',
    status: data.status || 'Active',
    joiningDate: data.joiningDate || getTodayLocalISO(),
    dailyRate: dailyRateVal,
    overtimeRate: otRateVal,
    emergencyContact: String(data.emergencyContact || '').trim(),
  });

  if (projectObj) {
    const activeCount = await Worker.countDocuments({ managerId, projectId: projectObj.id, status: 'Active' });
    await Project.updateOne({ id: projectObj.id, managerId }, { $set: { workersOnSite: activeCount } });
  }

  await createManagerNotification({
    managerId,
    title: 'Worker Registered',
    message: `${worker.name} (${worker.trade}) added to your workforce directory.`,
    type: 'success',
    category: 'labour',
    link: `/labour/workers/${worker.id}`,
  });

  res.status(201).json({ success: true, data: { worker } });
});

export const updateWorker = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  const existing = await Worker.findOne({ id, managerId });
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Worker not found.' });
  }

  if (updates.projectId !== undefined) {
    if (updates.projectId) {
      const project = await Project.findOne({ id: updates.projectId, managerId });
      if (!project) {
        return res.status(404).json({ success: false, error: 'Assigned project not found in your workspace.' });
      }
      updates.projectName = project.name;
    } else {
      updates.projectName = '';
    }
  }

  if (updates.siteId !== undefined) {
    if (updates.siteId) {
      const site = await Site.findOne({ id: updates.siteId, managerId });
      if (!site) {
        return res.status(404).json({ success: false, error: 'Assigned site not found in your workspace.' });
      }
      updates.siteName = site.name;
    } else {
      updates.siteName = '';
    }
  }

  if (updates.contractorId !== undefined) {
    if (updates.contractorId) {
      const contractor = await Contractor.findOne({ id: updates.contractorId, managerId });
      if (!contractor) {
        return res.status(404).json({ success: false, error: 'Contractor not found in your workspace.' });
      }
      updates.contractorName = contractor.name;
    } else {
      updates.contractorName = updates.contractorName || 'Direct Hire';
    }
  }

  if (updates.dailyRate !== undefined) {
    const r = parseFiniteNumber(updates.dailyRate);
    if (Number.isNaN(r) || r <= 0) {
      return res.status(400).json({ success: false, error: 'Daily wage rate must be greater than 0.' });
    }
    updates.dailyRate = r;
  }

  if (updates.overtimeRate !== undefined) {
    const ot = updates.overtimeRate === '' ? 0 : parseFiniteNumber(updates.overtimeRate);
    if (Number.isNaN(ot) || ot < 0) {
      return res.status(400).json({ success: false, error: 'Overtime rate cannot be negative.' });
    }
    updates.overtimeRate = ot;
  }

  const worker = await Worker.findOneAndUpdate(
    { id, managerId },
    { $set: updates },
    { new: true, runValidators: true }
  );

  res.json({ success: true, data: { worker } });
});

export const deleteWorker = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;

  const worker = await Worker.findOneAndDelete({ id, managerId });
  if (!worker) {
    return res.status(404).json({ success: false, error: 'Worker not found.' });
  }

  await Attendance.deleteMany({ managerId, workerId: id });
  res.json({ success: true, data: { deletedId: id } });
});

export const markAttendance = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};

  const workerObj = await Worker.findOne({ id: data.workerId, managerId });
  if (!workerObj) {
    return res.status(404).json({ success: false, error: 'Worker not found in your workspace.' });
  }

  let projectId = workerObj.projectId || '';
  let projectName = workerObj.projectName || '';
  if (data.projectId) {
    const projectObj = await Project.findOne({ id: data.projectId, managerId });
    if (!projectObj) {
      return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
    }
    projectId = projectObj.id;
    projectName = projectObj.name;
  }

  const date = String(data.date || getTodayLocalISO()).trim();
  if (!isValidISODate(date)) {
    return res.status(400).json({ success: false, error: 'A valid attendance date (YYYY-MM-DD) is required.' });
  }

  const status = data.status || 'Present';
  const payableDays = getPayableAttendanceFactor(status);
  let workingHours = 0;
  let overtime = 0;

  if (status === 'Present') {
    const parsedHrs = data.workingHours !== undefined && data.workingHours !== '' ? parseFiniteNumber(data.workingHours) : 8.0;
    if (Number.isNaN(parsedHrs) || parsedHrs <= 0 || parsedHrs > 24) {
      return res.status(400).json({ success: false, error: 'Working hours for Present status must be between 0.5 and 24.' });
    }
    workingHours = parsedHrs;
    overtime = Math.max(0, workingHours - 8.0);
  } else if (status === 'Half Day') {
    const parsedHrs = data.workingHours !== undefined && data.workingHours !== '' ? parseFiniteNumber(data.workingHours) : 4.0;
    if (Number.isNaN(parsedHrs) || parsedHrs <= 0 || parsedHrs > 12) {
      return res.status(400).json({ success: false, error: 'Working hours for Half Day must be between 0.5 and 12.' });
    }
    workingHours = parsedHrs;
    overtime = 0;
  }

  const isWorkDay = status === 'Present' || status === 'Half Day';
  const entryPayload = {
    managerId,
    date,
    workerId: workerObj.id,
    workerName: workerObj.name,
    trade: workerObj.trade,
    projectId,
    projectName,
    siteId: workerObj.siteId || '',
    blockName: data.blockName || 'Block A',
    levelName: data.levelName || 'Level 1',
    status,
    checkIn: isWorkDay ? data.checkIn || '08:00 AM' : '—',
    checkOut: status === 'Present' ? data.checkOut || '05:00 PM' : status === 'Half Day' ? data.checkOut || '01:00 PM' : '—',
    workingHours: Math.round(workingHours * 10) / 10,
    overtime: Math.round(overtime * 10) / 10,
    payableDays,
  };

  let entry = await Attendance.findOne({ managerId, workerId: workerObj.id, date });
  if (entry) {
    Object.assign(entry, entryPayload);
    await entry.save();
  } else {
    entry = await Attendance.create({
      id: generateUniqueId('ATT'),
      ...entryPayload,
    });
  }

  const [workersAll, attendanceAll, projectsAll] = await Promise.all([
    Worker.find({ managerId }),
    Attendance.find({ managerId }).sort({ date: -1 }),
    Project.find({ managerId }),
  ]);
  const costs = computeLabourCosts({ workers: workersAll, attendance: attendanceAll, projects: projectsAll });

  res.status(201).json({ success: true, data: { entry, costs } });
});

export const createAllocation = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};

  if (!data.projectId || !data.trade) {
    return res.status(400).json({ success: false, error: 'Project and trade are required.' });
  }

  const projectObj = await Project.findOne({ id: data.projectId, managerId });
  if (!projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const existingConflict = await Allocation.findOne({
    managerId,
    projectId: projectObj.id,
    blockId: data.blockId || '',
    levelId: data.levelId || '',
    shift: data.shift || 'Morning',
    trade: data.trade,
  });

  if (existingConflict) {
    return res.status(409).json({
      success: false,
      error: `Overlap conflict: ${data.trade} team already assigned to this Zone & Shift.`,
    });
  }

  const reqWorkers = parseInt(data.requiredWorkers, 10) || 1;
  const allocWorkers = parseInt(data.allocatedWorkers, 10) || reqWorkers;

  const allocation = await Allocation.create({
    id: generateUniqueId('ALC'),
    managerId,
    projectId: projectObj.id,
    projectName: projectObj.name,
    blockId: data.blockId || '',
    blockName: data.blockName || 'Block A',
    levelId: data.levelId || '',
    levelName: data.levelName || 'Level 1',
    taskId: data.taskId || '',
    taskName: data.taskName || 'Site Activity',
    trade: data.trade,
    requiredWorkers: reqWorkers,
    allocatedWorkers: allocWorkers,
    assignedWorkerIds: data.assignedWorkerIds || [],
    supervisor: data.supervisor || req.user.name,
    shift: data.shift || 'Morning',
    date: data.date || new Date().toISOString().split('T')[0],
    status: allocWorkers < reqWorkers ? 'Shortage' : 'Assigned',
  });

  res.status(201).json({ success: true, data: { allocation } });
});

export const updateAllocation = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  const allocation = await Allocation.findOneAndUpdate(
    { id, managerId },
    { $set: updates },
    { new: true }
  );

  if (!allocation) {
    return res.status(404).json({ success: false, error: 'Allocation not found.' });
  }

  res.json({ success: true, data: { allocation } });
});
