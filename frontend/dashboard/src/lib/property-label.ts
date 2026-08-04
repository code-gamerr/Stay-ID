const LABELS: Record<string, string> = {
  PG: 'PG',
  HOSTEL: 'Hostel',
  FLAT: 'Flat',
  CO_LIVING: 'Co-living',
  STUDENT_HOUSING: 'Student housing',
};

export function propertyTypeLabel(type?: string | null): string {
  if (!type) return 'Property';
  return LABELS[type] ?? type.replace(/_/g, ' ');
}
