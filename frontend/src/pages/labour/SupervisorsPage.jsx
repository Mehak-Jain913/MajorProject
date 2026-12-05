import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/forms/Input';
import { Select } from '../../components/forms/Select';
import { Textarea } from '../../components/forms/Textarea';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { useLabour } from '../../hooks/useLabour';
import { useProjects } from '../../hooks/useProjects';
import { useToast } from '../../hooks/useToast';
import {
  UserCog,
  Plus,
  Mail,
  Phone,
  Edit,
  Trash2,
  Power,
  Building2,
  MapPin,
  ClipboardList,
} from 'lucide-react';

const SPECIALIZATIONS = [
  'Civil & Structural',
  'Finishing & Masonry',
  'MEP & Electrical',
  'Safety & QA/QC',
  'Logistics & Store',
  'General Site Supervision',
];

export const SupervisorsPage = () => {
  const {
    supervisors,
    addSupervisor,
    updateSupervisor,
    toggleSupervisorStatus,
    deleteSupervisor,
  } = useLabour();
  const { projects, sites, refreshProjects } = useProjects();
  const { addToast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupervisor, setEditingSupervisor] = useState(null);
  const [deletingSupervisor, setDeletingSupervisor] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    employeeCode: '',
    email: '',
    phone: '',
    specialization: 'Civil & Structural',
    assignedProjectIds: [],
    assignedSiteIds: [],
    responsibilities: '',
    status: 'Active',
  });
  const [errors, setErrors] = useState({});

  const openCreateModal = () => {
    setEditingSupervisor(null);
    setFormData({
      name: '',
      employeeCode: '',
      email: '',
      phone: '',
      specialization: 'Civil & Structural',
      assignedProjectIds: [],
      assignedSiteIds: [],
      responsibilities: '',
      status: 'Active',
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (sup) => {
    setEditingSupervisor(sup);
    setFormData({
      name: sup.name || '',
      employeeCode: sup.employeeCode || '',
      email: sup.email || '',
      phone: sup.phone || '',
      specialization: sup.specialization || 'Civil & Structural',
      assignedProjectIds: Array.isArray(sup.assignedProjectIds) ? sup.assignedProjectIds : [],
      assignedSiteIds: Array.isArray(sup.assignedSiteIds) ? sup.assignedSiteIds : [],
      responsibilities: sup.responsibilities || '',
      status: sup.status || 'Active',
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const toggleSelection = (field, id) => {
    setFormData((prev) => {
      const current = prev[field] || [];
      const exists = current.includes(id);
      return {
        ...prev,
        [field]: exists ? current.filter((item) => item !== id) : [...current, id],
      };
    });
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Supervisor name is required.';
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    const res = editingSupervisor
      ? await updateSupervisor(editingSupervisor.id, formData)
      : await addSupervisor(formData);
    setIsSubmitting(false);

    if (res.success) {
      await refreshProjects();
      addToast({
        title: editingSupervisor ? 'Supervisor Updated' : 'Supervisor Added',
        message: `${formData.name} saved successfully.`,
        type: 'success',
      });
      setIsModalOpen(false);
    } else {
      addToast({
        title: 'Save Failed',
        message: res.error || 'Could not save supervisor.',
        type: 'danger',
      });
    }
  };

  const handleToggleStatus = async (sup) => {
    const nextStatus = sup.status === 'Active' ? 'Inactive' : 'Active';
    const res = await toggleSupervisorStatus(sup.id, nextStatus);
    if (res.success) {
      addToast({
        title: `Supervisor ${nextStatus}`,
        message: `${sup.name} is now ${nextStatus}.`,
        type: nextStatus === 'Active' ? 'success' : 'warning',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingSupervisor) return;
    const res = await deleteSupervisor(deletingSupervisor.id);
    if (res.success) {
      await refreshProjects();
      addToast({
        title: 'Supervisor Removed',
        message: `${deletingSupervisor.name} has been removed.`,
        type: 'info',
      });
    }
    setDeletingSupervisor(null);
  };

  const activeCount = supervisors.filter((s) => s.status === 'Active').length;
  const inactiveCount = supervisors.filter((s) => s.status === 'Inactive').length;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
              Site Leadership
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-500">
              {supervisors.length} Supervisors
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Site Supervisors
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Add site supervisors, assign them to projects and sites, manage responsibilities, and control active status.
          </p>
        </div>

        <Button variant="primary" leftIcon={Plus} onClick={openCreateModal} className="shrink-0">
          Add Supervisor
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Total Supervisors
          </span>
          <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{supervisors.length}</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Active
          </span>
          <div className="text-2xl font-extrabold text-emerald-600 mt-0.5">{activeCount}</div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Inactive
          </span>
          <div className="text-2xl font-extrabold text-slate-500 mt-0.5">{inactiveCount}</div>
        </div>
      </div>

      {supervisors.length === 0 ? (
        <Card className="py-12 text-center bg-white border-dashed border-slate-300">
          <UserCog className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-base font-bold text-slate-900">No Supervisors Added Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
            Register supervisors to assign them to your construction projects and sites.
          </p>
          <Button variant="secondary" size="sm" leftIcon={Plus} onClick={openCreateModal}>
            Add First Supervisor
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {supervisors.map((sup) => {
            const assignedProjects = projects.filter((p) =>
              (sup.assignedProjectIds || []).includes(p.id)
            );
            const assignedSites = sites.filter((s) =>
              (sup.assignedSiteIds || []).includes(s.id)
            );

            return (
              <div
                key={sup.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between overflow-hidden"
              >
                <div className="p-5 space-y-3 border-b border-slate-100">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 uppercase block">
                        {sup.employeeCode}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">{sup.name}</h3>
                      <span className="text-xs text-amber-700 font-semibold">
                        {sup.specialization}
                      </span>
                    </div>
                    <Badge
                      variant={sup.status === 'Active' ? 'success' : 'neutral'}
                      size="sm"
                    >
                      {sup.status}
                    </Badge>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    {sup.email && (
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate">{sup.email}</span>
                      </div>
                    )}
                    {sup.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{sup.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-slate-50/50 space-y-3 flex-1 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1 mb-1">
                      <Building2 className="w-3 h-3" /> Assigned Projects ({assignedProjects.length})
                    </span>
                    {assignedProjects.length === 0 ? (
                      <span className="text-slate-400 italic">None assigned</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {assignedProjects.map((p) => (
                          <Badge key={p.id} variant="outline" size="sm">
                            {p.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1 mb-1">
                      <MapPin className="w-3 h-3" /> Assigned Sites ({assignedSites.length})
                    </span>
                    {assignedSites.length === 0 ? (
                      <span className="text-slate-400 italic">None assigned</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {assignedSites.map((s) => (
                          <Badge key={s.id} variant="amber" size="sm">
                            {s.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1 mb-1">
                      <ClipboardList className="w-3 h-3" /> Responsibilities
                    </span>
                    <p className="text-slate-700 leading-relaxed">
                      {sup.responsibilities || 'General daily supervision and site coordination.'}
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-white border-t border-slate-100 flex items-center justify-between gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={Power}
                    onClick={() => handleToggleStatus(sup)}
                    className={
                      sup.status === 'Active'
                        ? 'text-amber-700 hover:bg-amber-50'
                        : 'text-emerald-700 hover:bg-emerald-50'
                    }
                  >
                    {sup.status === 'Active' ? 'Deactivate' : 'Activate'}
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={Edit}
                      onClick={() => openEditModal(sup)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      title="Delete supervisor"
                      onClick={() => setDeletingSupervisor(sup)}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Supervisor Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSupervisor ? 'Edit Supervisor' : 'Add Site Supervisor'}
        subtitle="Manage supervisor details, site/project assignments, and responsibilities."
        maxWidth="max-w-2xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit} isLoading={isSubmitting}>
              {editingSupervisor ? 'Save Changes' : 'Add Supervisor'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              value={formData.name}
              onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Vikram Rathore"
              error={errors.name}
              required
            />
            <Input
              label="Supervisor Code"
              value={formData.employeeCode}
              onChange={(e) => setFormData((p) => ({ ...p, employeeCode: e.target.value }))}
              placeholder="Auto-generated if empty"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
              placeholder="supervisor@company.com"
              error={errors.email}
            />
            <Input
              label="Phone"
              value={formData.phone}
              onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+91 98765 00000"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Specialization"
              value={formData.specialization}
              onChange={(e) => setFormData((p) => ({ ...p, specialization: e.target.value }))}
              options={SPECIALIZATIONS.map((s) => ({ value: s, label: s }))}
            />
            <Select
              label="Account Status"
              value={formData.status}
              onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
              options={[
                { value: 'Active', label: 'Active' },
                { value: 'Inactive', label: 'Inactive' },
              ]}
            />
          </div>

          {projects.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Assign to Projects
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                {projects.map((proj) => (
                  <label
                    key={proj.id}
                    className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={(formData.assignedProjectIds || []).includes(proj.id)}
                      onChange={() => toggleSelection('assignedProjectIds', proj.id)}
                      className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span className="truncate font-medium">{proj.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {sites.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Assign to Construction Sites
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                {sites.map((site) => (
                  <label
                    key={site.id}
                    className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={(formData.assignedSiteIds || []).includes(site.id)}
                      onChange={() => toggleSelection('assignedSiteIds', site.id)}
                      className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span className="truncate font-medium">{site.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <Textarea
            label="Assigned Responsibilities"
            value={formData.responsibilities}
            onChange={(e) => setFormData((p) => ({ ...p, responsibilities: e.target.value }))}
            placeholder="e.g. Oversee RCC slab pouring, daily worker attendance, and safety compliance..."
            rows={2}
          />
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deletingSupervisor)}
        onClose={() => setDeletingSupervisor(null)}
        onConfirm={handleDeleteConfirm}
        title="Remove Supervisor"
        message={`Are you sure you want to remove "${deletingSupervisor?.name}"? They will be unassigned from all projects and sites.`}
        confirmLabel="Remove Supervisor"
        variant="danger"
      />
    </div>
  );
};
