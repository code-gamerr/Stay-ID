import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  activateCheckin,
  cancelCheckinPayment,
  createCheckinPaymentQr,
  fetchCheckinPaymentConfig,
  fetchCheckinPaymentStatus,
  fetchProperties,
  fetchPropertyRooms,
  type CheckinQrSession,
} from '../../../api/queries';
import { PageHeader } from '../../../components/layout/PageHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { CheckinAmountsStep } from '../../../components/owner/checkin/CheckinAmountsStep';
import { CheckinPaymentStep } from '../../../components/owner/checkin/CheckinPaymentStep';
import { CheckinRoomStep } from '../../../components/owner/checkin/CheckinRoomStep';
import { CheckinWizardStepper } from '../../../components/owner/checkin/CheckinWizardStepper';
import { getApiErrorMessage } from '../../../lib/api-errors';
import {
  breakdownToApi,
  breakdownTotal,
  breakdownFromRoom,
  type CheckinBreakdownLine,
} from '../../../lib/checkin-breakdown';
import {
  adjustmentToApi,
  computeCheckinDisplayTotal,
  defaultCheckinAdjustment,
  type CheckinAdjustmentState,
} from '../../../lib/checkin-adjustment';
import { roomHasAvailableSlots } from '../../../lib/room-availability';
import { useSessionStore } from '../../../store/session';

type Step = 'room' | 'breakdown' | 'payment';

export function OwnerCheckinPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const userId = searchParams.get('userId') ?? '';
  const sessionPropertyId = useSessionStore((s) => s.selectedPropertyId);
  const setSelectedProperty = useSessionStore((s) => s.setSelectedProperty);

  const [step, setStep] = useState<Step>('room');
  const [propertyId, setPropertyId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [lines, setLines] = useState<CheckinBreakdownLine[]>([]);
  const [adjustment, setAdjustment] = useState<CheckinAdjustmentState>(defaultCheckinAdjustment);
  const [qrSession, setQrSession] = useState<CheckinQrSession | null>(null);
  const [error, setError] = useState<string>();
  const checkinCompletedRef = useRef(false);
  const pendingStayIdRef = useRef<string | null>(null);

  const paymentConfig = useQuery({
    queryKey: ['checkin-payment-config'],
    queryFn: fetchCheckinPaymentConfig,
  });

  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const selectedPropertyId = propertyId || sessionPropertyId || properties.data?.[0]?.propertyId || '';

  useEffect(() => {
    if (!propertyId && sessionPropertyId) setPropertyId(sessionPropertyId);
  }, [propertyId, sessionPropertyId]);

  useEffect(() => {
    if (selectedPropertyId && selectedPropertyId !== sessionPropertyId) {
      setSelectedProperty(selectedPropertyId);
    }
  }, [selectedPropertyId, sessionPropertyId, setSelectedProperty]);

  const rooms = useQuery({
    queryKey: ['checkin-rooms', selectedPropertyId, userId],
    queryFn: () => fetchPropertyRooms(selectedPropertyId, userId),
    enabled: Boolean(selectedPropertyId),
  });

  const availableRooms = useMemo(
    () => rooms.data?.filter(roomHasAvailableSlots) ?? [],
    [rooms.data],
  );

  const selectedRoom =
    rooms.data?.find((r) => r.room_id === roomId) ??
    availableRooms.find((r) => roomHasAvailableSlots(r));

  const subtotalInr = useMemo(() => breakdownTotal(lines), [lines]);
  const totals = useMemo(
    () => computeCheckinDisplayTotal(subtotalInr, adjustment),
    [subtotalInr, adjustment],
  );

  const paymentStatus = useQuery({
    queryKey: ['checkin-payment-status', qrSession?.stay_id],
    queryFn: () => fetchCheckinPaymentStatus(qrSession!.stay_id),
    enabled: Boolean(qrSession?.stay_id) && step === 'payment',
    refetchInterval: (q) => (q.state.data?.paid ? false : 4000),
  });

  function applyRoomCharges(room: NonNullable<typeof selectedRoom>) {
    setLines(
      breakdownFromRoom({
        room_number: room.room_number,
        monthly_rent: room.monthly_rent,
        deposit_amount: room.deposit_amount,
      }),
    );
  }

  function resetRoomSelection() {
    setRoomId('');
    setLines([]);
    setAdjustment(defaultCheckinAdjustment());
    setQrSession(null);
  }

  const createQr = useMutation({
    mutationFn: () =>
      createCheckinPaymentQr({
        userId,
        propertyId: selectedPropertyId,
        roomId: roomId || selectedRoom!.room_id,
        monthlyRent: selectedRoom?.monthly_rent,
        breakdown: breakdownToApi(lines),
        adjustment: adjustmentToApi(adjustment),
      }),
    onSuccess: (data) => {
      setError(undefined);
      if (data.zero_amount || data.total_inr <= 0) {
        checkinCompletedRef.current = true;
        pendingStayIdRef.current = null;
        void queryClient.invalidateQueries({ queryKey: ['checkin-rooms'] });
        void queryClient.invalidateQueries({ queryKey: ['owner-stays'] });
        void queryClient.invalidateQueries({ queryKey: ['tenant-summary', userId] });
        void queryClient.invalidateQueries({ queryKey: ['tenant-accommodation', userId] });
        void queryClient.invalidateQueries({ queryKey: ['tenant-payment-summary', userId] });
        navigate(`/owner/tenants/${userId}`, {
          replace: true,
          state: { checkinComplete: true },
        });
        return;
      }
      setQrSession(data);
      setStep('payment');
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Could not create payment QR.')),
  });

  const cancelPending = useMutation({
    mutationFn: (stayId: string) => cancelCheckinPayment(stayId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['checkin-rooms'] });
    },
  });

  async function abandonPendingPayment() {
    if (qrSession?.stay_id) {
      try {
        await cancelPending.mutateAsync(qrSession.stay_id);
      } catch {
        /* stay may already be gone */
      }
    }
    setQrSession(null);
  }

  useEffect(() => {
    pendingStayIdRef.current = qrSession?.stay_id ?? null;
  }, [qrSession?.stay_id]);

  useEffect(() => {
    return () => {
      if (!checkinCompletedRef.current && pendingStayIdRef.current) {
        void cancelCheckinPayment(pendingStayIdRef.current).catch(() => undefined);
      }
    };
  }, []);

  const activate = useMutation({
    mutationFn: (manual: boolean) => activateCheckin(qrSession!.stay_id, manual),
    onSuccess: () => {
      checkinCompletedRef.current = true;
      pendingStayIdRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ['checkin-rooms'] });
      navigate(`/owner/tenants/${userId}`, {
        replace: true,
        state: { checkinComplete: true },
      });
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Could not complete check-in.')),
  });

  if (!userId) {
    return (
      <EmptyState
        title="Select a tenant"
        description="Start check-in from a tenant profile or after Aadhaar search."
      />
    );
  }

  const razorpayReady = Boolean(
    paymentConfig.data?.payment_mode === 'mock' || paymentConfig.data?.razorpay_configured,
  );

  const canContinueRoom =
    Boolean(selectedPropertyId) &&
    Boolean(roomId || selectedRoom?.room_id) &&
    Boolean(selectedRoom) &&
    roomHasAvailableSlots(selectedRoom!);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <PageHeader
        title="Check-in"
        description="Assign a room, review charges, then collect payment via UPI QR."
      />

      <CheckinWizardStepper step={step} />

      <div className="min-w-0">
        {step === 'room' && (
          <CheckinRoomStep
            properties={properties.data}
            propertiesLoading={properties.isLoading}
            selectedPropertyId={selectedPropertyId}
            onPropertyChange={(id) => {
              setPropertyId(id);
              resetRoomSelection();
            }}
            roomsLoading={rooms.isLoading}
            rooms={rooms.data}
            availableRooms={availableRooms}
            roomId={roomId}
            onRoomSelect={setRoomId}
            canContinue={canContinueRoom}
            onContinue={() => {
              if (selectedRoom) applyRoomCharges(selectedRoom);
              setStep('breakdown');
            }}
          />
        )}

        {step === 'breakdown' && (
          <CheckinAmountsStep
            selectedRoom={selectedRoom}
            lines={lines}
            adjustment={adjustment}
            onAdjustmentChange={setAdjustment}
            totals={totals}
            adjustmentKind={adjustment.kind}
            razorpayReady={razorpayReady}
            razorpayWarning={!razorpayReady && paymentConfig.isFetched}
            error={error}
            isGenerating={createQr.isPending}
            onBack={() => setStep('room')}
            onGenerateQr={() => {
              if (!totals.valid) {
                setError(totals.error ?? 'Complete the payment adjustment fields.');
                return;
              }
              setError(undefined);
              createQr.mutate();
            }}
          />
        )}

        {step === 'payment' && qrSession && (
          <CheckinPaymentStep
            qrSession={qrSession}
            qrImageSrc={qrSession.image_url}
            paymentStatus={paymentStatus.data}
            statusLoading={paymentStatus.isFetching}
            error={error}
            cancelPending={cancelPending.isPending}
            activatePending={activate.isPending}
            onBackToAmounts={async () => {
              await abandonPendingPayment();
              setStep('breakdown');
            }}
            onChangeRoom={async () => {
              await abandonPendingPayment();
              setStep('room');
            }}
            onConfirmCash={() => activate.mutate(true)}
            onComplete={() => activate.mutate(false)}
          />
        )}
      </div>
    </div>
  );
}
