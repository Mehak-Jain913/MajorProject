import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/forms/Input';
import { Select } from '../../components/forms/Select';
import { Textarea } from '../../components/forms/Textarea';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { useProjects } from '../../hooks/useProjects';
import { useLabour } from '../../hooks/useLabour';
import { useToast } from '../../hooks/useToast';
import {
  getTodayLocalISO,
  addDaysToISODate,
  calculateDurationDays,
} from '../../utils/dateUtils';
import {
  MapPin,
  Plus,
  Building2,
  UserCog,
  Edit,
  Trash2,
  Calendar,
  Layers,
  Clock,
} from 'lucide-react';

const SITE_TYPES = [
  'Construction Site',
  'Residential Tower',
  'Commercial Complex',
  'Infrastructure / Road',
  'Industrial Facility',
  'Staging & Storage Yard',
];

const SITE_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed'];

export const SitesPage = () => {
  const { sites, projects, addSite, updateSite, deleteSite } = useProjects();
  const { supervisors } = useLabour();
  const { addToast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [deletingSite, setDeletingSite] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    projectId: '',
    location: '',
    siteType: 'Construction Site',
    supervisorId: '',
    status: 'Active',
    areaSqFt: '',
    progress: '0',
    startDate: '',
    targetDate: '',
    description: '',
  });
  const [errors, setErrors] = useState({});

  const openCreateModal = () => {
    setEditingSite(null);
    setFormData({
      name: '',
      code: '',
      projectId: projects[0]?.id || '',
      location: projects[0]?.location || '',
      siteType: 'Construction Site',
      supervisorId: '',
      status: 'Active',
      areaSqFt: '',
      progress: '0',
      startDate: '',
      targetDate: '',
      description: '',
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (site) => {
    setEditingSite(site);
    setFormData({
      name: site.name || '',
      code: site.code || '',
      projectId: site.projectId || '',
      location: site.location || '',
      siteType: site.siteType || 'Construction Site',
      supervisorId: site.supervisorId || '',
      status: site.status || 'Active',
      areaSqFt: site.areaSqFt ? String(site.areaSqFt) : '',
      progress: site.progress !== undefined ? String(site.progress) : '0',
      startDate: site.startDate || '',
      targetDate: site.targetDate || '',
      description: site.description || '',
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const today = getTodayLocalISO();
  const siteDurationDays = calculateDurationDays(formData.startDate, formData.targetDate);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Site name is required.';
    if (!formData.location.trim()) newErrors.location = 'Site location is required.';

    const startChanged = editingSite ? formData.startDate !== (editingSite.startDate || '') : true;
    const targetChanged = editingSite ? formData.targetDate !== (editingSite.targetDate || '') : true;

    if (formData.startDate && startChanged && formData.startDate < today) {
      newErrors.startDate = 'Site start date cannot be earlier than today.';
    }
    if (formData.targetDate) {
      if (targetChanged && formData.targetDate < today) {
        newErrors.targetDate = 'Site target date cannot be in the past.';
      } else if (formData.startDate && formData.targetDate <= formData.startDate) {
        newErrors.targetDate = 'Target date must be later than start date.';
      }
    }
    if (formData.areaSqFt !== '' && (Number.isNaN(Number(formData.areaSqFt)) || Number(formData.areaSqFt) < 0)) {
      newErrors.areaSqFt = 'Area cannot be negative.';
    }
    if (
      formData.progress !== '' &&
      (Number.isNaN(Number(formData.progress)) || Number(formData.progress) < 0 || Number(formData.progress) > 100)
    ) {
      newErrors.progress = 'Progress must be between 0 and 100.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    const payload = {
      ...formData,
      areaSqFt: parseFloat(formData.areaSqFt) || 0,
      progress: Math.min(100, Math.max(0, parseFloat(formData.progress) || 0)),
    };

    const res = editingSite
      ? await updateSite(editingSite.id, payload)
      : await addSite(payload);
    setIsSubmitting(false);

    if (res.success) {
      addToast({
        title: editingSite ? 'Site Updated' : 'Site Created',
        message: `"${formData.name}" has been ${editingSite ? 'updated' : 'added'} to your workspace.`,
        type: 'success',
      });
      setIsModalOpen(false);
    } else {
      addToast({
        title: 'Operation Failed',
        message: res.error || 'Could not save site details.',
        type: 'danger',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingSite) return;
    const res = await deleteSite(deletingSite.id);
    if (res.success) {
      addToast({
        title: 'Site Removed',
        message: `"${deletingSite.name}" has been deleted.`,
        type: 'info',
      });
    } else {
      addToast({
        title: 'Delete Failed',
        message: res.error || 'Could not delete site.',
        type: 'danger',
      });
    }
    setDeletingSite(null);
  };

  const activeSitesCount = sites.filter((s) => s.status === 'Active').length;
  const assignedSitesCount = sites.filter((s) => Boolean(s.supervisorId)).length;

  const getStatusVariant = (status) => {
    switch (status) {
      case 'Active':
        return 'success';
      case 'Planning':
        return 'info';
      case 'On Hold':
        return 'warning';
      default:
        return 'neutral';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
              Construction Site Directory
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-500">
              {sites.length} Sites Managed
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Construction Sites
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create construction sites, link them to projects, assign site supervisors, and track progress.
          </p>
        </div>

        <Button variant="primary" leftIcon={Plus} onClick={openCreateModal} className="shrink-0">
          Add Construction Site
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Total Sites
          </span>
          <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{sites.length}</div>
          <span className="text-xs text-slate-500">Registered construction locations</span>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Active Sites
          </span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-0.5">{activeSitesCount}</div>
          <span className="text-xs text-slate-500">Currently operational</span>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Supervisor Assigned
          </span>
          <div className="text-2xl font-extrabold text-amber-600 mt-0.5">{assignedSitesCount}</div>
          <span className="text-xs text-slate-500">Sites with dedicated supervisor</span>
        </div>
      </div>

      {/* Sites Grid */}
      {sites.length === 0 ? (
        <Card className="py-12 text-center bg-white border-dashed border-slate-300">
          <MapPin className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-base font-bold text-slate-900">No Construction Sites Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
            Create your first construction site to link projects, assign site supervisors, and allocate workers.
          </p>
          <Button variant="secondary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
            Add Your First Site
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sites.map((site) => (
            <div
              key={site.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between overflow-hidden"
            >
              <div className="p-5 space-y-3 border-b border-slate-100">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block">
                      {site.code}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 leading-tight mt-0.5">
                      {site.name}
                    </h3>
                  </div>
                  <Badge variant={getStatusVariant(site.status)} size="sm">
                    {site.status}
                  </Badge>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="font-medium text-slate-800">{site.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      Project:{' '}
                      <strong className="text-slate-800">{site.projectName || 'Unassigned'}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <UserCog className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      Supervisor:{' '}
                      <strong className="text-slate-800">
                        {site.supervisorName || 'Not assigned'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50/50 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    {site.siteType}
                  </span>
                  <span className="font-bold text-slate-900">{site.progress || 0}% Complete</span>
                </div>
                {(site.startDate || site.targetDate) && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>
                      {site.startDate || 'TBD'} → {site.targetDate || 'TBD'}
                      {(() => {
                        const dur = site.durationDays || calculateDurationDays(site.startDate, site.targetDate);
                        return dur > 0 ? ` (${dur} days)` : '';
                      })()}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-white border-t border-slate-100 flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={Edit}
                  onClick={() => openEditModal(site)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={Trash2}
                  onClick={() => setDeletingSite(site)}
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Site Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSite ? 'Edit Construction Site' : 'Add Construction Site'}
        subtitle="Configure site identity, linked project, assigned supervisor, and operational status."
        maxWidth="max-w-2xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit} isLoading={isSubmitting}>
              {editingSite ? 'Save Site Changes' : 'Create Site'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Site Name"
              value={formData.name}
              onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Tower A Foundation Zone"
              error={errors.name}
              required
            />
            <Input
              label="Site Code"
              value={formData.code}
              onChange={(e) => setFormData((p) => ({ ...p, code: e.target.value }))}
              placeholder="Auto-generated if empty"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Location / Address"
              value={formData.location}
              onChange={(e) => setFormData((p) => ({ ...p, location: e.target.value }))}
              placeholder="e.g. Plot 14, Vijay Nagar, Indore"
              error={errors.location}
              required
            />
            <Select
              label="Site Type"
              value={formData.siteType}
              onChange={(e) => setFormData((p) => ({ ...p, siteType: e.target.value }))}
              options={SITE_TYPES.map((t) => ({ value: t, label: t }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Associated Project"
              value={formData.projectId}
              onChange={(e) => setFormData((p) => ({ ...p, projectId: e.target.value }))}
              options={[
                { value: '', label: 'None / Standalone Site' },
                ...projects.map((p) => ({ value: p.id, label: `${p.name} (${p.code})` })),
              ]}
            />
            <Select
              label="Assigned Supervisor"
              value={formData.supervisorId}
              onChange={(e) => setFormData((p) => ({ ...p, supervisorId: e.target.value }))}
              options={[
                { value: '', label: 'Unassigned' },
                ...supervisors
                  .filter((s) => s.status === 'Active' || s.id === formData.supervisorId)
                  .map((s) => ({ value: s.id, label: `${s.name} (${s.specialization})` })),
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Status"
              value={formData.status}
              onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
              options={SITE_STATUSES.map((s) => ({ value: s, label: s }))}
            />
            <Input
              label="Area (sq.ft.)"
              type="number"
              min="0"
              value={formData.areaSqFt}
              onChange={(e) => setFormData((p) => ({ ...p, areaSqFt: e.target.value }))}
              error={errors.areaSqFt}
              placeholder="e.g. 25000"
            />
            <Input
              label="Progress (%)"
              type="number"
              min="0"
              max="100"
              value={formData.progress}
              onChange={(e) => setFormData((p) => ({ ...p, progress: e.target.value }))}
              error={errors.progress}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              min={editingSite?.startDate && editingSite.startDate < today ? editingSite.startDate : today}
              value={formData.startDate}
              onChange={(e) => setFormData((p) => ({ ...p, startDate: e.target.value }))}
              error={errors.startDate}
            />
            <Input
              label="Target Completion"
              type="date"
              min={formData.startDate ? addDaysToISODate(formData.startDate, 1) : addDaysToISODate(today, 1)}
              value={formData.targetDate}
              onChange={(e) => setFormData((p) => ({ ...p, targetDate: e.target.value }))}
              error={errors.targetDate}
            />
          </div>

          {siteDurationDays !== null && siteDurationDays > 0 && (
            <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                Calculated Site Duration:
              </span>
              <span className="font-bold text-slate-900">
                {siteDurationDays} {siteDurationDays === 1 ? 'Day' : 'Days'}
              </span>
            </div>
          )}

          <Textarea
            label="Site Notes / Scope"
            value={formData.description}
            onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
            rows={2}
            placeholder="Key structural scope or site access notes..."
          />
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        isOpen={Boolean(deletingSite)}
        onClose={() => setDeletingSite(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Construction Site"
        message={`Are you sure you want to delete "${deletingSite?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Site"
        variant="danger"
      />
    </div>
  );
};
