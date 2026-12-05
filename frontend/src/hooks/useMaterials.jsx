import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../services/api';
import { useAuth } from './useAuth';
import { useNotifications } from './useNotifications';

const MaterialContext = createContext({
  materials: [],
  inventory: [],
  stockMovements: [],
  requests: [],
  consumption: [],
  wastage: [],
  alerts: [],
  intelligence: [],
  costSnapshot: {},
  refreshMaterials: async () => {},
  getInventoryByProjectId: () => [],
  getMaterialById: () => null,
  getTraceabilityForMaterial: () => [],
  addMaterial: async () => ({ success: false }),
  updateMaterial: async () => ({ success: false }),
  deleteMaterial: async () => ({ success: false }),
  recordStockIn: async () => ({ success: false }),
  issueMaterial: async () => ({ success: false }),
  createMaterialRequest: async () => ({ success: false }),
  approveMaterialRequest: async () => ({ success: false }),
  rejectMaterialRequest: async () => ({ success: false }),
  recordConsumption: async () => ({ success: false }),
  recordWastage: async () => ({ success: false }),
});

export const MaterialProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const [materials, setMaterials] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [stockMovements, setStockMovements] = useState([]);
  const [requests, setRequests] = useState([]);
  const [consumption, setConsumption] = useState([]);
  const [wastage, setWastage] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [intelligence, setIntelligence] = useState([]);
  const [costSnapshot, setCostSnapshot] = useState({});

  const resetState = useCallback(() => {
    setMaterials([]);
    setInventory([]);
    setStockMovements([]);
    setRequests([]);
    setConsumption([]);
    setWastage([]);
    setAlerts([]);
    setIntelligence([]);
    setCostSnapshot({});
  }, []);

  const refreshMaterials = useCallback(async () => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    try {
      const res = await apiClient.get('/materials/bootstrap');
      if (res?.success && res.data) {
        const d = res.data;
        setMaterials(Array.isArray(d.materials) ? d.materials : []);
        setInventory(Array.isArray(d.inventory) ? d.inventory : []);
        setStockMovements(Array.isArray(d.stockMovements) ? d.stockMovements : []);
        setRequests(Array.isArray(d.requests) ? d.requests : []);
        setConsumption(Array.isArray(d.consumption) ? d.consumption : []);
        setWastage(Array.isArray(d.wastage) ? d.wastage : []);
        setAlerts(Array.isArray(d.alerts) ? d.alerts : []);
        setIntelligence(Array.isArray(d.intelligence) ? d.intelligence : []);
        setCostSnapshot(d.costSnapshot || {});
      }
    } catch (err) {
      console.warn('Unable to load materials from API:', err.message);
    }
  }, [isAuthenticated, resetState]);

  useEffect(() => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    refreshMaterials();
  }, [isAuthenticated, user?.id, refreshMaterials, resetState]);

  const getInventoryByProjectId = (projectId) => {
    if (!projectId || projectId === 'ALL') return inventory;
    return inventory.filter((inv) => inv.projectId === projectId);
  };

  const getMaterialById = (id) => {
    return materials.find((m) => m.id === id || m.code === id) || null;
  };

  const getTraceabilityForMaterial = (materialId, projectId) => {
    return stockMovements
      .filter((m) => m.materialId === materialId && (!projectId || m.projectId === projectId))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const addMaterial = async (data) => {
    try {
      const res = await apiClient.post('/materials', data);
      if (res?.success && res.data?.material) {
        await refreshMaterials();
        return { success: true, material: res.data.material };
      }
      return { success: false, error: res?.error || 'Failed to add material.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to add material.' };
    }
  };

  const updateMaterial = async (id, updates) => {
    try {
      const res = await apiClient.put(`/materials/${encodeURIComponent(id)}`, updates);
      if (res?.success && res.data?.material) {
        setMaterials((prev) => prev.map((m) => (m.id === id ? res.data.material : m)));
        return { success: true, material: res.data.material };
      }
      return { success: false, error: res?.error || 'Failed to update material.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update material.' };
    }
  };

  const deleteMaterial = async (id) => {
    try {
      const res = await apiClient.delete(`/materials/${encodeURIComponent(id)}`);
      if (res?.success) {
        setMaterials((prev) => prev.filter((m) => m.id !== id));
        setInventory((prev) => prev.filter((i) => i.materialId !== id));
        return { success: true };
      }
      return { success: false, error: res?.error || 'Failed to delete material.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to delete material.' };
    }
  };

  const recordStockIn = async (data) => {
    try {
      const res = await apiClient.post('/materials/stock-in', data);
      if (res?.success && res.data) {
        const { movement, inventory: inv } = res.data;
        if (movement) setStockMovements((prev) => [movement, ...prev]);
        if (inv) {
          setInventory((prev) => {
            const idx = prev.findIndex((i) => i.id === inv.id);
            if (idx >= 0) return prev.map((i, idx2) => (idx2 === idx ? inv : i));
            return [inv, ...prev];
          });
        }
        return { success: true, movement, inventory: inv };
      }
      return { success: false, error: res?.error || 'Failed to record stock in.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to record stock in.' };
    }
  };

  const issueMaterial = async (data) => {
    try {
      const res = await apiClient.post('/materials/issue', data);
      if (res?.success && res.data) {
        const { inventory: inv, movement, consumption: cons } = res.data;
        if (inv) {
          setInventory((prev) => prev.map((i) => (i.id === inv.id ? inv : i)));
        }
        if (movement) setStockMovements((prev) => [movement, ...prev]);
        if (cons) setConsumption((prev) => [cons, ...prev]);
        refreshNotifications();
        return { success: true };
      }
      return { success: false, error: res?.error || 'Failed to issue material.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to issue material.' };
    }
  };

  const createMaterialRequest = async (data) => {
    try {
      const res = await apiClient.post('/materials/requests', data);
      if (res?.success && res.data?.request) {
        setRequests((prev) => [res.data.request, ...prev]);
        refreshNotifications();
        return { success: true, request: res.data.request };
      }
      return { success: false, error: res?.error || 'Failed to create material request.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to create material request.' };
    }
  };

  const approveMaterialRequest = async (requestId) => {
    try {
      const res = await apiClient.patch(
        `/materials/requests/${encodeURIComponent(requestId)}/status`,
        { status: 'Approved' }
      );
      if (res?.success && res.data?.request) {
        setRequests((prev) => prev.map((r) => (r.id === requestId ? res.data.request : r)));
        refreshNotifications();
      }
    } catch (err) {
      console.error('Approve material request failed:', err.message);
    }
  };

  const rejectMaterialRequest = async (requestId) => {
    try {
      const res = await apiClient.patch(
        `/materials/requests/${encodeURIComponent(requestId)}/status`,
        { status: 'Rejected' }
      );
      if (res?.success && res.data?.request) {
        setRequests((prev) => prev.map((r) => (r.id === requestId ? res.data.request : r)));
        refreshNotifications();
      }
    } catch (err) {
      console.error('Reject material request failed:', err.message);
    }
  };

  const recordConsumption = async (data) => {
    try {
      const res = await apiClient.post('/materials/consumption', data);
      if (res?.success && res.data?.consumption) {
        setConsumption((prev) => [res.data.consumption, ...prev]);
        return { success: true, consumption: res.data.consumption };
      }
      return { success: false, error: res?.error || 'Failed to record consumption.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to record consumption.' };
    }
  };

  const recordWastage = async (data) => {
    try {
      const res = await apiClient.post('/materials/wastage', data);
      if (res?.success && res.data) {
        const { wastage: wst, inventory: inv, movement } = res.data;
        if (wst) setWastage((prev) => [wst, ...prev]);
        if (inv) setInventory((prev) => prev.map((i) => (i.id === inv.id ? inv : i)));
        if (movement) setStockMovements((prev) => [movement, ...prev]);
        return { success: true };
      }
      return { success: false, error: res?.error || 'Failed to record wastage.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to record wastage.' };
    }
  };

  return (
    <MaterialContext.Provider
      value={{
        materials,
        inventory,
        stockMovements,
        requests,
        consumption,
        wastage,
        alerts,
        intelligence,
        costSnapshot,
        refreshMaterials,
        getInventoryByProjectId,
        getMaterialById,
        getTraceabilityForMaterial,
        addMaterial,
        updateMaterial,
        deleteMaterial,
        recordStockIn,
        issueMaterial,
        createMaterialRequest,
        approveMaterialRequest,
        rejectMaterialRequest,
        recordConsumption,
        recordWastage,
      }}
    >
      {children}
    </MaterialContext.Provider>
  );
};

export const useMaterials = () => useContext(MaterialContext);
