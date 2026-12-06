'use client';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../ConfirmDialog';
import { api } from '../api';

export function DeleteButton({ endpoint, name, description, confirmLabel }: { endpoint: string; name: string; description: string; confirmLabel: string }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      destructive
      quiet
      trigger={<><Trash2 aria-hidden />Delete<span className="sr-only"> {name}</span></>}
      title={`Delete ${name}?`}
      description={description}
      confirmLabel={confirmLabel}
      onConfirm={async () => {
        await api(endpoint, 'DELETE');
        toast.success(`${name} deleted`);
        router.refresh();
      }}
    />
  );
}
