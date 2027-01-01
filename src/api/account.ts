import type { Env } from './env';
import { equalSecret, json, readJson } from './http';
import { query } from './turso';

/**
 * Called by Sai Commons before it permanently deletes a user. Unlinks their chant counts: the counts and
 * approximate locations stay in the totals, without user ID, name, or IP address. Safe to repeat.
 */
export async function cleanUpAccount(req: Request, env: Env): Promise<Response> {
  if (!env.ACCOUNT_CLEANUP_SECRET) return json(503, { error: 'Account cleanup is not configured' });
  if (!(await equalSecret(req.headers.get('x-account-cleanup-secret'), env.ACCOUNT_CLEANUP_SECRET))) {
    return json(401, { error: 'Unauthorized' });
  }
  const body = await readJson(req);
  const userId = typeof body?.user_id === 'string' ? body.user_id.trim() : '';
  if (!userId) return json(400, { error: 'user_id is required' });
  try {
    await query(env, 'UPDATE chants SET user_id = NULL, name = NULL, ip = NULL, device_id = NULL WHERE user_id = ?', [userId]);
    await query(env, 'UPDATE initiatives SET created_by = NULL WHERE created_by = ?', [userId]);
    return json(200, { ok: true });
  } catch (err) {
    console.error('account cleanup error', err instanceof Error ? err.message : err);
    return json(500, { error: 'Internal server error' });
  }
}
