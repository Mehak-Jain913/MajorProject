import mongoose from 'mongoose';
import { createSchemaOptions } from './schemaOptions.js';

const supplierSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    supplierCode: { type: String, required: true, index: true },
    name: { type: String, required: true },
    projectIds: { type: [String], default: [] },
    status: { type: String, default: 'Active' },
  },
  createSchemaOptions()
);

const purchaseRequestSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    prNumber: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    materialId: { type: String, required: true, index: true },
    requestedQuantity: { type: Number, required: true },
    status: { type: String, default: 'Pending Approval' },
  },
  createSchemaOptions()
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    poNumber: { type: String, required: true, index: true },
    supplierId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    status: { type: String, default: 'Sent to Supplier' },
  },
  createSchemaOptions()
);

const deliverySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    deliveryNumber: { type: String, required: true, index: true },
    poId: { type: String, default: '', index: true },
    supplierId: { type: String, default: '' },
    projectId: { type: String, default: '', index: true },
    status: { type: String, default: 'Scheduled' },
  },
  createSchemaOptions()
);

const grnSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    grnNumber: { type: String, required: true, index: true },
    poId: { type: String, default: '' },
    deliveryId: { type: String, default: '' },
    projectId: { type: String, default: '', index: true },
    status: { type: String, default: 'Draft' },
  },
  createSchemaOptions()
);

const procurementAlertSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    severity: { type: String, default: 'warning' },
    title: { type: String, required: true },
  },
  createSchemaOptions()
);

export const Supplier = mongoose.model('Supplier', supplierSchema);
export const PurchaseRequest = mongoose.model('PurchaseRequest', purchaseRequestSchema);
export const PurchaseOrder = mongoose.model('PurchaseOrder', purchaseOrderSchema);
export const Delivery = mongoose.model('Delivery', deliverySchema);
export const GRN = mongoose.model('GRN', grnSchema);
export const ProcurementAlert = mongoose.model('ProcurementAlert', procurementAlertSchema);
