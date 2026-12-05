import {
  Material,
  Inventory,
  StockMovement,
  MaterialRequest,
  Consumption,
  Wastage,
  MaterialAlert,
  MaterialMeta,
} from '../models/MaterialModels.js';
import { Project } from '../models/ProjectModels.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueId } from '../utils/idGenerator.js';
import { createManagerNotification } from '../utils/notificationService.js';
import { parseFiniteNumber } from '../utils/validation.js';

const computeStockStatus = (qty, minimumStock = 0, reorderLevel = 0) => {
  if (qty <= 0) return 'Out of Stock';
  if (qty < minimumStock) return 'Critical';
  if (qty < reorderLevel) return 'Low Stock';
  if (qty < reorderLevel * 1.2) return 'Monitor';
  return 'Healthy';
};

export const getMaterialsBootstrap = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const [
    materials,
    inventory,
    stockMovements,
    requests,
    consumption,
    wastage,
    alerts,
    intelligenceDoc,
    costSnapshotDoc,
  ] = await Promise.all([
    Material.find({ managerId }).sort({ createdAt: -1 }),
    Inventory.find({ managerId }),
    StockMovement.find({ managerId }).sort({ date: -1 }),
    MaterialRequest.find({ managerId }).sort({ createdAt: -1 }),
    Consumption.find({ managerId }).sort({ date: -1 }),
    Wastage.find({ managerId }).sort({ date: -1 }),
    MaterialAlert.find({ managerId }),
    MaterialMeta.findOne({ managerId, key: 'intelligence' }),
    MaterialMeta.findOne({ managerId, key: 'costSnapshot' }),
  ]);

  res.json({
    success: true,
    data: {
      materials,
      inventory,
      stockMovements,
      requests,
      consumption,
      wastage,
      alerts,
      intelligence: intelligenceDoc?.data || [],
      costSnapshot: costSnapshotDoc?.data || {},
    },
  });
});

export const createMaterial = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};

  if (!data.name || !String(data.name).trim()) {
    return res.status(400).json({ success: false, error: 'Material name is required.' });
  }

  const unitPriceVal = data.unitPrice !== undefined && data.unitPrice !== '' ? parseFiniteNumber(data.unitPrice) : 0;
  if (Number.isNaN(unitPriceVal) || unitPriceVal < 0) {
    return res.status(400).json({ success: false, error: 'Material unit price cannot be negative.' });
  }
  const reorderVal = data.reorderLevel !== undefined && data.reorderLevel !== '' ? parseFiniteNumber(data.reorderLevel) : 0;
  const minStockVal = data.minimumStock !== undefined && data.minimumStock !== '' ? parseFiniteNumber(data.minimumStock) : 0;
  if (Number.isNaN(reorderVal) || reorderVal < 0 || Number.isNaN(minStockVal) || minStockVal < 0) {
    return res.status(400).json({ success: false, error: 'Stock thresholds cannot be negative.' });
  }
  const initQtyVal = data.initialQuantity !== undefined && data.initialQuantity !== '' ? parseFiniteNumber(data.initialQuantity) : 0;
  if (Number.isNaN(initQtyVal) || initQtyVal < 0) {
    return res.status(400).json({ success: false, error: 'Initial stock quantity cannot be negative.' });
  }
  if (data.projectId && data.initialQuantity !== undefined && data.initialQuantity !== '' && initQtyVal <= 0) {
    return res.status(400).json({ success: false, error: 'Initial stock quantity must be greater than 0.' });
  }

  const count = await Material.countDocuments({ managerId });
  const id = generateUniqueId('MAT');
  const code = String(data.code || `MAT-${String(count + 1).padStart(3, '0')}`).trim();

  const material = await Material.create({
    id,
    managerId,
    code,
    name: String(data.name).trim(),
    category: data.category || 'Other',
    unit: data.unit || 'bags',
    reorderLevel: reorderVal,
    minimumStock: minStockVal,
    unitPrice: unitPriceVal,
    defaultSupplier: String(data.defaultSupplier || '').trim(),
    description: String(data.description || '').trim(),
  });

  if (data.projectId && initQtyVal > 0) {
    const project = await Project.findOne({ id: data.projectId, managerId });
    if (project) {
      const qty = initQtyVal;
      const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
      await Inventory.create({
        id: generateUniqueId('INV'),
        managerId,
        materialId: material.id,
        materialCode: material.code,
        materialName: material.name,
        category: material.category,
        unit: material.unit,
        projectId: project.id,
        projectName: project.name,
        blockId: '',
        blockName: 'Storage Yard',
        locationName: 'Main Site Store',
        quantityAvailable: qty,
        quantityReserved: 0,
        quantityInTransit: 0,
        reorderLevel: material.reorderLevel,
        minimumStock: material.minimumStock,
        averageDailyConsumption: 0,
        estimatedDaysRemaining: 30,
        lastUpdated: nowStamp.slice(0, 16),
        status: computeStockStatus(qty, material.minimumStock, material.reorderLevel),
        unitPrice: material.unitPrice,
      });
    }
  }

  res.status(201).json({ success: true, data: { material } });
});

export const updateMaterial = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  if (updates.unitPrice !== undefined) {
    const p = parseFiniteNumber(updates.unitPrice);
    if (Number.isNaN(p) || p < 0) {
      return res.status(400).json({ success: false, error: 'Unit price cannot be negative.' });
    }
    updates.unitPrice = p;
  }
  if (updates.reorderLevel !== undefined) {
    const r = parseFiniteNumber(updates.reorderLevel);
    if (Number.isNaN(r) || r < 0) {
      return res.status(400).json({ success: false, error: 'Reorder level cannot be negative.' });
    }
    updates.reorderLevel = r;
  }
  if (updates.minimumStock !== undefined) {
    const m = parseFiniteNumber(updates.minimumStock);
    if (Number.isNaN(m) || m < 0) {
      return res.status(400).json({ success: false, error: 'Minimum stock cannot be negative.' });
    }
    updates.minimumStock = m;
  }

  const material = await Material.findOneAndUpdate(
    { id, managerId },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!material) {
    return res.status(404).json({ success: false, error: 'Material not found.' });
  }

  res.json({ success: true, data: { material } });
});

export const deleteMaterial = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;

  const material = await Material.findOneAndDelete({ id, managerId });
  if (!material) {
    return res.status(404).json({ success: false, error: 'Material not found.' });
  }

  await Inventory.deleteMany({ managerId, materialId: id });
  res.json({ success: true, data: { deletedId: id } });
});

export const recordStockIn = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};
  const qty = parseFloat(data.quantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Quantity must be greater than 0.' });
  }

  const materialObj = await Material.findOne({ id: data.materialId, managerId });
  if (!materialObj) {
    return res.status(404).json({ success: false, error: 'Material not found in your workspace.' });
  }

  const projectObj = await Project.findOne({ id: data.projectId, managerId });
  if (!projectObj) {
    return res.status(404).json({ success: false, error: 'Target project not found in your workspace.' });
  }

  const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

  const movement = await StockMovement.create({
    id: generateUniqueId('MOV'),
    managerId,
    materialId: materialObj.id,
    materialName: materialObj.name,
    projectId: projectObj.id,
    projectName: projectObj.name,
    blockId: data.blockId || '',
    blockName: data.blockName || 'Storage Yard',
    levelId: data.levelId || '',
    levelName: data.levelName || '',
    taskId: '',
    taskName: '',
    type: 'RECEIVED',
    quantity: qty,
    unit: materialObj.unit,
    reference: data.reference || `GRN-${Date.now().toString().slice(-6)}`,
    actor: data.supplier || req.user.name,
    date: nowStamp,
    notes: data.notes || 'Stock in recorded.',
  });

  let inv = await Inventory.findOne({ managerId, materialId: materialObj.id, projectId: projectObj.id });
  if (inv) {
    const updatedQty = (inv.quantityAvailable || 0) + qty;
    inv.quantityAvailable = updatedQty;
    inv.lastUpdated = nowStamp.slice(0, 16);
    inv.status = computeStockStatus(updatedQty, inv.minimumStock, inv.reorderLevel);
    await inv.save();
  } else {
    inv = await Inventory.create({
      id: generateUniqueId('INV'),
      managerId,
      materialId: materialObj.id,
      materialCode: materialObj.code,
      materialName: materialObj.name,
      category: materialObj.category,
      unit: materialObj.unit,
      projectId: projectObj.id,
      projectName: projectObj.name,
      blockId: data.blockId || '',
      blockName: data.blockName || 'Storage Yard',
      locationName: data.locationName || `${data.blockName || 'Yard'} Store`,
      quantityAvailable: qty,
      quantityReserved: 0,
      quantityInTransit: 0,
      reorderLevel: materialObj.reorderLevel,
      minimumStock: materialObj.minimumStock,
      averageDailyConsumption: 10,
      estimatedDaysRemaining: Math.round(qty / 10),
      lastUpdated: nowStamp.slice(0, 16),
      status: computeStockStatus(qty, materialObj.minimumStock, materialObj.reorderLevel),
      unitPrice: materialObj.unitPrice,
    });
  }

  res.status(201).json({ success: true, data: { movement, inventory: inv } });
});

export const issueMaterial = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};
  const qty = parseFloat(data.quantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Quantity must be greater than 0.' });
  }

  const materialObj = await Material.findOne({ id: data.materialId, managerId });
  if (!materialObj) {
    return res.status(404).json({ success: false, error: 'Material not found in your workspace.' });
  }

  const projectObj = await Project.findOne({ id: data.projectId, managerId });
  if (!projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const inv = await Inventory.findOne({ managerId, materialId: materialObj.id, projectId: projectObj.id });
  if (!inv || inv.quantityAvailable < qty) {
    return res.status(400).json({
      success: false,
      error: `Insufficient available stock. Available: ${inv?.quantityAvailable || 0} ${inv?.unit || materialObj.unit}, Requested: ${qty}.`,
    });
  }

  const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

  inv.quantityAvailable -= qty;
  inv.lastUpdated = nowStamp.slice(0, 16);
  inv.status = computeStockStatus(inv.quantityAvailable, inv.minimumStock, inv.reorderLevel);
  await inv.save();

  const movement = await StockMovement.create({
    id: generateUniqueId('MOV'),
    managerId,
    materialId: materialObj.id,
    materialName: materialObj.name,
    projectId: projectObj.id,
    projectName: projectObj.name,
    blockId: data.blockId || '',
    blockName: data.blockName || 'Block A',
    levelId: data.levelId || '',
    levelName: data.levelName || 'General Floor',
    taskId: data.taskId || '',
    taskName: data.taskName || 'Site Task',
    type: 'ISSUED',
    quantity: qty,
    unit: materialObj.unit,
    reference: data.reference || `ISS-${Date.now().toString().slice(-6)}`,
    actor: data.requestedBy || req.user.name,
    date: nowStamp,
    notes: data.notes || 'Issued for site execution.',
  });

  const consumption = await Consumption.create({
    id: generateUniqueId('CNS'),
    managerId,
    date: new Date().toISOString().split('T')[0],
    materialId: materialObj.id,
    materialName: materialObj.name,
    projectId: projectObj.id,
    projectName: projectObj.name,
    blockId: data.blockId || '',
    blockName: data.blockName || 'Block A',
    levelId: data.levelId || '',
    levelName: data.levelName || 'Level 1',
    taskId: data.taskId || '',
    taskName: data.taskName || 'Site Execution',
    plannedQuantity: Math.round(qty * 0.9),
    actualQuantity: qty,
    variance: Math.round(qty * 0.1 * 10) / 10,
    variancePercentage: 10.0,
    unit: materialObj.unit,
    recordedBy: data.requestedBy || req.user.name,
  });

  if (inv.status === 'Critical' || inv.status === 'Low Stock' || inv.status === 'Out of Stock') {
    await createManagerNotification({
      managerId,
      title: `Low Material Stock: ${materialObj.name}`,
      message: `${materialObj.name} at ${projectObj.name} is ${inv.status} (${inv.quantityAvailable} ${materialObj.unit} remaining).`,
      type: 'warning',
      category: 'material',
      link: '/materials/inventory',
      eventKey: `low-stock-${materialObj.id}-${projectObj.id}`,
    });
  }

  res.status(201).json({ success: true, data: { inventory: inv, movement, consumption } });
});

export const createMaterialRequest = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};
  const qty = parseFloat(data.requestedQuantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Requested Quantity must be greater than 0.' });
  }

  const materialObj = await Material.findOne({ id: data.materialId, managerId });
  if (!materialObj) {
    return res.status(404).json({ success: false, error: 'Material not found in your workspace.' });
  }

  const projectObj = await Project.findOne({ id: data.projectId, managerId });
  if (!projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const requestDoc = await MaterialRequest.create({
    id: generateUniqueId('REQ'),
    managerId,
    materialId: materialObj.id,
    materialName: materialObj.name,
    projectId: projectObj.id,
    projectName: projectObj.name,
    blockId: data.blockId || '',
    blockName: data.blockName || 'Site Area',
    levelId: data.levelId || '',
    levelName: data.levelName || '',
    taskId: data.taskId || '',
    taskName: data.taskName || '',
    requestedQuantity: qty,
    unit: materialObj.unit,
    requestedBy: data.requestedBy || req.user.name,
    priority: data.priority || 'Medium',
    date: new Date().toISOString().split('T')[0],
    requiredDate: data.requiredDate || new Date().toISOString().split('T')[0],
    status: 'Pending Approval',
    notes: data.notes || '',
  });

  await createManagerNotification({
    managerId,
    title: 'Material Request Submitted',
    message: `Requested ${qty} ${materialObj.unit} of ${materialObj.name} for ${projectObj.name}.`,
    type: 'info',
    category: 'material',
    link: '/materials/requests',
  });

  res.status(201).json({ success: true, data: { request: requestDoc } });
});

export const updateMaterialRequestStatus = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { status } = req.body || {};

  const requestDoc = await MaterialRequest.findOneAndUpdate(
    { id, managerId },
    { $set: { status } },
    { new: true }
  );

  if (!requestDoc) {
    return res.status(404).json({ success: false, error: 'Material request not found.' });
  }

  await createManagerNotification({
    managerId,
    title: `Material Request ${status}`,
    message: `Request for ${requestDoc.requestedQuantity} ${requestDoc.unit} of ${requestDoc.materialName} was marked ${status}.`,
    type: status === 'Approved' ? 'success' : 'warning',
    category: 'material',
    link: '/materials/requests',
  });

  res.json({ success: true, data: { request: requestDoc } });
});

export const recordConsumption = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};
  const planned = data.plannedQuantity !== undefined && data.plannedQuantity !== '' ? parseFiniteNumber(data.plannedQuantity) : 0;
  const actual = parseFiniteNumber(data.actualQuantity);
  if (Number.isNaN(planned) || planned < 0) {
    return res.status(400).json({ success: false, error: 'Planned quantity cannot be negative.' });
  }
  if (Number.isNaN(actual) || actual <= 0) {
    return res.status(400).json({ success: false, error: 'Actual consumed quantity must be greater than 0.' });
  }
  const variance = actual - planned;
  const variancePct = planned > 0 ? Math.round((variance / planned) * 100 * 10) / 10 : 0;

  const materialObj = await Material.findOne({ id: data.materialId, managerId });
  if (!materialObj) {
    return res.status(404).json({ success: false, error: 'Material not found in your workspace.' });
  }
  const projectObj = await Project.findOne({ id: data.projectId, managerId });
  if (!projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const entry = await Consumption.create({
    id: generateUniqueId('CNS'),
    managerId,
    date: data.date || new Date().toISOString().split('T')[0],
    materialId: materialObj.id,
    materialName: materialObj.name,
    projectId: projectObj.id,
    projectName: projectObj.name,
    blockId: data.blockId || '',
    blockName: data.blockName || 'Block A',
    levelId: data.levelId || '',
    levelName: data.levelName || 'Ground Floor',
    taskId: data.taskId || '',
    taskName: data.taskName || 'Construction Task',
    plannedQuantity: planned,
    actualQuantity: actual,
    variance: Math.round(variance * 10) / 10,
    variancePercentage: variancePct,
    unit: materialObj.unit,
    recordedBy: data.recordedBy || req.user.name,
  });

  res.status(201).json({ success: true, data: { consumption: entry } });
});

export const recordWastage = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};
  const qty = parseFloat(data.quantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Quantity must be greater than 0.' });
  }

  const materialObj = await Material.findOne({ id: data.materialId, managerId });
  if (!materialObj) {
    return res.status(404).json({ success: false, error: 'Material not found in your workspace.' });
  }
  const projectObj = await Project.findOne({ id: data.projectId, managerId });
  if (!projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const wastageDoc = await Wastage.create({
    id: generateUniqueId('WST'),
    managerId,
    materialId: materialObj.id,
    materialName: materialObj.name,
    projectId: projectObj.id,
    projectName: projectObj.name,
    blockId: data.blockId || '',
    blockName: data.blockName || 'Site Storage',
    quantity: qty,
    unit: materialObj.unit,
    reason: data.reason || 'Handling loss',
    reportedBy: data.reportedBy || req.user.name,
    date: new Date().toISOString().split('T')[0],
    estimatedCost: Math.round(qty * (materialObj.unitPrice || 0)),
  });

  const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const inv = await Inventory.findOne({ managerId, materialId: materialObj.id, projectId: projectObj.id });
  if (inv) {
    inv.quantityAvailable = Math.max(0, (inv.quantityAvailable || 0) - qty);
    inv.lastUpdated = nowStamp.slice(0, 16);
    inv.status = computeStockStatus(inv.quantityAvailable, inv.minimumStock, inv.reorderLevel);
    await inv.save();
  }

  const movement = await StockMovement.create({
    id: generateUniqueId('MOV'),
    managerId,
    materialId: materialObj.id,
    materialName: materialObj.name,
    projectId: projectObj.id,
    projectName: projectObj.name,
    blockId: data.blockId || '',
    blockName: data.blockName || 'Site Storage',
    type: 'WASTAGE',
    quantity: qty,
    unit: materialObj.unit,
    reference: wastageDoc.id,
    actor: data.reportedBy || req.user.name,
    date: nowStamp,
    notes: `Wastage reported due to ${data.reason || 'Handling loss'}.`,
  });

  res.status(201).json({ success: true, data: { wastage: wastageDoc, inventory: inv, movement } });
});
