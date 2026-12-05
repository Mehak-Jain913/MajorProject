import React, { useState } from 'react';
import { useProcurement } from '../../hooks/useProcurement';
import { useProjects } from '../../hooks/useProjects';
import { MetricCard } from '../../components/ui/MetricCard';
import { SupplierTable } from '../../components/procurement/SupplierTable';
import { SupplierPerformanceCard } from '../../components/procurement/SupplierPerformanceCard';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/forms/Input';
import { Select } from '../../components/forms/Select';
import { SUPPLIER_CATEGORIES } from '../../mock/procurementData';
import {
  Truck,
  ShieldCheck,
  DollarSign,
  Package,
  AlertTriangle,
  Plus,
  BarChart3,
  ListFilter,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';

export const SuppliersPage = () => {
  const { suppliers, deliveries, addSupplier } = useProcurement();
  const { projects } = useProjects();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState(() =>
    location.pathname.includes('/performance') ? 'performance' : 'directory'
  );

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newCategory, setNewCategory] = useState(SUPPLIER_CATEGORIES[0]);
  const [newContact, setNewContact] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newGST, setNewGST] = useState('');
  const [selectedProjectIds, setSelectedProjectIds] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totalSuppliers = suppliers.length;
  const activeSuppliers = suppliers.filter(
    (s) => s.status === 'Active' || s.status === 'Preferred'
  ).length;
  const totalOrdersMonth = suppliers.reduce((acc, s) => acc + (s.totalOrders || 0), 0);
  const totalProcurementVal = suppliers.reduce(
    (acc, s) => acc + (s.totalProcurementValue || 0),
    0
  );
  const pendingDeliveriesCount = deliveries.filter(
    (d) => d.status === 'Dispatched' || d.status === 'Scheduled' || d.status === 'In Transit'
  ).length;
  const delayedDeliveriesCount = deliveries.filter((d) => d.status === 'Delayed').length;

  const formatCurrency = (val) => {
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
    return `₹${(val || 0).toLocaleString('en-IN')}`;
  };

  const toggleProject = (projectId) => {
    setSelectedProjectIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId]
    );
  };

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    if (!newSupplierName.trim()) return;

    setIsSubmitting(true);
    const res = await addSupplier({
      name: newSupplierName.trim(),
      category: newCategory,
      contactPerson: newContact.trim(),
      phone: newPhone.trim(),
      email: newEmail.trim(),
      address: newAddress.trim(),
      gstNumber: newGST.trim(),
      projectIds: selectedProjectIds,
      status: 'Active',
    });
    setIsSubmitting(false);

    if (res?.success) {
      setIsAddModalOpen(false);
      setNewSupplierName('');
      setNewContact('');
      setNewPhone('');
      setNewEmail('');
      setNewAddress('');
      setNewGST('');
      setSelectedProjectIds([]);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Truck className="w-6 h-6 text-amber-600" />
            Supplier Directory & Performance
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Construction material vendors, project associations, delivery metrics, and PO management.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={() => setIsAddModalOpen(true)}
          className="gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Supplier</span>
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <MetricCard
          title="Total Suppliers"
          value={totalSuppliers}
          icon={Truck}
          subtitle="Registered Vendors"
        />
        <MetricCard
          title="Active Vendors"
          value={activeSuppliers}
          icon={ShieldCheck}
          badgeText="Verified"
          badgeVariant="emerald"
        />
        <MetricCard
          title="Total Orders"
          value={totalOrdersMonth}
          icon={Package}
          subtitle="PO Volume"
        />
        <MetricCard
          title="Procurement Value"
          value={formatCurrency(totalProcurementVal)}
          icon={DollarSign}
          subtitle="Total Spend"
        />
        <MetricCard
          title="Pending Deliveries"
          value={pendingDeliveriesCount}
          icon={Truck}
          badgeText="In Pipeline"
          badgeVariant="info"
        />
        <MetricCard
          title="Delayed Deliveries"
          value={delayedDeliveriesCount}
          icon={AlertTriangle}
          badgeText={delayedDeliveriesCount > 0 ? 'Action Req' : 'On Track'}
          badgeVariant={delayedDeliveriesCount > 0 ? 'danger' : 'emerald'}
        />
      </div>

      {/* View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('directory')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-colors border-b-2 ${
            activeTab === 'directory'
              ? 'border-amber-500 text-amber-700 bg-amber-50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ListFilter className="w-4 h-4" />
          <span>Supplier Directory</span>
        </button>

        <button
          onClick={() => setActiveTab('performance')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-colors border-b-2 ${
            activeTab === 'performance'
              ? 'border-amber-500 text-amber-700 bg-amber-50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>SLA & Quality Performance</span>
        </button>
      </div>

      {activeTab === 'directory' && <SupplierTable suppliers={suppliers} />}

      {activeTab === 'performance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.length === 0 ? (
            <p className="col-span-full text-center text-xs text-slate-400 py-8">
              No suppliers registered yet.
            </p>
          ) : (
            suppliers.map((supplier) => (
              <SupplierPerformanceCard key={supplier.id} supplier={supplier} />
            ))
          )}
        </div>
      )}

      {/* Add Supplier Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Register Construction Supplier"
      >
        <form onSubmit={handleCreateSupplier} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Company / Vendor Name *
            </label>
            <Input
              value={newSupplierName}
              onChange={(e) => setNewSupplierName(e.target.value)}
              placeholder="e.g. UltraCon Cement Supplies"
              required
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">
              Primary Material Category *
            </label>
            <Select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              options={SUPPLIER_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Contact Representative
              </label>
              <Input
                value={newContact}
                onChange={(e) => setNewContact(e.target.value)}
                placeholder="e.g. Anil Sharma"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Phone Number</label>
              <Input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98260 00000"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Email Address</label>
              <Input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="orders@vendor.com"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">GST Registration #</label>
              <Input
                value={newGST}
                onChange={(e) => setNewGST(e.target.value)}
                placeholder="23AAACU1234F1Z5"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Address</label>
            <Input
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              placeholder="Industrial Area, Phase II"
            />
          </div>

          {projects.length > 0 && (
            <div>
              <label className="block text-slate-700 font-semibold mb-1.5">
                Associate with Projects
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-28 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                {projects.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedProjectIds.includes(p.id)}
                      onChange={() => toggleProject(p.id)}
                      className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span className="truncate font-medium">{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <Button variant="ghost" type="button" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="secondary" type="submit" isLoading={isSubmitting}>
              Register Vendor
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
