import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, UserPlus } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { SUB_OWNER_NAV_MODULES, type SubOwnerRow } from '../../types/subOwner';

type SubOwnerApi = {
  list: () => Promise<SubOwnerRow[]>;
  listModules: () => Promise<{ key: string; label: string; description: string }[]>;
  listProperties?: () => Promise<{ propertyId: string; propertyName: string }[]>;
  create: (body: {
    fullName: string;
    email: string;
    password: string;
    navKeys: string[];
    propertyIds?: string[];
  }) => Promise<SubOwnerRow & { temporary_password?: string }>;
  update: (
    subOwnerId: string,
    body: {
      fullName?: string;
      password?: string;
      navKeys?: string[];
      propertyIds?: string[];
      isActive?: boolean;
    },
  ) => Promise<SubOwnerRow>;
};

type Props = {
  api: SubOwnerApi;
  queryKey: string[];
  title?: string;
  description?: string;
};

export function SubOwnerManagePanel({ api, queryKey, title, description }: Props) {
  const queryClient = useQueryClient();
  const subOwners = useQuery({ queryKey, queryFn: api.list });
  const modules = useQuery({ queryKey: [...queryKey, 'modules'], queryFn: api.listModules });
  const properties = useQuery({
    queryKey: [...queryKey, 'properties'],
    queryFn: () => api.listProperties!(),
    enabled: Boolean(api.listProperties),
  });

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [navKeys, setNavKeys] = useState<string[]>(['dashboard', 'tenants']);
  const [propertyIds, setPropertyIds] = useState<string[]>([]);
  const [createdCreds, setCreatedCreds] = useState<{ email: string; password: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);

  const moduleOptions = modules.data ?? SUB_OWNER_NAV_MODULES;
  const propertyOptions = properties.data ?? [];

  const create = useMutation({
    mutationFn: () =>
      api.create({
        fullName,
        email,
        password,
        navKeys,
        ...(propertyOptions.length ? { propertyIds } : {}),
      }),
    onSuccess: (data) => {
      if (data.email && data.temporary_password) {
        setCreatedCreds({ email: data.email, password: data.temporary_password });
      }
      setFullName('');
      setEmail('');
      setPassword('');
      setPropertyIds([]);
      queryClient.invalidateQueries({ queryKey });
    },
  });

  function toggleNavKey(key: string) {
    setNavKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }

  function togglePropertyId(id: string) {
    setPropertyIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  async function copyCreds() {
    if (!createdCreds) return;
    await navigator.clipboard.writeText(
      `nexStayIn sub-owner login\nEmail: ${createdCreds.email}\nPassword: ${createdCreds.password}\nURL: ${window.location.origin}/login?intent=owner`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      {(title || description) && (
        <div>
          {title && <h3 className="font-display font-bold text-ink">{title}</h3>}
          {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
        </div>
      )}

      <Card className="space-y-4">
        <h4 className="flex items-center gap-2 font-semibold text-ink">
          <UserPlus size={18} className="text-brand" />
          Add sub-owner
        </h4>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Full name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input
              label="Login email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Input
            label="Password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="Unique login for this sub-owner only."
          />

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink">Visible sections</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {moduleOptions.map((mod) => (
                <label
                  key={mod.key}
                  className="flex cursor-pointer items-start gap-2 rounded-xl border border-line px-3 py-2.5 text-sm hover:border-brand/40"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={navKeys.includes(mod.key)}
                    onChange={() => toggleNavKey(mod.key)}
                  />
                  <span>
                    <span className="font-medium text-ink">{mod.label}</span>
                    <span className="block text-xs text-ink-muted">{mod.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {propertyOptions.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-ink">Property access</legend>
              <p className="mb-2 text-xs text-ink-muted">
                Leave all unchecked to allow every property. Select specific properties to restrict
                access.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {propertyOptions.map((p) => (
                  <label
                    key={p.propertyId}
                    className="flex cursor-pointer items-start gap-2 rounded-xl border border-line px-3 py-2.5 text-sm hover:border-brand/40"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={propertyIds.includes(p.propertyId)}
                      onChange={() => togglePropertyId(p.propertyId)}
                    />
                    <span className="font-medium text-ink">{p.propertyName}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <Button type="submit" disabled={create.isPending || navKeys.length === 0}>
            {create.isPending ? 'Creating…' : 'Create sub-owner'}
          </Button>
          {create.isError && (
            <p className="text-sm text-rust">Could not create sub-owner. Email may already exist.</p>
          )}
        </form>

        {createdCreds && (
          <div className="rounded-xl border border-brand/30 bg-brand-soft p-4 text-sm">
            <p className="font-semibold text-brand">Sub-owner created</p>
            <p className="mt-2">
              Email: <strong>{createdCreds.email}</strong>
            </p>
            <p>
              Password: <strong>{createdCreds.password}</strong>
            </p>
            <Button type="button" variant="secondary" size="sm" className="mt-3 gap-1" onClick={copyCreds}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy credentials'}
            </Button>
          </div>
        )}
      </Card>

      <div className="space-y-3">
        <h4 className="font-semibold text-ink">Team members</h4>
        {subOwners.isLoading && <p className="text-sm text-ink-muted">Loading…</p>}
        {(subOwners.data ?? []).length === 0 && !subOwners.isLoading && (
          <p className="text-sm text-ink-muted">No sub-owners yet.</p>
        )}
        {(subOwners.data ?? []).map((row) => (
          <SubOwnerRowEditor
            key={row.sub_owner_id}
            row={row}
            api={api}
            queryKey={queryKey}
            propertyOptions={propertyOptions}
          />
        ))}
      </div>
    </div>
  );
}

function SubOwnerRowEditor({
  row,
  api,
  queryKey,
  propertyOptions,
}: {
  row: SubOwnerRow;
  api: SubOwnerApi;
  queryKey: string[];
  propertyOptions: { propertyId: string; propertyName: string }[];
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(row.full_name);
  const [password, setPassword] = useState('');
  const [navKeys, setNavKeys] = useState(row.nav_keys);
  const [propertyIds, setPropertyIds] = useState(row.property_ids ?? []);

  const modules = useQuery({ queryKey: [...queryKey, 'modules'], queryFn: api.listModules });
  const moduleOptions = modules.data ?? SUB_OWNER_NAV_MODULES;

  const labels = useMemo(
    () =>
      row.nav_keys
        .map((k) => moduleOptions.find((m) => m.key === k)?.label ?? k)
        .join(', '),
    [row.nav_keys, moduleOptions],
  );

  const propertyLabel = useMemo(() => {
    const ids = row.property_ids ?? [];
    if (!ids.length) return 'All properties';
    return ids
      .map((id) => propertyOptions.find((p) => p.propertyId === id)?.propertyName ?? id)
      .join(', ');
  }, [row.property_ids, propertyOptions]);

  const save = useMutation({
    mutationFn: () =>
      api.update(row.sub_owner_id, {
        fullName,
        navKeys,
        ...(propertyOptions.length ? { propertyIds } : {}),
        ...(password ? { password } : {}),
      }),
    onSuccess: () => {
      setPassword('');
      setEditing(false);
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const toggleActive = useMutation({
    mutationFn: () => api.update(row.sub_owner_id, { isActive: !row.is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  if (!editing) {
    return (
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-ink">{row.full_name}</p>
          <p className="text-xs text-ink-muted">{row.email}</p>
          <p className="mt-1 text-xs text-ink-faint">Access: {labels || '—'}</p>
          {propertyOptions.length > 0 && (
            <p className="text-xs text-ink-faint">Properties: {propertyLabel}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={row.is_active ? 'success' : 'danger'}>{row.is_active ? 'Active' : 'Disabled'}</Badge>
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            Edit access
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={toggleActive.isPending}
            onClick={() => toggleActive.mutate()}
          >
            {row.is_active ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="space-y-3">
      <Input label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <Input
        label="New password (optional)"
        type="password"
        minLength={8}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">Visible sections</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {moduleOptions.map((mod) => (
            <label
              key={mod.key}
              className="flex cursor-pointer items-start gap-2 rounded-xl border border-line px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                className="mt-0.5"
                checked={navKeys.includes(mod.key)}
                onChange={() =>
                  setNavKeys((prev) =>
                    prev.includes(mod.key) ? prev.filter((k) => k !== mod.key) : [...prev, mod.key],
                  )
                }
              />
              <span>{mod.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {propertyOptions.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Property access</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {propertyOptions.map((p) => (
              <label
                key={p.propertyId}
                className="flex cursor-pointer items-start gap-2 rounded-xl border border-line px-3 py-2 text-sm"
              >
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={propertyIds.includes(p.propertyId)}
                  onChange={() =>
                    setPropertyIds((prev) =>
                      prev.includes(p.propertyId)
                        ? prev.filter((id) => id !== p.propertyId)
                        : [...prev, p.propertyId],
                    )
                  }
                />
                <span>{p.propertyName}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="flex gap-2">
        <Button size="sm" disabled={save.isPending || navKeys.length === 0} onClick={() => save.mutate()}>
          Save
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
    </Card>
  );
}
