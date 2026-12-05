import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../forms/Input';
import { Select } from '../forms/Select';
import { Textarea } from '../forms/Textarea';
import { Button } from '../ui/Button';
import { useMaterials } from '../../hooks/useMaterials';
import { useProjects } from '../../hooks/useProjects';
import { useToast } from '../../hooks/useToast';
import { Package } from 'lucide-react';

const MATERIAL_CATEGORIES = [
  'Cement & Concrete',
  'Steel & Reinforcement',
  'Masonry & Bricks',
  'Aggregates & Sand',
  'MEP & Plumbing',
  'Electrical',
  'Wood & Formwork',
  'Paints & Finishing',
  'Other',
];

const UNITS = ['bags', 'MT', 'kg', 'pcs', 'sq.ft.', 'cu.m.', 'liters', 'rolls', 'meters'];

export const AddMaterialModal = ({ isOpen, onClose }) => {
  const { addMaterial } = useMaterials();
  const { projects } = useProjects();
  const { addToast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    category: MATERIAL_CATEGORIES[0],
    unit: 'bags',
    unitPrice: '',
    reorderLevel: '50',
    minimumStock: '20',
    defaultSupplier: '',
    projectId: '',
    initialQuantity: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Material name is required.';
    if (formData.unitPrice !== '' && (Number.isNaN(Number(formData.unitPrice)) || Number(formData.unitPrice) < 0)) {
      newErrors.unitPrice = 'Unit price cannot be negative.';
    }
    if (formData.reorderLevel !== '' && (Number.isNaN(Number(formData.reorderLevel)) || Number(formData.reorderLevel) < 0)) {
      newErrors.reorderLevel = 'Reorder level cannot be negative.';
    }
    if (formData.minimumStock !== '' && (Number.isNaN(Number(formData.minimumStock)) || Number(formData.minimumStock) < 0)) {
      newErrors.minimumStock = 'Minimum stock cannot be negative.';
    }
    if (formData.initialQuantity !== '') {
      const iq = Number(formData.initialQuantity);
      if (Number.isNaN(iq) || iq < 0 || (formData.projectId && iq <= 0)) {
        newErrors.initialQuantity = formData.projectId
          ? 'Initial stock quantity must be greater than 0.'
          : 'Initial stock quantity cannot be negative.';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    const res = await addMaterial({
      ...formData,
      unitPrice: parseFloat(formData.unitPrice) || 0,
      reorderLevel: parseFloat(formData.reorderLevel) || 0,
      minimumStock: parseFloat(formData.minimumStock) || 0,
      initialQuantity: parseFloat(formData.initialQuantity) || 0,
    });
    setIsSubmitting(false);

    if (res.success) {
      addToast({
        title: 'Material Added',
        message: `"${formData.name}" has been added to your material catalog.`,
        type: 'success',
      });
      setFormData({
        name: '',
        code: '',
        category: MATERIAL_CATEGORIES[0],
        unit: 'bags',
        unitPrice: '',
        reorderLevel: '50',
        minimumStock: '20',
        defaultSupplier: '',
        projectId: '',
        initialQuantity: '',
        description: '',
      });
      onClose();
    } else {
      addToast({
        title: 'Failed to Add Material',
        message: res.error || 'Could not create material.',
        type: 'danger',
      });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Material to Catalog"
      subtitle="Register a construction material SKU and optionally initialize site stock."
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} isLoading={isSubmitting}>
            Add Material
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Material Name"
            value={formData.name}
            onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g. OPC 53 Grade Cement"
            leftIcon={Package}
            error={errors.name}
            required
          />
          <Input
            label="Material Code"
            value={formData.code}
            onChange={(e) => setFormData((p) => ({ ...p, code: e.target.value }))}
            placeholder="Auto-generated if empty"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Category"
            value={formData.category}
            onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
            options={MATERIAL_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Select
            label="Unit"
            value={formData.unit}
            onChange={(e) => setFormData((p) => ({ ...p, unit: e.target.value }))}
            options={UNITS.map((u) => ({ value: u, label: u }))}
          />
          <Input
            label="Unit Price (₹)"
            type="number"
            min="0"
            step="0.01"
            value={formData.unitPrice}
            onChange={(e) => setFormData((p) => ({ ...p, unitPrice: e.target.value }))}
            placeholder="e.g. 420"
            error={errors.unitPrice}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Reorder Level"
            type="number"
            min="0"
            value={formData.reorderLevel}
            onChange={(e) => setFormData((p) => ({ ...p, reorderLevel: e.target.value }))}
            error={errors.reorderLevel}
          />
          <Input
            label="Minimum Safety Stock"
            type="number"
            min="0"
            value={formData.minimumStock}
            onChange={(e) => setFormData((p) => ({ ...p, minimumStock: e.target.value }))}
            error={errors.minimumStock}
          />
        </div>

        {projects.length > 0 && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <span className="text-xs font-bold text-slate-700 block">
              Initial Project Stock (Optional)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Project"
                value={formData.projectId}
                onChange={(e) => setFormData((p) => ({ ...p, projectId: e.target.value }))}
                options={[
                  { value: '', label: 'Skip initial stock' },
                  ...projects.map((pr) => ({ value: pr.id, label: pr.name })),
                ]}
              />
              <Input
                label={`Initial Quantity (${formData.unit})`}
                type="number"
                min="0.01"
                step="any"
                value={formData.initialQuantity}
                onChange={(e) => setFormData((p) => ({ ...p, initialQuantity: e.target.value }))}
                error={errors.initialQuantity}
                placeholder="e.g. 100"
              />
            </div>
          </div>
        )}

        <Textarea
          label="Description / Specifications"
          value={formData.description}
          onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
          rows={2}
          placeholder="Grade, standard, or storage instructions..."
        />
      </form>
    </Modal>
  );
};
