import { Navigate, Route, createBrowserRouter, createRoutesFromElements } from 'react-router-dom';
import { RequireTenantAuth } from '../components/auth/RequireTenantAuth';
import { TenantShellLayout } from '../components/layout/TenantShellLayout';
import { TenantInvitePage } from '../features/auth/TenantInvitePage';
import { TenantLoginPage } from '../features/auth/TenantLoginPage';
import { TenantComplaintsPage } from '../features/complaints/TenantComplaintsPage';
import { TenantHomePage } from '../features/home/TenantHomePage';
import { TenantMaintenancePage } from '../features/maintenance/TenantMaintenancePage';
import { TenantHelpPage, TenantMoreRedirect } from '../features/more/TenantMorePage';
import { TenantNotificationsPage } from '../features/notifications/TenantNotificationsPage';
import { TenantPaymentsPage } from '../features/payments/TenantPaymentsPage';
import { TenantProfilePage } from '../features/profile/TenantProfilePage';
import { TenantStaysPage } from '../features/stays/TenantStaysPage';
import { TenantSupportPage } from '../features/support/TenantSupportPage';

export const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route path="/login" element={<TenantLoginPage />} />
      <Route path="/invite" element={<TenantInvitePage />} />
      <Route
        element={
          <RequireTenantAuth>
            <TenantShellLayout />
          </RequireTenantAuth>
        }
      >
        <Route index element={<TenantHomePage />} />
        <Route path="stays" element={<TenantStaysPage />} />
        <Route path="payments" element={<TenantPaymentsPage />} />
        <Route path="help" element={<TenantHelpPage />} />
        <Route path="more" element={<TenantMoreRedirect />} />
        <Route path="complaints" element={<TenantComplaintsPage />} />
        <Route path="maintenance" element={<TenantMaintenancePage />} />
        <Route path="support" element={<TenantSupportPage />} />
        <Route path="profile" element={<TenantProfilePage />} />
        <Route path="notifications" element={<TenantNotificationsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </>,
  ),
);
