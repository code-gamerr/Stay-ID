export const OCCUPATION_OTHER = 'OTHER';

export const TENANT_OCCUPATION_OPTIONS: { value: string; label: string }[] = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'SOFTWARE_ENGINEER', label: 'Software engineer / IT' },
  { value: 'DOCTOR', label: 'Doctor / healthcare' },
  { value: 'NURSE', label: 'Nurse / paramedical' },
  { value: 'TEACHER', label: 'Teacher / professor' },
  { value: 'ENGINEER', label: 'Engineer (non-IT)' },
  { value: 'ACCOUNTANT', label: 'Accountant / finance' },
  { value: 'BUSINESS_OWNER', label: 'Business owner / entrepreneur' },
  { value: 'SALESPERSON', label: 'Sales / marketing' },
  { value: 'RETAIL', label: 'Retail / shop staff' },
  { value: 'HOSPITALITY', label: 'Hospitality / hotel' },
  { value: 'DRIVER', label: 'Driver / delivery' },
  { value: 'GOVERNMENT', label: 'Government employee' },
  { value: 'BANKING', label: 'Banking / insurance' },
  { value: 'LEGAL', label: 'Legal / law' },
  { value: 'CREATIVE', label: 'Design / media / creative' },
  { value: 'SKILLED_TRADE', label: 'Skilled trade / technician' },
  { value: 'LABOUR', label: 'Labour / factory worker' },
  { value: 'AGRICULTURE', label: 'Agriculture / farming' },
  { value: 'HOMEMAKER', label: 'Homemaker' },
  { value: 'RETIRED', label: 'Retired' },
  { value: 'UNEMPLOYED', label: 'Unemployed / seeking work' },
  { value: OCCUPATION_OTHER, label: 'Other (specify)' },
];

export function resolveOccupationValue(select: string, otherText: string): string {
  if (!select) return '';
  if (select === OCCUPATION_OTHER) return otherText.trim();
  const match = TENANT_OCCUPATION_OPTIONS.find((o) => o.value === select);
  return match?.label ?? select;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
