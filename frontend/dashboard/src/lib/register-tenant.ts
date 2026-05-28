/** Omit blank optional fields so class-validator does not reject empty strings. */
export function buildRegisterTenantBody(fields: Record<string, string | undefined>) {
  const body: Record<string, string> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value.trim() !== '') {
      body[key] = value.trim();
    }
  }
  return body;
}

export { getApiErrorMessage } from './api-errors';
