import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { AlertCard } from '../../components/ui/AlertCard';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { BarChartContainer } from '../../components/charts/BarChartContainer';
import { useAuth } from '../../hooks/useAuth';
import { useProjects } from '../../hooks/useProjects';
import { useMaterials } from '../../hooks/useMaterials';
import { useLabour } from '../../hooks/useLabour';
import { useProcurement } from '../../hooks/useProcurement';
import { useSiteOperations } from '../../hooks/useSiteOperations';
import { useAnalytics } from '../../hooks/useAnalytics';
import { apiClient } from '../../services/api';
import { formatLakhs } from '../../utils/formatters';
import {
  HardHat,
  Building2,
  Calendar,
  AlertTriangle,
  Users,
  Package,
  Sparkles,
  Clock,
  ArrowUpRight,
  ShieldAlert,
  PieChart,
  Activity,
  Layers,
  ChevronDown,
  Truck,
  CheckSquare,
  MapPin,
  UserCog,
  Plus,
  FolderKanban,
} from 'lucide-react';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { projects, sites, selectedProjectId, setSelectedProjectId } = useProjects();
  const { inventory, requests: materialRequests, stockMovements } = useMaterials();
  const { workers, supervisors, attendance } = useLabour();
  const { purchaseRequests, purchaseOrders, deliveries } = useProcurement();
  const { siteIssues, safetyIncidents, dailyReports } = useSiteOperations();
  const { projectAnalytics, materialAnalytics, labourAnalytics, readinessIntelligence } =
    useAnalytics();

  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const qs = selectedProjectId ? `?projectId=${encodeURIComponent(selectedProjectId)}` : '';
      const res = await apiClient.get(`/dashboard/summary${qs}`);
      if (res?.success && res.data) {
        setSummary(res.data);
      }
    } catch (err) {
      console.warn('Unable to load dashboard summary:', err?.message);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, selectedProjectId]);

  useEffect(() => {
    loadSummary();
  }, [
    loadSummary,
    projects.length,
    sites.length,
    workers.length,
    supervisors.length,
    attendance.length,
    inventory.length,
    materialRequests.length,
    stockMovements.length,
    purchaseRequests.length,
    purchaseOrders.length,
    deliveries.length,
    siteIssues.length,
    safetyIncidents.length,
    dailyReports.length,
  ]);

  const counts = summary?.counts || {
    totalProjects: projects.length,
    activeProjects: projects.filter((p) => p.status !== 'Completed').length,
    totalSites: sites.length,
    activeSites: sites.filter((s) => s.status === 'Active').length,
    totalSupervisors: supervisors.length,
    activeSupervisors: supervisors.filter((s) => s.status === 'Active').length,
    totalWorkers: workers.length,
    activeWorkers: workers.filter((w) => w.status === 'Active').length,
    totalSuppliers: 0,
    totalMaterials: 0,
    lowStockCount: 0,
    criticalStockCount: 0,
    pendingMaterialRequests: 0,
    pendingPRs: 0,
    activePOs: 0,
    expectedDeliveries: 0,
    delayedDeliveries: 0,
    openIssues: 0,
    openSafetyIncidents: 0,
  };

  const activeProject =
    summary?.selectedProject ||
    projects.find((p) => p.id === selectedProjectId) ||
    projects[0] ||
    null;

  const attendanceData = summary?.attendance || {
    totalWorkforce: workers.length,
    presentToday: 0,
    attendanceRate: 0,
    requiredTomorrow: 0,
    shortageCount: 0,
    tradeBreakdown: [],
  };

  const materialStatus = summary?.materialStatus || [];
  const materialConsumption = summary?.materialConsumption || [];
  const phases = summary?.phases || [];
  const tasks = summary?.tasks || [];
  const recentIssues = summary?.recentIssues || [];
  const recentActivities = summary?.recentActivities || [];
  const alerts = summary?.alerts || [];
  const costSummary = summary?.costSummary || {
    totalBudgetLakhs: 0,
    totalSpentLakhs: 0,
    inventoryValueLakhs: 0,
  };

  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const utilizationPercent =
    activeProject && activeProject.budget > 0
      ? Math.min(100, Math.round(((activeProject.spent || 0) / activeProject.budget) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* 1. DASHBOARD HEADER */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
              Site Operations Hub
            </span>
            <span className="text-xs text-slate-400 font-medium">•</span>
            <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {todayFormatted}
            </span>
            {activeProject && (
              <Badge variant="emerald" size="sm" className="ml-1">
                {activeProject.status || 'Active'}
              </Badge>
            )}
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Construction Command Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor your projects, sites, material stock, workforce attendance, and procurement status.
          </p>
        </div>

        {/* Project Selector */}
        <div className="flex items-center gap-3 shrink-0 flex-wrap sm:flex-nowrap">
          {projects.length > 0 ? (
            <>
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                  Active Project
                </span>
                <span className="text-xs font-semibold text-slate-700">
                  {activeProject?.location || 'Workspace Portfolio'}
                </span>
              </div>

              <div className="relative min-w-[230px]">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-600 pointer-events-none">
                  <Building2 className="w-4 h-4" />
                </div>
                <select
                  value={selectedProjectId || activeProject?.id || ''}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 text-slate-900 text-xs font-bold rounded-xl pl-9 pr-8 py-2.5 appearance-none focus:outline-none focus:ring-2 focus:ring-slate-800 cursor-pointer shadow-2xs hover:bg-slate-100 transition-colors"
                  aria-label="Select Active Project"
                >
                  {projects.map((prj) => (
                    <option key={prj.id} value={prj.id}>
                      {prj.name} ({prj.code})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={Plus}
              onClick={() => navigate('/projects')}
            >
              Create First Project
            </Button>
          )}
        </div>
      </div>

      {/* Manager Workspace Banner */}
      <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold shrink-0">
            <HardHat className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-white">
              {user?.companyName ? `${user.companyName} — ` : ''}Project Manager Workspace
            </span>
            <span className="text-slate-400 ml-2">
              Showing live metrics isolated to your construction sites and operations.
            </span>
          </div>
        </div>

        <Badge variant="amber" size="sm" className="shrink-0">
          {user?.name || 'Project Manager'}
        </Badge>
      </div>

      {/* 2. WORKSPACE OVERVIEW KPI STRIP (Real Counts) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Link
          to="/projects"
          className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs hover:border-amber-400 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Projects</span>
            <FolderKanban className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{counts.totalProjects}</div>
          <span className="text-[11px] text-slate-500">{counts.activeProjects} Active</span>
        </Link>

        <Link
          to="/sites"
          className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs hover:border-amber-400 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Active Sites</span>
            <MapPin className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{counts.activeSites}</div>
          <span className="text-[11px] text-slate-500">{counts.totalSites} Total Sites</span>
        </Link>

        <Link
          to="/labour/supervisors"
          className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs hover:border-amber-400 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Supervisors</span>
            <UserCog className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{counts.totalSupervisors}</div>
          <span className="text-[11px] text-slate-500">{counts.activeSupervisors} Active</span>
        </Link>

        <Link
          to="/labour/workers"
          className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs hover:border-amber-400 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Workers</span>
            <Users className="w-4 h-4 text-slate-700" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{counts.totalWorkers}</div>
          <span className="text-[11px] text-slate-500">{counts.activeWorkers} Active</span>
        </Link>

        <Link
          to="/materials/requests"
          className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs hover:border-amber-400 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Pending Requests</span>
            <Package className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {counts.pendingMaterialRequests}
          </div>
          <span className="text-[11px] text-slate-500">Material Requisitions</span>
        </Link>

        <Link
          to="/procurement/orders"
          className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs hover:border-amber-400 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider">Active POs</span>
            <Truck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{counts.activePOs}</div>
          <span className="text-[11px] text-slate-500">
            {counts.delayedDeliveries > 0
              ? `${counts.delayedDeliveries} Delayed`
              : `${counts.expectedDeliveries} Expected`}
          </span>
        </Link>
      </div>

      {/* Empty Workspace Onboarding Card when manager has no projects yet */}
      {!isLoading && projects.length === 0 && (
        <Card className="border-amber-200 bg-amber-50/40">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Set Up Your Construction Workspace
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Start by creating a project, adding construction sites, registering supervisors and workers, or adding materials to your inventory.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button variant="primary" size="sm" leftIcon={Plus} onClick={() => navigate('/projects')}>
                New Project
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate('/sites')}>
                Add Site
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate('/materials')}>
                Add Materials
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate('/labour/supervisors')}>
                Add Supervisor
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* 3. PROJECT HEALTH / PROGRESS / BUDGET / COMPLETION */}
      {activeProject && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Project Health
              </span>
              <Badge variant="emerald" size="sm">
                {activeProject.status || 'Active'}
              </Badge>
            </div>

            <div className="my-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {activeProject.healthScore ?? 95}
                  <span className="text-sm text-slate-400 font-semibold"> / 100</span>
                </div>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  {activeProject.name}
                </p>
              </div>
              <div className="relative w-12 h-12 shrink-0 flex items-center justify-center rounded-full bg-emerald-50">
                <Activity className="w-5 h-5 text-emerald-600" />
              </div>
            </div>

            <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2.5 mt-1">
              {counts.openIssues} open issues • {counts.openSafetyIncidents} open safety tickets
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Project Progress
              </span>
              <Badge variant="amber" size="sm">
                {activeProject.progress || 0}%
              </Badge>
            </div>

            <div className="my-3">
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {activeProject.progress || 0}%
              </div>
              <div className="mt-2.5">
                <ProgressBar value={activeProject.progress || 0} variant="amber" size="md" />
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2.5 mt-1">
              <span>Completion Rate</span>
              <Link to={`/projects/${activeProject.id}`} className="font-bold text-amber-600 hover:underline">
                View Project →
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Budget Utilization
              </span>
              <Badge variant="info" size="sm">
                {utilizationPercent}% Used
              </Badge>
            </div>

            <div className="my-3">
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {formatLakhs(activeProject.spent || 0)}
              </div>
              <div className="text-xs text-slate-500 font-medium mt-0.5">
                Total Budget:{' '}
                <span className="font-bold text-slate-700">
                  {formatLakhs(activeProject.budget || 0)}
                </span>
              </div>
              <div className="mt-2.5">
                <ProgressBar
                  value={utilizationPercent}
                  variant={utilizationPercent > 90 ? 'danger' : 'slate'}
                  size="md"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2.5 mt-1">
              <span>Remaining</span>
              <span className="font-bold text-slate-900">
                {formatLakhs(Math.max(0, (activeProject.budget || 0) - (activeProject.spent || 0)))}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Time to Completion
              </span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>

            <div className="my-3">
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {activeProject.daysRemaining ?? 0}{' '}
                <span className="text-sm font-semibold text-slate-500">Days</span>
              </div>
              <p className="text-xs text-slate-600 font-medium mt-1">
                Target Finish:{' '}
                <span className="font-bold text-slate-900">
                  {activeProject.targetDate || 'Not set'}
                </span>
              </p>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2.5 mt-1">
              <span>Manager</span>
              <span className="font-bold text-slate-700">{activeProject.manager || user?.name}</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. ACTION REQUIRED ALERTS (Only when real operational flags exist) */}
      {alerts.length > 0 && (
        <Card
          header={
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-600" />
              <span className="text-base font-bold text-slate-900">Action Required</span>
              <Badge variant="danger" size="sm" className="ml-1">
                {alerts.length} {alerts.length === 1 ? 'Flag' : 'Flags'}
              </Badge>
            </div>
          }
          subtitle="Live operational bottlenecks detected from your site, inventory, and delivery records."
          className="border-red-200/60 bg-red-50/20"
        >
          <div className="space-y-3">
            {alerts.map((alt) => (
              <AlertCard
                key={alt.id}
                title={alt.title}
                description={alt.description}
                severity={alt.severity}
                location={`${alt.category} • ${alt.location}`}
                actionLabel={alt.actionLabel}
                onAction={() => navigate(alt.actionRoute || '/dashboard')}
              />
            ))}
          </div>
        </Card>
      )}

      {/* MAIN TWO-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT 2 COLUMNS */}
        <div className="lg:col-span-2 space-y-6">
          {/* MATERIAL STATUS & PROCUREMENT OVERVIEW */}
          <Card
            header={
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-amber-600" />
                <span className="text-base font-bold text-slate-900">Material Stock Status</span>
              </div>
            }
            subtitle="Site inventory levels, reorder thresholds, and procurement pipeline."
            action={
              <Button variant="outline" size="sm" onClick={() => navigate('/materials')}>
                Manage Materials
              </Button>
            }
          >
            {materialStatus.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <Package className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500">
                  No material inventory recorded yet. Add materials and record Stock In to monitor live levels.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {materialStatus.map((mat) => (
                  <div
                    key={mat.id}
                    className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{mat.name}</h4>
                        <p className="text-xs text-slate-500 font-medium">
                          Stock:{' '}
                          <span className="font-bold text-slate-800">
                            {Number(mat.quantity).toLocaleString()} {mat.unit}
                          </span>
                        </p>
                      </div>
                      <Badge variant={mat.badgeVariant} size="sm">
                        {mat.status}
                      </Badge>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span className="text-slate-600">{mat.percentage}% Stock Level</span>
                        <span className="text-slate-400 text-[11px]">
                          Ref Cap: {mat.maxCapacity.toLocaleString()}
                        </span>
                      </div>
                      <ProgressBar value={mat.percentage} variant={mat.barVariant} size="sm" />
                    </div>

                    <div className="flex items-center justify-end pt-2 border-t border-slate-200/60 text-[11px]">
                      <button
                        onClick={() => navigate('/materials/inventory')}
                        className="font-bold text-amber-600 hover:text-amber-700 hover:underline cursor-pointer"
                      >
                        View Inventory →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Procurement Status Bar */}
            <div className="mt-4 p-3 bg-amber-50 rounded-xl border border-amber-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <Truck className="w-4 h-4 text-amber-600" />
                <span>Procurement Status:</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-[11px] flex-wrap">
                <button
                  onClick={() => navigate('/procurement/requests')}
                  className="hover:underline font-bold text-slate-800"
                >
                  Pending PRs: <span className="text-amber-700">{counts.pendingPRs}</span>
                </button>
                <span className="text-slate-300">•</span>
                <button
                  onClick={() => navigate('/procurement/orders')}
                  className="hover:underline font-bold text-slate-800"
                >
                  Active POs: <span className="text-slate-900">{counts.activePOs}</span>
                </button>
                <span className="text-slate-300">•</span>
                <button
                  onClick={() => navigate('/procurement/deliveries')}
                  className="hover:underline font-bold text-slate-800"
                >
                  Expected Deliveries:{' '}
                  <span className="text-emerald-700">{counts.expectedDeliveries}</span>
                </button>
                <span className="text-slate-300">•</span>
                <button
                  onClick={() => navigate('/procurement/deliveries')}
                  className="hover:underline font-bold text-slate-800"
                >
                  Delayed: <span className="text-rose-700">{counts.delayedDeliveries}</span>
                </button>
              </div>
            </div>
          </Card>

          {/* ATTENDANCE & LABOUR OVERVIEW */}
          <Card
            header={
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-slate-800" />
                <span className="text-base font-bold text-slate-900">Attendance & Labour Overview</span>
              </div>
            }
            subtitle="Registered workforce attendance and skill trade deployment."
            action={
              <Button
                variant="ghost"
                size="sm"
                rightIcon={ArrowUpRight}
                onClick={() => navigate('/labour/attendance')}
              >
                Attendance Log
              </Button>
            }
          >
            <div className="p-4 rounded-xl bg-slate-900 text-white grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                  Total Crew
                </span>
                <span className="text-2xl font-extrabold text-white">
                  {attendanceData.totalWorkforce}
                </span>
                <span className="text-[11px] text-slate-400 block mt-0.5">Registered</span>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                  Present (Latest)
                </span>
                <span className="text-2xl font-extrabold text-emerald-400">
                  {attendanceData.presentToday}
                </span>
                <span className="text-[11px] text-emerald-300 block mt-0.5">
                  {attendanceData.attendanceRate}% Attendance
                </span>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                  Allocated Req.
                </span>
                <span className="text-2xl font-extrabold text-amber-400">
                  {attendanceData.requiredTomorrow}
                </span>
                <span className="text-[11px] text-slate-400 block mt-0.5">Planned Crew</span>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                  Shortage
                </span>
                <span className="text-2xl font-extrabold text-red-400">
                  {attendanceData.shortageCount > 0 ? `-${attendanceData.shortageCount}` : 0}
                </span>
                <span className="text-[11px] text-red-300 block mt-0.5">Workers Needed</span>
              </div>
            </div>

            {attendanceData.tradeBreakdown.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No workers registered yet. Add workers to view trade-wise deployment.
              </p>
            ) : (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Deployment By Skill Trade
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {attendanceData.tradeBreakdown.map((tb, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-xs font-semibold mb-1">
                          <span className="text-slate-800 truncate">{tb.trade}</span>
                          <span className="text-slate-900 font-bold">
                            {tb.present} / {tb.required}
                          </span>
                        </div>
                        <ProgressBar
                          value={tb.percentage}
                          variant={tb.percentage >= 100 ? 'emerald' : 'amber'}
                          size="sm"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* PROJECT PHASES PROGRESS */}
          <Card
            header={
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-amber-600" />
                <span className="text-base font-bold text-slate-900">Project Progress (Phases)</span>
              </div>
            }
            subtitle="Construction milestone completion breakdown for the active project."
          >
            {phases.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Create a project to track construction phases and milestone completion.
              </p>
            ) : (
              <div className="space-y-3">
                {phases.map((phs) => (
                  <div
                    key={phs.id}
                    className="p-3 rounded-xl border border-slate-100 bg-slate-50/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{phs.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500 font-medium">
                          Planned: <span className="font-bold text-slate-700">{phs.plannedProgress}%</span>
                        </span>
                        <span className="text-slate-900 font-extrabold">
                          Actual: {phs.actualProgress}%
                        </span>
                        <Badge variant={phs.variance < 0 ? 'amber' : 'emerald'} size="sm">
                          {phs.status}
                        </Badge>
                      </div>
                    </div>
                    <ProgressBar
                      value={phs.actualProgress}
                      target={phs.plannedProgress}
                      variant="amber"
                      size="md"
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* ACTIVE TASKS */}
          <Card
            header={
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-emerald-600" />
                <span className="text-base font-bold text-slate-900">Active Project Tasks</span>
              </div>
            }
            subtitle="Recent tasks and execution progress across your active project."
            action={
              <Button variant="secondary" size="sm" onClick={() => navigate('/projects/tasks')}>
                Manage Tasks
              </Button>
            }
          >
            {tasks.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No tasks logged yet. Open Task Matrix to schedule site work.
              </p>
            ) : (
              <div className="space-y-3">
                {tasks.map((tsk) => (
                  <div
                    key={tsk.id}
                    className="p-4 rounded-xl border border-slate-200/80 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" size="sm" className="font-bold">
                          {tsk.blockName || 'Site'}
                        </Badge>
                        <Badge
                          variant={
                            tsk.status === 'Completed'
                              ? 'emerald'
                              : tsk.status === 'In Progress'
                                ? 'amber'
                                : 'neutral'
                          }
                          size="sm"
                        >
                          {tsk.status}
                        </Badge>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{tsk.name}</h4>
                      {tsk.supervisor && (
                        <p className="text-xs text-slate-500 font-medium">
                          Supervisor: <span className="font-semibold text-slate-700">{tsk.supervisor}</span>
                        </p>
                      )}
                    </div>

                    <div className="w-24 text-right shrink-0">
                      <span className="text-xs font-bold text-slate-900 block">
                        {tsk.progress || 0}%
                      </span>
                      <ProgressBar
                        value={tsk.progress || 0}
                        variant={tsk.progress === 100 ? 'emerald' : 'amber'}
                        size="sm"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* MATERIAL CONSUMPTION CHART */}
          {materialConsumption.length > 0 && (
            <BarChartContainer
              title="Material Consumption (Planned vs Actual)"
              subtitle="Daily material usage comparison from site consumption logs."
              data={materialConsumption}
            />
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6">
          {/* OPERATIONAL ANALYTICS SUMMARY */}
          <Card
            header={
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <span className="text-base font-bold text-slate-900">Operational Summary</span>
                </div>
                <Link
                  to="/analytics"
                  className="text-xs font-bold text-amber-600 hover:text-amber-700 hover:underline"
                >
                  Analytics →
                </Link>
              </div>
            }
            subtitle="Live metrics calculated from your workspace records."
            className="border-amber-200/80 bg-slate-900 text-white"
          >
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-slate-800/90 rounded-lg border border-slate-700">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">
                  Schedule Variance
                </span>
                <span
                  className={`font-mono font-bold text-sm ${
                    projectAnalytics.scheduleVariancePct >= 0
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`}
                >
                  {projectAnalytics.scheduleVariancePct > 0 ? '+' : ''}
                  {projectAnalytics.scheduleVariancePct}%
                </span>
              </div>

              <div className="p-2.5 bg-slate-800/90 rounded-lg border border-slate-700">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">
                  Material Variance
                </span>
                <span
                  className={`font-mono font-bold text-sm ${
                    materialAnalytics.materialConsumptionVariancePct > 5
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {materialAnalytics.materialConsumptionVariancePct > 0 ? '+' : ''}
                  {materialAnalytics.materialConsumptionVariancePct}%
                </span>
              </div>

              <div className="p-2.5 bg-slate-800/90 rounded-lg border border-slate-700">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">
                  Labour Turnout
                </span>
                <span className="font-mono font-bold text-sm text-blue-400">
                  {labourAnalytics.turnoutRatePct}%
                </span>
              </div>

              <div className="p-2.5 bg-slate-800/90 rounded-lg border border-slate-700">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">
                  Site Readiness
                </span>
                <span className="font-mono font-bold text-sm text-amber-400">
                  {readinessIntelligence.overallScore}%
                </span>
              </div>
            </div>
          </Card>

          {/* RECENT ACTIVITIES */}
          <Card
            header={
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                <span className="text-base font-bold text-slate-900">Recent Activities</span>
              </div>
            }
            subtitle="Latest actions across your projects and sites."
          >
            {recentActivities.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No activities recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{act.actor}</span>
                      <Badge variant="outline" size="sm">
                        {act.source}
                      </Badge>
                    </div>
                    <p className="text-slate-600 leading-snug">{act.description}</p>
                    <span className="text-[10px] text-slate-400 block">{act.timestamp}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* RECENT SITE ISSUES */}
          <Card
            header={
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <span className="text-base font-bold text-slate-900">Open Site Issues</span>
              </div>
            }
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/site/issues')}>
                View All
              </Button>
            }
          >
            {recentIssues.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No open site issues.</p>
            ) : (
              <div className="space-y-3">
                {recentIssues.map((iss) => (
                  <div
                    key={iss.id}
                    className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <Badge
                        variant={
                          iss.priority === 'Critical' || iss.priority === 'High'
                            ? 'danger'
                            : 'amber'
                        }
                        size="sm"
                      >
                        {(iss.priority || 'Medium').toUpperCase()}
                      </Badge>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {iss.reportedDate}
                      </span>
                    </div>

                    <h5 className="text-xs font-bold text-slate-900">{iss.title}</h5>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/50">
                      <span>
                        Assigned: <strong className="text-slate-700">{iss.assignedTo}</strong>
                      </span>
                      <span className="font-semibold text-slate-800">{iss.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* PORTFOLIO COST SNAPSHOT */}
          <Card
            header={
              <div className="flex items-center gap-2">
                <PieChart className="w-5 h-5 text-slate-800" />
                <span className="text-base font-bold text-slate-900">Portfolio Cost Snapshot</span>
              </div>
            }
            subtitle="Budget and inventory valuation across your projects."
            action={
              <Button
                variant="ghost"
                size="sm"
                rightIcon={ArrowUpRight}
                onClick={() => navigate('/analytics/costs')}
              >
                Analytics
              </Button>
            }
          >
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-slate-600 font-medium">Total Sanctioned Budget</span>
                <span className="font-extrabold text-slate-900">
                  {formatLakhs(costSummary.totalBudgetLakhs)}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-slate-600 font-medium">Total Recorded Spend</span>
                <span className="font-extrabold text-slate-900">
                  {formatLakhs(costSummary.totalSpentLakhs)}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                <span className="text-slate-600 font-medium">Current Store Inventory Value</span>
                <span className="font-extrabold text-amber-700">
                  {formatLakhs(costSummary.inventoryValueLakhs)}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
