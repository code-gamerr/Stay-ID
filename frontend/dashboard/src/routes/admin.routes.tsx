import { RouteObject } from 'react-router-dom';
import { AdminRoute } from '../components/auth/AdminRoute';
import { AdminShellLayout } from '../components/layout/AdminShellLayout';
import { AdminDatabasePage } from '../features/admin/pages/AdminDatabasePage';
import { AdminOwnersPage } from '../features/admin/pages/AdminOwnersPage';
import { AdminSignupsPage } from '../features/admin/pages/AdminSignupsPage';
import { AdminAnalyticsPage } from '../features/admin/pages/AdminAnalyticsPage';
import { AdminAuditLogsPage } from '../features/admin/pages/AdminAuditLogsPage';
import { AdminFraudInvestigationsPage } from '../features/admin/pages/AdminFraudInvestigationsPage';
import { AdminModerationPage } from '../features/admin/pages/AdminModerationPage';
import { AdminOverviewPage } from '../features/admin/pages/AdminOverviewPage';
import { AdminPaymentSummaryPage } from '../features/admin/pages/AdminPaymentSummaryPage';
import { AdminPropertyVerificationPage } from '../features/admin/pages/AdminPropertyVerificationPage';
import { AdminRiskMonitoringPage } from '../features/admin/pages/AdminRiskMonitoringPage';
import { AdminThreatMonitoringPage } from '../features/admin/pages/AdminThreatMonitoringPage';
import { AdminVerificationPage } from '../features/admin/pages/AdminVerificationPage';
import { AdminSubscriptionPlansPage } from '../features/admin/pages/AdminSubscriptionPlansPage';
import { AdminSupportPage } from '../features/admin/pages/AdminSupportPage';

export const adminRoutes: RouteObject = {
  path: '/admin',
  element: (
    <AdminRoute>
      <AdminShellLayout />
    </AdminRoute>
  ),
  children: [
    { index: true, element: <AdminOverviewPage /> },
    { path: 'database', element: <AdminDatabasePage /> },
    { path: 'owners', element: <AdminOwnersPage /> },
    { path: 'signups', element: <AdminSignupsPage /> },
    { path: 'subscription-plans', element: <AdminSubscriptionPlansPage /> },
    { path: 'fraud', element: <AdminFraudInvestigationsPage /> },
    { path: 'threat', element: <AdminThreatMonitoringPage /> },
    { path: 'verification', element: <AdminVerificationPage /> },
    { path: 'properties', element: <AdminPropertyVerificationPage /> },
    { path: 'analytics', element: <AdminAnalyticsPage /> },
    { path: 'payment-summary', element: <AdminPaymentSummaryPage /> },
    { path: 'audit', element: <AdminAuditLogsPage /> },
    { path: 'risk', element: <AdminRiskMonitoringPage /> },
    { path: 'moderation', element: <AdminModerationPage /> },
    { path: 'support', element: <AdminSupportPage /> },
  ],
};
