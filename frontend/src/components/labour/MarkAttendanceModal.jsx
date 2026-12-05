import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../forms/Input';
import { Select } from '../forms/Select';
import { Button } from '../ui/Button';
import { useLabour } from '../../hooks/useLabour';
import { useProjects } from '../../hooks/useProjects';
import { useToast } from '../../hooks/useToast';
import { ATTENDANCE_STATUSES } from '../../mock/labourData';
import { getTodayLocalISO } from '../../utils/dateUtils';
import { getPayableAttendanceFactor } from '../../utils/labourCost';
import { formatCurrency } from '../../utils/formatters';
import { Calendar, Clock } from 'lucide-react';

export const MarkAttendanceModal = ({ isOpen, onClose }) => {
  const { workers, markAttendance } = useLabour();
  const { projects } = useProjects();
  const { addToast } = useToast();

  const [formData, setFormData] = useState({
    date: getTodayLocalISO(),
    projectId: '',
    workerId: '',
    status: 'Present',
    checkIn: '08:00 AM',
    checkOut: '05:00 PM',
    workingHours: '8.0',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFormData((prev) => ({
      ...prev,
      date: prev.date || getTodayLocalISO(),
      projectId: prev.projectId || projects[0]?.id || '',
      workerId: prev.workerId || workers[0]?.id || '',
    }));
    setErrors({});
  }, [isOpen, projects, workers]);

  const selectedWorker = workers.find((w) => w.id === formData.workerId) || workers[0];
  const selectedProject = projects.find((p) => p.id === formData.projectId) || projects[0];
  const payableFactor = getPayableAttendanceFactor(formData.status);
  const dailyRate = Number(selectedWorker?.dailyRate) || 0;
  const computedDayCost = dailyRate > 0 ? dailyRate * payableFactor : 0;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'status') {
        if (value === 'Present') {
          updated.workingHours = '8.0';
          updated.checkIn = '08:00 AM';
          updated.checkOut = '05:00 PM';
        } else if (value === 'Half Day') {
          updated.workingHours = '4.0';
          updated.checkIn = '08:00 AM';
          updated.checkOut = '01:00 PM';
        } else {
          updated.workingHours = '0';
        }
      }
      return updated;
    });
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.date) errs.date = 'Attendance date is required.';
    if (!formData.workerId) errs.workerId = 'Please select a worker.';
    if (formData.status === 'Present' || formData.status === 'Half Day') {
      const hrs = Number(formData.workingHours);
      if (Number.isNaN(hrs) || hrs <= 0 || hrs > 24) {
        errs.workingHours = 'Working hours must be between 0.5 and 24.';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    const res = await markAttendance({
      ...formData,
      projectName: selectedProject?.name || '',
    });
    setIsSubmitting(false);

    if (res?.success) {
      addToast({
        title: 'Attendance Saved',
        message: `Marked ${formData.status} for ${selectedWorker?.name || 'worker'} on ${formData.date}.`,
        type: 'success',
      });
      onClose();
    } else {
      addToast({
        title: 'Attendance Error',
        message: res?.error || 'Could not save attendance record.',
        type: 'danger',
      });
    }
  };

  const isWorkDay = formData.status === 'Present' || formData.status === 'Half Day';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Mark Daily Site Attendance"
      subtitle="Record worker attendance status (Present, Half Day, Absent, Leave) and compute daily labour cost."
      maxWidth="max-w-lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} isLoading={isSubmitting}>
            Save Attendance
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Attendance Date"
            name="date"
            type="date"
            value={formData.date}
            onChange={handleChange}
            error={errors.date}
            required
            leftIcon={Calendar}
          />

          <Select
            label="Project Site"
            name="projectId"
            value={formData.projectId}
            onChange={handleChange}
            options={[
              { value: '', label: 'Use Worker Assigned Project' },
              ...projects.map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
        </div>

        <Select
          label="Select Worker"
          name="workerId"
          value={formData.workerId}
          onChange={handleChange}
          error={errors.workerId}
          options={workers.map((w) => ({
            value: w.id,
            label: `${w.name} (${w.employeeCode}) — ${w.trade} [₹${w.dailyRate}/day]`,
          }))}
          required
        />

        <Select
          label="Attendance Status"
          name="status"
          value={formData.status}
          onChange={handleChange}
          options={ATTENDANCE_STATUSES.map((s) => ({ value: s, label: s }))}
          required
        />

        {selectedWorker && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-700 font-medium">
              Wage Calculation ({formatCurrency(dailyRate)} &times; {payableFactor} day):
            </span>
            <strong className="text-slate-900 font-bold text-sm">
              {formatCurrency(computedDayCost)}
            </strong>
          </div>
        )}

        {isWorkDay && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Check In Time"
                name="checkIn"
                placeholder="e.g. 08:00 AM"
                value={formData.checkIn}
                onChange={handleChange}
                leftIcon={Clock}
              />

              <Input
                label="Check Out Time"
                name="checkOut"
                placeholder="e.g. 05:00 PM"
                value={formData.checkOut}
                onChange={handleChange}
                leftIcon={Clock}
              />
            </div>

            <Input
              label="Total Working Hours"
              name="workingHours"
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              placeholder="e.g. 8.0"
              value={formData.workingHours}
              onChange={handleChange}
              error={errors.workingHours}
              helperText={
                formData.status === 'Half Day'
                  ? 'Half Day counts as 0.5 payable attendance day.'
                  : 'Hours above 8.0 are logged as overtime.'
              }
            />
          </>
        )}
      </form>
    </Modal>
  );
};
