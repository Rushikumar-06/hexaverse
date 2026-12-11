'use client';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../ConfirmDialog';
import { api } from '../api';

export function DeleteOldLogs({ count, days }: { count: number; days: number }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      destructive
      trigger={<><Trash2 aria-hidden />Delete {count} old {count === 1 ? 'entry' : 'entries'}</>}
      title="Delete old log entries?"
      description={`This permanently deletes the ${count} volunteer log ${count === 1 ? 'entry' : 'entries'} older than ${days} days. Newer entries are kept.`}
      confirmLabel="Delete entries"
      onConfirm={async () => {
        const { deleted } = await api<{ deleted: number }>('/api/admin/volunteers/logs', 'DELETE');
        toast.success(`${deleted} log ${deleted === 1 ? 'entry' : 'entries'} deleted`);
        router.refresh();
      }}
    />
  );
}
