import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { fetchProperties, fetchPropertyRooms } from '../../../api/queries';
import { api } from '../../../lib/api';

export function OwnerCheckinPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const userId = searchParams.get('userId') ?? '';

  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const [propertyId, setPropertyId] = useState('');
  const [roomId, setRoomId] = useState('');

  const selectedPropertyId = propertyId || properties.data?.[0]?.propertyId || '';

  const rooms = useQuery({
    queryKey: ['checkin-rooms', selectedPropertyId],
    queryFn: () => fetchPropertyRooms(selectedPropertyId),
    enabled: Boolean(selectedPropertyId),
  });

  const selectedRoom = rooms.data?.find((r) => r.room_id === roomId) ?? rooms.data?.find((r) => !r.tenant);

  const checkin = useMutation({
    mutationFn: () =>
      api.post('/stays/checkin', {
        userId,
        propertyId: selectedPropertyId,
        roomId: roomId || selectedRoom?.room_id,
        monthlyRent: selectedRoom?.monthly_rent ?? 0,
        depositAmount: selectedRoom?.monthly_rent ?? 0,
      }),
    onSuccess: () => navigate(userId ? `/owner/tenants/${userId}` : '/owner/tenants'),
  });

  if (!userId) {
    return (
      <EmptyState
        title="Select a tenant"
        description="Start check-in from a tenant profile or after Aadhaar search."
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Check-in" description="Assign room and create an active stay." />

      {!properties.data?.length && !properties.isLoading && (
        <EmptyState title="No properties" description="Create a property before check-in." />
      )}

      <Card className="space-y-4">
        {properties.data && properties.data.length > 0 && (
          <label className="text-sm block">
            <span className="mb-1.5 block font-semibold">Property</span>
            <select
              className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
              value={selectedPropertyId}
              onChange={(e) => {
                setPropertyId(e.target.value);
                setRoomId('');
              }}
            >
              {properties.data.map((p) => (
                <option key={p.propertyId} value={p.propertyId}>
                  {p.propertyName}
                </option>
              ))}
            </select>
          </label>
        )}

        {rooms.data && (
          <label className="text-sm block">
            <span className="mb-1.5 block font-semibold">Room</span>
            <select
              className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
              value={roomId || selectedRoom?.room_id || ''}
              onChange={(e) => setRoomId(e.target.value)}
            >
              <option value="">Select room</option>
              {rooms.data
                .filter((r) => !r.tenant)
                .map((r) => (
                  <option key={r.room_id} value={r.room_id}>
                    {r.room_number} · ₹{r.monthly_rent}/mo
                  </option>
                ))}
            </select>
          </label>
        )}

        {rooms.data && rooms.data.every((r) => r.tenant) && (
          <p className="text-sm text-warn">All rooms are occupied for this property.</p>
        )}

        <Button
          disabled={checkin.isPending || !selectedPropertyId || !(roomId || selectedRoom?.room_id)}
          onClick={() => checkin.mutate()}
        >
          {checkin.isPending ? 'Checking in…' : 'Complete check-in'}
        </Button>
        {checkin.isError && <p className="text-sm text-rust">Check-in failed. Verify tenant and room availability.</p>}
      </Card>
    </div>
  );
}
