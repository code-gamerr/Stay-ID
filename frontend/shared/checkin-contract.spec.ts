import {
  adjustmentToApi,
  computeCheckinDisplayTotal,
  defaultCheckinAdjustment,
  type CheckinAdjustmentState,
} from '../dashboard/src/lib/checkin-adjustment';
import { computeCheckinTotals } from '../../stayid-backend/src/modules/stay/checkin-adjustment';

const charges = [
  { paymentType: 'RENT', label: 'Rent', amount: 7800.25 },
  { paymentType: 'DEPOSIT', label: 'Deposit', amount: 2100 },
];

const cases: Partial<CheckinAdjustmentState>[] = [
  { kind: 'none' },
  { kind: 'discount', percent: '12.5' },
  { kind: 'discount', percent: '100' },
  { kind: 'surcharge', extraAmount: '75.30' },
];

it.each(cases)('keeps dashboard and API totals consistent for %j', (input) => {
  const adjustment = { ...defaultCheckinAdjustment(), reason: 'Move-in offer', ...input };
  const preview = computeCheckinDisplayTotal(9900.25, adjustment);
  const result = computeCheckinTotals(charges, adjustmentToApi(adjustment));
  expect(preview.valid).toBe(true);
  expect(result.totalInr).toBe(preview.total);
  expect(result.deltaInr).toBe(preview.delta);
  const allocated = result.paymentBreakdown.reduce((sum, line) => sum + line.amount, 0);
  expect(allocated).toBeCloseTo(preview.total, 2);
});
