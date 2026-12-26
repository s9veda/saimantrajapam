import type { Env } from './env';
import { json } from './http';

/**
 * Returns a response that refuses the request unless the caller is a signed-in Sai Commons
 * administrator, or `null` when they are.
 */
export async function refuseNonAdmin(request: Request, env: Env): Promise<Response | null> {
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
  const body = response.ok ? await response.json().catch(() => null) as { user?: { role?: unknown } } | null : null;
  if (!body && response.status !== 403) return unavailable();
  return body?.user?.role === 'admin' ? null : json(403, { error: 'Only administrators can see this' });
}
