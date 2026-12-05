import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { AlertCard } from '../../components/ui/AlertCard';
import { WorkforceRequirement } from '../../components/labour/WorkforceRequirement';
import { TomorrowReadinessLabour } from '../../components/labour/TomorrowReadinessLabour';
import { WorkerTable } from '../../components/labour/WorkerTable';
import { AddWorkerModal } from '../../components/labour/AddWorkerModal';
import { MarkAttendanceModal } from '../../components/labour/MarkAttendanceModal';
import { AllocationModal } from '../../components/labour/AllocationModal';
import { useLabour } from '../../hooks/useLabour';
import { useProjects } from '../../hooks/useProjects';
import {
  Users,
  UserCheck,
  Plus,
  DollarSign,
  TrendingUp,
  ShieldAlert,
  PieChart,
  Layers,
} from 'lucide-react';

export const labourTabs = [
  { title: 'Labour Overview', path: '/labour', icon: Users, end: true },
  { title: 'Worker Directory', path: '/labour/workers', icon: Users },
  { title: 'Daily Attendance', path: '/labour/attendance', icon: UserCheck },
  { title: 'Workforce Allocation', path: '/labour/allocation', icon: Layers },
  { title: 'Productivity & OT', path: '/labour/productivity', icon: TrendingUp },
  { title: 'Labour Costs', path: '/labour/costs', icon: DollarSign },
];

export const LabourPage = () => {
  const { workers, supervisors, contractors, attendance, allocations, alerts } = useLabour();
  const { projects } = useProjects();

  const [isAddWorkerOpen, setIsAddWorkerOpen] = useState(false);
  const [isMarkAttendanceOpen, setIsMarkAttendanceOpen] = useState(false);
  const [isAllocationOpen, setIsAllocationOpen] = useState(false);

  const totalWorkforce = workers.length;
  const latestDate = attendance[0]?.date;
  const latestAttendance = latestDate ? attendance.filter((a) => a.date === latestDate) : [];
  const presentToday = latestAttendance.filter((a) => a.status === 'Present').length;
  const attendanceRate = totalWorkforce > 0 ? Math.round((presentToday / totalWorkforce) * 100) : 0;

  const allocatedCount = allocations.reduce(
    (sum, a) => sum + (parseInt(a.allocatedWorkers, 10) || 0),
    0
  );
  const requiredCount = allocations.reduce(
    (sum, a) => sum + (parseInt(a.requiredWorkers, 10) || 0),
    0
  );
  const shortageCount = Math.max(0, requiredCount - totalWorkforce);
  const reserveCount = Math.max(0, totalWorkforce - allocatedCount);

  const dailyPayroll = workers
    .filter((w) => w.status === 'Active')
    .reduce((sum, w) => sum + (parseFloat(w.dailyRate) || 0), 0);
  const dailyPayrollLakhs = Math.round((dailyPayroll / 100000) * 100) / 100;

  // Compute trade cost breakdown dynamically from workers
  const colors = ['bg-amber-500', 'bg-slate-800', 'bg-emerald-500', 'bg-blue-500', 'bg-rose-500'];
  const tradePayrollMap = new Map();
  workers.forEach((w) => {
    const t = w.trade || 'General';
    const monthly = (parseFloat(w.dailyRate) || 0) * 26;
    tradePayrollMap.set(t, (tradePayrollMap.get(t) || 0) + monthly);
  });
  const totalMonthlyPayroll = Array.from(tradePayrollMap.values()).reduce((s, v) => s + v, 0);
  const tradeCostBreakdown = Array.from(tradePayrollMap.entries()).map(([trade, val], idx) => ({
    trade,
    amountLakhs: Math.round((val / 100000) * 100) / 100,
    percentage: totalMonthlyPayroll > 0 ? Math.round((val / totalMonthlyPayroll) * 100) : 0,
    color: colors[idx % colors.length],
  }));

  return (
    <div className="space-y-6">
      {/* 1. HEADER */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
              Workforce Operations & Deployment
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-500">
              {totalWorkforce} Workers • {supervisors.length} Supervisors
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Labour & Workforce
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor workforce availability, daily attendance, allocations, and wage costs.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button variant="outline" size="sm" leftIcon={Plus} onClick={() => setIsAddWorkerOpen(true)}>
            Add Worker
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={UserCheck}
            onClick={() => setIsMarkAttendanceOpen(true)}
          >
            Mark Attendance
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={Layers}
            onClick={() => setIsAllocationOpen(true)}
          >
            Assign Workforce
          </Button>
        </div>
      </div>

      {/* 2. SUMMARY METRICS BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Total Crew
          </span>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">{totalWorkforce}</div>
          <span className="text-[10px] text-slate-500 block">Registered</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Present (Latest)
          </span>
          <div className="text-xl font-extrabold text-emerald-600 mt-0.5">{presentToday}</div>
          <span className="text-[10px] text-emerald-700 font-semibold block">{attendanceRate}% Rate</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Attendance
          </span>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">{attendanceRate}%</div>
          <span className="text-[10px] text-slate-500 block">Site Average</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Allocated
          </span>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">{allocatedCount}</div>
          <span className="text-[10px] text-slate-500 block">Shift Assignments</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Reserve
          </span>
          <div className="text-xl font-extrabold text-blue-600 mt-0.5">{reserveCount}</div>
          <span className="text-[10px] text-blue-700 font-semibold block">Unassigned</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Required
          </span>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">{requiredCount}</div>
          <span className="text-[10px] text-slate-500 block">Planned Crew</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Shortage
          </span>
          <div className="text-xl font-extrabold text-red-600 mt-0.5">
            {shortageCount > 0 ? `-${shortageCount}` : 0}
          </div>
          <span className="text-[10px] text-red-700 font-semibold block">Workers Needed</span>
        </div>

        <div className="bg-white rounded-xl p-3 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Daily Wage Est.
          </span>
          <div className="text-xl font-extrabold text-slate-900 mt-0.5">₹{dailyPayrollLakhs} L</div>
          <span className="text-[10px] text-slate-500 block">Active Crew Rate</span>
        </div>
      </div>

      {/* 3. DUAL COLUMN: WORKFORCE REQUIREMENT & READINESS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <WorkforceRequirement />
        <TomorrowReadinessLabour onAction={() => setIsAllocationOpen(true)} />
      </div>

      {/* 4. ALERTS & LABOUR COST BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          header={
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-600" />
                <h3 className="text-base font-bold text-slate-900">Workforce & Trade Alerts</h3>
              </div>
              <Badge variant={alerts.length > 0 ? 'danger' : 'emerald'} size="sm">
                {alerts.length} Flags
              </Badge>
            </div>
          }
          subtitle="Trade shortages, overtime spikes, and workforce capacity bottlenecks."
        >
          {alerts.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No workforce alerts currently triggered.
            </p>
          ) : (
            <div className="space-y-3">
              {alerts.map((alt) => (
                <AlertCard
                  key={alt.id}
                  title={alt.title}
                  description={alt.description}
                  severity={alt.severity}
                  location={`Trade: ${alt.trade}`}
                  actionLabel="Assign Workforce"
                  onAction={() => setIsAllocationOpen(true)}
                />
              ))}
            </div>
          )}
        </Card>

        <Card
          header={
            <div className="flex items-center gap-2">
              <PieChart className="w-5 h-5 text-slate-800" />
              <h3 className="text-base font-bold text-slate-900">Estimated Monthly Labour Cost</h3>
            </div>
          }
          subtitle="Projected 26-day payroll breakdown by skill trade."
        >
          {tradeCostBreakdown.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Register workers with daily wage rates to view monthly cost estimates.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-bold text-slate-700">Estimated Monthly Payroll:</span>
                <span className="text-base font-extrabold text-slate-900">
                  ₹{Math.round((totalMonthlyPayroll / 100000) * 100) / 100} Lakhs
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-100 flex overflow-hidden">
                {tradeCostBreakdown.map((item, idx) => (
                  <div
                    key={idx}
                    className={`${item.color} h-full`}
                    style={{ width: `${item.percentage}%` }}
                    title={`${item.trade}: ₹${item.amountLakhs}L (${item.percentage}%)`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] pt-2">
                {tradeCostBreakdown.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${item.color} shrink-0`} />
                    <span className="text-slate-600 truncate">{item.trade}:</span>
                    <strong className="text-slate-900 font-bold">₹{item.amountLakhs}L</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* 5. WORKER DIRECTORY */}
      <WorkerTable
        workers={workers}
        contractors={contractors}
        projects={projects}
        onAddWorker={() => setIsAddWorkerOpen(true)}
      />

      {/* MODALS */}
      <AddWorkerModal isOpen={isAddWorkerOpen} onClose={() => setIsAddWorkerOpen(false)} />
      <MarkAttendanceModal isOpen={isMarkAttendanceOpen} onClose={() => setIsMarkAttendanceOpen(false)} />
      <AllocationModal isOpen={isAllocationOpen} onClose={() => setIsAllocationOpen(false)} />
    </div>
  );
};
