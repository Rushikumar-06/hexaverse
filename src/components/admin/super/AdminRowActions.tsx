'use client';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '../ConfirmDialog';
import { selectClass } from '../FormField';
import { api } from '../api';
import type { BranchOption } from './AdminCreateForm';

export function AdminRowActions({ admin, branches }: { admin: { id: string; name: string; active: boolean; branchId: string; branchName: string }; branches: BranchOption[] }) {
  const router = useRouter();
  const patch = async (body: object, msg: string) => {
    await api(`/api/admin/users/${admin.id}`, 'PATCH', body);
    toast.success(msg);
    router.refresh();
  };
  const others = branches.filter((b) => b.id !== admin.branchId);

  return (
    <div className="flex flex-wrap gap-2 md:justify-end">
      <ConfirmDialog
        trigger="Set password"
        title={`Set a new password for ${admin.name}`}
        description={`${admin.name} is signed out everywhere and must use the new password from now on.`}
        confirmLabel="Set password"
        onConfirm={async (f) => {
          await api(`/api/admin/users/${admin.id}/reset-password`, 'POST', { password: f.get('password') });
          toast.success(`Password changed for ${admin.name}`);
        }}
      >
        <label className="grid gap-1.5 text-sm font-semibold">
          New password (6+ characters)
          <Input name="password" type="text" required minLength={6} maxLength={200} autoComplete="new-password" spellCheck={false} />
        </label>
      </ConfirmDialog>
      {admin.active && others.length > 0 && (
        <ConfirmDialog
          trigger="Move"
          title={`Move ${admin.name} to another branch`}
          description={`${admin.name} loses access to ${admin.branchName} immediately and is signed out.`}
          confirmLabel="Move admin"
          onConfirm={(f) => patch({ branchId: f.get('branchId') }, `${admin.name} moved`)}
        >
          <label className="grid gap-1.5 text-sm font-semibold">
            New branch
            <select name="branchId" required defaultValue="" className={selectClass}>
              <option value="" disabled>Choose a branch</option>
              {others.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        </ConfirmDialog>
      )}
      {admin.active ? (
        <ConfirmDialog
          destructive
          quiet
          trigger="Deactivate"
          title={`Deactivate ${admin.name}?`}
          description={`${admin.name} is signed out now and can’t sign in to ${admin.branchName} until reactivated. Their past points entries stay in the history.`}
          confirmLabel="Deactivate"
          onConfirm={() => patch({ active: false }, `${admin.name} deactivated`)}
        />
      ) : (
        <ConfirmDialog
          trigger="Reactivate"
          title={`Reactivate ${admin.name}?`}
          description={`${admin.name} can sign in to ${admin.branchName} again with their current password.`}
          confirmLabel="Reactivate"
          onConfirm={() => patch({ active: true }, `${admin.name} reactivated`)}
        />
      )}
    </div>
  );
}
