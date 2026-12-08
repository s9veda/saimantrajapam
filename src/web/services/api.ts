import type { AggregateData, DailyCount, ApiResponse, SubmitPayload } from '@/types';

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

const post = (body: unknown) => ({ method: 'POST', body: JSON.stringify(body) });

export const api = {
  fetchAggregates: () => request<AggregateData>('/aggregate'),

  fetchUserDaily: (userId: string | null) => request<{ daily: DailyCount[] }>(
    userId ? `/daily?user_id=${encodeURIComponent(userId)}` : '/daily?anonymous=true',
  ),

  submitJapam: (payload: SubmitPayload) => request<unknown>('/submit', post(payload)),
};
