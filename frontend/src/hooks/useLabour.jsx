import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiClient } from '../services/api';
import { useAuth } from './useAuth';
import { useNotifications } from './useNotifications';
import { useProjects } from './useProjects';
import { computeLabourCosts } from '../utils/labourCost';

const LabourContext = createContext({
  workers: [],
  supervisors: [],
  contractors: [],
  attendance: [],
  allocations: [],
  productivity: [],
  costs: {},
  alerts: [],
  intelligence: [],
  refreshLabour: async () => {},
  getWorkerById: () => null,
  addContractor: async () => ({ success: false }),
  addWorker: async () => ({ success: false }),
  updateWorker: async () => ({ success: false }),
  deleteWorker: async () => ({ success: false }),
  addSupervisor: async () => ({ success: false }),
  updateSupervisor: async () => ({ success: false }),
  toggleSupervisorStatus: async () => ({ success: false }),
  deleteSupervisor: async () => ({ success: false }),
  markAttendance: async () => ({ success: false }),
  createAllocation: async () => ({ success: false }),
  updateAllocation: async () => ({ success: false }),
});

export const LabourProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { projects } = useProjects();
  const [workers, setWorkers] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [contractors, setContractors] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [productivity, setProductivity] = useState([]);
  const [serverCosts, setServerCosts] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [intelligence, setIntelligence] = useState([]);

  const resetState = useCallback(() => {
    setWorkers([]);
    setSupervisors([]);
    setContractors([]);
    setAttendance([]);
    setAllocations([]);
    setProductivity([]);
    setServerCosts({});
    setAlerts([]);
    setIntelligence([]);
  }, []);

  const refreshLabour = useCallback(async () => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    try {
      const [labourRes, supRes] = await Promise.all([
        apiClient.get('/labour/bootstrap'),
        apiClient.get('/supervisors'),
      ]);

      if (labourRes?.success && labourRes.data) {
        const d = labourRes.data;
        setWorkers(Array.isArray(d.workers) ? d.workers : []);
        setContractors(Array.isArray(d.contractors) ? d.contractors : []);
        setAttendance(Array.isArray(d.attendance) ? d.attendance : []);
        setAllocations(Array.isArray(d.allocations) ? d.allocations : []);
        setProductivity(Array.isArray(d.productivity) ? d.productivity : []);
        setServerCosts(d.costs || {});
        setAlerts(Array.isArray(d.alerts) ? d.alerts : []);
        setIntelligence(Array.isArray(d.intelligence) ? d.intelligence : []);
      }

      if (supRes?.success && Array.isArray(supRes.data)) {
        setSupervisors(supRes.data);
      }
    } catch (err) {
      console.warn('Unable to load labour data from API:', err.message);
    }
  }, [isAuthenticated, resetState]);

  useEffect(() => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    refreshLabour();
  }, [isAuthenticated, user?.id, refreshLabour, resetState]);

  const getWorkerById = (id) => {
    return workers.find((w) => w.id === id || w.employeeCode === id) || null;
  };

  const addContractor = async (data) => {
    try {
      const res = await apiClient.post('/labour/contractors', data);
      if (res?.success && res.data?.contractor) {
        setContractors((prev) => [res.data.contractor, ...prev]);
        return { success: true, contractor: res.data.contractor };
      }
      return { success: false, error: res?.error || 'Failed to add contractor.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to add contractor.' };
    }
  };

  const addWorker = async (data) => {
    try {
      const res = await apiClient.post('/labour/workers', data);
      if (res?.success && res.data?.worker) {
        setWorkers((prev) => [res.data.worker, ...prev]);
        refreshNotifications();
        return { success: true, worker: res.data.worker };
      }
      return { success: false, error: res?.error || 'Failed to add worker.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to add worker.' };
    }
  };

  const updateWorker = async (id, updates) => {
    try {
      const res = await apiClient.put(`/labour/workers/${encodeURIComponent(id)}`, updates);
      if (res?.success && res.data?.worker) {
        setWorkers((prev) => prev.map((w) => (w.id === id ? res.data.worker : w)));
        return { success: true, worker: res.data.worker };
      }
      return { success: false, error: res?.error || 'Failed to update worker.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update worker.' };
    }
  };

  const deleteWorker = async (id) => {
    try {
      const res = await apiClient.delete(`/labour/workers/${encodeURIComponent(id)}`);
      if (res?.success) {
        setWorkers((prev) => prev.filter((w) => w.id !== id));
        setAttendance((prev) => prev.filter((a) => a.workerId !== id));
        return { success: true };
      }
      return { success: false, error: res?.error || 'Failed to delete worker.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to delete worker.' };
    }
  };

  const addSupervisor = async (data) => {
    try {
      const res = await apiClient.post('/supervisors', data);
      if (res?.success && res.data) {
        setSupervisors((prev) => [res.data, ...prev]);
        refreshNotifications();
        return { success: true, supervisor: res.data };
      }
      return { success: false, error: res?.error || 'Failed to add supervisor.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to add supervisor.' };
    }
  };

  const updateSupervisor = async (id, updates) => {
    try {
      const res = await apiClient.put(`/supervisors/${encodeURIComponent(id)}`, updates);
      if (res?.success && res.data) {
        setSupervisors((prev) => prev.map((s) => (s.id === id ? res.data : s)));
        return { success: true, supervisor: res.data };
      }
      return { success: false, error: res?.error || 'Failed to update supervisor.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update supervisor.' };
    }
  };

  const toggleSupervisorStatus = async (id, status) => {
    try {
      const res = await apiClient.patch(`/supervisors/${encodeURIComponent(id)}/status`, {
        status,
      });
      if (res?.success && res.data) {
        setSupervisors((prev) => prev.map((s) => (s.id === id ? res.data : s)));
        refreshNotifications();
        return { success: true, supervisor: res.data };
      }
      return { success: false, error: res?.error || 'Failed to update supervisor status.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update supervisor status.' };
    }
  };

  const deleteSupervisor = async (id) => {
    try {
      const res = await apiClient.delete(`/supervisors/${encodeURIComponent(id)}`);
      if (res?.success) {
        setSupervisors((prev) => prev.filter((s) => s.id !== id));
        return { success: true };
      }
      return { success: false, error: res?.error || 'Failed to delete supervisor.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to delete supervisor.' };
    }
  };

  const costs = useMemo(() => {
    const computed = computeLabourCosts({ workers, attendance, projects });
    return {
      ...serverCosts,
      ...computed,
    };
  }, [workers, attendance, projects, serverCosts]);

  const markAttendance = async (data) => {
    try {
      const res = await apiClient.post('/labour/attendance', data);
      if (res?.success && res.data?.entry) {
        const entry = res.data.entry;
        setAttendance((prev) => {
          const idx = prev.findIndex(
            (a) => a.workerId === entry.workerId && a.date === entry.date
          );
          if (idx >= 0) return prev.map((a, i) => (i === idx ? entry : a));
          return [entry, ...prev];
        });
        if (res.data.costs) {
          setServerCosts(res.data.costs);
        }
        return { success: true, entry };
      }
      return { success: false, error: res?.error || 'Failed to mark attendance.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to mark attendance.' };
    }
  };

  const createAllocation = async (data) => {
    try {
      const res = await apiClient.post('/labour/allocations', data);
      if (res?.success && res.data?.allocation) {
        setAllocations((prev) => [res.data.allocation, ...prev]);
        return { success: true, allocation: res.data.allocation };
      }
      return { success: false, error: res?.error || 'Failed to create allocation.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to create allocation.' };
    }
  };

  const updateAllocation = async (allocationId, updates) => {
    try {
      const res = await apiClient.put(
        `/labour/allocations/${encodeURIComponent(allocationId)}`,
        updates
      );
      if (res?.success && res.data?.allocation) {
        setAllocations((prev) =>
          prev.map((a) => (a.id === allocationId ? res.data.allocation : a))
        );
        return { success: true, allocation: res.data.allocation };
      }
      return { success: false, error: res?.error || 'Failed to update allocation.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update allocation.' };
    }
  };

  return (
    <LabourContext.Provider
      value={{
        workers,
        supervisors,
        contractors,
        attendance,
        allocations,
        productivity,
        costs,
        alerts,
        intelligence,
        refreshLabour,
        getWorkerById,
        addContractor,
        addWorker,
        updateWorker,
        deleteWorker,
        addSupervisor,
        updateSupervisor,
        toggleSupervisorStatus,
        deleteSupervisor,
        markAttendance,
        createAllocation,
        updateAllocation,
      }}
    >
      {children}
    </LabourContext.Provider>
  );
};

export const useLabour = () => useContext(LabourContext);
