import { Navigate, RouteObject } from 'react-router-dom';
import { OwnerRoute } from '../components/auth/OwnerRoute';
import { OwnerShellLayout } from '../components/layout/OwnerShellLayout';
import { OwnerCheckoutPage } from '../features/owner/pages/OwnerCheckoutPage';
import { OwnerDashboardHome } from '../features/owner/pages/OwnerDashboardHome';
import { OwnerFraudReportPage } from '../features/owner/pages/OwnerFraudReportPage';
import { OwnerPaymentsPage } from '../features/owner/pages/OwnerPaymentsPage';
import { OwnerRoomsPage } from '../features/owner/pages/OwnerRoomsPage';
import { OwnerTenantProfilePage } from '../features/owner/pages/OwnerTenantProfilePage';
import { OwnerTenantRegistrationPage } from '../features/owner/pages/OwnerTenantRegistrationPage';
import { OwnerPendingCheckinsPage } from '../features/owner/pages/OwnerPendingCheckinsPage';
import { OwnerPaymentSummaryPage } from '../features/owner/pages/OwnerPaymentSummaryPage';
import { OwnerPropertiesPage } from '../features/owner/pages/OwnerPropertiesPage';
import { OwnerAmenitiesPage } from '../features/owner/pages/OwnerAmenitiesPage';
import { OwnerStayHistoryPage } from '../features/owner/pages/OwnerStayHistoryPage';
import { OwnerReportsPage } from '../features/owner/pages/OwnerReportsPage';
import { OwnerSettingsPage } from '../features/owner/pages/OwnerSettingsPage';
import { OwnerSecurityPage } from '../features/owner/pages/OwnerSecurityPage';
import { OwnerCheckinPage } from '../features/owner/pages/OwnerCheckinPage';
import { OwnerTenantsPage } from '../features/owner/pages/OwnerTenantsPage';
import { OwnerSubOwnersPage } from '../features/owner/pages/OwnerSubOwnersPage';
import {
  OwnerAutomationPage,
  OwnerBedsPage,
  OwnerCommunicationPage,
  OwnerComplaintsPage,
  OwnerMaintenancePage,
  OwnerNotificationsPage,
  OwnerOccupancyPage,
  OwnerReceiptsPage,
  OwnerTokensDepositsPage,
} from '../features/owner/pages/OwnerPlatformPages';

export const ownerRoutes: RouteObject = {
  path: '/owner',
  element: (
    <OwnerRoute>
      <OwnerShellLayout />
    </OwnerRoute>
  ),
  children: [
    { index: true, element: <OwnerDashboardHome /> },
    { path: 'tenants/register', element: <OwnerTenantRegistrationPage /> },
    { path: 'tenants/register/manual', element: <OwnerTenantRegistrationPage /> },
    { path: 'tenants', element: <OwnerTenantsPage /> },
    { path: 'tenants/:userId', element: <OwnerTenantProfilePage /> },
    { path: 'aadhaar-search', element: <Navigate to="/owner/tenants/register" replace /> },
    { path: 'check-in', element: <OwnerCheckinPage /> },
    { path: 'checkout', element: <OwnerCheckoutPage /> },
    { path: 'pending-checkins', element: <OwnerPendingCheckinsPage /> },
    { path: 'properties', element: <OwnerPropertiesPage /> },
    { path: 'rooms', element: <OwnerRoomsPage /> },
    { path: 'beds', element: <OwnerBedsPage /> },
    { path: 'occupancy', element: <OwnerOccupancyPage /> },
    { path: 'amenities', element: <OwnerAmenitiesPage /> },
    { path: 'tokens-deposits', element: <OwnerTokensDepositsPage /> },
    { path: 'receipts', element: <OwnerReceiptsPage /> },
    { path: 'complaints', element: <OwnerComplaintsPage /> },
    { path: 'maintenance', element: <OwnerMaintenancePage /> },
    { path: 'automation', element: <OwnerAutomationPage /> },
    { path: 'notifications', element: <OwnerNotificationsPage /> },
    { path: 'communication', element: <OwnerCommunicationPage /> },
    { path: 'stay-history', element: <OwnerStayHistoryPage /> },
    { path: 'payments', element: <OwnerPaymentsPage /> },
    { path: 'payment-summary', element: <OwnerPaymentSummaryPage /> },
    { path: 'reports', element: <OwnerReportsPage /> },
    { path: 'fraud-report', element: <OwnerFraudReportPage /> },
    { path: 'account/profile', element: <OwnerSettingsPage /> },
    { path: 'account/settings', element: <Navigate to="/owner/account/profile" replace /> },
    { path: 'account/security', element: <OwnerSecurityPage /> },
    { path: 'account/sub-owners', element: <OwnerSubOwnersPage /> },
  ],
};
