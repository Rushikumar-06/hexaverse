// Client helper for the admin Route Handlers: JSON in/out, readable errors.
export class ApiError extends Error {
  constructor(message: string, public fields: Record<string, string> = {}, public status = 0) {
    super(message);
  }
}

type Issue = { path?: (string | number)[]; message: string };

export async function api<T = unknown>(path: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (res.ok) return data as T;
  // Session ended: full reload to the login page drops all client state.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (res.status === 401) window.location.assign('/admin/login');
  const issues: Issue[] = data?.issues ?? [];
  const fields = Object.fromEntries(issues.filter((i) => i.path?.length).map((i) => [String(i.path![0]), i.message]));
  throw new ApiError(issues.length ? 'Fix the highlighted fields.' : (data?.error ?? 'Something went wrong. Try again.'), fields, res.status);
}

export const formObject = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>;

/** Toast for a DELETE that may leave image cleanup for the operator (`{ complete: false }`). */
export async function deleteWithToast(path: string, name: string, toast: { success(m: string): unknown; warning(m: string): unknown }) {
  const r = await api<{ complete?: boolean } | null>(path, 'DELETE');
  if (r?.complete === false) toast.warning(`${name} deleted. Some images are still being removed; the Super Admin dashboard shows this until it finishes.`);
  else toast.success(`${name} deleted`);
}
