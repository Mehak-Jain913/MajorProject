import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { useLabour } from '../../hooks/useLabour';
import { Sun, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

export const TomorrowReadinessLabour = ({ onAction }) => {
  const { workers, allocations } = useLabour();

  const tradeMap = new Map();
  workers.forEach((w) => {
    const trade = w.trade || 'General';
    if (!tradeMap.has(trade)) tradeMap.set(trade, { trade, available: 0, required: 0 });
    if (w.status !== 'Inactive') tradeMap.get(trade).available += 1;
  });
  allocations.forEach((a) => {
    const trade = a.trade || 'General';
    if (!tradeMap.has(trade)) tradeMap.set(trade, { trade, available: 0, required: 0 });
    tradeMap.get(trade).required += parseInt(a.requiredWorkers, 10) || 0;
  });

  const items = Array.from(tradeMap.values()).map((entry) => {
    const required = entry.required || entry.available;
    const shortage = Math.max(0, required - entry.available);
    return { ...entry, required, shortage, isReady: shortage === 0 };
  });

  const totalAvailable = items.reduce((s, i) => s + i.available, 0);
  const totalRequired = items.reduce((s, i) => s + i.required, 0);
  const totalShortage = Math.max(0, totalRequired - totalAvailable);
  const readinessPct =
    totalRequired > 0 ? Math.min(100, Math.round((totalAvailable / totalRequired) * 100)) : 100;

  return (
    <Card
      header={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="text-base font-bold text-slate-900">Workforce Readiness</h3>
              <p className="text-xs text-slate-500 font-normal">
                Readiness check based on registered trades and allocated requirements
              </p>
            </div>
          </div>
          <Badge variant={totalShortage > 0 ? 'warning' : 'success'} size="sm">
            {items.length === 0 ? 'No Data' : `${readinessPct}% Ready`}
          </Badge>
        </div>
      }
      className="border-amber-200/80 bg-gradient-to-b from-amber-50/30 to-white"
    >
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center justify-between shadow-xs gap-3">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
              Workforce Readiness Score
            </span>
            <div className="text-xl font-extrabold text-amber-400 mt-0.5">
              {items.length === 0
                ? 'Awaiting Workforce Data'
                : totalShortage > 0
                  ? `Attention Required (${readinessPct}%)`
                  : `Fully Ready (${readinessPct}%)`}
            </div>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              {totalAvailable} available vs {totalRequired} required
              {totalShortage > 0 ? ` (${totalShortage} shortage)` : ''}
            </span>
          </div>

          <Button variant="secondary" size="sm" onClick={onAction}>
            Assign Crew
          </Button>
        </div>

        {items.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">
            Register workers and create shift allocations to evaluate readiness.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  {item.isReady ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <div>
                    <span className="font-bold text-slate-900">{item.trade}</span>
                    <span className="text-slate-500 text-[11px] ml-2">
                      {item.available} / {item.required} available
                    </span>
                  </div>
                </div>

                <Badge variant={item.isReady ? 'success' : 'warning'} size="sm">
                  {item.isReady ? 'Ready' : `-${item.shortage} Shortage`}
                </Badge>
              </div>
            ))}
          </div>
        )}

        <div className="p-3 rounded-lg bg-amber-100/70 border border-amber-200/90 text-amber-950 text-xs font-semibold flex items-center justify-between">
          <span>Review workforce allocation for upcoming site shifts.</span>
          <ArrowRight className="w-4 h-4 text-amber-700" />
        </div>
      </div>
    </Card>
  );
};
