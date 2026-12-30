import { getToken, loadToken } from '@saicommons/drawer';
import { SAICOMMONS_API_KEY } from '@/services/saicommons';
import type { AdminLocations, AggregateData, DailyCount, ApiResponse, SubmitPayload } from '@/types';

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

export const api = {
  fetchAdminLocations: async () => request<AdminLocations>('/admin/locations', { headers: await authHeaders() }),

  fetchAggregates: () => savedRequest<AggregateData>('/aggregate'),

  fetchUserDaily: (userId: string | null) => savedRequest<{ daily: DailyCount[] }>(
    userId ? `/daily?user_id=${encodeURIComponent(userId)}` : '/daily?anonymous=true',
  ),

  submitJapam: (payload: SubmitPayload) => request<unknown>('/submit', post(payload)),
};
