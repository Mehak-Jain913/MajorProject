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
import {
  getTodayLocalISO,
  addDaysToISODate,
  calculateDurationDays,
} from '../../utils/dateUtils';
import { Building2, Calendar, DollarSign, User, MapPin, Briefcase, Clock } from 'lucide-react';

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
    if (isOpen && user?.name) {
      setFormData((prev) => ({ ...prev, manager: user.name }));
    }
  }, [isOpen, user?.name]);

  const today = getTodayLocalISO();
  const minEndDate =
    formData.startDate && formData.startDate >= today
      ? addDaysToISODate(formData.startDate, 1)
      : addDaysToISODate(today, 1);
  const durationDays = calculateDurationDays(formData.startDate, formData.expectedCompletion);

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
    } else if (formData.startDate < today) {
      newErrors.startDate = 'Start date cannot be earlier than today';
    }

    if (!formData.expectedCompletion) {
      newErrors.expectedCompletion = 'Expected Completion Date is required';
    } else if (formData.expectedCompletion < today) {
      newErrors.expectedCompletion = 'Completion date cannot be earlier than today';
    } else if (
      formData.startDate &&
      formData.expectedCompletion <= formData.startDate
    ) {
      newErrors.expectedCompletion = 'Completion date must be after start date';
    }

    if (formData.budget === '' || formData.budget === null || formData.budget === undefined) {
      newErrors.budget = 'Project Budget is required';
    } else if (Number.isNaN(Number(formData.budget)) || Number(formData.budget) <= 0) {
      newErrors.budget = 'Budget must be a positive amount (greater than 0)';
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

    const { manager: _ignoredManager, ...submitPayload } = formData;
    setIsSubmitting(true);
    const res = await onSubmitProject(submitPayload);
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
            value={user?.name || formData.manager || ''}
            readOnly
            isDisabled
            leftIcon={User}
            helperText="Automatically filled from your Project Manager profile"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Start Date"
            name="startDate"
            type="date"
            min={today}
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
            min={minEndDate}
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
            min="0.01"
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

        {durationDays !== null && durationDays > 0 && (
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              Calculated Site Duration:
            </span>
            <span className="font-bold text-slate-900">
              {durationDays} {durationDays === 1 ? 'Day' : 'Days'}
            </span>
          </div>
        )}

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
