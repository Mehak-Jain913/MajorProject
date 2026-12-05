import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { AlertCard } from '../../components/ui/AlertCard';
import { InventoryTable } from '../../components/materials/InventoryTable';
import { AddMaterialModal } from '../../components/materials/AddMaterialModal';
import { StockInModal } from '../../components/materials/StockInModal';
import { StockIssueModal } from '../../components/materials/StockIssueModal';
import { MaterialRequestModal } from '../../components/materials/MaterialRequestModal';
import { useMaterials } from '../../hooks/useMaterials';
import { useProjects } from '../../hooks/useProjects';
import {
  Warehouse,
  PackagePlus,
  ArrowRight,
  FileText,
  ShieldAlert,
  PieChart,
  Package,
  Clock,
  TrendingDown,
  Plus,
} from 'lucide-react';

export const materialTabs = [
  { title: 'Site Inventory', path: '/materials', icon: Warehouse, end: true },
  { title: 'Inventory Stock', path: '/materials/inventory', icon: Package },
  { title: 'Material Requests', path: '/materials/requests', icon: FileText },
  { title: 'Stock Movements', path: '/materials/movements', icon: ArrowRight },
  { title: 'Daily Consumption', path: '/materials/consumption', icon: Clock },
  { title: 'Wastage Tracking', path: '/materials/wastage', icon: TrendingDown },
];

export const MaterialsPage = () => {
  const { materials, inventory, requests, alerts } = useMaterials();
  const { projects } = useProjects();

  const [isAddMaterialOpen, setIsAddMaterialOpen] = useState(false);
  const [isStockInOpen, setIsStockInOpen] = useState(false);
  const [isStockIssueOpen, setIsStockIssueOpen] = useState(false);
  const [isRequestOpen, setIsRequestOpen] = useState(false);

  const totalMaterials = materials.length;
  const inStockCount = inventory.filter((i) => i.status === 'Healthy').length;
  const lowStockCount = inventory.filter((i) => i.status === 'Low Stock' || i.status === 'Monitor').length;
  const criticalCount = inventory.filter((i) => i.status === 'Critical' || i.status === 'Out of Stock').length;
  const pendingRequestsCount = requests.filter((r) => r.status === 'Pending Approval').length;

  const totalInventoryValue = inventory.reduce(
    (sum, item) => sum + (Number(item.quantityAvailable) || 0) * (Number(item.unitPrice) || 0),
    0
  );
  const totalValueLakhs = Math.round((totalInventoryValue / 100000) * 100) / 100;

  // Dynamic category breakdown from live inventory
  const categoryColors = ['bg-amber-500', 'bg-slate-800', 'bg-emerald-500', 'bg-blue-500', 'bg-rose-500'];
  const categoryMap = new Map();
  inventory.forEach((item) => {
    const cat = item.category || 'Other';
    const val = (Number(item.quantityAvailable) || 0) * (Number(item.unitPrice) || 0);
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + val);
  });
  const categoryBreakdown = Array.from(categoryMap.entries()).map(([name, val], idx) => ({
    name,
    amountLakhs: Math.round((val / 100000) * 100) / 100,
    percentage: totalInventoryValue > 0 ? Math.round((val / totalInventoryValue) * 100) : 0,
    color: categoryColors[idx % categoryColors.length],
  }));

  // Derive live low-stock alerts from inventory
  const derivedAlerts =
    alerts.length > 0
      ? alerts
      : inventory
          .filter((i) => i.status === 'Critical' || i.status === 'Out of Stock' || i.status === 'Low Stock')
          .map((i) => ({
            id: `ALT-${i.id}`,
            title: `${i.status}: ${i.materialName}`,
            description: `${i.quantityAvailable} ${i.unit} remaining at ${i.projectName || 'site'} (Reorder level: ${i.reorderLevel || 0}).`,
            severity: i.status === 'Critical' || i.status === 'Out of Stock' ? 'critical' : 'warning',
            category: i.category || 'Materials',
          }));

  return (
    <div className="space-y-6">
      {/* 1. HEADER */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
              Material & Inventory Operations
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-500">
              {totalMaterials} Catalog SKUs
            </span>
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Material Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Add materials, update stock, track incoming/outgoing movements, requests, and wastage.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            leftIcon={Plus}
            onClick={() => setIsAddMaterialOpen(true)}
          >
            Add Material
          </Button>

          <Button
            variant="outline"
            size="sm"
            leftIcon={PackagePlus}
            onClick={() => setIsStockInOpen(true)}
          >
            Stock In
          </Button>

          <Button
            variant="secondary"
            size="sm"
            leftIcon={ArrowRight}
            onClick={() => setIsStockIssueOpen(true)}
          >
            Issue Material
          </Button>

          <Button
            variant="primary"
            size="sm"
            leftIcon={FileText}
            onClick={() => setIsRequestOpen(true)}
          >
            New Request
          </Button>
        </div>
      </div>

      {/* 2. SUMMARY METRICS BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Total Materials
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
            {totalMaterials}
          </div>
          <span className="text-[11px] text-slate-500 block">Catalog SKUs</span>
        </div>

        <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            In Stock
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 mt-0.5">
            {inStockCount}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold block">Healthy Level</span>
        </div>

        <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Low Stock
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-amber-600 mt-0.5">
            {lowStockCount}
          </div>
          <span className="text-[11px] text-amber-700 font-semibold block">Reorder threshold</span>
        </div>

        <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Critical Risk
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-red-600 mt-0.5">
            {criticalCount}
          </div>
          <span className="text-[11px] text-red-700 font-semibold block">Stockout Alert</span>
        </div>

        <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Pending Requests
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
            {pendingRequestsCount}
          </div>
          <span className="text-[11px] text-slate-500 block">Awaiting Approval</span>
        </div>

        <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Material Value
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
            ₹{totalValueLakhs} L
          </div>
          <span className="text-[11px] text-slate-500 block">Store Valuation</span>
        </div>
      </div>

      {/* 3. MATERIAL ALERTS & COST SNAPSHOT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          header={
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-600" />
                <h3 className="text-base font-bold text-slate-900">Low Stock & Material Alerts</h3>
              </div>
              <Badge variant={derivedAlerts.length > 0 ? 'danger' : 'emerald'} size="sm">
                {derivedAlerts.length} {derivedAlerts.length === 1 ? 'Flag' : 'Flags'}
              </Badge>
            </div>
          }
          subtitle="Immediate reorder requirements to prevent site work stoppages."
        >
          {derivedAlerts.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No low-stock alerts right now. Add materials or record stock levels to track inventory thresholds.
            </p>
          ) : (
            <div className="space-y-3">
              {derivedAlerts.map((alt) => (
                <AlertCard
                  key={alt.id}
                  title={alt.title}
                  description={alt.description}
                  severity={alt.severity}
                  location={`Category: ${alt.category}`}
                  actionLabel="Create Request"
                  onAction={() => setIsRequestOpen(true)}
                />
              ))}
            </div>
          )}
        </Card>

        <Card
          header={
            <div className="flex items-center gap-2">
              <PieChart className="w-5 h-5 text-slate-800" />
              <h3 className="text-base font-bold text-slate-900">Material Cost Snapshot</h3>
            </div>
          }
          subtitle="Store value distribution across material categories."
        >
          {categoryBreakdown.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No inventory valuation data yet. Add materials and record Stock In to view cost distribution.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-bold text-slate-700">Total Store Material Value:</span>
                <span className="text-base font-extrabold text-slate-900">
                  ₹{totalValueLakhs} Lakhs
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-100 flex overflow-hidden">
                {categoryBreakdown.map((item, idx) => (
                  <div
                    key={idx}
                    className={`${item.color} h-full`}
                    style={{ width: `${item.percentage}%` }}
                    title={`${item.name}: ₹${item.amountLakhs}L (${item.percentage}%)`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] pt-2">
                {categoryBreakdown.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${item.color} shrink-0`} />
                    <span className="text-slate-600 truncate">{item.name}:</span>
                    <strong className="text-slate-900 font-bold">₹{item.amountLakhs}L</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* 4. CURRENT INVENTORY TABLE */}
      <InventoryTable
        inventory={inventory}
        projects={projects}
        onStockIn={() => setIsStockInOpen(true)}
        onIssueStock={() => setIsStockIssueOpen(true)}
      />

      {/* MODALS */}
      <AddMaterialModal isOpen={isAddMaterialOpen} onClose={() => setIsAddMaterialOpen(false)} />
      <StockInModal isOpen={isStockInOpen} onClose={() => setIsStockInOpen(false)} />
      <StockIssueModal isOpen={isStockIssueOpen} onClose={() => setIsStockIssueOpen(false)} />
      <MaterialRequestModal isOpen={isRequestOpen} onClose={() => setIsRequestOpen(false)} />
    </div>
  );
};
