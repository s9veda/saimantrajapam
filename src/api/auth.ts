import type { Env } from './env';
import { json } from './http';

export interface Caller {
  id: string;
  isAdmin: boolean;
  /** Sai Commons center IDs the caller edits. */
  editorFor: number[];
}

/** Asks Sai Commons who is calling. Returns a response that refuses the request when nobody is signed in. */
export async function requireCaller(request: Request, env: Env): Promise<Caller | Response> {
  const authorization = request.headers.get('authorization');
  if (!authorization) return json(401, { error: 'Sign in to continue' });
  // Sai Commons binds a token to the app's API key, so forward the caller's own.
  const apiKey = request.headers.get('x-api-key');
  const base = (env.SAICOMMONS_API_URL || 'https://saicommons-api.s9veda.org').replace(/\/+$/, '');
  const unavailable = () => json(503, { error: 'Sign-in could not be checked. Try again.' });
  let response: Response;
  try {
    response = await fetch(`${base}/v1/session`, { headers: { authorization, ...(apiKey ? { 'x-api-key': apiKey } : {}) } });
  } catch {
    return unavailable();
  }
  if (response.status === 401) return json(401, { error: 'Sign in again to continue' });
  if (response.status === 403) return json(403, { error: 'Your account cannot do this' });
  const body = response.ok
    ? await response.json().catch(() => null) as { user?: { id?: unknown; role?: unknown; editor_for?: unknown } } | null
    : null;
  const user = body?.user;
  if (!user || typeof user.id !== 'string') return unavailable();
  return {
    id: user.id,
    isAdmin: user.role === 'admin',
    editorFor: Array.isArray(user.editor_for) ? user.editor_for.filter((id): id is number => Number.isInteger(id)) : [],
  };
}
