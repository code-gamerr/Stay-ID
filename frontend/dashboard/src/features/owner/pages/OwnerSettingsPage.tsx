import { useQuery } from '@tanstack/react-query';
import { FormEvent, useEffect, useState } from 'react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchOwnerProfile,
  updateOwnerProfile,
  updateOwnerSettings,
} from '../../../api/queries';
import { api } from '../../../lib/api';
import { getApiErrorMessage } from '../../../lib/register-tenant';
import { useSessionStore } from '../../../store/session';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';

export function OwnerSettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['owner-profile'],
    queryFn: fetchOwnerProfile,
  });
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [locale, setLocale] = useState('en-IN');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMessage, setPinMessage] = useState<string>();
  const ownerPinSet = useSessionStore((s) => s.ownerPinSet);
  const setOwnerPinSet = useSessionStore((s) => s.setOwnerPinSet);

  useEffect(() => {
    if (!data) return;
    setFullName(data.full_name ?? '');
    setBusinessName(data.business_name ?? '');
    setEmail(data.email ?? '');
    setPhone(data.phone ?? '');
    setAddress(data.address ?? '');
    setCity(data.city ?? '');
    setState(data.state ?? '');
    setPincode(data.pincode ?? '');
    setTimezone(data.settings?.timezone ?? 'Asia/Kolkata');
    setLocale(data.settings?.locale ?? 'en-IN');
  }, [data]);

  const saveProfile = useMutation({
    mutationFn: () => updateOwnerProfile({ fullName, businessName, email, phone, address, city, state, pincode }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner-profile'] }),
  });

  const saveSettings = useMutation({
    mutationFn: () => updateOwnerSettings({ timezone, locale }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner-profile'] }),
  });

  const savePin = useMutation({
    mutationFn: async () => {
      await api.post('/auth/owner-pin', { pin, confirmPin });
    },
    onSuccess: () => {
      setOwnerPinSet(true);
      setPin('');
      setConfirmPin('');
      setPinMessage('Quick sign-in PIN updated.');
    },
    onError: (err) => {
      setPinMessage(getApiErrorMessage(err, 'Could not save PIN.'));
    },
  });

  function onSaveProfile(e: FormEvent) {
    e.preventDefault();
    saveProfile.mutate();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Profile & settings" description="Manage business profile and notification defaults." />
      {isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
      {isError && <EmptyState title="Could not load account" />}
      {data && (
        <>
          <Card>
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={onSaveProfile}>
              <Input label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Input label="Business name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
              <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
              <Input label="State" value={state} onChange={(e) => setState(e.target.value)} />
              <Input label="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} />
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" disabled={saveProfile.isPending}>
                  {saveProfile.isPending ? 'Saving…' : 'Save profile'}
                </Button>
              </div>
            </form>
          </Card>
          <Card className="space-y-3 text-sm">
            <Row label="Owner ID" value={data.owner_id} />
            <Row label="Verified" value={data.is_verified ? 'Yes' : 'No'} />
            <Row label="Property count" value={String(data.property_count)} />
            <div className="grid gap-3 sm:grid-cols-2 pt-2">
              <Input label="Timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
              <Input label="Locale" value={locale} onChange={(e) => setLocale(e.target.value)} />
              <div className="sm:col-span-2 flex justify-end">
                <Button onClick={() => saveSettings.mutate()} disabled={saveSettings.isPending}>
                  {saveSettings.isPending ? 'Saving…' : 'Save preferences'}
                </Button>
              </div>
            </div>
          </Card>
          <Card className="space-y-4 p-6">
            <h3 className="text-sm font-bold text-ink">Quick sign-in PIN</h3>
            <p className="text-sm text-ink-muted">
              {ownerPinSet
                ? 'Change your 4–6 digit PIN. You stay signed in until you use Logout.'
                : 'Set a PIN for faster sign-in next time (optional if you already set one at login).'}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="New PIN"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              />
              <Input
                label="Confirm PIN"
                inputMode="numeric"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
              />
            </div>
            {pinMessage && (
              <p className={`text-sm ${pinMessage.includes('updated') ? 'text-emerald-700' : 'text-rust'}`}>
                {pinMessage}
              </p>
            )}
            <div className="flex justify-end">
              <Button
                disabled={savePin.isPending || pin.length < 4 || pin !== confirmPin}
                onClick={() => savePin.mutate()}
              >
                {savePin.isPending ? 'Saving…' : 'Save PIN'}
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line/60 py-2 last:border-0">
      <span className="text-ink-muted">{label}</span>
      <span className="font-medium text-ink text-right break-all">{value}</span>
    </div>
  );
}
