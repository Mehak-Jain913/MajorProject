import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  INITIAL_WORKERS,
  INITIAL_CONTRACTORS,
  INITIAL_ATTENDANCE,
  INITIAL_ALLOCATIONS,
  INITIAL_PRODUCTIVITY,
  INITIAL_LABOUR_COSTS,
  INITIAL_LABOUR_ALERTS,
  INITIAL_LABOUR_INTELLIGENCE,
} from '../mock/labourData';
import { apiClient, createSyncQueue } from '../services/api';
import { useAuth } from './useAuth';

const LabourContext = createContext({
  workers: [],
  contractors: [],
  attendance: [],
  allocations: [],
  productivity: [],
  costs: {},
  alerts: [],
  intelligence: [],
  getWorkerById: () => null,
  addWorker: () => ({ success: false }),
  markAttendance: () => ({ success: false }),
  createAllocation: () => ({ success: false }),
  updateAllocation: () => {},
});

export const LabourProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [workers, setWorkers] = useState(INITIAL_WORKERS);
  const [contractors, setContractors] = useState(INITIAL_CONTRACTORS);
  const [attendance, setAttendance] = useState(INITIAL_ATTENDANCE);
  const [allocations, setAllocations] = useState(INITIAL_ALLOCATIONS);
  const [productivity, setProductivity] = useState(INITIAL_PRODUCTIVITY);
  const [costs, setCosts] = useState(INITIAL_LABOUR_COSTS);
  const [alerts, setAlerts] = useState(INITIAL_LABOUR_ALERTS);
  const [intelligence, setIntelligence] = useState(INITIAL_LABOUR_INTELLIGENCE);
  const enqueueSyncRef = useRef(createSyncQueue());

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    apiClient
      .get('/labour/bootstrap')
      .then((res) => {
        if (cancelled || !res?.success || !res.data) return;
        const d = res.data;
        if (Array.isArray(d.workers)) setWorkers(d.workers);
        if (Array.isArray(d.contractors)) setContractors(d.contractors);
        if (Array.isArray(d.attendance)) setAttendance(d.attendance);
        if (Array.isArray(d.allocations)) setAllocations(d.allocations);
        if (Array.isArray(d.productivity)) setProductivity(d.productivity);
        if (d.costs && Object.keys(d.costs).length > 0) setCosts(d.costs);
        if (Array.isArray(d.alerts) && d.alerts.length > 0) setAlerts(d.alerts);
        if (Array.isArray(d.intelligence) && d.intelligence.length > 0) setIntelligence(d.intelligence);
      })
      .catch((err) => {
        console.warn('Unable to load labour data from API, using local state:', err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const getWorkerById = (id) => {
    return workers.find((w) => w.id === id || w.employeeCode === id) || workers[0] || null;
  };

  // 1. ADD WORKER
  const addWorker = (data) => {
    const nextCode = `WRK-${1000 + workers.length + 1}`;
    const contractorObj = contractors.find((c) => c.id === data.contractorId) || contractors[0];

    const newWorker = {
      id: nextCode,
      employeeCode: data.employeeCode || nextCode,
      name: data.name,
      phone: data.phone || '+91 98765-00000',
      trade: data.trade || 'Mason',
      skillLevel: data.skillLevel || 'Skilled',
      contractorId: data.contractorId || contractorObj.id,
      contractorName: contractorObj.name,
      projectId: data.projectId || 'PRJ-001',
      projectName: data.projectName || 'Sunrise Heights',
      status: data.status || 'Active',
      joiningDate: data.joiningDate || new Date().toISOString().split('T')[0],
      dailyRate: parseFloat(data.dailyRate) || 850,
      overtimeRate: parseFloat(data.overtimeRate) || 140,
      emergencyContact: data.emergencyContact || '+91 98765-99999',
    };

    setWorkers((prev) => [newWorker, ...prev]);
    enqueueSyncRef.current(() => apiClient.post('/labour/workers', newWorker));

    return { success: true, worker: newWorker };
  };

  // 2. MARK ATTENDANCE
  const markAttendance = (data) => {
    const workerObj = workers.find((w) => w.id === data.workerId) || workers[0];

    const existingIdx = attendance.findIndex(
      (a) => a.workerId === data.workerId && a.date === data.date
    );

    const checkIn = data.checkIn || '08:00 AM';
    const checkOut = data.checkOut || '05:00 PM';
    const workingHours = data.status === 'Present' ? parseFloat(data.workingHours || 8.0) : 0;
    const overtime = data.status === 'Present' ? Math.max(0, workingHours - 8.0) : 0;

    const newEntry = {
      id: existingIdx >= 0 ? attendance[existingIdx].id : `ATT-${Date.now()}`,
      date: data.date || new Date().toISOString().split('T')[0],
      workerId: data.workerId,
      workerName: workerObj.name,
      trade: workerObj.trade,
      projectId: data.projectId || workerObj.projectId,
      projectName: data.projectName || workerObj.projectName,
      blockName: data.blockName || 'Block A',
      levelName: data.levelName || 'Level 1',
      status: data.status || 'Present',
      checkIn: data.status === 'Present' ? checkIn : '—',
      checkOut: data.status === 'Present' ? checkOut : '—',
      workingHours: Math.round(workingHours * 10) / 10,
      overtime: Math.round(overtime * 10) / 10,
    };

    if (existingIdx >= 0) {
      setAttendance((prev) =>
        prev.map((a, idx) => (idx === existingIdx ? newEntry : a))
      );
    } else {
      setAttendance((prev) => [newEntry, ...prev]);
    }

    enqueueSyncRef.current(() => apiClient.post('/labour/attendance', newEntry));

    return { success: true, entry: newEntry };
  };

  // 3. CREATE WORKFORCE ALLOCATION (With Overlap Validation)
  const createAllocation = (data) => {
    const hasConflict = allocations.some(
      (a) =>
        a.projectId === data.projectId &&
        a.blockId === data.blockId &&
        a.levelId === data.levelId &&
        a.shift === data.shift &&
        a.trade === data.trade
    );

    if (hasConflict) {
      return {
        success: false,
        error: `Overlap conflict: ${data.trade} team already assigned to this Zone & Shift.`,
      };
    }

    const reqWorkers = parseInt(data.requiredWorkers, 10) || 1;
    const allocWorkers = parseInt(data.allocatedWorkers, 10) || reqWorkers;

    const newAllocation = {
      id: `ALC-${Date.now()}`,
      projectId: data.projectId || 'PRJ-001',
      projectName: data.projectName || 'Sunrise Heights',
      blockId: data.blockId || 'BLK-101',
      blockName: data.blockName || 'Block A',
      levelId: data.levelId || 'LVL-101',
      levelName: data.levelName || 'Level 1',
      taskId: data.taskId || '',
      taskName: data.taskName || 'Site Activity',
      trade: data.trade,
      requiredWorkers: reqWorkers,
      allocatedWorkers: allocWorkers,
      assignedWorkerIds: data.assignedWorkerIds || [],
      supervisor: data.supervisor || 'David Miller',
      shift: data.shift || 'Morning',
      date: data.date || new Date().toISOString().split('T')[0],
      status: allocWorkers < reqWorkers ? 'Shortage' : 'Assigned',
    };

    setAllocations((prev) => [newAllocation, ...prev]);
    enqueueSyncRef.current(() => apiClient.post('/labour/allocations', newAllocation));

    return { success: true, allocation: newAllocation };
  };

  const updateAllocation = (allocationId, updates) => {
    setAllocations((prev) =>
      prev.map((a) => (a.id === allocationId ? { ...a, ...updates } : a))
    );
    enqueueSyncRef.current(() =>
      apiClient.put(`/labour/allocations/${encodeURIComponent(allocationId)}`, updates)
    );
  };

  return (
    <LabourContext.Provider
      value={{
        workers,
        contractors,
        attendance,
        allocations,
        productivity,
        costs,
        alerts,
        intelligence,
        getWorkerById,
        addWorker,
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
