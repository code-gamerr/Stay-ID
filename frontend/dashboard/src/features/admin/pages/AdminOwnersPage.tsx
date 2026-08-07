import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { SubOwnerManagePanel } from '../../../components/owner/SubOwnerManagePanel';
import {
  createAdminSubOwner,
  createOwnerAccount,
  fetchAdminOwners,
  fetchAdminProperties,
  fetchAdminSubOwnerModules,
  fetchAdminSubOwners,
  updateAdminSubOwner,
  updateOwnerAccount,
} from '../../../api/queries';
import { UserPlus, Copy, Check, Users } from 'lucide-react';

export function AdminOwnersPage() {
  const queryClient = useQueryClient();
  const owners = useQuery({ queryKey: ['admin-owners'], queryFn: fetchAdminOwners });

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [createdCreds, setCreatedCreds] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState('');

  const filteredOwners = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = owners.data ?? [];
    if (!q) return list;
    return list.filter(
      (o) =>
        o.full_name.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        (o.business_name?.toLowerCase().includes(q) ?? false),
    );
  }, [owners.data, search]);

  const create = useMutation({
    mutationFn: () =>
      createOwnerAccount({
        fullName,
        phone,
        email,
        password,
        businessName: businessName || undefined,
      }),
    onSuccess: (data) => {
      setCreatedCreds({ email: data.login_email, password: data.temporary_password });
      setFullName('');
      setPhone('');
      setEmail('');
      setPassword('');
      setBusinessName('');
      queryClient.invalidateQueries({ queryKey: ['admin-owners'] });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  async function copyCreds() {
    if (!createdCreds) return;
    await navigator.clipboard.writeText(
      `nexStayIn login\nEmail: ${createdCreds.email}\nPassword: ${createdCreds.password}\nURL: ${window.location.origin}/login?intent=owner`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <PageHeader
        title="PG owners"
        description="Provision property owner accounts and share login credentials securely."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2 space-y-4">
          <h3 className="flex items-center gap-2 font-display font-bold text-ink">
            <UserPlus size={18} className="text-brand" />
            Add owner
          </h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input label="Full name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Business name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
            <Input label="Phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Input
              label="Login email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Initial password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hint="Share with the owner; they should change it after first login."
            />
            <Button type="submit" className="w-full" disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create owner account'}
            </Button>
            {create.isError && (
              <p className="text-sm text-rust">Could not create account. Email may already exist.</p>
            )}
          </form>

          {createdCreds && (
            <div className="rounded-xl border border-brand/30 bg-brand-soft p-4 text-sm">
              <p className="font-semibold text-brand">Account created</p>
              <p className="mt-2 text-ink">
                Email: <strong>{createdCreds.email}</strong>
              </p>
              <p className="text-ink">
                Password: <strong>{createdCreds.password}</strong>
              </p>
              <Button type="button" variant="secondary" size="sm" className="mt-3 gap-1" onClick={copyCreds}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy credentials'}
              </Button>
            </div>
          )}
        </Card>

        <div className="lg:col-span-3 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h3 className="font-display font-bold text-ink">All owners</h3>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, business…"
              className="w-full max-w-xs rounded-xl border border-line px-3 py-2 text-sm"
            />
          </div>
          {owners.isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
          {owners.isError && <EmptyState title="Could not load owners" />}
          {!owners.isLoading && filteredOwners.length === 0 && (
            <EmptyState title="No owners yet" description="Create the first PG owner account using the form." />
          )}
          <div className="space-y-3">
            {filteredOwners.map((o) => (
              <OwnerRow key={o.owner_id} owner={o} onUpdated={() => owners.refetch()} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function OwnerRow({
  owner,
  onUpdated,
}: {
  owner: {
    owner_id: string;
    full_name: string;
    email: string;
    phone: string;
    business_name: string | null;
    is_active: boolean;
    property_count: number;
  };
  onUpdated: () => void;
}) {
  const [showSubOwners, setShowSubOwners] = useState(false);
  const toggle = useMutation({
    mutationFn: () => updateOwnerAccount(owner.owner_id, { isActive: !owner.is_active }),
    onSuccess: onUpdated,
  });

  const subOwnerApi = {
    list: () => fetchAdminSubOwners(owner.owner_id),
    listModules: () => fetchAdminSubOwnerModules(owner.owner_id),
    listProperties: async () => {
      const rows = await fetchAdminProperties();
      return rows
        .filter((p) => p.owner_id === owner.owner_id)
        .map((p) => ({ propertyId: p.property_id, propertyName: p.property_name }));
    },
    create: (body: {
      fullName: string;
      email: string;
      password: string;
      navKeys: string[];
      propertyIds?: string[];
    }) => createAdminSubOwner(owner.owner_id, body),
    update: (
      subOwnerId: string,
      body: {
        fullName?: string;
        password?: string;
        navKeys?: string[];
        propertyIds?: string[];
        isActive?: boolean;
      },
    ) => updateAdminSubOwner(owner.owner_id, subOwnerId, body),
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-ink">{owner.full_name}</p>
          <p className="text-xs text-ink-muted">
            {owner.email} · {owner.phone}
            {owner.business_name ? ` · ${owner.business_name}` : ''}
          </p>
          <p className="mt-1 text-xs text-ink-faint">{owner.property_count} properties</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={owner.is_active ? 'success' : 'danger'}>{owner.is_active ? 'Active' : 'Disabled'}</Badge>
          <Button size="sm" variant="secondary" onClick={() => setShowSubOwners((v) => !v)}>
            <Users size={14} className="mr-1" />
            {showSubOwners ? 'Hide sub-owners' : 'Sub-owners'}
          </Button>
          <Button size="sm" variant="secondary" disabled={toggle.isPending} onClick={() => toggle.mutate()}>
            {owner.is_active ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      </div>
      {showSubOwners && (
        <SubOwnerManagePanel
          api={subOwnerApi}
          queryKey={['admin-sub-owners', owner.owner_id]}
          description="Add delegated logins for this PG owner with limited menu access."
        />
      )}
    </Card>
  );
}
