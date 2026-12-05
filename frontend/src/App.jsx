import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { RoleProvider } from './hooks/useRole';
import { ToastProvider } from './hooks/useToast';
import { NotificationProvider } from './hooks/useNotifications';
import { ProjectProvider } from './hooks/useProjects';
import { MaterialProvider } from './hooks/useMaterials';
import { LabourProvider } from './hooks/useLabour';
import { ProcurementProvider } from './hooks/useProcurement';
import { SiteOperationsProvider } from './hooks/useSiteOperations';
import { AnalyticsProvider } from './hooks/useAnalytics';
import { PredictionProvider } from './hooks/usePredictions';
import { AppRoutes } from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <RoleProvider>
          <ToastProvider>
            <NotificationProvider>
              <ProjectProvider>
                <MaterialProvider>
                  <LabourProvider>
                    <ProcurementProvider>
                      <SiteOperationsProvider>
                        <AnalyticsProvider>
                          <PredictionProvider>
                            <AppRoutes />
                          </PredictionProvider>
                        </AnalyticsProvider>
                      </SiteOperationsProvider>
                    </ProcurementProvider>
                  </LabourProvider>
                </MaterialProvider>
              </ProjectProvider>
            </NotificationProvider>
          </ToastProvider>
        </RoleProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
