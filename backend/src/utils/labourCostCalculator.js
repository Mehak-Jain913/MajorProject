import { getTodayLocalISO } from './validation.js';

const TRADE_COLORS = [
  'bg-amber-500',
  'bg-slate-800',
  'bg-emerald-500',
  'bg-blue-500',
  'bg-purple-500',
  'bg-red-500',
];

export const getPayableAttendanceFactor = (status) => {
  if (status === 'Present') return 1;
  if (status === 'Half Day') return 0.5;
  return 0;
};

/**
 * Computes attendance-based labour cost:
 * Daily Labour Cost = Daily Wage × Payable Attendance (Present=1, Half Day=0.5, Absent/Leave=0)
 * Deduplicates by (workerId, date) to prevent duplicate calculations.
 */
export const computeLabourCosts = ({ workers = [], attendance = [], projects = [], filters = {} } = {}) => {
  const todayISO = getTodayLocalISO();
  const monthPrefix = todayISO.slice(0, 7);

  const workerMap = new Map();
  for (const w of workers) {
    if (w?.id) workerMap.set(w.id, w);
  }

  const projectMap = new Map();
  for (const p of projects) {
    if (p?.id) projectMap.set(p.id, p);
  }

  // Deduplicate by (workerId, date) keeping latest updated entry
  const dedupedAttendance = new Map();
  for (const att of attendance) {
    if (!att?.workerId || !att?.date) continue;
    const key = `${att.workerId}|${att.date}`;
    if (!dedupedAttendance.has(key)) {
      dedupedAttendance.set(key, att);
    }
  }

  let todayCost = 0;
  let thisMonthCost = 0;
  let totalCost = 0;
  let totalPayableDays = 0;
  let presentCount = 0;
  let halfDayCount = 0;
  let absentCount = 0;

  const tradeTotals = new Map();
  const projectTotals = new Map();
  const entries = [];

  for (const att of dedupedAttendance.values()) {
    const worker = workerMap.get(att.workerId);
    const effectiveProjectId = att.projectId || worker?.projectId || '';
    const effectiveSiteId = att.siteId || worker?.siteId || '';

    if (filters.projectId && filters.projectId !== 'ALL' && effectiveProjectId !== filters.projectId) {
      continue;
    }
    if (filters.siteId && filters.siteId !== 'ALL' && effectiveSiteId !== filters.siteId) {
      continue;
    }
    if (filters.startDate && att.date < filters.startDate) {
      continue;
    }
    if (filters.endDate && att.date > filters.endDate) {
      continue;
    }

    const dailyRate = Number(worker?.dailyRate);
    const hasValidWage = Boolean(worker) && Number.isFinite(dailyRate) && dailyRate > 0;
    const payableDays = getPayableAttendanceFactor(att.status);

    if (att.status === 'Present') presentCount += 1;
    else if (att.status === 'Half Day') halfDayCount += 1;
    else absentCount += 1;

    const cost = hasValidWage ? Math.round(dailyRate * payableDays * 100) / 100 : 0;

    totalCost += cost;
    totalPayableDays += hasValidWage ? payableDays : 0;
    if (att.date === todayISO) todayCost += cost;
    if (att.date.startsWith(monthPrefix)) thisMonthCost += cost;

    const trade = worker?.trade || att.trade || 'General';
    if (!tradeTotals.has(trade)) {
      tradeTotals.set(trade, { trade, amount: 0, payableDays: 0 });
    }
    const tRow = tradeTotals.get(trade);
    tRow.amount += cost;
    tRow.payableDays += hasValidWage ? payableDays : 0;

    const projObj = projectMap.get(effectiveProjectId);
    const projName = projObj?.name || att.projectName || worker?.projectName || 'Unassigned Project';
    const projKey = effectiveProjectId || 'UNASSIGNED';
    if (!projectTotals.has(projKey)) {
      projectTotals.set(projKey, { projectId: projKey, projectName: projName, amount: 0, payableDays: 0 });
    }
    const pRow = projectTotals.get(projKey);
    pRow.amount += cost;
    pRow.payableDays += hasValidWage ? payableDays : 0;

    entries.push({
      id: att.id,
      date: att.date,
      workerId: att.workerId,
      workerName: worker?.name || att.workerName || 'Unknown Worker',
      employeeCode: worker?.employeeCode || '',
      trade,
      projectId: effectiveProjectId,
      projectName: projName,
      status: att.status,
      dailyRate: hasValidWage ? dailyRate : 0,
      payableDays: hasValidWage ? payableDays : 0,
      cost,
      hasValidWage,
    });
  }

  entries.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const toLakhs = (amt) => Math.round((amt / 100000) * 100) / 100;

  const tradeBreakdown = Array.from(tradeTotals.values())
    .sort((a, b) => b.amount - a.amount)
    .map((item, idx) => ({
      trade: item.trade,
      amount: Math.round(item.amount * 100) / 100,
      amountLakhs: toLakhs(item.amount),
      payableDays: Math.round(item.payableDays * 10) / 10,
      percentage: totalCost > 0 ? Math.round((item.amount / totalCost) * 100) : 0,
      color: TRADE_COLORS[idx % TRADE_COLORS.length],
    }));

  const projectBreakdown = Array.from(projectTotals.values())
    .sort((a, b) => b.amount - a.amount)
    .map((item) => ({
      projectId: item.projectId,
      projectName: item.projectName,
      amount: Math.round(item.amount * 100) / 100,
      amountLakhs: toLakhs(item.amount),
      payableDays: Math.round(item.payableDays * 10) / 10,
      percentage: totalCost > 0 ? Math.round((item.amount / totalCost) * 100) : 0,
    }));

  const totalLabourBudgetLakhs = projects.reduce((s, p) => s + (Number(p.budget) || 0) * 0.25, 0);
  const thisMonthLakhs = toLakhs(thisMonthCost);
  const utilizationPercent =
    totalLabourBudgetLakhs > 0
      ? Math.min(100, Math.round((thisMonthLakhs / totalLabourBudgetLakhs) * 100))
      : 0;

  return {
    todayCost: Math.round(todayCost * 100) / 100,
    todayCostLakhs: toLakhs(todayCost),
    thisMonthCost: Math.round(thisMonthCost * 100) / 100,
    thisMonthLakhs,
    totalCost: Math.round(totalCost * 100) / 100,
    totalCostLakhs: toLakhs(totalCost),
    budgetLakhs: Math.round(totalLabourBudgetLakhs * 100) / 100,
    utilizationPercent,
    totalPayableDays: Math.round(totalPayableDays * 10) / 10,
    presentCount,
    halfDayCount,
    absentCount,
    tradeBreakdown,
    projectBreakdown,
    entries,
  };
};
