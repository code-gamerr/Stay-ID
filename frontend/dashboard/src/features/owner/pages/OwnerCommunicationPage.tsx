import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { DataTable } from '../../../components/ui/DataTable';
import { fetchAnnouncements, createAnnouncement } from '../../../api/queries';

export function OwnerCommunicationPage() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const list = useQuery({ queryKey: ['announcements'], queryFn: fetchAnnouncements });
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: () => createAnnouncement({ title, body }),
    onSuccess: () => {
      setTitle('');
      setBody('');
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Communication center" description="Building-wide announcements." />
      <Card className="space-y-3">
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input label="Message" value={body} onChange={(e) => setBody(e.target.value)} />
        <Button onClick={() => create.mutate()} disabled={create.isPending}>Publish</Button>
      </Card>
      <Card>
        <DataTable
          columns={[
            { key: 'title', header: 'Title' },
            { key: 'publishedAt', header: 'Published', render: (r) => String(r.publishedAt ?? '—') },
          ]}
          rows={(list.data as Record<string, unknown>[]) ?? []}
          emptyMessage="No announcements"
        />
      </Card>
    </div>
  );
}
