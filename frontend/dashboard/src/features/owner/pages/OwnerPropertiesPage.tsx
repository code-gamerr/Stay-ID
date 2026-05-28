import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Badge } from '../../../components/ui/Badge';
import { EmptyState } from '../../../components/ui/EmptyState';
import {
  createProperty,
  deleteProperty,
  fetchProperties,
  fetchPropertyOccupancy,
  updateProperty,
} from '../../../api/queries';
import { Building, MapPin, Bed, Users, Trash2, Pencil, X, Check, Plus } from 'lucide-react';

function PropertyCard({ property, onRefresh }: {
  property: { propertyId: string; propertyName: string; propertyType: string; address: string; city: string; state: string; pincode: string; roomCount: number };
  onRefresh: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(property.propertyName);
  const [address, setAddress] = useState(property.address);
  const [city, setCity] = useState(property.city);
  const [state, setState] = useState(property.state);
  const [pincode, setPincode] = useState(property.pincode);

  const occupancy = useQuery({
    queryKey: ['occupancy-summary', property.propertyId],
    queryFn: () => fetchPropertyOccupancy(property.propertyId),
  });

  const edit = useMutation({
    mutationFn: () =>
      updateProperty(property.propertyId, { propertyName: name, address, city, state, pincode }),
    onSuccess: () => { setEditing(false); onRefresh(); },
  });

  const remove = useMutation({
    mutationFn: () => deleteProperty(property.propertyId),
    onSuccess: onRefresh,
  });

  const occ = occupancy.data;
  const occupancyPct = occ && occ.totalCapacity > 0
    ? Math.round((occ.activeOccupants / occ.totalCapacity) * 100)
    : 0;

  return (
    <Card className="space-y-4">
      {editing ? (
        <div className="space-y-3">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
            <Input label="State" value={state} onChange={(e) => setState(e.target.value)} />
            <Input label="Pincode" value={pincode} maxLength={6} onChange={(e) => setPincode(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => edit.mutate()} disabled={edit.isPending}>
              <Check size={14} className="mr-1" /> Save
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>
              <X size={14} className="mr-1" /> Cancel
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <Building className="text-brand" size={20} />
              <h3 className="font-semibold text-ink">{property.propertyName}</h3>
            </div>
            <Badge tone="neutral">{property.propertyType}</Badge>
          </div>

          <p className="flex items-start gap-2 text-xs text-ink-muted">
            <MapPin size={14} className="mt-0.5 shrink-0" />
            {property.address}, {property.city}, {property.state} — {property.pincode}
          </p>

          <div className="grid grid-cols-3 gap-3 rounded-lg bg-surface-raised p-3">
            <div className="text-center">
              <p className="text-lg font-bold text-ink">{property.roomCount}</p>
              <p className="text-[10px] uppercase text-ink-muted">Rooms</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-ink">{occ?.activeOccupants ?? '—'}</p>
              <p className="text-[10px] uppercase text-ink-muted">Occupied</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-ink">{occ?.totalCapacity ?? '—'}</p>
              <p className="text-[10px] uppercase text-ink-muted">Capacity</p>
            </div>
          </div>

          {occ && occ.totalCapacity > 0 && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-ink-muted">
                <span>Occupancy</span>
                <span>{occupancyPct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-surface-raised">
                <div
                  className={`h-full rounded-full transition-all ${
                    occupancyPct >= 90 ? 'bg-red-500' : occupancyPct >= 60 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <Bed size={14} className="text-ink-muted" />
            <span className="text-xs text-ink-muted">
              {occ ? `${occ.availableBeds} beds available` : `${property.roomCount} rooms`}
            </span>
          </div>

          <div className="flex gap-2 border-t border-line pt-3">
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              <Pencil size={14} className="mr-1" /> Edit
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (confirm('Deactivate this property? Active stays will not be affected.')) {
                  remove.mutate();
                }
              }}
              disabled={remove.isPending}
            >
              <Trash2 size={14} className="mr-1" /> Deactivate
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

export function OwnerPropertiesPage() {
  const queryClient = useQueryClient();
  const { data: properties = [], isLoading, isError } = useQuery({
    queryKey: ['properties'],
    queryFn: fetchProperties,
  });

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Karnataka');
  const [pincode, setPincode] = useState('');

  const add = useMutation({
    mutationFn: () =>
      createProperty({ propertyName: name, propertyType: 'PG', address, city, state, pincode }),
    onSuccess: () => {
      setName(''); setAddress(''); setCity(''); setPincode('');
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    add.mutate();
  }

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['properties'] });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="My properties" description={`${properties.length} PGs and hostels on StayID.`} />
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus size={16} className="mr-1" /> Add property
        </Button>
      </div>

      {showForm && (
        <Card>
          <h3 className="mb-4 font-semibold text-ink">New property</h3>
          <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
            <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Address" required value={address} onChange={(e) => setAddress(e.target.value)} />
            <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} />
            <Input label="State" required value={state} onChange={(e) => setState(e.target.value)} />
            <Input label="Pincode" required value={pincode} maxLength={6} onChange={(e) => setPincode(e.target.value)} />
            <div className="flex items-end gap-2 sm:col-span-2">
              <Button type="submit" disabled={add.isPending}>
                {add.isPending ? 'Saving…' : 'Create property'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {isError && <EmptyState title="Could not load properties" />}
      {!isLoading && properties.length === 0 && !showForm && (
        <EmptyState title="No properties yet" description="Add your first PG or hostel to get started." />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {properties.map((p) => (
          <PropertyCard key={p.propertyId} property={p} onRefresh={refresh} />
        ))}
      </div>
    </div>
  );
}
