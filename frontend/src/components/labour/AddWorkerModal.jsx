import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../forms/Input';
import { Select } from '../forms/Select';
import { Button } from '../ui/Button';
import { useLabour } from '../../hooks/useLabour';
import { useProjects } from '../../hooks/useProjects';
import { useToast } from '../../hooks/useToast';
import { WORKER_TRADES, SKILL_LEVELS } from '../../mock/labourData';
import { User, Calendar, Phone, DollarSign, Briefcase } from 'lucide-react';

export const AddWorkerModal = ({ isOpen, onClose, editingWorker = null }) => {
  const { contractors, addWorker, updateWorker } = useLabour();
  const { projects, sites } = useProjects();
  const { addToast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    employeeCode: '',
    phone: '',
    trade: 'Mason',
    skillLevel: 'Skilled',
    contractorId: '',
    contractorName: 'Direct Hire',
    projectId: '',
    siteId: '',
    joiningDate: new Date().toISOString().split('T')[0],
    dailyRate: '',
    overtimeRate: '',
    status: 'Active',
    emergencyContact: '',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingWorker) {
      setFormData({
        name: editingWorker.name || '',
        employeeCode: editingWorker.employeeCode || '',
        phone: editingWorker.phone || '',
        trade: editingWorker.trade || 'Mason',
        skillLevel: editingWorker.skillLevel || 'Skilled',
        contractorId: editingWorker.contractorId || '',
        contractorName: editingWorker.contractorName || 'Direct Hire',
        projectId: editingWorker.projectId || '',
        siteId: editingWorker.siteId || '',
        joiningDate: editingWorker.joiningDate || new Date().toISOString().split('T')[0],
        dailyRate: editingWorker.dailyRate ? String(editingWorker.dailyRate) : '',
        overtimeRate: editingWorker.overtimeRate ? String(editingWorker.overtimeRate) : '',
        status: editingWorker.status || 'Active',
        emergencyContact: editingWorker.emergencyContact || '',
      });
    } else {
      setFormData({
        name: '',
        employeeCode: '',
        phone: '',
        trade: 'Mason',
        skillLevel: 'Skilled',
        contractorId: contractors[0]?.id || '',
        contractorName: contractors[0]?.name || 'Direct Hire',
        projectId: projects[0]?.id || '',
        siteId: sites[0]?.id || '',
        joiningDate: new Date().toISOString().split('T')[0],
        dailyRate: '',
        overtimeRate: '',
        status: 'Active',
        emergencyContact: '',
      });
    }
    setErrors({});
  }, [isOpen, editingWorker, contractors, projects, sites]);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Worker Name is required';
    if (!formData.trade) newErrors.trade = 'Trade category is required';
    if (formData.dailyRate === '' || Number.isNaN(Number(formData.dailyRate)) || Number(formData.dailyRate) <= 0) {
      newErrors.dailyRate = 'Daily wage must be greater than 0';
    }
    if (formData.overtimeRate !== '' && (Number.isNaN(Number(formData.overtimeRate)) || Number(formData.overtimeRate) < 0)) {
      newErrors.overtimeRate = 'Overtime rate cannot be negative';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const selectedProjectObj = projects.find((p) => p.id === formData.projectId);
    const selectedSiteObj = sites.find((s) => s.id === formData.siteId);
    const selectedContractorObj = contractors.find((c) => c.id === formData.contractorId);

    const payload = {
      ...formData,
      projectName: selectedProjectObj?.name || '',
      siteName: selectedSiteObj?.name || '',
      contractorName: selectedContractorObj?.name || formData.contractorName || 'Direct Hire',
      dailyRate: parseFloat(formData.dailyRate),
      overtimeRate:
        parseFloat(formData.overtimeRate) || Math.round(parseFloat(formData.dailyRate) / 6),
    };

    setIsSubmitting(true);
    const res = editingWorker
      ? await updateWorker(editingWorker.id, payload)
      : await addWorker(payload);
    setIsSubmitting(false);

    if (res.success) {
      addToast({
        title: editingWorker ? 'Worker Updated' : 'Worker Registered',
        message: `${formData.name} (${res.worker.employeeCode}) saved to workforce directory.`,
        type: 'success',
      });
      onClose();
    } else {
      addToast({
        title: 'Save Failed',
        message: res.error || 'Unable to save worker.',
        type: 'danger',
      });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingWorker ? 'Edit Worker Profile' : 'Register New Site Worker'}
      subtitle="Manage site worker profile, site assignment, trade category, and wage rates."
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} isLoading={isSubmitting}>
            {editingWorker ? 'Save Changes' : 'Register Worker'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Worker Full Name"
            name="name"
            placeholder="e.g. Ramesh Kumar"
            value={formData.name}
            onChange={handleChange}
            error={errors.name}
            required
            leftIcon={User}
          />

          <Input
            label="Employee / Worker Code"
            name="employeeCode"
            placeholder="Auto-generated if empty"
            value={formData.employeeCode}
            onChange={handleChange}
            leftIcon={Briefcase}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Trade Category"
            name="trade"
            value={formData.trade}
            onChange={handleChange}
            options={WORKER_TRADES.map((t) => ({ value: t, label: t }))}
            error={errors.trade}
            required
          />

          <Select
            label="Skill Level"
            name="skillLevel"
            value={formData.skillLevel}
            onChange={handleChange}
            options={SKILL_LEVELS.map((s) => ({ value: s, label: s }))}
            required
          />

          <Select
            label="Contractor / Hiring"
            name="contractorId"
            value={formData.contractorId}
            onChange={handleChange}
            options={[
              { value: '', label: 'Direct Hire' },
              ...contractors.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Assigned Project"
            name="projectId"
            value={formData.projectId}
            onChange={handleChange}
            options={[
              { value: '', label: 'Unassigned' },
              ...projects.map((p) => ({ value: p.id, label: p.name })),
            ]}
          />

          <Select
            label="Assigned Construction Site"
            name="siteId"
            value={formData.siteId}
            onChange={handleChange}
            options={[
              { value: '', label: 'Unassigned' },
              ...sites.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Daily Wage Rate (₹/day)"
            name="dailyRate"
            type="number"
            min="1"
            step="any"
            placeholder="e.g. 900"
            value={formData.dailyRate}
            onChange={handleChange}
            error={errors.dailyRate}
            required
            leftIcon={DollarSign}
          />

          <Input
            label="Overtime Rate (₹/hr)"
            name="overtimeRate"
            type="number"
            min="0"
            step="any"
            placeholder="e.g. 150"
            value={formData.overtimeRate}
            onChange={handleChange}
            error={errors.overtimeRate}
            leftIcon={DollarSign}
          />

          <Input
            label="Joining Date"
            name="joiningDate"
            type="date"
            value={formData.joiningDate}
            onChange={handleChange}
            leftIcon={Calendar}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Contact Phone"
            name="phone"
            placeholder="e.g. +91 98765-43210"
            value={formData.phone}
            onChange={handleChange}
            leftIcon={Phone}
          />

          <Input
            label="Emergency Contact"
            name="emergencyContact"
            placeholder="e.g. +91 98765-99999"
            value={formData.emergencyContact}
            onChange={handleChange}
            leftIcon={Phone}
          />

          <Select
            label="Status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            options={[
              { value: 'Active', label: 'Active On Site' },
              { value: 'Inactive', label: 'Inactive / Discharged' },
            ]}
          />
        </div>
      </form>
    </Modal>
  );
};
