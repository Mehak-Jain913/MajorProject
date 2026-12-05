import React, { useMemo, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/forms/Input';
import { Select } from '../../components/forms/Select';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { MarkAttendanceModal } from '../../components/labour/MarkAttendanceModal';
import { useLabour } from '../../hooks/useLabour';
import { useProjects } from '../../hooks/useProjects';
import { computeLabourCosts } from '../../utils/labourCost';
import { formatCurrency } from '../../utils/formatters';
import { PieChart, Building2, Calendar, UserCheck, RotateCcw } from 'lucide-react';

export const WagesPage = () => {
  const { workers, attendance } = useLabour();
  const { projects, sites } = useProjects();

  const [projectFilter, setProjectFilter] = useState('ALL');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isMarkOpen, setIsMarkOpen] = useState(false);

  const filteredCosts = useMemo(
    () =>
      computeLabourCosts({
        workers,
        attendance,
        projects,
        filters: { projectId: projectFilter, siteId: siteFilter, startDate, endDate },
      }),
    [workers, attendance, projects, projectFilter, siteFilter, startDate, endDate]
  );

  const tradeBreakdown = filteredCosts.tradeBreakdown || [];
  const projectBreakdown = filteredCosts.projectBreakdown || [];
  const costEntries = filteredCosts.entries || [];

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Present':
        return 'success';
      case 'Half Day':
        return 'warning';
      case 'Absent':
        return 'danger';
      default:
        return 'neutral';
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. HEADER */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
              Attendance-Linked Labour Cost
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Labour Cost &amp; Daily Wage Allocation
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Calculated directly from worker daily wages and payable attendance (Present = 1 day, Half Day = 0.5 day, Absent = 0).
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon={UserCheck}
          onClick={() => setIsMarkOpen(true)}
          className="shrink-0"
        >
          Mark Attendance
        </Button>
      </div>

      {/* 2. FILTERS */}
      <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <Select
          label="Project"
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          options={[
            { value: 'ALL', label: 'All Projects' },
            ...projects.map((p) => ({ value: p.id, label: p.name })),
          ]}
          placeholder={null}
        />
        <Select
          label="Site"
          value={siteFilter}
          onChange={(e) => setSiteFilter(e.target.value)}
          options={[
            { value: 'ALL', label: 'All Sites' },
            ...sites.map((s) => ({ value: s.id, label: s.name })),
          ]}
          placeholder={null}
        />
        <Input
          label="From Date"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <Input
          label="To Date"
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <Button
          variant="outline"
          size="md"
          leftIcon={RotateCcw}
          onClick={() => {
            setProjectFilter('ALL');
            setSiteFilter('ALL');
            setStartDate('');
            setEndDate('');
          }}
        >
          Reset Filters
        </Button>
      </div>

      {/* 3. SUMMARY METRICS BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
            Today&apos;s Labour Cost
          </span>
          <div className="text-3xl font-extrabold text-slate-900 mt-1">
            {formatCurrency(filteredCosts.todayCost)}
          </div>
          <span className="text-xs text-slate-500 block mt-1">
            Based on today&apos;s payable attendance
          </span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
            This Month Total
          </span>
          <div className="text-3xl font-extrabold text-slate-900 mt-1">
            {formatCurrency(filteredCosts.thisMonthCost)}
          </div>
          <span className="text-xs text-slate-500 block mt-1">
            ₹{filteredCosts.thisMonthLakhs} Lakhs accrued
          </span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
            Filtered Total Cost
          </span>
          <div className="text-3xl font-extrabold text-amber-700 mt-1">
            {formatCurrency(filteredCosts.totalCost)}
          </div>
          <span className="text-xs text-slate-500 block mt-1">
            {filteredCosts.totalPayableDays} payable worker-days
          </span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
            Attendance Summary
          </span>
          <div className="text-lg font-extrabold text-slate-900 mt-2 flex items-center gap-2 flex-wrap">
            <Badge variant="success" size="sm">{filteredCosts.presentCount} Full</Badge>
            <Badge variant="warning" size="sm">{filteredCosts.halfDayCount} Half</Badge>
            <Badge variant="danger" size="sm">{filteredCosts.absentCount} Absent</Badge>
          </div>
          <span className="text-xs text-slate-500 block mt-2">
            Absent records contribute ₹0
          </span>
        </div>
      </div>

      {/* 4. DUAL COLUMNS: TRADE COST & PROJECT COST */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          header={
            <div className="flex items-center gap-2">
              <PieChart className="w-5 h-5 text-amber-600" />
              <h3 className="text-base font-bold text-slate-900">Labour Cost by Skill Trade</h3>
            </div>
          }
          subtitle="Actual attendance-weighted cost across trades."
        >
          {tradeBreakdown.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No attendance cost records found for the selected filter.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="w-full h-3 rounded-full bg-slate-100 flex overflow-hidden">
                {tradeBreakdown.map((item, idx) => (
                  <div
                    key={idx}
                    className={`${item.color} h-full`}
                    style={{ width: `${item.percentage}%` }}
                    title={`${item.trade}: ${formatCurrency(item.amount)} (${item.percentage}%)`}
                  />
                ))}
              </div>

              <div className="space-y-2">
                {tradeBreakdown.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full ${item.color} shrink-0`} />
                      <div>
                        <span className="font-bold text-slate-900 block">{item.trade}</span>
                        <span className="text-[11px] text-slate-500">
                          {item.payableDays} payable days
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-extrabold text-slate-900 block">
                        {formatCurrency(item.amount)}
                      </span>
                      <span className="text-[11px] text-slate-500 font-semibold">
                        {item.percentage}% of total
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card
          header={
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-slate-800" />
              <h3 className="text-base font-bold text-slate-900">Labour Cost by Project Site</h3>
            </div>
          }
          subtitle="Accrued workforce cost mapped to project sites."
        >
          {projectBreakdown.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No project labour costs recorded yet. Mark worker attendance to compute project totals.
            </p>
          ) : (
            <div className="space-y-3">
              {projectBreakdown.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900 text-sm">{item.projectName}</span>
                    <span className="font-extrabold text-slate-900">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>

                  <ProgressBar value={item.percentage} variant="amber" size="md" />

                  <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1">
                    <span>{item.payableDays} payable worker-days</span>
                    <span className="font-semibold text-slate-800">{item.percentage}% of total cost</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* 5. WORKER-WISE ATTENDANCE COST LEDGER */}
      <Card
        header={
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-600" />
            <h3 className="text-base font-bold text-slate-900">Daily Labour Cost Ledger</h3>
          </div>
        }
        subtitle="Unique worker/date entries: Daily Labour Cost = Daily Wage × Payable Attendance."
      >
        {costEntries.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No attendance entries found. Click &ldquo;Mark Attendance&rdquo; to log Present or Half Day records.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Worker</th>
                  <th className="py-3 px-4">Trade</th>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Attendance</th>
                  <th className="py-3 px-4 text-right">Daily Wage</th>
                  <th className="py-3 px-4 text-right">Payable Day</th>
                  <th className="py-3 px-4 text-right">Daily Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 bg-white">
                {costEntries.map((row) => (
                  <tr key={row.id || `${row.workerId}-${row.date}`} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">{row.date}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {row.workerName}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{row.trade}</td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{row.projectName}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge variant={getStatusBadge(row.status)} size="sm">
                        {row.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-800 whitespace-nowrap">
                      {row.hasValidWage ? formatCurrency(row.dailyRate) : 'Invalid'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 whitespace-nowrap">
                      {row.payableDays}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                      {formatCurrency(row.cost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <MarkAttendanceModal isOpen={isMarkOpen} onClose={() => setIsMarkOpen(false)} />
    </div>
  );
};
