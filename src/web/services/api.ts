import { getToken, loadToken } from '@saicommons/drawer';
import { SAICOMMONS_API_KEY } from '@/services/saicommons';
import type { AdminLocations, AggregateData, DailyCount, ApiResponse, Initiative, InitiativeInput, SubmitPayload } from '@/types';

import { savedResponse, saveResponse } from './savedResponses';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://saimantrajapam-api.s9veda.org'
).replace(/\/+$/, '');

async function request<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const { headers, ...init } = options;
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, status: response.status, error: typeof data?.error === 'string' ? data.error : `HTTP ${response.status}` };
    }
    return { ok: true, data: data as T };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Network error' };
  }
}

/** A read that falls back to its last answer when the API cannot be reached. */
async function savedRequest<T>(path: string): Promise<ApiResponse<T>> {
  const result = await request<T>(path);
  if (result.ok) {
    await saveResponse(path, result.data);
    return result;
  }
  if (result.status && result.status < 500) return result;
  const saved = await savedResponse<T>(path);
  return saved ? { ok: true, data: saved } : result;
}

const post = (body: unknown) => ({ method: 'POST', body: JSON.stringify(body) });

/** Headers that let the API confirm with Sai Commons who is asking. */
async function authHeaders(): Promise<Record<string, string>> {
  const token = getToken() ?? (await loadToken());
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(SAICOMMONS_API_KEY ? { 'X-API-Key': SAICOMMONS_API_KEY } : {}),
  };
}

const change = async (method: 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown) => request<unknown>(path, {
  method,
  headers: await authHeaders(),
  ...(body ? { body: JSON.stringify(body) } : {}),
});

export const api = {
  fetchInitiatives: () => request<{ initiatives: Initiative[] }>('/initiatives'),

  createInitiative: (input: Partial<InitiativeInput>) => change('POST', '/initiatives', input),

  updateInitiative: (id: string, input: Partial<InitiativeInput>) => change('PATCH', `/initiatives/${encodeURIComponent(id)}`, input),

  deleteInitiative: (id: string) => change('DELETE', `/initiatives/${encodeURIComponent(id)}`),

  fetchAdminLocations: async (initiativeId?: string | null) => request<AdminLocations>(
    initiativeId ? `/admin/locations?initiative_id=${encodeURIComponent(initiativeId)}` : '/admin/locations',
    { headers: await authHeaders() },
  ),

  /** The list for submitting and browsing; kept for offline use. `fetchInitiatives` is always fresh. */
  fetchSavedInitiatives: () => savedRequest<{ initiatives: Initiative[] }>('/initiatives'),

  fetchAggregates: (initiativeId?: string | null) => savedRequest<AggregateData>(
    initiativeId ? `/aggregate?initiative_id=${encodeURIComponent(initiativeId)}` : '/aggregate',
  ),

  fetchUserDaily: (userId: string | null, initiativeId?: string | null) => savedRequest<{ daily: DailyCount[] }>(
    `/daily?${userId ? `user_id=${encodeURIComponent(userId)}` : 'anonymous=true'}${initiativeId ? `&initiative_id=${encodeURIComponent(initiativeId)}` : ''}`,
  ),

  /** A signed-in person's token goes along, so a daily limit can be counted against their account. */
  submitJapam: async (payload: SubmitPayload) => request<unknown>('/submit', {
    ...post(payload),
    ...(payload.user_id ? { headers: await authHeaders() } : {}),
  }),
};
