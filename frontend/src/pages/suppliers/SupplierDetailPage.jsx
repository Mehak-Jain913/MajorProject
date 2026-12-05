import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProcurement } from '../../hooks/useProcurement';
import { useProjects } from '../../hooks/useProjects';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Table } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/forms/Input';
import { Select } from '../../components/forms/Select';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { ProcurementStatusBadge } from '../../components/procurement/ProcurementStatusBadge';
import { ProcurementAlerts } from '../../components/procurement/ProcurementAlerts';
import { SUPPLIER_CATEGORIES } from '../../mock/procurementData';
import {
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  ArrowLeft,
  Award,
  Building2,
  AlertTriangle,
  Edit,
  Trash2,
} from 'lucide-react';

export const SupplierDetailPage = () => {
  const { supplierId } = useParams();
  const navigate = useNavigate();
  const { getSupplierById, purchaseOrders, deliveries, alerts, updateSupplier, deleteSupplier } =
    useProcurement();
  const { projects } = useProjects();

  const supplier = getSupplierById(supplierId);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  if (!supplier) {
    return (
      <Card className="p-12 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Supplier Not Found</h2>
        <p className="text-sm text-slate-500">No supplier matches ID {supplierId}</p>
        <Button variant="secondary" onClick={() => navigate('/suppliers')}>
          Back to Directory
        </Button>
      </Card>
    );
  }

  const openEditModal = () => {
    setEditForm({
      name: supplier.name || '',
      category: supplier.category || SUPPLIER_CATEGORIES[0],
      contactPerson: supplier.contactPerson || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || '',
      gstNumber: supplier.gstNumber || '',
      status: supplier.status || 'Active',
      projectIds: Array.isArray(supplier.projectIds) ? supplier.projectIds : [],
    });
    setIsEditOpen(true);
  };

  const toggleProject = (projectId) => {
    setEditForm((prev) => {
      const curr = prev.projectIds || [];
      return {
        ...prev,
        projectIds: curr.includes(projectId)
          ? curr.filter((id) => id !== projectId)
          : [...curr, projectId],
      };
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.name?.trim()) return;
    setIsSaving(true);
    const res = await updateSupplier(supplier.id, editForm);
    setIsSaving(false);
    if (res.success) setIsEditOpen(false);
  };

  const handleDelete = async () => {
    const res = await deleteSupplier(supplier.id);
    setIsDeleteOpen(false);
    if (res.success) navigate('/suppliers', { replace: true });
  };

  const supplierPOs = purchaseOrders.filter(
    (po) => po.supplierId === supplier.id || po.supplierName === supplier.name
  );
  const supplierDeliveries = deliveries.filter(
    (d) => d.supplierId === supplier.id || d.supplierName === supplier.name
  );
  const supplierAlerts = alerts.filter((a) => a.supplierName === supplier.name);
  const linkedProjects = projects.filter((p) => (supplier.projectIds || []).includes(p.id));

  const formatINR = (val) => {
    const num = Number(val) || 0;
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
    return `₹${num.toLocaleString('en-IN')}`;
  };

  const poColumns = [
    {
      title: 'PO Number',
      key: 'poNumber',
      render: (val) => <span className="font-mono font-bold text-amber-700 text-xs">{val}</span>,
    },
    {
      title: 'Project',
      key: 'projectName',
      render: (val) => <span className="font-semibold text-slate-900 text-xs">{val}</span>,
    },
    {
      title: 'Material Item',
      key: 'items',
      render: (val) => {
        const item = val && val[0];
        return item ? (
          <div>
            <span className="font-medium text-slate-900 text-xs block">{item.materialName}</span>
            <span className="font-mono text-xs text-amber-700">
              {item.quantity} {item.unit}
            </span>
          </div>
        ) : (
          '—'
        );
      },
    },
    {
      title: 'Total Value',
      key: 'totalAmount',
      align: 'right',
      render: (val) => <span className="font-mono font-bold text-slate-900 text-xs">{formatINR(val)}</span>,
    },
    {
      title: 'Status',
      key: 'status',
      render: (val) => <ProcurementStatusBadge status={val} type="po" />,
    },
  ];

  const deliveryColumns = [
    {
      title: 'Delivery ID & PO',
      key: 'deliveryNumber',
      render: (val, row) => (
        <div>
          <span className="font-mono font-bold text-slate-900 text-xs block">{val}</span>
          <span className="text-[10px] text-amber-700 font-mono">PO: {row.poNumber}</span>
        </div>
      ),
    },
    {
      title: 'Expected / Actual Date',
      key: 'expectedDate',
      render: (val, row) => (
        <div className="font-mono text-xs text-slate-700">
          <div>Exp: {val}</div>
          <div className="text-[10px] text-slate-500">
            {row.actualDate ? `Act: ${row.actualDate}` : 'Pending'}
          </div>
        </div>
      ),
    },
    {
      title: 'Material & Quantity Received',
      key: 'deliveredQuantity',
      render: (val, row) => (
        <div>
          <span className="font-bold text-slate-900 text-xs block">{row.materialName}</span>
          <span className="font-mono text-xs text-amber-700">
            {val} / {row.orderedQuantity} {row.unit}
          </span>
        </div>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (val) => <ProcurementStatusBadge status={val} type="delivery" />,
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="xs" onClick={() => navigate('/suppliers')}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-extrabold text-slate-900">{supplier.name}</h1>
              <ProcurementStatusBadge status={supplier.status} type="supplier" />
              <Badge variant="amber" size="sm" className="font-mono font-bold">
                ★ {supplier.rating || 5.0} / 5.0
              </Badge>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              Supplier Code: {supplier.supplierCode} • Registered Vendor
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" leftIcon={Edit} onClick={openEditModal}>
            Edit Supplier
          </Button>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            title="Delete Supplier"
            onClick={() => setIsDeleteOpen(true)}
            className="text-red-600 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Overview & Performance Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-4">
          <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
            <Building2 className="w-4 h-4 text-amber-600" />
            Supplier Information
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Category</span>
              <Badge variant="blue" size="sm">
                {supplier.category}
              </Badge>
            </div>

            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1">
                Associated Projects ({linkedProjects.length})
              </span>
              {linkedProjects.length === 0 ? (
                <span className="text-slate-400 italic">Not linked to specific projects</span>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {linkedProjects.map((p) => (
                    <Badge key={p.id} variant="outline" size="sm">
                      {p.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2 text-slate-700">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Contact: {supplier.contactPerson || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{supplier.phone || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{supplier.email || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{supplier.address || 'N/A'}</span>
              </div>
              {supplier.gstNumber && (
                <div className="flex items-center justify-between text-slate-500 font-mono text-[11px] pt-1">
                  <span>GSTIN:</span>
                  <span className="text-amber-700 font-bold">{supplier.gstNumber}</span>
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2 p-5 space-y-4">
          <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
            <Award className="w-4 h-4 text-amber-600" />
            Operational SLA Performance Scorecard
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">
                On-Time Delivery
              </span>
              <span className="text-xl font-mono font-extrabold text-emerald-600">
                {supplier.reliabilityScore ?? 100}%
              </span>
              <ProgressBar
                value={supplier.reliabilityScore ?? 100}
                variant="emerald"
                size="sm"
                className="mt-2"
              />
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">
                Quality Score
              </span>
              <span className="text-xl font-mono font-extrabold text-amber-600">
                {supplier.qualityScore ?? 100}%
              </span>
              <ProgressBar
                value={supplier.qualityScore ?? 100}
                variant="amber"
                size="sm"
                className="mt-2"
              />
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">
                Avg Delivery Time
              </span>
              <span className="text-xl font-mono font-extrabold text-blue-600">
                {supplier.averageDeliveryDays ?? 2} days
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">Lead time benchmark</span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block">
                Total Procurement
              </span>
              <span className="text-xl font-mono font-extrabold text-slate-900">
                {formatINR(supplier.totalProcurementValue)}
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">
                {supplier.completedOrders || 0} orders fulfilled
              </span>
            </div>
          </div>

          {supplierAlerts.length > 0 && (
            <div className="pt-2">
              <h4 className="text-xs font-bold text-rose-600 mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Active Vendor Risk Alerts
              </h4>
              <ProcurementAlerts alerts={supplierAlerts} />
            </div>
          )}
        </Card>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-slate-900 text-base">Purchase Order History with Vendor</h3>
        <Table
          columns={poColumns}
          data={supplierPOs}
          keyExtractor={(row) => row.id}
          emptyMessage="No purchase orders found for this vendor."
        />
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-slate-900 text-base">Recent Site Deliveries</h3>
        <Table
          columns={deliveryColumns}
          data={supplierDeliveries}
          keyExtractor={(row) => row.id}
          emptyMessage="No recent deliveries logged."
        />
      </div>

      {/* Edit Supplier Modal */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Supplier Details">
        <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
          <Input
            label="Company / Vendor Name *"
            value={editForm.name || ''}
            onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              value={editForm.category || SUPPLIER_CATEGORIES[0]}
              onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
              options={SUPPLIER_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Select
              label="Status"
              value={editForm.status || 'Active'}
              onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Preferred', label: 'Preferred' },
                { value: 'Inactive', label: 'Inactive' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Contact Person"
              value={editForm.contactPerson || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, contactPerson: e.target.value }))}
            />
            <Input
              label="Phone"
              value={editForm.phone || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Email"
              type="email"
              value={editForm.email || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
            />
            <Input
              label="GSTIN"
              value={editForm.gstNumber || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, gstNumber: e.target.value }))}
            />
          </div>
          <Input
            label="Address"
            value={editForm.address || ''}
            onChange={(e) => setEditForm((p) => ({ ...p, address: e.target.value }))}
          />
          {projects.length > 0 && (
            <div>
              <label className="block text-slate-700 font-semibold mb-1.5">
                Associated Projects
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-28 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                {projects.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={(editForm.projectIds || []).includes(p.id)}
                      onChange={() => toggleProject(p.id)}
                      className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span className="truncate font-medium">{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="ghost" type="button" onClick={() => setIsEditOpen(false)}>
              Cancel
            </Button>
            <Button variant="secondary" type="submit" isLoading={isSaving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Supplier"
        message={`Are you sure you want to remove "${supplier.name}" from your supplier directory?`}
        confirmLabel="Delete Supplier"
        variant="danger"
      />
    </div>
  );
};
