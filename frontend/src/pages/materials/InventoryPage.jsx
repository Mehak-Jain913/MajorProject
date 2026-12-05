import React, { useState } from 'react';
import { InventoryTable } from '../../components/materials/InventoryTable';
import { AddMaterialModal } from '../../components/materials/AddMaterialModal';
import { StockInModal } from '../../components/materials/StockInModal';
import { StockIssueModal } from '../../components/materials/StockIssueModal';
import { Button } from '../../components/ui/Button';
import { useMaterials } from '../../hooks/useMaterials';
import { useProjects } from '../../hooks/useProjects';
import { Plus } from 'lucide-react';

export const InventoryPage = () => {
  const { inventory } = useMaterials();
  const { projects } = useProjects();

  const [isAddMaterialOpen, setIsAddMaterialOpen] = useState(false);
  const [isStockInOpen, setIsStockInOpen] = useState(false);
  const [isStockIssueOpen, setIsStockIssueOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          leftIcon={Plus}
          onClick={() => setIsAddMaterialOpen(true)}
        >
          Add Material SKU
        </Button>
      </div>

      <InventoryTable
        inventory={inventory}
        projects={projects}
        onStockIn={() => setIsStockInOpen(true)}
        onIssueStock={() => setIsStockIssueOpen(true)}
        title="Comprehensive Site Inventory Stock"
        subtitle="Full warehouse and staging yard material availability, daily consumption rates, and stock life projections."
      />

      <AddMaterialModal isOpen={isAddMaterialOpen} onClose={() => setIsAddMaterialOpen(false)} />
      <StockInModal isOpen={isStockInOpen} onClose={() => setIsStockInOpen(false)} />
      <StockIssueModal isOpen={isStockIssueOpen} onClose={() => setIsStockIssueOpen(false)} />
    </div>
  );
};
