import { Project, Phase, Task, ProjectActivity } from '../models/ProjectModels.js';
import { Site } from '../models/SiteModel.js';
import { Supervisor } from '../models/SupervisorModel.js';
import { Worker, Attendance, Allocation } from '../models/LabourModels.js';
import { Material, Inventory, MaterialRequest, Consumption } from '../models/MaterialModels.js';
import { Supplier, PurchaseRequest, PurchaseOrder, Delivery } from '../models/ProcurementModels.js';
import { SiteIssue, SafetyIncident, SiteActivity } from '../models/SiteOperationsModels.js';
import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const managerId = req.user.id;
  const requestedProjectId = req.query.projectId ? String(req.query.projectId) : '';

  const [
    projects,
    sites,
    supervisors,
    workers,
    attendance,
    allocations,
    materials,
    inventory,
    materialRequests,
    consumption,
    suppliers,
    purchaseRequests,
    purchaseOrders,
    deliveries,
    phases,
    tasks,
    projectActivities,
    siteActivities,
    siteIssues,
    safetyIncidents,
    unreadNotifications,
  ] = await Promise.all([
    Project.find({ managerId }).sort({ createdAt: -1 }),
    Site.find({ managerId }).sort({ createdAt: -1 }),
    Supervisor.find({ managerId }),
    Worker.find({ managerId }),
    Attendance.find({ managerId }).sort({ date: -1 }),
    Allocation.find({ managerId }),
    Material.find({ managerId }),
    Inventory.find({ managerId }),
    MaterialRequest.find({ managerId }),
    Consumption.find({ managerId }).sort({ date: -1 }),
    Supplier.find({ managerId }),
    PurchaseRequest.find({ managerId }),
    PurchaseOrder.find({ managerId }),
    Delivery.find({ managerId }),
    Phase.find({ managerId }),
    Task.find({ managerId }).sort({ createdAt: -1 }),
    ProjectActivity.find({ managerId }).sort({ createdAt: -1 }).limit(15),
    SiteActivity.find({ managerId }).sort({ createdAt: -1 }).limit(15),
    SiteIssue.find({ managerId }).sort({ createdAt: -1 }),
    SafetyIncident.find({ managerId }).sort({ createdAt: -1 }),
    Notification.countDocuments({ managerId, read: false }),
  ]);

  const selectedProject =
    (requestedProjectId && projects.find((p) => p.id === requestedProjectId || p.code === requestedProjectId)) ||
    projects[0] ||
    null;

  const projectFilterId = selectedProject?.id || null;
  const scopeByProject = (items) =>
    projectFilterId ? items.filter((item) => item.projectId === projectFilterId) : items;

  const scopedWorkers = scopeByProject(workers);
  const scopedAttendance = scopeByProject(attendance);
  const scopedAllocations = scopeByProject(allocations);
  const scopedInventory = scopeByProject(inventory);
  const scopedMaterialRequests = scopeByProject(materialRequests);
  const scopedConsumption = scopeByProject(consumption);
  const scopedPRs = scopeByProject(purchaseRequests);
  const scopedPOs = scopeByProject(purchaseOrders);
  const scopedDeliveries = scopeByProject(deliveries);
  const scopedPhases = scopeByProject(phases);
  const scopedTasks = scopeByProject(tasks);
  const scopedIssues = scopeByProject(siteIssues);
  const scopedSafety = scopeByProject(safetyIncidents);

  const todayStr = new Date().toISOString().split('T')[0];
  const latestAttendanceDate = scopedAttendance[0]?.date || todayStr;
  const latestDayAttendance = scopedAttendance.filter((a) => a.date === latestAttendanceDate);
  const presentToday = latestDayAttendance.filter((a) => a.status === 'Present').length;
  const totalWorkers = scopedWorkers.length;
  const attendanceRate = totalWorkers > 0 ? Math.round((presentToday / totalWorkers) * 100) : 0;
  const requiredTomorrow = scopedAllocations.reduce((sum, a) => sum + (Number(a.requiredWorkers) || 0), 0);
  const shortageCount = Math.max(0, requiredTomorrow - presentToday);

  const tradeMap = new Map();
  for (const w of scopedWorkers) {
    const t = w.trade || 'General';
    if (!tradeMap.has(t)) tradeMap.set(t, { trade: t, total: 0, present: 0, required: 0 });
    tradeMap.get(t).total += 1;
  }
  for (const a of latestDayAttendance) {
    if (a.status === 'Present') {
      const t = a.trade || 'General';
      if (!tradeMap.has(t)) tradeMap.set(t, { trade: t, total: 0, present: 0, required: 0 });
      tradeMap.get(t).present += 1;
    }
  }
  for (const alc of scopedAllocations) {
    const t = alc.trade || 'General';
    if (!tradeMap.has(t)) tradeMap.set(t, { trade: t, total: 0, present: 0, required: 0 });
    tradeMap.get(t).required += Number(alc.requiredWorkers) || 0;
  }
  const tradeBreakdown = Array.from(tradeMap.values()).map((entry) => {
    const reqCount = entry.required || entry.total;
    const pct = reqCount > 0 ? Math.min(100, Math.round((entry.present / reqCount) * 100)) : 0;
    return {
      trade: entry.trade,
      present: entry.present,
      required: reqCount,
      percentage: pct,
    };
  });

  const lowStockItems = scopedInventory.filter(
    (inv) => inv.status === 'Low Stock' || inv.status === 'Critical' || inv.status === 'Out of Stock'
  );
  const criticalStockItems = scopedInventory.filter(
    (inv) => inv.status === 'Critical' || inv.status === 'Out of Stock'
  );

  const materialStatus = scopedInventory.slice(0, 6).map((inv) => {
    const cap = Math.max(inv.reorderLevel ? inv.reorderLevel * 2 : 100, inv.quantityAvailable || 0, 1);
    const pct = Math.min(100, Math.round(((inv.quantityAvailable || 0) / cap) * 100));
    const status = inv.status || 'Healthy';
    return {
      id: inv.id,
      materialId: inv.materialId,
      name: inv.materialName,
      quantity: inv.quantityAvailable || 0,
      unit: inv.unit || 'units',
      status,
      percentage: pct,
      maxCapacity: Math.round(cap),
      badgeVariant:
        status === 'Critical' || status === 'Out of Stock'
          ? 'danger'
          : status === 'Low Stock' || status === 'Monitor'
            ? 'amber'
            : 'emerald',
      barVariant:
        status === 'Critical' || status === 'Out of Stock'
          ? 'danger'
          : status === 'Low Stock' || status === 'Monitor'
            ? 'amber'
            : 'emerald',
    };
  });

  const consumptionByMaterial = new Map();
  for (const c of scopedConsumption) {
    const name = c.materialName || c.materialId;
    if (!consumptionByMaterial.has(name)) {
      consumptionByMaterial.set(name, { label: name, planned: 0, actual: 0 });
    }
    const row = consumptionByMaterial.get(name);
    row.planned += Number(c.plannedQuantity) || 0;
    row.actual += Number(c.actualQuantity) || 0;
  }
  const materialConsumption = Array.from(consumptionByMaterial.values()).slice(0, 6);

  const pendingMaterialRequests = scopedMaterialRequests.filter((r) => r.status === 'Pending Approval').length;
  const pendingPRs = scopedPRs.filter((pr) => pr.status === 'Pending Approval' || pr.status === 'Draft').length;
  const activePOs = scopedPOs.filter(
    (po) => po.status === 'Sent to Supplier' || po.status === 'Approved' || po.status === 'Partially Delivered'
  ).length;
  const expectedDeliveries = scopedDeliveries.filter(
    (d) => d.status === 'Scheduled' || d.status === 'Dispatched' || d.status === 'In Transit'
  ).length;
  const delayedDeliveries = scopedDeliveries.filter((d) => d.status === 'Delayed').length;

  const openIssuesList = scopedIssues.filter((i) => i.status !== 'Closed' && i.status !== 'Resolved');
  const openSafetyList = scopedSafety.filter((s) => s.status !== 'Closed');

  // Derive real actionable alerts from manager's live data
  const alerts = [];
  for (const inv of criticalStockItems.slice(0, 3)) {
    alerts.push({
      id: `ALT-INV-${inv.id}`,
      title: `${inv.status}: ${inv.materialName}`,
      description: `Only ${inv.quantityAvailable} ${inv.unit} remaining at ${inv.projectName || 'site'} (Min: ${inv.minimumStock || inv.reorderLevel}).`,
      severity: 'critical',
      category: 'Materials',
      location: inv.projectName || 'Inventory',
      actionLabel: 'Manage Stock',
      actionRoute: '/materials/inventory',
    });
  }
  for (const del of scopedDeliveries.filter((d) => d.status === 'Delayed').slice(0, 2)) {
    alerts.push({
      id: `ALT-DEL-${del.id}`,
      title: `Delayed Delivery: ${del.deliveryNumber}`,
      description: `${del.materialName || 'Order'} from ${del.supplierName} is past expected date (${del.expectedDate || 'N/A'}).`,
      severity: 'warning',
      category: 'Procurement',
      location: del.projectName || 'Logistics',
      actionLabel: 'Track Delivery',
      actionRoute: '/procurement/deliveries',
    });
  }
  for (const iss of openIssuesList.filter((i) => i.priority === 'High' || i.priority === 'Critical').slice(0, 2)) {
    alerts.push({
      id: `ALT-ISS-${iss.id}`,
      title: iss.title,
      description: iss.description,
      severity: iss.priority === 'Critical' ? 'critical' : 'warning',
      category: 'Site Issues',
      location: iss.blockName || iss.projectName || 'Site',
      actionLabel: 'Inspect Issue',
      actionRoute: '/site/issues',
    });
  }

  const recentActivities = [
    ...projectActivities.map((a) => ({
      id: a.id,
      actor: a.actor,
      description: a.action,
      timestamp: a.timestamp,
      source: 'Project',
    })),
    ...siteActivities.map((a) => ({
      id: a.id,
      actor: a.actor,
      description: a.title || a.description,
      timestamp: a.timestamp,
      source: 'Site',
    })),
  ].slice(0, 8);

  const totalBudgetLakhs = projects.reduce((s, p) => s + (Number(p.budget) || 0), 0);
  const totalSpentLakhs = projects.reduce((s, p) => s + (Number(p.spent) || 0), 0);
  const inventoryValue = scopedInventory.reduce(
    (s, inv) => s + (Number(inv.quantityAvailable) || 0) * (Number(inv.unitPrice) || 0),
    0
  );

  res.json({
    success: true,
    data: {
      counts: {
        totalProjects: projects.length,
        activeProjects: projects.filter((p) => p.status !== 'Completed').length,
        totalSites: sites.length,
        activeSites: sites.filter((s) => s.status === 'Active').length,
        totalSupervisors: supervisors.length,
        activeSupervisors: supervisors.filter((s) => s.status === 'Active').length,
        totalWorkers: workers.length,
        activeWorkers: workers.filter((w) => w.status === 'Active').length,
        totalSuppliers: suppliers.length,
        totalMaterials: materials.length,
        inventoryItems: scopedInventory.length,
        lowStockCount: lowStockItems.length,
        criticalStockCount: criticalStockItems.length,
        pendingMaterialRequests,
        pendingPRs,
        activePOs,
        expectedDeliveries,
        delayedDeliveries,
        openIssues: openIssuesList.length,
        openSafetyIncidents: openSafetyList.length,
        unreadNotifications,
      },
      selectedProject,
      attendance: {
        totalWorkforce: totalWorkers,
        presentToday,
        attendanceRate,
        requiredTomorrow,
        shortageCount,
        tradeBreakdown,
      },
      materialStatus,
      materialConsumption,
      phases: scopedPhases,
      tasks: scopedTasks.slice(0, 6),
      recentIssues: openIssuesList.slice(0, 4),
      recentActivities,
      alerts,
      costSummary: {
        totalBudgetLakhs: Math.round(totalBudgetLakhs * 10) / 10,
        totalSpentLakhs: Math.round(totalSpentLakhs * 10) / 10,
        inventoryValueLakhs: Math.round((inventoryValue / 100000) * 100) / 100,
      },
    },
  });
});
