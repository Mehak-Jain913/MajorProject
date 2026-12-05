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
import { asyncHandler } from '../utils/asyncHandler.js';

const computeStockStatus = (qty, minimumStock = 0, reorderLevel = 0) => {
  if (qty <= 0) return 'Out of Stock';
  if (qty < minimumStock) return 'Critical';
  if (qty < reorderLevel) return 'Low Stock';
  if (qty < reorderLevel * 1.2) return 'Monitor';
  return 'Healthy';
};

export const getMaterialsBootstrap = asyncHandler(async (_req, res) => {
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
    Material.find(),
    Inventory.find(),
    StockMovement.find().sort({ date: -1 }),
    MaterialRequest.find().sort({ createdAt: -1 }),
    Consumption.find().sort({ date: -1 }),
    Wastage.find().sort({ date: -1 }),
    MaterialAlert.find(),
    MaterialMeta.findOne({ key: 'intelligence' }),
    MaterialMeta.findOne({ key: 'costSnapshot' }),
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

export const recordStockIn = asyncHandler(async (req, res) => {
  const data = req.body || {};
  const qty = parseFloat(data.quantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Quantity must be greater than 0.' });
  }

  const materialObj = (await Material.findOne({ id: data.materialId })) || (await Material.findOne());
  if (!materialObj) {
    return res.status(404).json({ success: false, error: 'Material not found.' });
  }

  const projectId = data.projectId || 'PRJ-001';
  const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

  const movement = await StockMovement.create({
    id: data.movementId || `MOV-${Date.now()}`,
    materialId: materialObj.id,
    materialName: materialObj.name,
    projectId,
    projectName: data.projectName || 'Sunrise Heights',
    blockId: data.blockId || 'BLK-101',
    blockName: data.blockName || 'Storage Yard',
    levelId: data.levelId || '',
    levelName: data.levelName || '',
    taskId: '',
    taskName: '',
    type: 'RECEIVED',
    quantity: qty,
    unit: materialObj.unit,
    reference: data.reference || `GRN-2026-${Math.floor(100 + Math.random() * 900)}`,
    actor: data.supplier || 'Site Logistics',
    date: nowStamp,
    notes: data.notes || 'Stock in recorded.',
  });

  let inv = await Inventory.findOne({ materialId: materialObj.id, projectId });
  if (inv) {
    const updatedQty = (inv.quantityAvailable || 0) + qty;
    inv.quantityAvailable = updatedQty;
    inv.lastUpdated = nowStamp.slice(0, 16);
    inv.status = computeStockStatus(updatedQty, inv.minimumStock, inv.reorderLevel);
    await inv.save();
  } else {
    inv = await Inventory.create({
      id: `INV-${Date.now()}`,
      materialId: materialObj.id,
      materialCode: materialObj.code,
      materialName: materialObj.name,
      category: materialObj.category,
      unit: materialObj.unit,
      projectId,
      projectName: data.projectName || 'Sunrise Heights',
      blockId: data.blockId || 'BLK-101',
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
      status: 'Healthy',
      unitPrice: materialObj.unitPrice,
    });
  }

  res.status(201).json({ success: true, data: { movement, inventory: inv } });
});

export const issueMaterial = asyncHandler(async (req, res) => {
  const data = req.body || {};
  const qty = parseFloat(data.quantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Quantity must be greater than 0.' });
  }

  const inv = await Inventory.findOne({ materialId: data.materialId, projectId: data.projectId });
  if (!inv || inv.quantityAvailable < qty) {
    return res.status(400).json({
      success: false,
      error: `Insufficient available stock. Available: ${inv?.quantityAvailable || 0} ${inv?.unit || 'units'}, Requested: ${qty}.`,
    });
  }

  const materialObj = (await Material.findOne({ id: data.materialId })) || (await Material.findOne());
  const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

  inv.quantityAvailable -= qty;
  inv.lastUpdated = nowStamp.slice(0, 16);
  inv.status = computeStockStatus(inv.quantityAvailable, inv.minimumStock, inv.reorderLevel);
  await inv.save();

  const movement = await StockMovement.create({
    id: data.movementId || `MOV-${Date.now()}`,
    materialId: data.materialId,
    materialName: materialObj.name,
    projectId: data.projectId,
    projectName: data.projectName || 'Sunrise Heights',
    blockId: data.blockId || '',
    blockName: data.blockName || 'Block A',
    levelId: data.levelId || '',
    levelName: data.levelName || 'General Floor',
    taskId: data.taskId || '',
    taskName: data.taskName || 'Site Task',
    type: 'ISSUED',
    quantity: qty,
    unit: materialObj.unit,
    reference: data.reference || `REQ-2026-${Math.floor(100 + Math.random() * 900)}`,
    actor: data.requestedBy || 'Site Supervisor',
    date: nowStamp,
    notes: data.notes || 'Issued for site execution.',
  });

  const consumption = await Consumption.create({
    id: data.consumptionId || `CNS-${Date.now()}`,
    date: new Date().toISOString().split('T')[0],
    materialId: data.materialId,
    materialName: materialObj.name,
    projectId: data.projectId,
    projectName: data.projectName || 'Sunrise Heights',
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
    recordedBy: data.requestedBy || 'Site Supervisor',
  });

  res.status(201).json({ success: true, data: { inventory: inv, movement, consumption } });
});

export const createMaterialRequest = asyncHandler(async (req, res) => {
  const data = req.body || {};
  const qty = parseFloat(data.requestedQuantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Requested Quantity must be greater than 0.' });
  }

  const materialObj = (await Material.findOne({ id: data.materialId })) || (await Material.findOne());
  const requestDoc = await MaterialRequest.create({
    id: data.id || `REQ-2026-${Math.floor(100 + Math.random() * 900)}`,
    materialId: data.materialId,
    materialName: materialObj?.name || data.materialName || 'Material',
    projectId: data.projectId || 'PRJ-001',
    projectName: data.projectName || 'Sunrise Heights',
    blockId: data.blockId || '',
    blockName: data.blockName || 'Site Area',
    levelId: data.levelId || '',
    levelName: data.levelName || '',
    taskId: data.taskId || '',
    taskName: data.taskName || '',
    requestedQuantity: qty,
    unit: materialObj?.unit || data.unit || 'pcs',
    requestedBy: data.requestedBy || 'David Miller',
    priority: data.priority || 'Medium',
    date: new Date().toISOString().split('T')[0],
    requiredDate: data.requiredDate || new Date().toISOString().split('T')[0],
    status: 'Pending Approval',
    notes: data.notes || '',
  });

  res.status(201).json({ success: true, data: { request: requestDoc } });
});

export const updateMaterialRequestStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  const requestDoc = await MaterialRequest.findOneAndUpdate(
    { id },
    { $set: { status } },
    { new: true }
  );

  if (!requestDoc) {
    return res.status(404).json({ success: false, error: 'Material request not found.' });
  }

  res.json({ success: true, data: { request: requestDoc } });
});

export const recordConsumption = asyncHandler(async (req, res) => {
  const data = req.body || {};
  const planned = parseFloat(data.plannedQuantity) || 0;
  const actual = parseFloat(data.actualQuantity) || 0;
  const variance = actual - planned;
  const variancePct = planned > 0 ? Math.round((variance / planned) * 100 * 10) / 10 : 0;

  const materialObj = (await Material.findOne({ id: data.materialId })) || (await Material.findOne());
  const entry = await Consumption.create({
    id: data.id || `CNS-${Date.now()}`,
    date: data.date || new Date().toISOString().split('T')[0],
    materialId: data.materialId,
    materialName: materialObj?.name || 'Material',
    projectId: data.projectId || 'PRJ-001',
    projectName: data.projectName || 'Sunrise Heights',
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
    unit: materialObj?.unit || 'pcs',
    recordedBy: data.recordedBy || 'Site Supervisor',
  });

  res.status(201).json({ success: true, data: { consumption: entry } });
});

export const recordWastage = asyncHandler(async (req, res) => {
  const data = req.body || {};
  const qty = parseFloat(data.quantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Quantity must be greater than 0.' });
  }

  const materialObj = (await Material.findOne({ id: data.materialId })) || (await Material.findOne());
  const wastageDoc = await Wastage.create({
    id: data.id || `WST-${Date.now()}`,
    materialId: data.materialId,
    materialName: materialObj?.name || 'Material',
    projectId: data.projectId || 'PRJ-001',
    projectName: data.projectName || 'Sunrise Heights',
    blockId: data.blockId || '',
    blockName: data.blockName || 'Site Storage',
    quantity: qty,
    unit: materialObj?.unit || 'pcs',
    reason: data.reason || 'Handling loss',
    reportedBy: data.reportedBy || 'Site Supervisor',
    date: new Date().toISOString().split('T')[0],
    estimatedCost: Math.round(qty * (materialObj?.unitPrice || 100)),
  });

  const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const inv = await Inventory.findOne({ materialId: data.materialId, projectId: data.projectId });
  if (inv) {
    inv.quantityAvailable = Math.max(0, (inv.quantityAvailable || 0) - qty);
    inv.lastUpdated = nowStamp.slice(0, 16);
    inv.status = computeStockStatus(inv.quantityAvailable, inv.minimumStock, inv.reorderLevel);
    await inv.save();
  }

  const movement = await StockMovement.create({
    id: data.movementId || `MOV-${Date.now()}`,
    materialId: data.materialId,
    materialName: materialObj?.name || 'Material',
    projectId: data.projectId || 'PRJ-001',
    projectName: data.projectName || 'Sunrise Heights',
    blockId: data.blockId || '',
    blockName: data.blockName || 'Site Storage',
    type: 'WASTAGE',
    quantity: qty,
    unit: materialObj?.unit || 'pcs',
    reference: wastageDoc.id,
    actor: data.reportedBy || 'Site Supervisor',
    date: nowStamp,
    notes: `Wastage reported due to ${data.reason}.`,
  });

  res.status(201).json({ success: true, data: { wastage: wastageDoc, inventory: inv, movement } });
});
