import { WorkflowStepper } from '../../ui/WorkflowStepper';

const STEPS = ['Choose room', 'Payment amounts', 'Pay & confirm'];

export function CheckinWizardStepper({ step }: { step: 'room' | 'breakdown' | 'payment' }) {
  const index = step === 'room' ? 0 : step === 'breakdown' ? 1 : 2;
  return (
    <div className="rounded-2xl border border-line/60 bg-white/80 px-4 py-4 shadow-sm backdrop-blur-sm sm:px-5">
      <WorkflowStepper steps={STEPS} currentIndex={index} />
    </div>
  );
}
