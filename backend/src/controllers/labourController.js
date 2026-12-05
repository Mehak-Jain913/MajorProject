import {
  Worker,
  Contractor,
  Attendance,
  Allocation,
  Productivity,
  LabourMeta,
} from '../models/LabourModels.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getLabourBootstrap = asyncHandler(async (_req, res) => {
  const [workers, contractors, attendance, allocations, productivity, costsDoc, alertsDoc, intelDoc] =
    await Promise.all([
      Worker.find().sort({ createdAt: -1 }),
      Contractor.find(),
      Attendance.find().sort({ date: -1 }),
      Allocation.find().sort({ createdAt: -1 }),
      Productivity.find(),
      LabourMeta.findOne({ key: 'costs' }),
      LabourMeta.findOne({ key: 'alerts' }),
      LabourMeta.findOne({ key: 'intelligence' }),
    ]);

  res.json({
    success: true,
    data: {
      workers,
      contractors,
      attendance,
      allocations,
      productivity,
      costs: costsDoc?.data || {},
      alerts: alertsDoc?.data || [],
      intelligence: intelDoc?.data || [],
    },
  });
});

export const createWorker = asyncHandler(async (req, res) => {
  const data = req.body || {};
  if (!data.name) {
    return res.status(400).json({ success: false, error: 'Worker name is required.' });
  }

  const count = await Worker.countDocuments();
  const nextCode = data.id || `WRK-${1000 + count + 1}`;
  const contractorObj =
    (await Contractor.findOne({ id: data.contractorId })) || (await Contractor.findOne());

  const worker = await Worker.create({
    id: nextCode,
    employeeCode: data.employeeCode || nextCode,
    name: data.name,
    phone: data.phone || '+91 98765-00000',
    trade: data.trade || 'Mason',
    skillLevel: data.skillLevel || 'Skilled',
    contractorId: data.contractorId || contractorObj?.id || 'CTR-101',
    contractorName: contractorObj?.name || 'Shree Build Contractors',
    projectId: data.projectId || 'PRJ-001',
    projectName: data.projectName || 'Sunrise Heights',
    status: data.status || 'Active',
    joiningDate: data.joiningDate || new Date().toISOString().split('T')[0],
    dailyRate: parseFloat(data.dailyRate) || 850,
    overtimeRate: parseFloat(data.overtimeRate) || 140,
    emergencyContact: data.emergencyContact || '+91 98765-99999',
  });

  res.status(201).json({ success: true, data: { worker } });
});

export const markAttendance = asyncHandler(async (req, res) => {
  const data = req.body || {};
  const workerObj = (await Worker.findOne({ id: data.workerId })) || (await Worker.findOne());
  if (!workerObj) {
    return res.status(404).json({ success: false, error: 'Worker not found.' });
  }

  const date = data.date || new Date().toISOString().split('T')[0];
  const workingHours = data.status === 'Present' ? parseFloat(data.workingHours || 8.0) : 0;
  const overtime = data.status === 'Present' ? Math.max(0, workingHours - 8.0) : 0;

  const entryPayload = {
    date,
    workerId: workerObj.id,
    workerName: workerObj.name,
    trade: workerObj.trade,
    projectId: data.projectId || workerObj.projectId,
    projectName: data.projectName || workerObj.projectName,
    blockName: data.blockName || 'Block A',
    levelName: data.levelName || 'Level 1',
    status: data.status || 'Present',
    checkIn: data.status === 'Present' ? data.checkIn || '08:00 AM' : '—',
    checkOut: data.status === 'Present' ? data.checkOut || '05:00 PM' : '—',
    workingHours: Math.round(workingHours * 10) / 10,
    overtime: Math.round(overtime * 10) / 10,
  };

  let entry = await Attendance.findOne({ workerId: workerObj.id, date });
  if (entry) {
    Object.assign(entry, entryPayload);
    await entry.save();
  } else {
    entry = await Attendance.create({
      id: data.id || `ATT-${Date.now()}`,
      ...entryPayload,
    });
  }

  res.status(201).json({ success: true, data: { entry } });
});

export const createAllocation = asyncHandler(async (req, res) => {
  const data = req.body || {};

  const existingConflict = await Allocation.findOne({
    projectId: data.projectId,
    blockId: data.blockId,
    levelId: data.levelId,
    shift: data.shift,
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
    id: data.id || `ALC-${Date.now()}`,
    projectId: data.projectId || 'PRJ-001',
    projectName: data.projectName || 'Sunrise Heights',
    blockId: data.blockId || 'BLK-101',
    blockName: data.blockName || 'Block A',
    levelId: data.levelId || 'LVL-101',
    levelName: data.levelName || 'Level 1',
    taskId: data.taskId || '',
    taskName: data.taskName || 'Site Activity',
    trade: data.trade,
    requiredWorkers: reqWorkers,
    allocatedWorkers: allocWorkers,
    assignedWorkerIds: data.assignedWorkerIds || [],
    supervisor: data.supervisor || 'David Miller',
    shift: data.shift || 'Morning',
    date: data.date || new Date().toISOString().split('T')[0],
    status: allocWorkers < reqWorkers ? 'Shortage' : 'Assigned',
  });

  res.status(201).json({ success: true, data: { allocation } });
});

export const updateAllocation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const allocation = await Allocation.findOneAndUpdate({ id }, { $set: req.body || {} }, { new: true });

  if (!allocation) {
    return res.status(404).json({ success: false, error: 'Allocation not found.' });
  }

  res.json({ success: true, data: { allocation } });
});
