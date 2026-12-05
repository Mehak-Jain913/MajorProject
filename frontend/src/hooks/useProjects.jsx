import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../services/api';
import { useAuth } from './useAuth';
import { useNotifications } from './useNotifications';

const ProjectContext = createContext({
  projects: [],
  sites: [],
  blocks: [],
  levels: [],
  phases: [],
  milestones: [],
  tasks: [],
  activities: [],
  selectedProjectId: '',
  isLoading: false,
  setSelectedProjectId: () => {},
  refreshProjects: async () => {},
  getProjectById: () => null,
  getBlocksByProjectId: () => [],
  getLevelsByBlockId: () => [],
  getPhasesByProjectId: () => [],
  getMilestonesByProjectId: () => [],
  getTasksByProjectId: () => [],
  getActivitiesByProjectId: () => [],
  addProject: async () => ({ success: false }),
  updateProject: async () => ({ success: false }),
  deleteProject: async () => ({ success: false }),
  assignSupervisorsToProject: async () => ({ success: false }),
  addSite: async () => ({ success: false }),
  updateSite: async () => ({ success: false }),
  deleteSite: async () => ({ success: false }),
  addTask: async () => ({ success: false }),
  updateTask: async () => ({ success: false }),
});

export const ProjectProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const [projects, setProjects] = useState([]);
  const [sites, setSites] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [levels, setLevels] = useState([]);
  const [phases, setPhases] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const resetState = useCallback(() => {
    setProjects([]);
    setSites([]);
    setBlocks([]);
    setLevels([]);
    setPhases([]);
    setMilestones([]);
    setTasks([]);
    setActivities([]);
    setSelectedProjectId('');
  }, []);

  const refreshProjects = useCallback(async () => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    setIsLoading(true);
    try {
      const [projRes, sitesRes] = await Promise.all([
        apiClient.get('/projects/bootstrap'),
        apiClient.get('/sites'),
      ]);

      if (projRes?.success && projRes.data) {
        const {
          projects: p = [],
          blocks: b = [],
          levels: l = [],
          phases: ph = [],
          milestones: m = [],
          tasks: t = [],
          activities: a = [],
        } = projRes.data;
        setProjects(p);
        setBlocks(b);
        setLevels(l);
        setPhases(ph);
        setMilestones(m);
        setTasks(t);
        setActivities(a);
        setSelectedProjectId((prev) => {
          if (prev && p.some((prj) => prj.id === prev)) return prev;
          return p[0]?.id || '';
        });
      }

      if (sitesRes?.success && Array.isArray(sitesRes.data)) {
        setSites(sitesRes.data);
      }
    } catch (err) {
      console.warn('Unable to load projects/sites from API:', err.message);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, resetState]);

  useEffect(() => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    refreshProjects();
  }, [isAuthenticated, user?.id, refreshProjects, resetState]);

  const getProjectById = (id) => {
    if (!id) return projects[0] || null;
    return projects.find((p) => p.id === id || p.code === id) || null;
  };

  const getBlocksByProjectId = (projectId) => blocks.filter((b) => b.projectId === projectId);

  const getLevelsByBlockId = (blockId) =>
    levels.filter((l) => l.blockId === blockId).sort((a, b) => a.order - b.order);

  const getPhasesByProjectId = (projectId) => phases.filter((p) => p.projectId === projectId);

  const getMilestonesByProjectId = (projectId) =>
    milestones.filter((m) => m.projectId === projectId);

  const getTasksByProjectId = (projectId) => tasks.filter((t) => t.projectId === projectId);

  const getActivitiesByProjectId = (projectId) =>
    activities.filter((a) => a.projectId === projectId);

  const addProject = async (projectData) => {
    try {
      const res = await apiClient.post('/projects', {
        ...projectData,
        manager: projectData.manager || user?.name || '',
      });
      if (res?.success && res.data?.project) {
        const { project, blocks: b = [], levels: l = [], phases: ph = [], milestones: m = [], activity } = res.data;
        setProjects((prev) => [project, ...prev]);
        if (b.length) setBlocks((prev) => [...prev, ...b]);
        if (l.length) setLevels((prev) => [...prev, ...l]);
        if (ph.length) setPhases((prev) => [...prev, ...ph]);
        if (m.length) setMilestones((prev) => [...prev, ...m]);
        if (activity) setActivities((prev) => [activity, ...prev]);
        setSelectedProjectId((prev) => prev || project.id);
        refreshNotifications();
        return { success: true, project };
      }
      return { success: false, error: res?.error || 'Failed to create project.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to create project.' };
    }
  };

  const updateProject = async (projectId, updatedFields) => {
    try {
      const res = await apiClient.put(`/projects/${encodeURIComponent(projectId)}`, updatedFields);
      if (res?.success && res.data?.project) {
        const { project, activity } = res.data;
        setProjects((prev) =>
          prev.map((p) => (p.id === project.id || p.code === projectId ? project : p))
        );
        if (activity) setActivities((prev) => [activity, ...prev]);
        return { success: true, project };
      }
      return { success: false, error: res?.error || 'Failed to update project.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update project.' };
    }
  };

  const assignSupervisorsToProject = async (projectId, supervisorIds) => {
    try {
      const res = await apiClient.patch(
        `/projects/${encodeURIComponent(projectId)}/supervisors`,
        { supervisorIds }
      );
      if (res?.success && res.data?.project) {
        const { project, activity } = res.data;
        setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)));
        if (activity) setActivities((prev) => [activity, ...prev]);
        return { success: true, project };
      }
      return { success: false, error: res?.error || 'Failed to assign supervisors.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to assign supervisors.' };
    }
  };

  const deleteProject = async (projectId) => {
    try {
      const res = await apiClient.delete(`/projects/${encodeURIComponent(projectId)}`);
      if (res?.success) {
        const deletedId = res.data?.deletedId || projectId;
        setProjects((prev) => {
          const next = prev.filter((p) => p.id !== deletedId && p.code !== projectId);
          setSelectedProjectId((curr) => (curr === deletedId ? next[0]?.id || '' : curr));
          return next;
        });
        setBlocks((prev) => prev.filter((b) => b.projectId !== deletedId));
        setPhases((prev) => prev.filter((p) => p.projectId !== deletedId));
        setMilestones((prev) => prev.filter((m) => m.projectId !== deletedId));
        setTasks((prev) => prev.filter((t) => t.projectId !== deletedId));
        setActivities((prev) => prev.filter((a) => a.projectId !== deletedId));
        setSites((prev) =>
          prev.map((s) =>
            s.projectId === deletedId ? { ...s, projectId: '', projectName: '' } : s
          )
        );
        refreshNotifications();
        return { success: true };
      }
      return { success: false, error: res?.error || 'Failed to delete project.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to delete project.' };
    }
  };

  const addSite = async (siteData) => {
    try {
      const res = await apiClient.post('/sites', siteData);
      if (res?.success && res.data) {
        setSites((prev) => [res.data, ...prev]);
        refreshNotifications();
        return { success: true, site: res.data };
      }
      return { success: false, error: res?.error || 'Failed to create site.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to create site.' };
    }
  };

  const updateSite = async (siteId, updates) => {
    try {
      const res = await apiClient.put(`/sites/${encodeURIComponent(siteId)}`, updates);
      if (res?.success && res.data) {
        setSites((prev) => prev.map((s) => (s.id === siteId ? res.data : s)));
        return { success: true, site: res.data };
      }
      return { success: false, error: res?.error || 'Failed to update site.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update site.' };
    }
  };

  const deleteSite = async (siteId) => {
    try {
      const res = await apiClient.delete(`/sites/${encodeURIComponent(siteId)}`);
      if (res?.success) {
        setSites((prev) => prev.filter((s) => s.id !== siteId));
        return { success: true };
      }
      return { success: false, error: res?.error || 'Failed to delete site.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to delete site.' };
    }
  };

  const addTask = async (taskData) => {
    try {
      const res = await apiClient.post('/projects/tasks', {
        ...taskData,
        projectId: taskData.projectId || selectedProjectId,
      });
      if (res?.success && res.data?.task) {
        const { task, activity } = res.data;
        setTasks((prev) => [task, ...prev]);
        if (activity) setActivities((prev) => [activity, ...prev]);
        return { success: true, task };
      }
      return { success: false, error: res?.error || 'Failed to create task.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to create task.' };
    }
  };

  const updateTask = async (taskId, updatedFields) => {
    try {
      const res = await apiClient.put(`/projects/tasks/${encodeURIComponent(taskId)}`, updatedFields);
      if (res?.success && res.data?.task) {
        setTasks((prev) => prev.map((t) => (t.id === taskId ? res.data.task : t)));
        return { success: true, task: res.data.task };
      }
      return { success: false, error: res?.error || 'Failed to update task.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to update task.' };
    }
  };

  return (
    <ProjectContext.Provider
      value={{
        projects,
        sites,
        blocks,
        levels,
        phases,
        milestones,
        tasks,
        activities,
        selectedProjectId,
        isLoading,
        setSelectedProjectId,
        refreshProjects,
        getProjectById,
        getBlocksByProjectId,
        getLevelsByBlockId,
        getPhasesByProjectId,
        getMilestonesByProjectId,
        getTasksByProjectId,
        getActivitiesByProjectId,
        addProject,
        updateProject,
        deleteProject,
        assignSupervisorsToProject,
        addSite,
        updateSite,
        deleteSite,
        addTask,
        updateTask,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProjects = () => useContext(ProjectContext);
