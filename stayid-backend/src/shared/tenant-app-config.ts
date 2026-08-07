export function isTenantAppPublished(): boolean {
  return process.env.TENANT_APP_PUBLISHED === 'true';
}

export function tenantAppUnavailableMessage(): string {
  return 'The nexStayIn tenant mobile app is not published yet. Tenant invites will be available in a future release.';
}
