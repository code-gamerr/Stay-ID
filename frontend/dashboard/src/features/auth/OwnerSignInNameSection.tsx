import { User } from 'lucide-react';

export function OwnerSignInNameSection({
  fullName,
  businessName,
  loading,
}: {
  fullName?: string | null;
  businessName?: string | null;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
        <p className="text-sm text-stone-500">Looking up account…</p>
      </div>
    );
  }

  if (!fullName) {
    return (
      <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50/80 px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-wide text-stone-500">Name</p>
        <p className="mt-1 text-sm text-stone-500">Enter your email to load your account name.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-gradient-to-br from-brand-soft/80 to-stone-50 px-4 py-3">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand shadow-sm">
          <User size={18} />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-stone-500">Name</p>
          <p className="font-semibold text-stone-900">{fullName}</p>
          {businessName && <p className="text-sm text-stone-600">{businessName}</p>}
        </div>
      </div>
    </div>
  );
}
