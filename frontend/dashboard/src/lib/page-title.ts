/** Human-readable title for owner/admin header breadcrumbs. */
export function ownerPageTitle(pathname: string): string {
  if (pathname === '/owner' || pathname === '/owner/') return 'Dashboard';
  if (pathname.includes('/tenants/register')) return 'Register tenant';
  if (pathname.includes('/tenants/')) return 'Tenant profile';
  if (pathname.includes('/check-in')) return 'Check-in';
  if (pathname.includes('/checkout')) return 'Check-out';
  if (pathname.includes('/pending-checkins')) return 'Pending check-ins';
  if (pathname.includes('/properties')) return 'Properties';
  if (pathname.includes('/rooms')) return 'Rooms';
  if (pathname.includes('/beds')) return 'Beds';
  if (pathname.includes('/occupancy')) return 'Occupancy';
  if (pathname.includes('/payments')) return 'Payments';
  if (pathname.includes('/reports')) return 'Reports';
  if (pathname.includes('/account')) return 'Account';
  if (pathname.includes('/amenities')) return 'Amenities';
  if (pathname.includes('/complaints')) return 'Complaints';
  if (pathname.includes('/maintenance')) return 'Maintenance';
  if (pathname.includes('/notifications')) return 'Notifications';
  if (pathname.includes('/communication')) return 'Communication';
  if (pathname.includes('/automation')) return 'Automation';
  if (pathname.includes('/fraud-report')) return 'Fraud report';
  if (pathname.includes('/tokens-deposits')) return 'Tokens & deposits';
  if (pathname.includes('/receipts')) return 'Receipts';
  if (pathname.includes('/payment-summary')) return 'Payment summary';
  if (pathname.includes('/stay-history')) return 'Stay history';
  return 'Dashboard';
}
