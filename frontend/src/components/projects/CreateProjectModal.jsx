import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../forms/Input';
import { Select } from '../forms/Select';
import { Textarea } from '../forms/Textarea';
import { Button } from '../ui/Button';
import { PROJECT_TYPES } from '../../mock/projectData';
import { useToast } from '../../hooks/useToast';
import { useAuth } from '../../hooks/useAuth';
import { useLabour } from '../../hooks/useLabour';
import { Building2, Calendar, DollarSign, User, MapPin, Briefcase } from 'lucide-react';

export const CreateProjectModal = ({ isOpen, onClose, onSubmitProject }) => {
  const { addToast } = useToast();
  const { user } = useAuth();
  const { supervisors } = useLabour();

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    client: '',
    location: '',
    type: 'Residential',
    manager: user?.name || '',
    supervisorIds: [],
    startDate: '',
    expectedCompletion: '',
    budget: '',
    description: '',
    status: 'Planning',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && user?.name && !formData.manager) {
      setFormData((prev) => ({ ...prev, manager: user.name }));
    }
  }, [isOpen, user?.name, formData.manager]);

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Project Name is required';
    }

    if (!formData.location.trim()) {
      newErrors.location = 'Project Location is required';
    }

    if (!formData.startDate) {
      newErrors.startDate = 'Start Date is required';
    }

    if (!formData.expectedCompletion) {
      newErrors.expectedCompletion = 'Expected Completion Date is required';
    } else if (
      formData.startDate &&
      new Date(formData.expectedCompletion) <= new Date(formData.startDate)
    ) {
      newErrors.expectedCompletion = 'Completion date must be after start date';
    }

    if (!formData.budget) {
      newErrors.budget = 'Project Budget is required';
    } else if (isNaN(formData.budget) || parseFloat(formData.budget) <= 0) {
      newErrors.budget = 'Budget must be a valid positive amount';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const toggleSupervisor = (supId) => {
    setFormData((prev) => {
      const current = prev.supervisorIds || [];
      return {
        ...prev,
        supervisorIds: current.includes(supId)
          ? current.filter((id) => id !== supId)
          : [...current, supId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    const res = await onSubmitProject({
      ...formData,
      manager: formData.manager.trim() || user?.name || '',
    });
    setIsSubmitting(false);

    if (res?.success) {
      addToast({
        title: 'Project Created Successfully',
        message: `"${res.project.name}" (${res.project.code}) has been saved.`,
        type: 'success',
      });

      setFormData({
        name: '',
        code: '',
        client: '',
        location: '',
        type: 'Residential',
        manager: user?.name || '',
        supervisorIds: [],
        startDate: '',
        expectedCompletion: '',
        budget: '',
        description: '',
        status: 'Planning',
      });
      setErrors({});
      onClose();
    } else {
      addToast({
        title: 'Project Creation Failed',
        message: res?.error || 'Could not create project.',
        type: 'danger',
      });
    }
  };

  const activeSupervisors = supervisors.filter((s) => s.status === 'Active');

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Construction Project"
      subtitle="Establish project identity, site location, timeline targets, and financial budget allocation."
      maxWidth="max-w-2xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} isLoading={isSubmitting}>
            Create Project
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Project Name"
            name="name"
            placeholder="e.g. Horizon Business Park"
            value={formData.name}
            onChange={handleChange}
            error={errors.name}
            required
            leftIcon={Building2}
          />

          <Input
            label="Project Code"
            name="code"
            placeholder="Auto-generated if empty"
            value={formData.code}
            onChange={handleChange}
            error={errors.code}
            leftIcon={Briefcase}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Client Name"
            name="client"
            placeholder="e.g. Apex Realty Group"
            value={formData.client}
            onChange={handleChange}
            leftIcon={User}
          />

          <Input
            label="Project Location"
            name="location"
            placeholder="e.g. Indore, Madhya Pradesh"
            value={formData.location}
            onChange={handleChange}
            error={errors.location}
            required
            leftIcon={MapPin}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Project Type"
            name="type"
            value={formData.type}
            onChange={handleChange}
            options={PROJECT_TYPES.map((t) => ({ value: t, label: t }))}
            required
          />

          <Input
            label="Project Manager"
            name="manager"
            placeholder={user?.name || 'Project Manager Name'}
            value={formData.manager}
            onChange={handleChange}
            leftIcon={User}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Start Date"
            name="startDate"
            type="date"
            value={formData.startDate}
            onChange={handleChange}
            error={errors.startDate}
            required
            leftIcon={Calendar}
          />

          <Input
            label="Expected Completion"
            name="expectedCompletion"
            type="date"
            value={formData.expectedCompletion}
            onChange={handleChange}
            error={errors.expectedCompletion}
            required
            leftIcon={Calendar}
          />

          <Input
            label="Budget (in ₹ Lakhs)"
            name="budget"
            type="number"
            step="0.1"
            placeholder="e.g. 50.0"
            value={formData.budget}
            onChange={handleChange}
            error={errors.budget}
            required
            leftIcon={DollarSign}
            helperText="Enter budget in ₹ Lakhs"
          />
        </div>

        {activeSupervisors.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Assign Supervisors (Optional)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-28 overflow-y-auto p-2.5 rounded-xl border border-slate-200 bg-slate-50">
              {activeSupervisors.map((sup) => (
                <label
                  key={sup.id}
                  className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={(formData.supervisorIds || []).includes(sup.id)}
                    onChange={() => toggleSupervisor(sup.id)}
                    className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span className="truncate font-medium">
                    {sup.name} ({sup.specialization})
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <Textarea
          label="Project Description"
          name="description"
          placeholder="Brief description of the construction scope, architectural plan, and site specifics..."
          value={formData.description}
          onChange={handleChange}
          rows={3}
        />
      </form>
    </Modal>
  );
};
