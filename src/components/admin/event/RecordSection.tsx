'use client';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ConfirmDialog } from '../ConfirmDialog';
import { FormField, fieldProps, selectClass } from '../FormField';
import { api, ApiError } from '../api';
import { ImageUpload } from './ImageUpload';

export type Field = {
  name: string;
  label: string;
  kind?: 'text' | 'textarea' | 'slug' | 'colour' | 'select' | 'image' | 'checkbox' | 'date';
  options?: { value: string; label: string }[];
  required?: boolean;
  max?: number;
  hint?: string;
  /** Initial value when creating. */
  initial?: string;
  /** 'create': only when creating. 'edit': only when editing. 'frozen': shown read-only when editing. */
  when?: 'create' | 'edit' | 'frozen';
  /** Only shown while this checkbox is ticked. A literal type: Tailwind needs the selector spelled out in RecordSection. */
  showIf?: 'autoFixtures';
};
export type Row = { id: string; name: string; values: Record<string, string | null>; cells: ReactNode[] };
type Scope = { branchId: string; eventId: string };

const toSlug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const textareaClass = 'rounded-md border-2 border-white/15 bg-raised px-3 py-2 text-white outline-none hover:border-white/30 focus-visible:border-gold focus-visible:ring-3 focus-visible:ring-ring/50 text-sm aria-invalid:border-destructive';

/** FormData → JSON body typed by the field list ('' → null for optional selects and images). */
function toBody(fields: Field[], f: FormData) {
  const body: Record<string, unknown> = {};
  for (const fl of fields) {
    if (fl.kind === 'checkbox') { body[fl.name] = f.has(fl.name); continue; }
    if (!f.has(fl.name)) continue;
    const v = String(f.get(fl.name) ?? '');
    if (fl.kind === 'select' || fl.kind === 'image' || fl.kind === 'date') body[fl.name] = v === '' ? null : v;
    else body[fl.name] = v;
  }
  return body;
}

function Fields({ fields, values, errors, editing, scope }: { fields: Field[]; values?: Row['values']; errors: Record<string, string>; editing: boolean; scope: Scope }) {
  const [slug, setSlug] = useState(String(values?.slug ?? ''));
  const [slugTouched, setSlugTouched] = useState(editing);
  return fields.map((fl) => {
    if (editing ? fl.when === 'create' : fl.when === 'edit') return null;
    const v = values ? values[fl.name] : fl.initial;
    const p = { ...fieldProps(fl.name, errors), required: fl.required };
    if (editing && fl.when === 'frozen')
      return (
        <FormField key={fl.name} id={fl.name} label={fl.label} hint={fl.hint}>
          <p id={fl.name} className="rounded-md bg-raised px-3 py-2 text-sm">{String(v ?? '')}</p>
        </FormField>
      );
    if (fl.kind === 'checkbox')
      return (
        <div key={fl.name} className="grid gap-1.5">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input {...p} type="checkbox" defaultChecked={v === 'true'} className="size-4 accent-gold" />{fl.label}
          </label>
          {fl.hint && <p id={`${fl.name}-msg`} className="text-sm text-muted">{fl.hint}</p>}
        </div>
      );
    if (fl.kind === 'image') return <ImageUpload key={fl.name} name={fl.name} label={fl.label} value={(v as string) ?? null} branchId={scope.branchId} eventId={scope.eventId} />;
    const control =
      fl.kind === 'textarea' ? <textarea {...p} rows={4} maxLength={fl.max} defaultValue={(v as string) ?? ''} className={textareaClass} />
      : fl.kind === 'select' ? (
        <select {...p} defaultValue={(v as string) ?? ''} className={selectClass}>
          <option value="">{fl.required ? 'Choose…' : 'None'}</option>
          {fl.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )
      : fl.kind === 'date' ? <Input {...p} type="date" defaultValue={(v as string) ?? ''} className="max-w-56" />
      : fl.kind === 'colour' ? <input key={String(v)} {...p} type="color" defaultValue={(v as string) ?? '#1d4ed8'} className="h-10 w-20 cursor-pointer rounded-md border-2 border-white/20 bg-surface p-1" />
      : fl.kind === 'slug' ? (
        <Input {...p} value={slug} maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Lowercase letters, numbers and single hyphens" onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }} />
      )
      : (
        <Input {...p} maxLength={fl.max} defaultValue={(v as string) ?? ''} autoComplete="off"
          onChange={fl.name === 'name' && !slugTouched ? (e) => setSlug(toSlug(e.target.value)) : undefined} />
      );
    const field = <FormField key={fl.name} id={fl.name} label={fl.label} hint={fl.hint} error={errors[fl.name]}>{control}</FormField>;
    return fl.showIf === 'autoFixtures' ? <div key={fl.name} className="hidden group-has-[[name=autoFixtures]:checked]:grid">{field}</div> : field;
  });
}

/** List + create + edit + delete for one simple event-scoped collection. */
export function RecordSection({
  noun, endpoint, columns, rows, fields, scope, empty, deleteNote,
}: {
  noun: string; endpoint: string; columns: string[]; rows: Row[]; fields: Field[]; scope: Scope; empty: string; deleteNote?: string;
}) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [open, setOpen] = useState(rows.length === 0);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setErrors({});
    setSummary(null);
    try {
      await api(endpoint, 'POST', toBody(fields, new FormData(e.currentTarget)));
      toast.success(`${noun[0].toUpperCase() + noun.slice(1)} added`);
      setFormKey((k) => k + 1);
      router.refresh();
    } catch (err) {
      const ae = err as ApiError;
      setErrors(ae.fields ?? {});
      if (/slug/i.test(ae.message)) setErrors({ slug: ae.message });
      else setSummary(ae.message);
    } finally {
      setPending(false);
    }
  }

  const actions = (r: Row) => (
    <>
      <ConfirmDialog
        trigger={<><Pencil aria-hidden />Edit<span className="sr-only"> {r.name}</span></>}
        title={`Edit ${r.name}`}
        description={`Changes show on the public site as soon as you save.`}
        confirmLabel="Save changes"
        onConfirm={async (f) => {
          await api(`${endpoint}/${r.id}`, 'PATCH', toBody(fields.filter((fl) => !fl.when || fl.when === 'edit'), f));
          toast.success(`${r.name} saved`);
          router.refresh();
        }}
      >
        <div className="group grid max-h-[60vh] gap-4 overflow-y-auto pr-1">
          <Fields fields={fields} values={r.values} errors={{}} editing scope={scope} />
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        destructive
        quiet
        trigger={<><Trash2 aria-hidden />Delete<span className="sr-only"> {r.name}</span></>}
        title={`Delete ${r.name}?`}
        description={`This permanently deletes the ${noun} ${r.name}. ${deleteNote ?? ''}`}
        confirmLabel={`Delete ${noun}`}
        onConfirm={async () => {
          await api(`${endpoint}/${r.id}`, 'DELETE');
          toast.success(`${r.name} deleted`);
          router.refresh();
        }}
      />
    </>
  );

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="kicker text-[0.6875rem] text-muted">{rows.length} {rows.length === 1 ? noun : noun.endsWith('y') ? `${noun.slice(0, -1)}ies` : `${noun}s`}</p>
        {!open && <Button onClick={() => setOpen(true)}><Plus aria-hidden />Add {noun}</Button>}
      </div>
      {open && (
        <form key={formKey} onSubmit={create} className="group rounded-lg bg-surface ring-1 ring-white/8 grid max-w-2xl gap-5 p-4 sm:p-6" aria-label={`Add a ${noun}`}>
          <h2 className="display text-2xl">Add a {noun}</h2>
          <Fields fields={fields} errors={errors} editing={false} scope={scope} />
          {summary && <p role="alert" className="text-sm font-semibold text-danger">{summary}</p>}
          <div className="flex gap-3">
            <Button type="submit" disabled={pending}>{pending ? 'Saving…' : `Add ${noun}`}</Button>
            {rows.length > 0 && <Button type="button" variant="outline" onClick={() => setOpen(false)}>Close</Button>}
          </div>
        </form>
      )}

      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-white/15 bg-surface p-8 text-center text-muted">{empty}</p>
      ) : (
        <>
        {/* Phones: one card per record, labelled fields instead of a sideways-scrolling table. */}
        <ul className="grid gap-3 sm:hidden">
          {rows.map((r) => (
            <li key={r.id} className="grid gap-3 rounded-lg bg-surface p-4 ring-1 ring-white/8">
              <div className="text-lg font-semibold">{r.cells[0]}</div>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
                {r.cells.slice(1).map((c, i) => c !== '' && c != null && (
                  <div key={i} className="contents">
                    <dt className="text-muted">{columns[i + 1]}</dt>
                    <dd className="wrap-anywhere">{c}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex gap-2 border-t border-white/8 pt-3">{actions(r)}</div>
            </li>
          ))}
        </ul>
        <div className="hidden min-w-0 overflow-x-auto rounded-lg bg-surface ring-1 ring-white/8 sm:block">
          <Table>
            <TableHeader className="bg-raised">
              <TableRow>{columns.map((c) => <TableHead key={c}>{c}</TableHead>)}<TableHead><span className="sr-only">Actions</span></TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  {r.cells.map((c, i) => <TableCell key={i} className={i < 2 ? undefined : 'min-w-40 whitespace-normal'}>{c}</TableCell>)}
                  <TableCell><div className="flex justify-end gap-2">{actions(r)}</div></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        </>
      )}
    </div>
  );
}
