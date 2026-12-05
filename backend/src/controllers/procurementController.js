import {
  Supplier,
  PurchaseRequest,
  PurchaseOrder,
  Delivery,
  GRN,
  ProcurementAlert,
} from '../models/ProcurementModels.js';
import { Material, Inventory, StockMovement } from '../models/MaterialModels.js';
import { Project } from '../models/ProjectModels.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueId } from '../utils/idGenerator.js';
import { createManagerNotification } from '../utils/notificationService.js';
import { getTodayLocalISO, isValidISODate, parseFiniteNumber } from '../utils/validation.js';

const computeStockStatus = (qty, minimumStock = 0, reorderLevel = 0) => {
  if (qty <= 0) return 'Out of Stock';
  if (qty < minimumStock) return 'Critical';
  if (qty < reorderLevel) return 'Low Stock';
  if (qty < reorderLevel * 1.2) return 'Monitor';
  return 'Healthy';
};

export const getProcurementBootstrap = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const [suppliers, purchaseRequests, purchaseOrders, deliveries, grns, alerts] = await Promise.all([
    Supplier.find({ managerId }).sort({ createdAt: -1 }),
    PurchaseRequest.find({ managerId }).sort({ createdAt: -1 }),
    PurchaseOrder.find({ managerId }).sort({ createdAt: -1 }),
    Delivery.find({ managerId }).sort({ createdAt: -1 }),
    GRN.find({ managerId }).sort({ createdAt: -1 }),
    ProcurementAlert.find({ managerId }),
  ]);

  res.json({
    success: true,
    data: { suppliers, purchaseRequests, purchaseOrders, deliveries, grns, alerts },
  });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const data = req.body || {};

  if (!data.name || !String(data.name).trim()) {
    return res.status(400).json({ success: false, error: 'Supplier name is required.' });
  }

  const projectIds = Array.isArray(data.projectIds) ? data.projectIds : [];
  if (projectIds.length > 0) {
    const ownedProjects = await Project.find({ managerId, id: { $in: projectIds } });
    if (ownedProjects.length !== projectIds.length) {
      return res.status(403).json({
        success: false,
        error: 'One or more associated projects do not belong to your workspace.',
      });
    }
  }

  const count = await Supplier.countDocuments({ managerId });
  const id = generateUniqueId('SUP');
  const supplierCode =
    data.supplierCode || `SUP-${String(data.name).trim().slice(0, 2).toUpperCase()}-${String(count + 1).padStart(2, '0')}`;

  const supplier = await Supplier.create({
    id,
    managerId,
    supplierCode,
    name: String(data.name).trim(),
    category: data.category || 'General Construction Materials',
    primaryMaterials: data.primaryMaterials || [],
    projectIds,
    contactPerson: String(data.contactPerson || '').trim(),
    phone: String(data.phone || '').trim(),
    email: String(data.email || '').trim().toLowerCase(),
    address: String(data.address || '').trim(),
    gstNumber: String(data.gstNumber || '').trim(),
    status: data.status || 'Active',
    rating: 5.0,
    totalOrders: 0,
    completedOrders: 0,
    delayedOrders: 0,
    totalProcurementValue: 0,
    averageDeliveryDays: 2.0,
    qualityScore: 100,
    reliabilityScore: 100,
    lastOrderDate: new Date().toISOString().split('T')[0],
  });

  await createManagerNotification({
    managerId,
    title: 'Supplier Registered',
    message: `Vendor "${supplier.name}" (${supplierCode}) added to your supplier directory.`,
    type: 'success',
    category: 'procurement',
    link: `/suppliers/${supplier.id}`,
  });

  res.status(201).json({ success: true, data: { supplier } });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { managerId: _ignoredManager, id: _ignoredId, ...updates } = req.body || {};

  if (Array.isArray(updates.projectIds)) {
    const ownedProjects = await Project.find({ managerId, id: { $in: updates.projectIds } });
    if (ownedProjects.length !== updates.projectIds.length) {
      return res.status(403).json({
        success: false,
        error: 'One or more associated projects do not belong to your workspace.',
      });
    }
  }

  const supplier = await Supplier.findOneAndUpdate(
    { $or: [{ id }, { supplierCode: id }], managerId },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!supplier) {
    return res.status(404).json({ success: false, error: 'Supplier not found.' });
  }

  res.json({ success: true, data: { supplier } });
});

export const deleteSupplier = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;

  const supplier = await Supplier.findOneAndDelete({
    $or: [{ id }, { supplierCode: id }],
    managerId,
  });

  if (!supplier) {
    return res.status(404).json({ success: false, error: 'Supplier not found.' });
  }

  res.json({ success: true, data: { deletedId: supplier.id } });
});

export const createPurchaseRequest = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const prData = req.body || {};
  const qty = parseFloat(prData.requestedQuantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Requested quantity must be greater than 0.' });
  }
  if (!prData.materialId || !prData.projectId) {
    return res.status(400).json({ success: false, error: 'Material and Project are required.' });
  }

  if (prData.requiredBy) {
    if (!isValidISODate(prData.requiredBy) || prData.requiredBy < getTodayLocalISO()) {
      return res.status(400).json({
        success: false,
        error: 'Required by date cannot be in the past.',
      });
    }
  }

  const [materialObj, projectObj] = await Promise.all([
    Material.findOne({ id: prData.materialId, managerId }),
    Project.findOne({ id: prData.projectId, managerId }),
  ]);

  if (!materialObj) {
    return res.status(404).json({ success: false, error: 'Material not found in your workspace.' });
  }
  if (!projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const count = await PurchaseRequest.countDocuments({ managerId });
  const nextNum = 100 + count + 1;
  const id = generateUniqueId('PR');
  const prNumber = `PR-${new Date().getFullYear()}-${nextNum}`;

  const purchaseRequest = await PurchaseRequest.create({
    id,
    managerId,
    prNumber,
    projectId: projectObj.id,
    projectName: projectObj.name,
    blockId: prData.blockId || '',
    blockName: prData.blockName || 'Block A',
    levelId: prData.levelId || '',
    levelName: prData.levelName || 'Ground Floor',
    taskId: prData.taskId || '',
    taskName: prData.taskName || '',
    requestedBy: prData.requestedBy || req.user.name,
    materialId: materialObj.id,
    materialName: materialObj.name,
    requestedQuantity: qty,
    unit: prData.unit || materialObj.unit || 'pcs',
    requiredBy: prData.requiredBy || new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
    priority: prData.priority || 'Medium',
    reason: prData.reason || 'Site requirement',
    notes: prData.notes || '',
    status: 'Pending Approval',
    createdDate: new Date().toISOString().split('T')[0],
  });

  await createManagerNotification({
    managerId,
    title: `Purchase Request ${prNumber}`,
    message: `PR submitted for ${qty} ${purchaseRequest.unit} of ${materialObj.name} (${projectObj.name}).`,
    type: 'info',
    category: 'procurement',
    link: '/procurement/requests',
  });

  res.status(201).json({ success: true, data: { purchaseRequest } });
});

export const updatePurchaseRequestStatus = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const { status } = req.body || {};

  const purchaseRequest = await PurchaseRequest.findOneAndUpdate(
    { $or: [{ id }, { prNumber: id }], managerId },
    { $set: { status } },
    { new: true }
  );

  if (!purchaseRequest) {
    return res.status(404).json({ success: false, error: 'Purchase Request not found.' });
  }

  res.json({ success: true, data: { purchaseRequest } });
});

export const createPurchaseOrder = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const poData = req.body || {};
  if (!poData.supplierId) {
    return res.status(400).json({ success: false, error: 'Please select a supplier.' });
  }
  if (!poData.projectId) {
    return res.status(400).json({ success: false, error: 'Please select a project.' });
  }
  if (!Array.isArray(poData.items) || poData.items.length === 0) {
    return res.status(400).json({ success: false, error: 'At least one item is required.' });
  }

  const [supplierObj, projectObj] = await Promise.all([
    Supplier.findOne({ id: poData.supplierId, managerId }),
    Project.findOne({ id: poData.projectId, managerId }),
  ]);

  if (!supplierObj) {
    return res.status(404).json({ success: false, error: 'Supplier not found in your workspace.' });
  }
  if (!projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const poCount = await PurchaseOrder.countDocuments({ managerId });
  const nextNum = 200 + poCount + 1;
  const id = generateUniqueId('PO');
  const poNumber = `PO-${new Date().getFullYear()}-${nextNum}`;

  const items = [];
  for (const item of poData.items) {
    const q = parseFiniteNumber(item.quantity);
    const p = parseFiniteNumber(item.unitPrice);
    const taxRate = item.taxRate !== undefined && item.taxRate !== '' ? parseFiniteNumber(item.taxRate) : 18;
    if (Number.isNaN(q) || q <= 0) {
      return res.status(400).json({ success: false, error: 'Ordered quantity must be greater than 0.' });
    }
    if (Number.isNaN(p) || p < 0) {
      return res.status(400).json({ success: false, error: 'Item unit price cannot be negative.' });
    }
    if (Number.isNaN(taxRate) || taxRate < 0 || taxRate > 100) {
      return res.status(400).json({ success: false, error: 'Tax rate must be between 0% and 100%.' });
    }
    const sub = q * p;
    const total = sub + (sub * taxRate) / 100;
    items.push({
      materialId: item.materialId,
      materialName: item.materialName || 'Material',
      quantity: q,
      unit: item.unit || 'pcs',
      unitPrice: p,
      taxRate,
      total,
    });
  }

  const subtotal = items.reduce((acc, curr) => acc + curr.quantity * curr.unitPrice, 0);
  const tax = items.reduce((acc, curr) => acc + (curr.quantity * curr.unitPrice * curr.taxRate) / 100, 0);
  const totalAmount = subtotal + tax;

  const purchaseOrder = await PurchaseOrder.create({
    id,
    managerId,
    poNumber,
    purchaseRequestId: poData.purchaseRequestId || '',
    supplierId: supplierObj.id,
    supplierName: supplierObj.name,
    projectId: projectObj.id,
    projectName: projectObj.name,
    items,
    orderDate: new Date().toISOString().split('T')[0],
    expectedDeliveryDate:
      poData.expectedDeliveryDate || new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    deliveryAddress: poData.deliveryAddress || `${projectObj.name} Site Depot`,
    subtotal,
    tax,
    totalAmount,
    status: 'Sent to Supplier',
    paymentStatus: 'Pending Invoice',
    notes: poData.notes || '',
  });

  if (poData.purchaseRequestId) {
    await PurchaseRequest.findOneAndUpdate(
      { $or: [{ id: poData.purchaseRequestId }, { prNumber: poData.purchaseRequestId }], managerId },
      { $set: { status: 'Converted to PO' } }
    );
  }

  await Supplier.updateOne(
    { id: supplierObj.id, managerId },
    {
      $inc: { totalOrders: 1, totalProcurementValue: Math.round(totalAmount) },
      $set: { lastOrderDate: new Date().toISOString().split('T')[0] },
    }
  );

  const delCount = await Delivery.countDocuments({ managerId });
  const nextDelNum = 300 + delCount + 1;
  const firstItem = items[0] || {};
  const delivery = await Delivery.create({
    id: generateUniqueId('DEL'),
    managerId,
    deliveryNumber: `DEL-${new Date().getFullYear()}-${nextDelNum}`,
    poId: id,
    poNumber,
    supplierId: supplierObj.id,
    supplierName: supplierObj.name,
    projectId: projectObj.id,
    projectName: projectObj.name,
    materialId: firstItem.materialId,
    materialName: firstItem.materialName,
    unit: firstItem.unit,
    orderedQuantity: firstItem.quantity,
    deliveredQuantity: 0,
    remainingQuantity: firstItem.quantity,
    expectedDate: purchaseOrder.expectedDeliveryDate,
    actualDate: '',
    vehicleNumber: 'Pending Dispatch',
    driverName: 'Unassigned',
    status: 'Scheduled',
  });

  await createManagerNotification({
    managerId,
    title: `Purchase Order ${poNumber} Issued`,
    message: `PO sent to ${supplierObj.name} for ${projectObj.name} (₹${Math.round(totalAmount).toLocaleString('en-IN')}).`,
    type: 'info',
    category: 'procurement',
    link: '/procurement/orders',
  });

  res.status(201).json({ success: true, data: { purchaseOrder, delivery } });
});

export const approvePurchaseOrder = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const purchaseOrder = await PurchaseOrder.findOneAndUpdate(
    { $or: [{ id }, { poNumber: id }], managerId },
    { $set: { status: 'Approved' } },
    { new: true }
  );

  if (!purchaseOrder) {
    return res.status(404).json({ success: false, error: 'Purchase Order not found.' });
  }

  res.json({ success: true, data: { purchaseOrder } });
});

export const updateDelivery = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const statusData = req.body || {};
  const delivery = await Delivery.findOne({ $or: [{ id }, { deliveryNumber: id }], managerId });

  if (!delivery) {
    return res.status(404).json({ success: false, error: 'Delivery record not found.' });
  }

  const updatedStatus = typeof statusData === 'string' ? statusData : statusData.status || delivery.status;
  let deliveredQty = delivery.deliveredQuantity;
  if (statusData.deliveredQuantity !== undefined) {
    const dq = parseFiniteNumber(statusData.deliveredQuantity);
    if (Number.isNaN(dq) || dq < 0) {
      return res.status(400).json({ success: false, error: 'Delivered quantity cannot be negative.' });
    }
    deliveredQty = dq;
  }
  const remainingQty = Math.max(0, (delivery.orderedQuantity || 0) - (deliveredQty || 0));

  delivery.status = updatedStatus;
  delivery.deliveredQuantity = deliveredQty;
  delivery.remainingQuantity = remainingQty;
  delivery.actualDate =
    statusData.actualDate ||
    delivery.actualDate ||
    (updatedStatus === 'Delivered' ? new Date().toISOString().split('T')[0] : '');
  delivery.vehicleNumber = statusData.vehicleNumber || delivery.vehicleNumber;
  delivery.driverName = statusData.driverName || delivery.driverName;

  await delivery.save();

  if (updatedStatus === 'Delayed') {
    await createManagerNotification({
      managerId,
      title: `Delivery Delayed: ${delivery.deliveryNumber}`,
      message: `Shipment from ${delivery.supplierName} for ${delivery.projectName} is marked Delayed.`,
      type: 'warning',
      category: 'procurement',
      link: '/procurement/deliveries',
      eventKey: `delayed-delivery-${delivery.id}`,
    });
  }

  res.json({ success: true, data: { delivery } });
});

export const createGRN = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const grnData = req.body || {};

  if (!grnData.projectId) {
    return res.status(400).json({ success: false, error: 'Project is required for GRN.' });
  }

  const projectObj = await Project.findOne({ id: grnData.projectId, managerId });
  if (!projectObj) {
    return res.status(404).json({ success: false, error: 'Project not found in your workspace.' });
  }

  const count = await GRN.countDocuments({ managerId });
  const nextNum = 400 + count + 1;
  const id = generateUniqueId('GRN');
  const grnNumber = `GRN-${new Date().getFullYear()}-${nextNum}`;

  const items = [];
  for (const item of grnData.items || []) {
    const rec = parseFiniteNumber(item.receivedQuantity);
    const acc = parseFiniteNumber(item.acceptedQuantity);
    const rej = item.rejectedQuantity !== undefined && item.rejectedQuantity !== '' ? parseFiniteNumber(item.rejectedQuantity) : 0;
    if (Number.isNaN(rec) || rec <= 0) {
      return res.status(400).json({ success: false, error: 'Received quantity must be greater than 0.' });
    }
    if (Number.isNaN(acc) || acc < 0 || Number.isNaN(rej) || rej < 0) {
      return res.status(400).json({ success: false, error: 'Accepted and rejected quantities cannot be negative.' });
    }
    if (acc + rej > rec) {
      return res.status(400).json({ success: false, error: 'Accepted + Rejected quantities cannot exceed Received quantity.' });
    }
    items.push({
      materialId: item.materialId,
      materialName: item.materialName || 'Material',
      unit: item.unit || 'pcs',
      orderedQuantity: parseFloat(item.orderedQuantity) || rec,
      receivedQuantity: rec,
      acceptedQuantity: acc,
      rejectedQuantity: rej,
      remarks: item.remarks || '',
    });
  }

  const grn = await GRN.create({
    id,
    managerId,
    grnNumber,
    poId: grnData.poId || '',
    poNumber: grnData.poNumber || '',
    deliveryId: grnData.deliveryId || '',
    supplierId: grnData.supplierId || '',
    supplierName: grnData.supplierName || 'Supplier',
    projectId: projectObj.id,
    projectName: projectObj.name,
    receivedDate: grnData.receivedDate || new Date().toISOString().split('T')[0],
    receivedBy: grnData.receivedBy || req.user.name,
    qualityStatus: grnData.qualityStatus || 'Under Inspection',
    inspectionNotes: grnData.inspectionNotes || '',
    status: 'Draft',
    items,
  });

  res.status(201).json({ success: true, data: { grn } });
});

export const postGRN = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const { id } = req.params;
  const targetGRN = await GRN.findOne({ $or: [{ id }, { grnNumber: id }], managerId });

  if (!targetGRN) {
    return res.status(404).json({ success: false, error: 'GRN not found.' });
  }
  if (targetGRN.status === 'Posted') {
    return res.status(400).json({ success: false, error: 'GRN is already posted.' });
  }

  const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const items = targetGRN.items || [];

  for (const item of items) {
    const acceptedQty = parseFloat(item.acceptedQuantity) || 0;
    if (acceptedQty <= 0) continue;

    const materialObj = await Material.findOne({ id: item.materialId, managerId });
    if (!materialObj) continue;

    await StockMovement.create({
      id: generateUniqueId('MOV'),
      managerId,
      materialId: materialObj.id,
      materialName: materialObj.name,
      projectId: targetGRN.projectId,
      projectName: targetGRN.projectName,
      blockId: '',
      blockName: 'Storage Yard',
      type: 'RECEIVED',
      quantity: acceptedQty,
      unit: materialObj.unit,
      reference: targetGRN.grnNumber,
      actor: targetGRN.supplierName || 'Supplier',
      date: nowStamp,
      notes: `GRN Posted: ${targetGRN.inspectionNotes || 'Accepted stock entered inventory.'}`,
    });

    const inv = await Inventory.findOne({
      managerId,
      materialId: materialObj.id,
      projectId: targetGRN.projectId,
    });
    if (inv) {
      inv.quantityAvailable = (inv.quantityAvailable || 0) + acceptedQty;
      inv.lastUpdated = nowStamp.slice(0, 16);
      inv.status = computeStockStatus(inv.quantityAvailable, inv.minimumStock, inv.reorderLevel);
      await inv.save();
    } else {
      await Inventory.create({
        id: generateUniqueId('INV'),
        managerId,
        materialId: materialObj.id,
        materialCode: materialObj.code,
        materialName: materialObj.name,
        category: materialObj.category,
        unit: materialObj.unit,
        projectId: targetGRN.projectId,
        projectName: targetGRN.projectName,
        blockId: '',
        blockName: 'Storage Yard',
        locationName: 'Main Site Store',
        quantityAvailable: acceptedQty,
        quantityReserved: 0,
        quantityInTransit: 0,
        reorderLevel: materialObj.reorderLevel,
        minimumStock: materialObj.minimumStock,
        averageDailyConsumption: 10,
        estimatedDaysRemaining: Math.round(acceptedQty / 10),
        lastUpdated: nowStamp.slice(0, 16),
        status: computeStockStatus(acceptedQty, materialObj.minimumStock, materialObj.reorderLevel),
        unitPrice: materialObj.unitPrice,
      });
    }
  }

  targetGRN.status = 'Posted';
  if (targetGRN.qualityStatus === 'Under Inspection') {
    targetGRN.qualityStatus = 'Accepted';
  }
  await targetGRN.save();

  if (targetGRN.poId) {
    await PurchaseOrder.findOneAndUpdate(
      { $or: [{ id: targetGRN.poId }, { poNumber: targetGRN.poId }], managerId },
      { $set: { status: 'Delivered', paymentStatus: 'Pending Invoice' } }
    );
  }

  if (targetGRN.supplierId) {
    await Supplier.updateOne(
      { id: targetGRN.supplierId, managerId },
      { $inc: { completedOrders: 1 } }
    );
  }

  if (targetGRN.deliveryId) {
    const del = await Delivery.findOne({
      $or: [{ id: targetGRN.deliveryId }, { deliveryNumber: targetGRN.deliveryId }],
      managerId,
    });
    if (del) {
      del.status = 'Delivered';
      del.deliveredQuantity = del.orderedQuantity;
      del.remainingQuantity = 0;
      del.actualDate = new Date().toISOString().split('T')[0];
      await del.save();
    }
  }

  await createManagerNotification({
    managerId,
    title: `GRN ${targetGRN.grnNumber} Posted`,
    message: `Accepted materials from ${targetGRN.supplierName} have been added to ${targetGRN.projectName} inventory.`,
    type: 'success',
    category: 'procurement',
    link: '/materials/inventory',
  });

  res.json({ success: true, data: { grn: targetGRN } });
});
