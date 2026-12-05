import {
  Supplier,
  PurchaseRequest,
  PurchaseOrder,
  Delivery,
  GRN,
  ProcurementAlert,
} from '../models/ProcurementModels.js';
import { Material, Inventory, StockMovement } from '../models/MaterialModels.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProcurementBootstrap = asyncHandler(async (_req, res) => {
  const [suppliers, purchaseRequests, purchaseOrders, deliveries, grns, alerts] = await Promise.all([
    Supplier.find().sort({ createdAt: -1 }),
    PurchaseRequest.find().sort({ createdAt: -1 }),
    PurchaseOrder.find().sort({ createdAt: -1 }),
    Delivery.find().sort({ createdAt: -1 }),
    GRN.find().sort({ createdAt: -1 }),
    ProcurementAlert.find(),
  ]);

  res.json({
    success: true,
    data: { suppliers, purchaseRequests, purchaseOrders, deliveries, grns, alerts },
  });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const data = req.body || {};
  const count = await Supplier.countDocuments();
  const id = data.id || `SUP-${100 + count + 1}`;
  const supplierCode =
    data.supplierCode || `SUP-${(data.name || 'VEN').slice(0, 2).toUpperCase()}-0${count + 1}`;

  const supplier = await Supplier.create({
    id,
    supplierCode,
    name: data.name || 'New Supplier',
    category: data.category || 'General Construction Materials',
    primaryMaterials: data.primaryMaterials || [],
    contactPerson: data.contactPerson || '',
    phone: data.phone || '',
    email: data.email || '',
    address: data.address || '',
    gstNumber: data.gstNumber || '',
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

  res.status(201).json({ success: true, data: { supplier } });
});

export const createPurchaseRequest = asyncHandler(async (req, res) => {
  const prData = req.body || {};
  const qty = parseFloat(prData.requestedQuantity) || 0;
  if (qty <= 0) {
    return res.status(400).json({ success: false, error: 'Requested quantity must be greater than 0.' });
  }
  if (!prData.materialId || !prData.projectId) {
    return res.status(400).json({ success: false, error: 'Material and Project are required.' });
  }

  const materialObj = (await Material.findOne({ id: prData.materialId })) || {
    name: prData.materialName || 'Material',
    unit: prData.unit || 'pcs',
  };

  const count = await PurchaseRequest.countDocuments();
  const nextNum = 100 + count + 1;
  const id = prData.id || `PR-${nextNum}`;
  const prNumber = prData.prNumber || `PR-2026-${nextNum}`;

  const purchaseRequest = await PurchaseRequest.create({
    id,
    prNumber,
    projectId: prData.projectId,
    projectName: prData.projectName || 'Sunrise Heights',
    blockId: prData.blockId || '',
    blockName: prData.blockName || 'Block A',
    levelId: prData.levelId || '',
    levelName: prData.levelName || 'Ground Floor',
    taskId: prData.taskId || '',
    taskName: prData.taskName || '',
    requestedBy: prData.requestedBy || 'Site Supervisor',
    materialId: prData.materialId,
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

  res.status(201).json({ success: true, data: { purchaseRequest } });
});

export const updatePurchaseRequestStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  const purchaseRequest = await PurchaseRequest.findOneAndUpdate(
    { $or: [{ id }, { prNumber: id }] },
    { $set: { status } },
    { new: true }
  );

  if (!purchaseRequest) {
    return res.status(404).json({ success: false, error: 'Purchase Request not found.' });
  }

  res.json({ success: true, data: { purchaseRequest } });
});

export const createPurchaseOrder = asyncHandler(async (req, res) => {
  const poData = req.body || {};
  if (!poData.supplierId) {
    return res.status(400).json({ success: false, error: 'Please select a supplier.' });
  }
  if (!Array.isArray(poData.items) || poData.items.length === 0) {
    return res.status(400).json({ success: false, error: 'At least one item is required.' });
  }

  const supplierObj = await Supplier.findOne({ id: poData.supplierId });
  const poCount = await PurchaseOrder.countDocuments();
  const nextNum = 200 + poCount + 1;
  const id = poData.id || `PO-${nextNum}`;
  const poNumber = poData.poNumber || `PO-2026-${nextNum}`;

  const items = poData.items.map((item) => {
    const q = parseFloat(item.quantity) || 0;
    const p = parseFloat(item.unitPrice) || 0;
    const sub = q * p;
    const taxRate = item.taxRate !== undefined ? parseFloat(item.taxRate) : 18;
    const total = sub + (sub * taxRate) / 100;
    return {
      materialId: item.materialId,
      materialName: item.materialName || 'Material',
      quantity: q,
      unit: item.unit || 'pcs',
      unitPrice: p,
      taxRate,
      total,
    };
  });

  const subtotal = items.reduce((acc, curr) => acc + curr.quantity * curr.unitPrice, 0);
  const tax = items.reduce((acc, curr) => acc + (curr.quantity * curr.unitPrice * curr.taxRate) / 100, 0);
  const totalAmount = subtotal + tax;

  const purchaseOrder = await PurchaseOrder.create({
    id,
    poNumber,
    purchaseRequestId: poData.purchaseRequestId || '',
    supplierId: poData.supplierId,
    supplierName: supplierObj?.name || poData.supplierName || 'Supplier',
    projectId: poData.projectId || 'PRJ-001',
    projectName: poData.projectName || 'Sunrise Heights',
    items,
    orderDate: new Date().toISOString().split('T')[0],
    expectedDeliveryDate:
      poData.expectedDeliveryDate || new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    deliveryAddress: poData.deliveryAddress || 'Site Central Depot',
    subtotal,
    tax,
    totalAmount,
    status: 'Sent to Supplier',
    paymentStatus: 'Pending Invoice',
    notes: poData.notes || '',
  });

  if (poData.purchaseRequestId) {
    await PurchaseRequest.findOneAndUpdate(
      { $or: [{ id: poData.purchaseRequestId }, { prNumber: poData.purchaseRequestId }] },
      { $set: { status: 'Converted to PO' } }
    );
  }

  const delCount = await Delivery.countDocuments();
  const nextDelNum = 300 + delCount + 1;
  const firstItem = items[0] || {};
  const delivery = await Delivery.create({
    id: poData.deliveryId || `DEL-${nextDelNum}`,
    deliveryNumber: `DEL-2026-${nextDelNum}`,
    poId: id,
    poNumber,
    supplierId: poData.supplierId,
    supplierName: supplierObj?.name || 'Supplier',
    projectId: poData.projectId || 'PRJ-001',
    projectName: poData.projectName || 'Sunrise Heights',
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

  res.status(201).json({ success: true, data: { purchaseOrder, delivery } });
});

export const approvePurchaseOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const purchaseOrder = await PurchaseOrder.findOneAndUpdate(
    { $or: [{ id }, { poNumber: id }] },
    { $set: { status: 'Approved' } },
    { new: true }
  );

  if (!purchaseOrder) {
    return res.status(404).json({ success: false, error: 'Purchase Order not found.' });
  }

  res.json({ success: true, data: { purchaseOrder } });
});

export const updateDelivery = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const statusData = req.body || {};
  const delivery = await Delivery.findOne({ $or: [{ id }, { deliveryNumber: id }] });

  if (!delivery) {
    return res.status(404).json({ success: false, error: 'Delivery record not found.' });
  }

  const updatedStatus = typeof statusData === 'string' ? statusData : statusData.status || delivery.status;
  const deliveredQty =
    statusData.deliveredQuantity !== undefined
      ? parseFloat(statusData.deliveredQuantity)
      : delivery.deliveredQuantity;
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

  res.json({ success: true, data: { delivery } });
});

export const createGRN = asyncHandler(async (req, res) => {
  const grnData = req.body || {};
  const count = await GRN.countDocuments();
  const nextNum = 400 + count + 1;
  const id = grnData.id || `GRN-${nextNum}`;
  const grnNumber = grnData.grnNumber || `GRN-2026-${nextNum}`;

  const items = (grnData.items || []).map((item) => {
    const rec = parseFloat(item.receivedQuantity) || 0;
    const acc = parseFloat(item.acceptedQuantity) || 0;
    const rej = parseFloat(item.rejectedQuantity) || 0;
    return {
      materialId: item.materialId,
      materialName: item.materialName || 'Material',
      unit: item.unit || 'pcs',
      orderedQuantity: parseFloat(item.orderedQuantity) || rec,
      receivedQuantity: rec,
      acceptedQuantity: acc,
      rejectedQuantity: rej,
      remarks: item.remarks || '',
    };
  });

  const grn = await GRN.create({
    id,
    grnNumber,
    poId: grnData.poId || '',
    poNumber: grnData.poNumber || '',
    deliveryId: grnData.deliveryId || '',
    supplierId: grnData.supplierId || '',
    supplierName: grnData.supplierName || 'Supplier',
    projectId: grnData.projectId || 'PRJ-001',
    projectName: grnData.projectName || 'Sunrise Heights',
    receivedDate: grnData.receivedDate || new Date().toISOString().split('T')[0],
    receivedBy: grnData.receivedBy || 'Site Inspector',
    qualityStatus: grnData.qualityStatus || 'Under Inspection',
    inspectionNotes: grnData.inspectionNotes || '',
    status: 'Draft',
    items,
  });

  res.status(201).json({ success: true, data: { grn } });
});

export const postGRN = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const targetGRN = await GRN.findOne({ $or: [{ id }, { grnNumber: id }] });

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

    const materialObj = (await Material.findOne({ id: item.materialId })) || (await Material.findOne());
    if (!materialObj) continue;

    await StockMovement.create({
      id: `MOV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      materialId: materialObj.id,
      materialName: materialObj.name,
      projectId: targetGRN.projectId,
      projectName: targetGRN.projectName,
      blockId: 'BLK-101',
      blockName: 'Storage Yard',
      type: 'RECEIVED',
      quantity: acceptedQty,
      unit: materialObj.unit,
      reference: targetGRN.grnNumber,
      actor: targetGRN.supplierName || 'Supplier',
      date: nowStamp,
      notes: `GRN Posted: ${targetGRN.inspectionNotes || 'Accepted stock entered inventory.'}`,
    });

    const inv = await Inventory.findOne({ materialId: materialObj.id, projectId: targetGRN.projectId });
    if (inv) {
      inv.quantityAvailable = (inv.quantityAvailable || 0) + acceptedQty;
      inv.lastUpdated = nowStamp.slice(0, 16);
      inv.status =
        inv.quantityAvailable <= 0
          ? 'Out of Stock'
          : inv.quantityAvailable < inv.minimumStock
            ? 'Critical'
            : inv.quantityAvailable < inv.reorderLevel
              ? 'Low Stock'
              : 'Healthy';
      await inv.save();
    }
  }

  targetGRN.status = 'Posted';
  if (targetGRN.qualityStatus === 'Under Inspection') {
    targetGRN.qualityStatus = 'Accepted';
  }
  await targetGRN.save();

  if (targetGRN.poId) {
    await PurchaseOrder.findOneAndUpdate(
      { $or: [{ id: targetGRN.poId }, { poNumber: targetGRN.poId }] },
      { $set: { status: 'Delivered', paymentStatus: 'Pending Invoice' } }
    );
  }

  if (targetGRN.deliveryId) {
    const del = await Delivery.findOne({
      $or: [{ id: targetGRN.deliveryId }, { deliveryNumber: targetGRN.deliveryId }],
    });
    if (del) {
      del.status = 'Delivered';
      del.deliveredQuantity = del.orderedQuantity;
      del.remainingQuantity = 0;
      del.actualDate = new Date().toISOString().split('T')[0];
      await del.save();
    }
  }

  res.json({ success: true, data: { grn: targetGRN } });
});
