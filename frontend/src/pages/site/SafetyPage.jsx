import React, { useState } from 'react';
import { useSiteOperations } from '../../hooks/useSiteOperations';
import { MetricCard } from '../../components/ui/MetricCard';
import { Button } from '../../components/ui/Button';
import { SafetyIncidentTable } from '../../components/site/SafetyIncidentTable';
import { ReportSafetyIncidentModal } from '../../components/site/ReportSafetyIncidentModal';
import { ShieldCheck, Plus, AlertTriangle, CheckCircle2, ShieldAlert, Users } from 'lucide-react';

export const SafetyPage = () => {
  const { safetyIncidents } = useSiteOperations();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const totalIncidents = safetyIncidents.length;
  const openIncidents = safetyIncidents.filter((s) => s.status !== 'Closed').length;
  const nearMissesCount = safetyIncidents.filter((s) => s.type === 'Near Miss').length;
  const closedIncidents = safetyIncidents.filter((s) => s.status === 'Closed' || s.status === 'Resolved').length;
  const resolutionRate = totalIncidents > 0 ? Math.round((closedIncidents / totalIncidents) * 100) : 100;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            Construction Site Safety &amp; EHS Compliance
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Hazard observations, near miss reporting, PPE compliance checks, and corrective safety action logs.
          </p>
        </div>

        <Button variant="secondary" onClick={() => setIsModalOpen(true)} className="gap-2 shrink-0">
          <Plus className="w-4 h-4" />
          <span>Report Safety Incident</span>
        </Button>
      </div>

      {/* Safety Dashboard KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <MetricCard
          title="Total Logged Incidents"
          value={totalIncidents}
          icon={ShieldCheck}
          subtitle="All Logged Events"
        />
        <MetricCard
          title="Open Incidents"
          value={openIncidents}
          icon={ShieldAlert}
          badgeText={openIncidents > 0 ? 'Action Needed' : 'Clear'}
          badgeVariant={openIncidents > 0 ? 'warning' : 'success'}
        />
        <MetricCard
          title="Near Misses"
          value={nearMissesCount}
          icon={AlertTriangle}
          subtitle="Preventative Log"
        />
        <MetricCard
          title="PPE Violations"
          value={ppeViolationsCount}
          icon={Users}
          badgeText={ppeViolationsCount > 0 ? 'Review' : 'Compliant'}
          badgeVariant={ppeViolationsCount > 0 ? 'warning' : 'success'}
        />
        <MetricCard
          title="Resolution Rate"
          value={`${resolutionRate}%`}
          icon={CheckCircle2}
          subtitle={`${closedIncidents} of ${totalIncidents} closed`}
        />
      </div>

      {/* Safety Incident Table */}
      <SafetyIncidentTable incidents={safetyIncidents} />

      {/* Report Incident Modal */}
      <ReportSafetyIncidentModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};
