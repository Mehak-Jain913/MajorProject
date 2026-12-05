import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSiteOperations } from '../../hooks/useSiteOperations';
import { useProjects } from '../../hooks/useProjects';
import { useLabour } from '../../hooks/useLabour';
import { useAnalytics } from '../../hooks/useAnalytics';
import { DailySiteSummary } from '../../components/site/DailySiteSummary';
import { TomorrowPlan } from '../../components/site/TomorrowPlan';
import { SiteOperationalAlerts } from '../../components/site/SiteOperationalAlerts';
import { ProgressUpdateModal } from '../../components/site/ProgressUpdateModal';
import { CreateIssueModal } from '../../components/site/CreateIssueModal';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  HardHat,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ShieldAlert,
  PlayCircle,
} from 'lucide-react';

export const SiteOperationsPage = () => {
  const navigate = useNavigate();
  const { workProgress, siteIssues, safetyIncidents, tomorrowPlans, siteAlerts } =
    useSiteOperations();
  const { projects, selectedProjectId } = useProjects();
  const { workers, attendance, allocations } = useLabour();
  const { materialAnalytics, projectAnalytics } = useAnalytics();

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);

  const presentWorkers = attendance.filter((a) => a.status === 'Present').length;
  const requiredWorkers =
    allocations.reduce((s, a) => s + (parseInt(a.requiredWorkers, 10) || 0), 0) ||
    workers.length;
  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0];
  const todayProgress = activeProject?.progress ?? projectAnalytics.avgActualProgress ?? 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <HardHat className="w-6 h-6 text-amber-600" />
            Daily Site Operations Command Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Track daily site progress, workforce attendance, open issues, and safety incidents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsProgressModalOpen(true)}
            className="gap-1.5 text-xs"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Update Progress</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsIssueModalOpen(true)}
            className="gap-1.5 text-xs text-red-600 border-red-200 hover:bg-red-50"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Report Issue</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/site/daily-report')}
            className="gap-1.5 text-xs"
          >
            <FileText className="w-4 h-4" />
            <span>File Daily Report</span>
          </Button>
        </div>
      </div>

      {/* Operational Summary Bar */}
      <DailySiteSummary
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        weather="Clear"
        siteStatus={projects.length > 0 ? 'Operational' : 'No Active Projects'}
        workforcePresent={presentWorkers}
        workforceRequired={requiredWorkers}
        materialAvailability={materialAnalytics.stockReadinessPct ?? 100}
        todayProgress={todayProgress}
        openIssuesCount={siteIssues.filter((i) => i.status !== 'Closed' && i.status !== 'Resolved').length}
        safetyIncidentsCount={safetyIncidents.filter((s) => s.status !== 'Closed').length}
      />

      {/* Active Work Execution Plan */}
      <Card className="bg-slate-900 border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-amber-400" />
              Active Work Execution Plan
            </h3>
            <span className="text-xs text-slate-400">Logged work progress items</span>
          </div>

          <Button variant="ghost" size="xs" onClick={() => navigate('/site/work-progress')}>
            View Full Progress Matrix →
          </Button>
        </div>

        {workProgress.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            No work progress entries logged yet. Click &ldquo;Update Progress&rdquo; to log site work.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {workProgress.map((wp) => (
              <div
                key={wp.id}
                className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3 hover:border-amber-500/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-white text-xs">{wp.taskName}</h4>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {wp.blockName} • {wp.levelName}
                    </span>
                  </div>
                  <Badge
                    variant={
                      wp.status === 'Completed'
                        ? 'emerald'
                        : wp.status === 'Blocked'
                          ? 'purple'
                          : 'amber'
                    }
                    size="xs"
                  >
                    {wp.status}
                  </Badge>
                </div>

                <div className="space-y-1.5 font-mono text-[11px]">
                  <div className="flex justify-between text-slate-300">
                    <span>Quantity:</span>
                    <span>
                      {wp.completedQuantity} / {wp.plannedQuantity} {wp.unit}
                    </span>
                  </div>
                  <ProgressBar value={wp.progressPercentage} variant="emerald" size="sm" />
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-800/80 pt-2">
                  <span>Supervisor: {wp.supervisorId}</span>
                  <button
                    onClick={() => setIsProgressModalOpen(true)}
                    className="text-amber-400 hover:underline font-bold"
                  >
                    Update
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Operational Alerts */}
      <div className="space-y-3">
        <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-600" />
          Active Site Operational Alerts
        </h3>
        <SiteOperationalAlerts alerts={siteAlerts} />
      </div>

      {/* Tomorrow Readiness Plan Section */}
      <TomorrowPlan plans={tomorrowPlans} />

      {/* Modals */}
      <ProgressUpdateModal isOpen={isProgressModalOpen} onClose={() => setIsProgressModalOpen(false)} />
      <CreateIssueModal isOpen={isIssueModalOpen} onClose={() => setIsIssueModalOpen(false)} />
    </div>
  );
};
