import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  createTenantComplaint,
  fetchComplaintCategories,
  fetchTenantComplaints,
  submitTenantComplaintFeedback,
} from '../../api/queries';
import { TenantHouseFeedbackForm } from '../../components/complaints/TenantHouseFeedbackForm';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { getApiErrorMessage } from '../../lib/api';

export function TenantComplaintsPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState<string>();

  const complaints = useQuery({ queryKey: ['tenant-complaints'], queryFn: fetchTenantComplaints });
  const categories = useQuery({
    queryKey: ['complaint-categories'],
    queryFn: fetchComplaintCategories,
    enabled: open,
  });

  const create = useMutation({
    mutationFn: createTenantComplaint,
    onSuccess: () => {
      setOpen(false);
      setTitle('');
      setDescription('');
      setCategoryId('');
      void queryClient.invalidateQueries({ queryKey: ['tenant-complaints'] });
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Could not submit complaint.')),
  });

  const submitFeedback = useMutation({
    mutationFn: ({
      complaintId,
      body,
    }: {
      complaintId: string;
      body: { rating: number; comments: string; tags?: string[] };
    }) => submitTenantComplaintFeedback(complaintId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tenant-complaints'] });
      void queryClient.invalidateQueries({ queryKey: ['tenant-notifications'] });
    },
    onError: (err) => setError(getApiErrorMessage(err, 'Could not submit feedback.')),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">Complaints</h1>
          <p className="text-sm text-ink-muted">Report issues to your PG owner.</p>
        </div>
        <Button variant="secondary" onClick={() => setOpen((v) => !v)}>
          {open ? 'Cancel' : 'New'}
        </Button>
      </div>

      {open ? (
        <Card className="space-y-3">
          <select
            className="w-full rounded-xl border border-line px-3 py-3 text-sm outline-none focus:border-brand"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">Select category</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.category_id} value={c.category_id}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            className="w-full rounded-xl border border-line px-3 py-3 text-sm outline-none focus:border-brand"
            placeholder="Short title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="min-h-24 w-full rounded-xl border border-line px-3 py-3 text-sm outline-none focus:border-brand"
            placeholder="Describe the issue"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Button
            className="w-full"
            disabled={create.isPending || !categoryId || title.length < 3 || description.length < 10}
            onClick={() => create.mutate({ categoryId, title, description })}
          >
            Submit complaint
          </Button>
        </Card>
      ) : null}

      {complaints.isLoading ? (
        <p className="text-sm text-ink-muted">Loading…</p>
      ) : (
        <div className="space-y-3">
          {(complaints.data ?? []).map((c) => (
            <Card key={c.complaint_id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ink">{c.title}</p>
                  <p className="text-xs text-ink-muted">
                    {c.category} · {c.property_name}
                  </p>
                </div>
                <span className="rounded-lg bg-paper px-2 py-1 text-[10px] font-bold uppercase text-ink-muted">
                  {c.status}
                </span>
              </div>
              {c.latest_update ? (
                <div className="mt-3 rounded-xl border border-brand/20 bg-brand-soft/40 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-brand">Owner reply</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{c.latest_update}</p>
                </div>
              ) : null}
              {c.feedback_required ? (
                <div className="mt-3 rounded-xl border border-success/25 bg-success/5 p-3">
                  <TenantHouseFeedbackForm
                    title="How was this handled?"
                    description="Your feedback is sent to nexStayIn admin for PG quality monitoring."
                    disabled={submitFeedback.isPending}
                    onSubmit={async (body) => {
                      setError(undefined);
                      await submitFeedback.mutateAsync({ complaintId: c.complaint_id, body });
                    }}
                  />
                </div>
              ) : null}
              {c.house_feedback ? (
                <div className="mt-3 rounded-xl border border-line bg-paper/60 p-3 text-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">
                    Your feedback submitted
                  </p>
                  <p className="mt-1 font-medium text-ink">{c.house_feedback.rating}/5 stars</p>
                  <p className="mt-1 text-ink-muted">{c.house_feedback.comments}</p>
                </div>
              ) : null}
            </Card>
          ))}
          {!complaints.data?.length ? (
            <Card>
              <p className="text-sm text-ink-muted">No complaints yet.</p>
            </Card>
          ) : null}
        </div>
      )}

      {error ? <p className="text-sm text-rust">{error}</p> : null}
    </div>
  );
}
