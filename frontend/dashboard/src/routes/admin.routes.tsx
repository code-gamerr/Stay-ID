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
import { AdminPropertyVerificationPage } from '../features/admin/pages/AdminPropertyVerificationPage';
import { AdminRiskMonitoringPage } from '../features/admin/pages/AdminRiskMonitoringPage';
import { AdminThreatMonitoringPage } from '../features/admin/pages/AdminThreatMonitoringPage';
import { AdminVerificationPage } from '../features/admin/pages/AdminVerificationPage';

const adminNav = [
  { to: '/admin', label: 'Overview' },
  { to: '/admin/database', label: 'Database' },
  { to: '/admin/owners', label: 'PG owners' },
  { to: '/admin/signups', label: 'Signups & sales' },
  { to: '/admin/fraud', label: 'Fraud investigations' },
  { to: '/admin/threat', label: 'Threat monitoring' },
  { to: '/admin/verification', label: 'User verification' },
  { to: '/admin/properties', label: 'Property verification' },
  { to: '/admin/analytics', label: 'Analytics' },
  { to: '/admin/audit', label: 'Audit logs' },
  { to: '/admin/risk', label: 'Risk monitoring' },
  { to: '/admin/moderation', label: 'Moderation' },
];

export const adminRoutes: RouteObject = {
  path: '/admin',
  element: (
    <AdminRoute>
      <AdminShellLayout nav={adminNav} />
    </AdminRoute>
  ),
  children: [
    { index: true, element: <AdminOverviewPage /> },
    { path: 'database', element: <AdminDatabasePage /> },
    { path: 'owners', element: <AdminOwnersPage /> },
    { path: 'signups', element: <AdminSignupsPage /> },
    { path: 'fraud', element: <AdminFraudInvestigationsPage /> },
    { path: 'threat', element: <AdminThreatMonitoringPage /> },
    { path: 'verification', element: <AdminVerificationPage /> },
    { path: 'properties', element: <AdminPropertyVerificationPage /> },
    { path: 'analytics', element: <AdminAnalyticsPage /> },
    { path: 'audit', element: <AdminAuditLogsPage /> },
    { path: 'risk', element: <AdminRiskMonitoringPage /> },
    { path: 'moderation', element: <AdminModerationPage /> },
  ],
};
