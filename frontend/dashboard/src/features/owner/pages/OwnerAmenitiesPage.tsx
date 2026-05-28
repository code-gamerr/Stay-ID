import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import {
  fetchAmenitiesCatalog,
  fetchProperties,
  fetchPropertyAmenities,
  upsertPropertyAmenities,
} from '../../../api/queries';

export function OwnerAmenitiesPage() {
  const queryClient = useQueryClient();
  const [propertyId, setPropertyId] = useState('');
  const [draft, setDraft] = useState<Record<string, { isAvailable: boolean; isPaid: boolean; notes?: string }>>({});
  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });
  const selectedPropertyId = propertyId || properties.data?.[0]?.propertyId || '';
  const catalog = useQuery({ queryKey: ['amenities-catalog'], queryFn: fetchAmenitiesCatalog });
  const propertyAmenities = useQuery({
    queryKey: ['property-amenities', selectedPropertyId],
    queryFn: () => fetchPropertyAmenities(selectedPropertyId),
    enabled: Boolean(selectedPropertyId),
  });
  const merged = useMemo(() => {
    const map = new Map(propertyAmenities.data?.map((row) => [row.amenityId, row]));
    return (catalog.data ?? []).map((item) => {
      const existing = map.get(item.amenityId);
      const changed = draft[item.amenityId];
      return {
        amenityId: item.amenityId,
        key: item.key,
        label: item.label,
        category: item.category,
        isAvailable: changed?.isAvailable ?? existing?.isAvailable ?? false,
        isPaid: changed?.isPaid ?? existing?.isPaid ?? false,
        notes: changed?.notes ?? existing?.notes ?? '',
      };
    });
  }, [catalog.data, propertyAmenities.data, draft]);

  const save = useMutation({
    mutationFn: () =>
      upsertPropertyAmenities(
        selectedPropertyId,
        merged.map((m) => ({
          amenityId: m.amenityId,
          isAvailable: m.isAvailable,
          isPaid: m.isPaid,
          notes: m.notes || undefined,
        })),
      ),
    onSuccess: () => {
      setDraft({});
      queryClient.invalidateQueries({ queryKey: ['property-amenities', selectedPropertyId] });
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Amenities" description="Configure amenities property-wise for tenant visibility." />
      {properties.data && properties.data.length > 0 && (
        <select
          className="rounded-xl border border-line px-3 py-2 text-sm"
          value={selectedPropertyId}
          onChange={(e) => setPropertyId(e.target.value)}
        >
          {properties.data.map((p) => (
            <option value={p.propertyId} key={p.propertyId}>
              {p.propertyName}
            </option>
          ))}
        </select>
      )}
      {!properties.isLoading && !properties.data?.length && (
        <EmptyState title="No properties" description="Create a property first to manage amenities." />
      )}
      {selectedPropertyId && (
        <Card className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {merged.map((a) => (
              <div key={a.amenityId} className="rounded-xl border border-line p-3">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-ink">{a.label}</p>
                  <span className="text-[11px] uppercase text-ink-muted">{a.category}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button
                    variant={a.isAvailable ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        [a.amenityId]: { ...prev[a.amenityId], isAvailable: !a.isAvailable, isPaid: a.isPaid, notes: a.notes },
                      }))
                    }
                  >
                    {a.isAvailable ? 'Available' : 'Unavailable'}
                  </Button>
                  <Button
                    variant={a.isPaid ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        [a.amenityId]: { ...prev[a.amenityId], isAvailable: a.isAvailable, isPaid: !a.isPaid, notes: a.notes },
                      }))
                    }
                  >
                    {a.isPaid ? 'Paid' : 'Included'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save amenities'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
