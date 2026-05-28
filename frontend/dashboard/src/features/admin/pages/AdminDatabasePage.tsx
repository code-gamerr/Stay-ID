import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Database, Search } from 'lucide-react';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { DataTable } from '../../../components/ui/DataTable';
import { fetchAdminDbTable, fetchAdminDbTables } from '../../../api/queries';
import type { AdminDbTableMeta } from '../../../types/api';
import { cn } from '../../../lib/cn';

const DB_GROUPS = ['All', 'Auth', 'Identity', 'Property', 'Stay', 'Billing', 'Operations', 'Automation', 'Communication', 'Threat', 'Audit'] as const;
type DbGroup = (typeof DB_GROUPS)[number];

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') {
    const text = JSON.stringify(value);
    return text.length > 80 ? `${text.slice(0, 77)}…` : text;
  }
  return String(value);
}

function DbTableViewer({ table }: { table: AdminDbTableMeta }) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-db', table.key, debouncedSearch, page],
    queryFn: () => fetchAdminDbTable(table.key, { search: debouncedSearch || undefined, page, limit: 25 }),
  });

  const columns = useMemo(
    () =>
      (data?.columns ?? []).map((key) => ({
        key,
        header: key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()),
        render: (row: Record<string, unknown>) => (
          <span className="font-mono text-xs text-ink/85">{formatCell(row[key])}</span>
        ),
      })),
    [data?.columns],
  );

  return (
    <Card className="space-y-4" id={`db-table-${table.key}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">{table.label}</h3>
          <p className="text-xs text-ink-muted">
            {table.group} · {data ? `${data.total} row${data.total === 1 ? '' : 's'}` : '…'}
          </p>
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${table.label.toLowerCase()}…`}
            className="w-full rounded-xl border border-line bg-white py-2.5 pl-9 pr-3 text-sm text-ink shadow-sm placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
            aria-label={`Search ${table.label}`}
          />
        </div>
      </div>

      {isLoading && <p className="text-sm text-ink-muted">Loading records…</p>}
      {isError && <EmptyState title={`Could not load ${table.label}`} />}
      {!isLoading && !isError && data && (
        <>
          <DataTable columns={columns} rows={data.rows} emptyMessage="No matching records" />
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
              <p className="text-xs text-ink-muted">
                Page {data.page} of {data.totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

export function AdminDatabasePage() {
  const [group, setGroup] = useState<DbGroup>('All');
  const tablesQuery = useQuery({ queryKey: ['admin-db-tables'], queryFn: fetchAdminDbTables });

  const visibleTables = useMemo(() => {
    const list = tablesQuery.data ?? [];
    if (group === 'All') return list;
    return list.filter((t) => t.group === group);
  }, [tablesQuery.data, group]);

  const groupedCounts = useMemo(() => {
    const counts: Record<string, number> = { All: tablesQuery.data?.length ?? 0 };
    for (const table of tablesQuery.data ?? []) {
      counts[table.group] = (counts[table.group] ?? 0) + 1;
    }
    return counts;
  }, [tablesQuery.data]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Database browser"
        description="Read-only view of all platform tables — users, properties, stays, fraud, and audit data. Each section has its own search."
      />

      <Card className="flex flex-wrap gap-2 p-3">
        {DB_GROUPS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setGroup(item)}
            className={cn(
              'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
              group === item
                ? 'bg-brand text-white shadow-sm'
                : 'bg-paper text-ink-muted hover:bg-brand/10 hover:text-brand',
            )}
          >
            {item}
            <span className="ml-1 opacity-75">({groupedCounts[item] ?? 0})</span>
          </button>
        ))}
      </Card>

      {tablesQuery.isLoading && (
        <Card className="flex items-center gap-2 text-sm text-ink-muted">
          <Database size={16} />
          Loading table catalog…
        </Card>
      )}
      {tablesQuery.isError && <EmptyState title="Could not load database catalog" />}

      {!tablesQuery.isLoading && visibleTables.length === 0 && (
        <EmptyState title="No tables in this group" />
      )}

      <div className="space-y-6">
        {visibleTables.map((table) => (
          <DbTableViewer key={table.key} table={table} />
        ))}
      </div>
    </div>
  );
}
