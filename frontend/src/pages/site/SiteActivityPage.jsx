import React from 'react';
import { useSiteOperations } from '../../hooks/useSiteOperations';
import { SiteActivityTimeline } from '../../components/site/SiteActivityTimeline';
import { Clock } from 'lucide-react';

export const SiteActivityPage = () => {
  const { siteActivities } = useSiteOperations();

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <Clock className="w-6 h-6 text-amber-600" />
          Chronological Site Activity Timeline
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Real-time chronological log of daily site events: site opening, safety TBT, attendance, material deliveries, task execution, and site closing.
        </p>
      </div>

      <SiteActivityTimeline activities={siteActivities} />
    </div>
  );
};
