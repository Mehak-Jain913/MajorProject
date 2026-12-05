import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ProgressBar } from '../ui/ProgressBar';
import { useLabour } from '../../hooks/useLabour';
import { Users, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const WorkforceRequirement = () => {
  const { workers, allocations } = useLabour();

  const tradeMap = new Map();
  workers.forEach((w) => {
    const trade = w.trade || 'General';
    if (!tradeMap.has(trade)) {
      tradeMap.set(trade, { trade, available: 0, required: 0 });
    }
    if (w.status !== 'Inactive') {
      tradeMap.get(trade).available += 1;
    }
  });

  allocations.forEach((a) => {
    const trade = a.trade || 'General';
    if (!tradeMap.has(trade)) {
      tradeMap.set(trade, { trade, available: 0, required: 0 });
    }
    tradeMap.get(trade).required += parseInt(a.requiredWorkers, 10) || 0;
  });

  const tradeData = Array.from(tradeMap.values()).map((entry) => {
    const required = entry.required || entry.available;
    const shortage = Math.max(0, required - entry.available);
    const percentage = required > 0 ? Math.min(100, Math.round((entry.available / required) * 100)) : 100;
    return { ...entry, required, shortage, percentage };
  });

  const totalShortages = tradeData.reduce((acc, item) => acc + item.shortage, 0);

  return (
    <Card
      header={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">Trade Requirement vs Availability</h3>
              <p className="text-xs text-slate-500 font-normal">
                Comparing registered workers against active allocation requirements
              </p>
            </div>
          </div>
          <Badge variant={totalShortages > 0 ? 'amber' : 'emerald'} size="sm">
            {totalShortages > 0 ? `${totalShortages} Shortage` : 'Balanced'}
          </Badge>
        </div>
      }
    >
      {tradeData.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          Add workers and workforce allocations to track trade-wise capacity.
        </p>
      ) : (
        <div className="space-y-3">
          {tradeData.map((item, idx) => {
            const isShortage = item.shortage > 0;

            return (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-all space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{item.trade}</span>
                    <Badge variant={isShortage ? 'warning' : 'success'} size="sm">
                      {isShortage ? `-${item.shortage} Shortage` : '100% Available'}
                    </Badge>
                  </div>

                  <div className="text-right">
                    <span className="font-extrabold text-slate-900">{item.available}</span>
                    <span className="text-slate-500"> / {item.required} Workers</span>
                  </div>
                </div>

                <ProgressBar
                  value={item.percentage}
                  variant={isShortage ? 'amber' : 'emerald'}
                  size="md"
                />

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                  <span>Required Capacity: {item.required} crew</span>
                  {isShortage ? (
                    <span className="text-amber-700 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Shortage of {item.shortage} workers
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Full trade capacity ready
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
