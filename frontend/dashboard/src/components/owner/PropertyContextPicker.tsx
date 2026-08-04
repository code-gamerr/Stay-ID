import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchProperties } from '../../api/queries';
import { cn } from '../../lib/cn';
import { useSessionStore } from '../../store/session';

export function PropertyContextPicker({
  className,
  onChange,
}: {
  className?: string;
  onChange?: (id: string) => void;
}) {
  const sessionId = useSessionStore((s) => s.selectedPropertyId);
  const setSelectedProperty = useSessionStore((s) => s.setSelectedProperty);
  const [localId, setLocalId] = useState('');
  const value = sessionId ?? localId;

  const properties = useQuery({ queryKey: ['properties'], queryFn: fetchProperties });

  return (
    <select
      className={cn('w-full rounded-xl border border-line bg-white px-3 py-2 text-sm', className)}
      value={value ?? ''}
      onChange={(e) => {
        const id = e.target.value;
        setSelectedProperty(id || null);
        setLocalId(id);
        onChange?.(id);
      }}
    >
      <option value="">Select property</option>
      {(properties.data ?? []).map((p) => (
        <option key={p.propertyId} value={p.propertyId}>
          {p.propertyName}
        </option>
      ))}
    </select>
  );
}
