import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useToast } from './useToast';
import { useAuth } from './useAuth';
import { useNotifications } from './useNotifications';
import { apiClient } from '../services/api';

const SiteOperationsContext = createContext({
  dailyReports: [],
  workProgress: [],
  siteIssues: [],
  safetyIncidents: [],
  siteActivities: [],
  siteEvidence: [],
  tomorrowPlans: [],
  siteAlerts: [],
  refreshSiteOperations: async () => {},
  createDailyReport: async () => ({ success: false }),
  updateDailyReport: async () => {},
  submitDailyReport: async () => {},
  approveDailyReport: async () => {},
  updateWorkProgress: async () => ({ success: false }),
  createSiteIssue: async () => ({ success: false }),
  updateSiteIssue: async () => {},
  resolveSiteIssue: async () => {},
  createSafetyIncident: async () => ({ success: false }),
  updateSafetyIncident: async () => {},
  createSiteActivity: async () => {},
  addSiteEvidence: async () => ({ success: false }),
  createTomorrowPlan: async () => ({ success: false }),
  getDailyReportById: () => null,
  getIssueById: () => null,
  getSafetyIncidentById: () => null,
});

export const SiteOperationsProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { addToast } = useToast();

  const [dailyReports, setDailyReports] = useState([]);
  const [workProgress, setWorkProgress] = useState([]);
  const [siteIssues, setSiteIssues] = useState([]);
  const [safetyIncidents, setSafetyIncidents] = useState([]);
  const [siteActivities, setSiteActivities] = useState([]);
  const [siteEvidence, setSiteEvidence] = useState([]);
  const [tomorrowPlans, setTomorrowPlans] = useState([]);
  const [siteAlerts, setSiteAlerts] = useState([]);

  const resetState = useCallback(() => {
    setDailyReports([]);
    setWorkProgress([]);
    setSiteIssues([]);
    setSafetyIncidents([]);
    setSiteActivities([]);
    setSiteEvidence([]);
    setTomorrowPlans([]);
    setSiteAlerts([]);
  }, []);

  const refreshSiteOperations = useCallback(async () => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    try {
      const res = await apiClient.get('/site-operations/bootstrap');
      if (res?.success && res.data) {
        const d = res.data;
        setDailyReports(Array.isArray(d.dailyReports) ? d.dailyReports : []);
        setWorkProgress(Array.isArray(d.workProgress) ? d.workProgress : []);
        setSiteIssues(Array.isArray(d.siteIssues) ? d.siteIssues : []);
        setSafetyIncidents(Array.isArray(d.safetyIncidents) ? d.safetyIncidents : []);
        setSiteActivities(Array.isArray(d.siteActivities) ? d.siteActivities : []);
        setSiteEvidence(Array.isArray(d.siteEvidence) ? d.siteEvidence : []);
        setTomorrowPlans(Array.isArray(d.tomorrowPlans) ? d.tomorrowPlans : []);
        setSiteAlerts(Array.isArray(d.siteAlerts) ? d.siteAlerts : []);
      }
    } catch (err) {
      console.warn('Unable to load site operations from API:', err.message);
    }
  }, [isAuthenticated, resetState]);

  useEffect(() => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    refreshSiteOperations();
  }, [isAuthenticated, user?.id, refreshSiteOperations, resetState]);

  const getDailyReportById = (id) =>
    dailyReports.find((r) => r.id === id || r.reportNumber === id) || null;

  const getIssueById = (id) =>
    siteIssues.find((i) => i.id === id || i.issueCode === id) || null;

  const getSafetyIncidentById = (id) =>
    safetyIncidents.find((s) => s.id === id || s.incidentCode === id) || null;

  const createSiteActivity = async (activityData) => {
    try {
      const res = await apiClient.post('/site-operations/activities', activityData);
      if (res?.success && res.data?.activity) {
        setSiteActivities((prev) => [res.data.activity, ...prev]);
      }
    } catch (err) {
      console.error('Create site activity failed:', err.message);
    }
  };

  const createDailyReport = async (reportData) => {
    try {
      const res = await apiClient.post('/site-operations/daily-reports', reportData);
      if (res?.success && res.data?.report) {
        const { report, activity } = res.data;
        setDailyReports((prev) => [report, ...prev]);
        if (activity) setSiteActivities((prev) => [activity, ...prev]);
        addToast({
          type: 'success',
          title: 'Daily Report Submitted',
          message: `${report.reportNumber} filed successfully.`,
        });
        return { success: true, report };
      }
      return { success: false, error: res?.error || 'Failed to create daily report.' };
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Failed to file report.' });
      return { success: false, error: err?.message || 'Failed to create daily report.' };
    }
  };

  const updateDailyReport = async (reportId, data) => {
    try {
      const res = await apiClient.put(
        `/site-operations/daily-reports/${encodeURIComponent(reportId)}`,
        data
      );
      if (res?.success && res.data?.report) {
        setDailyReports((prev) =>
          prev.map((r) => (r.id === reportId || r.reportNumber === reportId ? res.data.report : r))
        );
      }
    } catch (err) {
      console.error('Update daily report failed:', err.message);
    }
  };

  const submitDailyReport = async (reportId) => {
    await updateDailyReport(reportId, { status: 'Submitted' });
    addToast({ type: 'info', title: 'Report Submitted', message: 'Report submitted for review.' });
  };

  const approveDailyReport = async (reportId) => {
    await updateDailyReport(reportId, { status: 'Approved' });
    addToast({ type: 'success', title: 'Report Approved', message: 'Daily report approved.' });
  };

  const updateWorkProgress = async (progressData) => {
    try {
      const res = await apiClient.post('/site-operations/work-progress', progressData);
      if (res?.success && res.data?.progress) {
        const prog = res.data.progress;
        setWorkProgress((prev) => {
          const idx = prev.findIndex((wp) => wp.id === prog.id);
          if (idx >= 0) return prev.map((wp, i) => (i === idx ? prog : wp));
          return [prog, ...prev];
        });
        addToast({
          type: 'success',
          title: 'Progress Logged',
          message: `Task progress updated to ${prog.progressPercentage}%.`,
        });
        return { success: true, progress: prog };
      }
      return { success: false, error: res?.error || 'Failed to update progress.' };
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Failed to update progress.' });
      return { success: false, error: err?.message || 'Failed to update progress.' };
    }
  };

  const createSiteIssue = async (issueData) => {
    try {
      const res = await apiClient.post('/site-operations/issues', issueData);
      if (res?.success && res.data?.issue) {
        const { issue, activity } = res.data;
        setSiteIssues((prev) => [issue, ...prev]);
        if (activity) setSiteActivities((prev) => [activity, ...prev]);
        refreshNotifications();
        addToast({ type: 'warning', title: 'Issue Reported', message: `${issue.issueCode} created.` });
        return { success: true, issue };
      }
      return { success: false, error: res?.error || 'Failed to log issue.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to log issue.' };
    }
  };

  const updateSiteIssue = async (issueId, data) => {
    try {
      const res = await apiClient.put(`/site-operations/issues/${encodeURIComponent(issueId)}`, data);
      if (res?.success && res.data?.issue) {
        setSiteIssues((prev) =>
          prev.map((i) => (i.id === issueId || i.issueCode === issueId ? res.data.issue : i))
        );
      }
    } catch (err) {
      console.error('Update issue failed:', err.message);
    }
  };

  const resolveSiteIssue = async (issueId, resolutionData) => {
    const resText = typeof resolutionData === 'string' ? resolutionData : resolutionData.resolution;
    const resolvedDate = new Date().toISOString().split('T')[0];
    await updateSiteIssue(issueId, {
      status: 'Resolved',
      resolution: resText,
      resolvedDate,
    });
    addToast({ type: 'success', title: 'Issue Resolved', message: 'Site issue marked as resolved.' });
  };

  const createSafetyIncident = async (incidentData) => {
    try {
      const res = await apiClient.post('/site-operations/safety', incidentData);
      if (res?.success && res.data?.incident) {
        const { incident, activity } = res.data;
        setSafetyIncidents((prev) => [incident, ...prev]);
        if (activity) setSiteActivities((prev) => [activity, ...prev]);
        refreshNotifications();
        addToast({ type: 'warning', title: 'Safety Incident Logged', message: `${incident.incidentCode} filed.` });
        return { success: true, incident };
      }
      return { success: false, error: res?.error || 'Failed to log safety incident.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to log safety incident.' };
    }
  };

  const updateSafetyIncident = async (incidentId, data) => {
    try {
      const res = await apiClient.put(
        `/site-operations/safety/${encodeURIComponent(incidentId)}`,
        data
      );
      if (res?.success && res.data?.incident) {
        setSafetyIncidents((prev) =>
          prev.map((s) =>
            s.id === incidentId || s.incidentCode === incidentId ? res.data.incident : s
          )
        );
      }
    } catch (err) {
      console.error('Update safety incident failed:', err.message);
    }
  };

  const addSiteEvidence = async (evidenceData) => {
    try {
      const res = await apiClient.post('/site-operations/evidence', evidenceData);
      if (res?.success && res.data?.evidence) {
        setSiteEvidence((prev) => [res.data.evidence, ...prev]);
        addToast({ type: 'success', title: 'Evidence Added', message: 'Site photo saved to gallery.' });
        return { success: true, evidence: res.data.evidence };
      }
      return { success: false, error: res?.error || 'Failed to add evidence.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to add evidence.' };
    }
  };

  const createTomorrowPlan = async (planData) => {
    try {
      const res = await apiClient.post('/site-operations/tomorrow-plans', planData);
      if (res?.success && res.data?.plan) {
        setTomorrowPlans((prev) => [res.data.plan, ...prev]);
        addToast({ type: 'success', title: 'Tomorrow Plan Saved', message: 'Work plan saved.' });
        return { success: true, plan: res.data.plan };
      }
      return { success: false, error: res?.error || 'Failed to save tomorrow plan.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to save tomorrow plan.' };
    }
  };

  return (
    <SiteOperationsContext.Provider
      value={{
        dailyReports,
        workProgress,
        siteIssues,
        safetyIncidents,
        siteActivities,
        siteEvidence,
        tomorrowPlans,
        siteAlerts,
        refreshSiteOperations,
        createDailyReport,
        updateDailyReport,
        submitDailyReport,
        approveDailyReport,
        updateWorkProgress,
        createSiteIssue,
        updateSiteIssue,
        resolveSiteIssue,
        createSafetyIncident,
        updateSafetyIncident,
        createSiteActivity,
        addSiteEvidence,
        createTomorrowPlan,
        getDailyReportById,
        getIssueById,
        getSafetyIncidentById,
      }}
    >
      {children}
    </SiteOperationsContext.Provider>
  );
};

export const useSiteOperations = () => useContext(SiteOperationsContext);
