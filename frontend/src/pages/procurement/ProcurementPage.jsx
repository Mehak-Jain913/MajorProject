import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProcurement } from '../../hooks/useProcurement';
import { MetricCard } from '../../components/ui/MetricCard';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ProcurementTimeline } from '../../components/procurement/ProcurementTimeline';
import { ProcurementAlerts } from '../../components/procurement/ProcurementAlerts';
import { CreatePurchaseRequestModal } from '../../components/procurement/CreatePurchaseRequestModal';
import { CreatePurchaseOrderModal } from '../../components/procurement/CreatePurchaseOrderModal';
import { GRNModal } from '../../components/procurement/GRNModal';
import { BarChartContainer } from '../../components/charts/BarChartContainer';
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  ReceiptText,
  Truck,
  AlertTriangle,
  DollarSign,
  Plus,
  Warehouse,
  ShieldAlert,
} from 'lucide-react';

export const ProcurementPage = () => {
  const navigate = useNavigate();
  const { suppliers, purchaseRequests, purchaseOrders, deliveries, alerts } = useProcurement();

  const [isPRModalOpen, setIsPRModalOpen] = useState(false);
  const [isPOModalOpen, setIsPOModalOpen] = useState(false);
  const [isGRNModalOpen, setIsGRNModalOpen] = useState(false);

  const pendingRequestsCount = purchaseRequests.filter(
    (pr) => pr.status === 'Draft' || pr.status === 'Pending Approval'
  ).length;
  const pendingApprovalsCount = purchaseRequests.filter(
    (pr) => pr.status === 'Pending Approval'
  ).length;
  const openPOsCount = purchaseOrders.filter(
    (po) =>
      po.status === 'Approved' ||
      po.status === 'Sent to Supplier' ||
      po.status === 'Partially Delivered'
  ).length;
  const expectedDeliveriesCount = deliveries.filter(
    (d) => d.status === 'Scheduled' || d.status === 'Dispatched' || d.status === 'In Transit'
  ).length;
  const delayedDeliveriesCount = deliveries.filter((d) => d.status === 'Delayed').length;

  const totalPOSpend = purchaseOrders.reduce((s, po) => s + (Number(po.totalAmount) || 0), 0);
  const formatSpend = (val) => {
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
    return `₹${Math.round(val).toLocaleString('en-IN')}`;
  };

  // Dynamic vendor spend breakdown from real POs
  const vendorSpendMap = new Map();
  purchaseOrders.forEach((po) => {
    const name = po.supplierName || 'Vendor';
    vendorSpendMap.set(name, (vendorSpendMap.get(name) || 0) + (Number(po.totalAmount) || 0));
  });
  const topVendorSpend = Array.from(vendorSpendMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, amount]) => ({
      name,
      amount,
      pct: totalPOSpend > 0 ? Math.round((amount / totalPOSpend) * 1000) / 10 : 0,
    }));

  const vendorChartData = topVendorSpend.map((v) => ({
    name: v.name,
    value: Math.round((v.amount / 100000) * 100) / 100,
  }));

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-amber-600" />
            Procurement Command Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Material requisitions, purchase order issuance, site delivery tracking, and GRN clearance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setIsPRModalOpen(true)} className="gap-1.5 text-xs">
            <Plus className="w-4 h-4" />
            <span>New Request (PR)</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIsPOModalOpen(true)} className="gap-1.5 text-xs">
            <ReceiptText className="w-4 h-4" />
            <span>Issue PO</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => setIsGRNModalOpen(true)} className="gap-1.5 text-xs">
            <Warehouse className="w-4 h-4" />
            <span>Create GRN</span>
          </Button>
        </div>
      </div>

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <MetricCard
          title="Pending Requests"
          value={pendingRequestsCount}
          icon={Clock}
          subtitle="Requisitions Submitted"
        />
        <MetricCard
          title="Pending Approvals"
          value={pendingApprovalsCount}
          icon={CheckCircle2}
          badgeText="PM Clearance"
          badgeVariant="warning"
        />
        <MetricCard
          title="Open POs"
          value={openPOsCount}
          icon={ReceiptText}
          badgeText="Active Orders"
          badgeVariant="info"
        />
        <MetricCard
          title="Expected Deliveries"
          value={expectedDeliveriesCount}
          icon={Truck}
          subtitle="In Transit / Scheduled"
        />
        <MetricCard
          title="Delayed Deliveries"
          value={delayedDeliveriesCount}
          icon={AlertTriangle}
          badgeText={delayedDeliveriesCount > 0 ? 'Action Required' : 'Zero Delays'}
          badgeVariant={delayedDeliveriesCount > 0 ? 'danger' : 'emerald'}
        />
        <MetricCard
          title="Total PO Spend"
          value={formatSpend(totalPOSpend)}
          icon={DollarSign}
          subtitle={`${suppliers.length} Suppliers`}
        />
      </div>

      <ProcurementTimeline activeStep={4} />

      {/* Operational Alerts */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            Operational Procurement Alerts
          </h3>
          <Button variant="ghost" size="xs" onClick={() => navigate('/procurement/deliveries')}>
            Track Deliveries →
          </Button>
        </div>
        <ProcurementAlerts alerts={alerts} />
      </div>

      {/* Live Spend Analytics */}
      <Card className="bg-slate-900 border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-bold text-white text-base flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            Procurement Spend Breakdown
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            Total PO Value: {formatSpend(totalPOSpend)}
          </span>
        </div>

        {topVendorSpend.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Issue Purchase Orders to track spend by supplier.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <BarChartContainer
              title="Spend by Vendor (in ₹ Lakhs)"
              subtitle="Derived from issued Purchase Orders"
              data={vendorChartData}
              barColor="#f59e0b"
            />

            <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Top Spend by Vendor
              </h4>

              <div className="space-y-2.5 text-xs font-mono">
                {topVendorSpend.map((v) => (
                  <div
                    key={v.name}
                    className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800"
                  >
                    <span className="text-white font-bold">{v.name}</span>
                    <span className="text-amber-400 font-extrabold">
                      ₹{Math.round(v.amount).toLocaleString('en-IN')} ({v.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Modals */}
      <CreatePurchaseRequestModal isOpen={isPRModalOpen} onClose={() => setIsPRModalOpen(false)} />
      <CreatePurchaseOrderModal isOpen={isPOModalOpen} onClose={() => setIsPOModalOpen(false)} />
      <GRNModal isOpen={isGRNModalOpen} onClose={() => setIsGRNModalOpen(false)} />
    </div>
  );
};
