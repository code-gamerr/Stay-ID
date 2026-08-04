import { PropertyType } from '@prisma/client';

const LABELS: Record<PropertyType, string> = {
  PG: 'PG',
  HOSTEL: 'Hostel',
  FLAT: 'Flat',
  CO_LIVING: 'Co-living',
  STUDENT_HOUSING: 'Student housing',
};

export function propertyTypeLabel(type: PropertyType): string {
  return LABELS[type] ?? type;
}
