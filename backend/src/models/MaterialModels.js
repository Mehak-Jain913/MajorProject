import mongoose from 'mongoose';
import { createSchemaOptions } from './schemaOptions.js';

const materialSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    code: { type: String, required: true, index: true },
    name: { type: String, required: true },
    category: { type: String, default: 'Other' },
    unit: { type: String, default: 'pcs' },
    reorderLevel: { type: Number, default: 0, min: 0 },
    minimumStock: { type: Number, default: 0, min: 0 },
    unitPrice: { type: Number, default: 0, min: 0 },
    defaultSupplier: { type: String, default: '' },
    description: { type: String, default: '' },
  },
  createSchemaOptions()
);

const inventorySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    materialId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    quantityAvailable: { type: Number, default: 0, min: 0 },
    reorderLevel: { type: Number, default: 0, min: 0 },
    minimumStock: { type: Number, default: 0, min: 0 },
    status: { type: String, default: 'Healthy' },
  },
  createSchemaOptions()
);

const stockMovementSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    materialId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    quantity: { type: Number, required: true },
    date: { type: String, default: '' },
  },
  createSchemaOptions()
);

const materialRequestSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    materialId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    requestedQuantity: { type: Number, required: true },
    status: { type: String, default: 'Pending Approval' },
  },
  createSchemaOptions()
);

const consumptionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    materialId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    plannedQuantity: { type: Number, default: 0, min: 0 },
    actualQuantity: { type: Number, default: 0, min: 0 },
    date: { type: String, default: '' },
  },
  createSchemaOptions()
);

const wastageSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    materialId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    quantity: { type: Number, required: true },
    reason: { type: String, default: 'Handling loss' },
    date: { type: String, default: '' },
  },
  createSchemaOptions()
);

const materialAlertSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    managerId: { type: String, required: true, index: true },
    projectId: { type: String, default: '', index: true },
    severity: { type: String, default: 'warning' },
    title: { type: String, required: true },
  },
  createSchemaOptions()
);

const materialMetaSchema = new mongoose.Schema(
  {
    managerId: { type: String, required: true, index: true },
    key: { type: String, required: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  createSchemaOptions()
);

materialMetaSchema.index({ managerId: 1, key: 1 }, { unique: true });

export const Material = mongoose.model('Material', materialSchema);
export const Inventory = mongoose.model('Inventory', inventorySchema);
export const StockMovement = mongoose.model('StockMovement', stockMovementSchema);
export const MaterialRequest = mongoose.model('MaterialRequest', materialRequestSchema);
export const Consumption = mongoose.model('Consumption', consumptionSchema);
export const Wastage = mongoose.model('Wastage', wastageSchema);
export const MaterialAlert = mongoose.model('MaterialAlert', materialAlertSchema);
export const MaterialMeta = mongoose.model('MaterialMeta', materialMetaSchema);
