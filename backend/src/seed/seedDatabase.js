import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import {
  Project,
  Block,
  Level,
  Phase,
  Milestone,
  Task,
  ProjectActivity,
} from '../models/ProjectModels.js';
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
import {
  Worker,
  Contractor,
  Attendance,
  Allocation,
  Productivity,
  LabourMeta,
} from '../models/LabourModels.js';
import {
  Supplier,
  PurchaseRequest,
  PurchaseOrder,
  Delivery,
  GRN,
  ProcurementAlert,
} from '../models/ProcurementModels.js';
import {
  DailyReport,
  WorkProgress,
  SiteIssue,
  SafetyIncident,
  SiteActivity,
  SiteEvidence,
  TomorrowPlan,
  SiteAlert,
} from '../models/SiteOperationsModels.js';
import { Notification } from '../models/Notification.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedDataPath = path.join(__dirname, 'seedData.json');

const loadSeedData = () => JSON.parse(fs.readFileSync(seedDataPath, 'utf8'));

/**
 * Clears and seeds all MongoDB collections with initial BuildOps datasets.
 */
export const seedAllCollections = async () => {
  const data = loadSeedData();
  const defaultPasswordHash = await bcrypt.hash('password123', 10);

  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Block.deleteMany({}),
    Level.deleteMany({}),
    Phase.deleteMany({}),
    Milestone.deleteMany({}),
    Task.deleteMany({}),
    ProjectActivity.deleteMany({}),
    Material.deleteMany({}),
    Inventory.deleteMany({}),
    StockMovement.deleteMany({}),
    MaterialRequest.deleteMany({}),
    Consumption.deleteMany({}),
    Wastage.deleteMany({}),
    MaterialAlert.deleteMany({}),
    MaterialMeta.deleteMany({}),
    Worker.deleteMany({}),
    Contractor.deleteMany({}),
    Attendance.deleteMany({}),
    Allocation.deleteMany({}),
    Productivity.deleteMany({}),
    LabourMeta.deleteMany({}),
    Supplier.deleteMany({}),
    PurchaseRequest.deleteMany({}),
    PurchaseOrder.deleteMany({}),
    Delivery.deleteMany({}),
    GRN.deleteMany({}),
    ProcurementAlert.deleteMany({}),
    DailyReport.deleteMany({}),
    WorkProgress.deleteMany({}),
    SiteIssue.deleteMany({}),
    SafetyIncident.deleteMany({}),
    SiteActivity.deleteMany({}),
    SiteEvidence.deleteMany({}),
    TomorrowPlan.deleteMany({}),
    SiteAlert.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const userDocs = (data.users || []).map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    passwordHash: defaultPasswordHash,
    role: u.role,
    roleName: u.roleName,
    jobTitle: u.jobTitle,
    avatarInitials: u.avatarInitials,
  }));

  await Promise.all([
    User.insertMany(userDocs),
    Project.insertMany(data.projects || []),
    Block.insertMany(data.blocks || []),
    Level.insertMany(data.levels || []),
    Phase.insertMany(data.phases || []),
    Milestone.insertMany(data.milestones || []),
    Task.insertMany(data.tasks || []),
    ProjectActivity.insertMany(data.projectActivities || []),
    Material.insertMany(data.materials || []),
    Inventory.insertMany(data.inventory || []),
    StockMovement.insertMany(data.stockMovements || []),
    MaterialRequest.insertMany(data.materialRequests || []),
    Consumption.insertMany(data.consumption || []),
    Wastage.insertMany(data.wastage || []),
    MaterialAlert.insertMany(data.materialAlerts || []),
    MaterialMeta.insertMany([
      { key: 'intelligence', data: data.materialIntelligence || [] },
      { key: 'costSnapshot', data: data.materialCostSnapshot || {} },
    ]),
    Worker.insertMany(data.workers || []),
    Contractor.insertMany(data.contractors || []),
    Attendance.insertMany(data.attendance || []),
    Allocation.insertMany(data.allocations || []),
    Productivity.insertMany(data.productivity || []),
    LabourMeta.insertMany([
      { key: 'costs', data: data.labourCosts || {} },
      { key: 'alerts', data: data.labourAlerts || [] },
      { key: 'intelligence', data: data.labourIntelligence || [] },
    ]),
    Supplier.insertMany(data.suppliers || []),
    PurchaseRequest.insertMany(data.purchaseRequests || []),
    PurchaseOrder.insertMany(data.purchaseOrders || []),
    Delivery.insertMany(data.deliveries || []),
    GRN.insertMany(data.grns || []),
    ProcurementAlert.insertMany(data.procurementAlerts || []),
    DailyReport.insertMany(data.dailyReports || []),
    WorkProgress.insertMany(data.workProgress || []),
    SiteIssue.insertMany(data.siteIssues || []),
    SafetyIncident.insertMany(data.safetyIncidents || []),
    SiteActivity.insertMany(data.siteActivities || []),
    SiteEvidence.insertMany(data.siteEvidence || []),
    TomorrowPlan.insertMany(data.tomorrowPlans || []),
    SiteAlert.insertMany(data.siteAlerts || []),
    Notification.insertMany(data.notifications || []),
  ]);

  console.log('Seeded BuildOps MongoDB database successfully.');
};

/**
 * Seeds MongoDB on first server boot if Users or Projects collections are empty.
 */
export const ensureSeeded = async () => {
  const [userCount, projectCount] = await Promise.all([
    User.countDocuments(),
    Project.countDocuments(),
  ]);

  if (userCount === 0 || projectCount === 0) {
    console.log('Empty BuildOps collections detected. Running initial seed...');
    await seedAllCollections();
  }
};

// Allow running directly via `npm run seed`
const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  connectDB()
    .then(() => seedAllCollections())
    .then(async () => {
      await mongoose.connection.close();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await mongoose.connection.close();
      process.exit(1);
    });
}
