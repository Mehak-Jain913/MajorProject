import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/forms/Input';
import { Select } from '../../components/forms/Select';
import { Textarea } from '../../components/forms/Textarea';
import { Button } from '../../components/ui/Button';
import { useProjects } from '../../hooks/useProjects';
import { useLabour } from '../../hooks/useLabour';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { PROJECT_TYPES } from '../../mock/projectData';
import {
  getTodayLocalISO,
  addDaysToISODate,
  calculateDurationDays,
} from '../../utils/dateUtils';
import { Building2, ArrowLeft, Save, Calendar, User, MapPin, DollarSign, Briefcase, Clock } from 'lucide-react';

export const ProjectEditPage = () => {
  const { id, projectId } = useParams();
  const currentId = projectId || id;
  const navigate = useNavigate();

  const { getProjectById, updateProject } = useProjects();
  const { supervisors } = useLabour();
  const { user } = useAuth();
  const { addToast } = useToast();

  const project = getProjectById(currentId);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    client: '',
    location: '',
    type: 'Residential',
    manager: user?.name || '',
    supervisorIds: [],
    startDate: '',
    targetDate: '',
    budget: '',
    progress: '0',
    description: '',
    status: 'Planning',
  });

  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (project) {
      setFormData({
        name: project.name || '',
        code: project.code || project.id || '',
        client: project.client || '',
        location: project.location || '',
        type: project.type || 'Residential',
        manager: project.manager || user?.name || '',
        supervisorIds: Array.isArray(project.supervisorIds) ? project.supervisorIds : [],
        startDate: project.startDate || '',
        targetDate: project.targetDate || '',
        budget: project.budget !== undefined ? String(project.budget) : '',
        progress: project.progress !== undefined ? String(project.progress) : '0',
        description: project.description || '',
        status: project.status || 'Planning',
      });
    }
  }, [project, user?.name]);

  if (!project) {
    return (
      <Card className="p-8 text-center bg-white">
        <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">Project Not Found</h2>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          Cannot edit project "{currentId}" because it does not exist.
        </p>
        <Button variant="primary" onClick={() => navigate('/projects')}>
          Back to Projects List
        </Button>
      </Card>
    );
  }

  const today = getTodayLocalISO();
  const durationDays = calculateDurationDays(formData.startDate, formData.targetDate);
  const startDateChanged = project && formData.startDate !== (project.startDate || '');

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
    } else if (startDateChanged && formData.startDate < today) {
      newErrors.startDate = 'Updated start date cannot be in the past';
    }

    if (!formData.targetDate) {
      newErrors.targetDate = 'Completion Date is required';
    } else if (formData.targetDate !== (project.targetDate || '') && formData.targetDate < today) {
      newErrors.targetDate = 'Updated completion date cannot be in the past';
    } else if (formData.startDate && formData.targetDate <= formData.startDate) {
      newErrors.targetDate = 'Completion date must be later than start date';
    }

    if (formData.budget === '' || formData.budget === null || formData.budget === undefined) {
      newErrors.budget = 'Project Budget is required';
    } else if (Number.isNaN(Number(formData.budget)) || Number(formData.budget) <= 0) {
      newErrors.budget = 'Budget must be a positive amount';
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
          ? current.filter((item) => item !== supId)
          : [...current, supId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const { manager: _ignoredManager, ...payload } = formData;
    setIsSaving(true);
    const res = await updateProject(project.id, {
      ...payload,
      budget: parseFloat(formData.budget),
      progress: Math.min(100, Math.max(0, parseFloat(formData.progress) || 0)),
    });
    setIsSaving(false);

    if (res?.success) {
      addToast({
        title: 'Project Details Updated',
        message: `"${formData.name}" has been updated successfully.`,
        type: 'success',
      });
      navigate(`/projects/${project.id}`);
    } else {
      addToast({
        title: 'Update Failed',
        message: res?.error || 'Could not update project.',
        type: 'danger',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Back Button Link */}
      <button
        onClick={() => navigate(`/projects/${project.id}`)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Cancel & Return to Project Details
      </button>

      <Card
        header={
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-600" />
              <div>
                <h1 className="text-lg font-bold text-slate-900">Edit Project Details</h1>
                <p className="text-xs text-slate-500 font-normal">
                  Update identity, budget, site location, timeline, and operational status.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-slate-900 text-amber-400">
              {project.code}
            </span>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Project Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              error={errors.name}
              required
              leftIcon={Building2}
            />

            <Input
              label="Project Code"
              name="code"
              value={formData.code}
              onChange={handleChange}
              leftIcon={Briefcase}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Client Name"
              name="client"
              value={formData.client}
              onChange={handleChange}
              leftIcon={User}
            />

            <Input
              label="Project Location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              error={errors.location}
              required
              leftIcon={MapPin}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              helperText="Linked to your Project Manager profile"
            />

            <Select
              label="Project Status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              options={[
                { value: 'Planning', label: 'Planning' },
                { value: 'On Track', label: 'On Track' },
                { value: 'At Risk', label: 'At Risk' },
                { value: 'Delayed', label: 'Delayed' },
                { value: 'Completed', label: 'Completed' },
              ]}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Start Date"
              name="startDate"
              type="date"
              min={project.startDate && project.startDate < today ? project.startDate : today}
              value={formData.startDate}
              onChange={handleChange}
              error={errors.startDate}
              required
              leftIcon={Calendar}
            />

            <Input
              label="Target Completion Date"
              name="targetDate"
              type="date"
              min={formData.startDate ? addDaysToISODate(formData.startDate, 1) : today}
              value={formData.targetDate}
              onChange={handleChange}
              error={errors.targetDate}
              required
              leftIcon={Calendar}
            />

            <Input
              label="Budget (in ₹ Lakhs)"
              name="budget"
              type="number"
              min="0.01"
              step="0.1"
              value={formData.budget}
              onChange={handleChange}
              error={errors.budget}
              required
              leftIcon={DollarSign}
            />
          </div>

          {durationDays !== null && durationDays > 0 && (
            <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                Calculated Project Duration:
              </span>
              <span className="font-bold text-slate-900">
                {durationDays} {durationDays === 1 ? 'Day' : 'Days'}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Progress (%)"
              name="progress"
              type="number"
              min="0"
              max="100"
              value={formData.progress}
              onChange={handleChange}
            />
          </div>

          {supervisors.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Assigned Site Supervisors
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto p-3 rounded-xl border border-slate-200 bg-slate-50">
                {supervisors.map((sup) => (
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
            value={formData.description}
            onChange={handleChange}
            rows={4}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => navigate(`/projects/${project.id}`)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" leftIcon={Save} isLoading={isSaving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
