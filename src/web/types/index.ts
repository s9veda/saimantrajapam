
export interface DailyCount {
  date: string;
  count: number;
}

export interface LocationData {
  city?: string;
  country?: string;
  latitude: number;
  longitude: number;
  count: number;
}

export interface AggregateData {
  total: number;
  daily: DailyCount[];
  locations: LocationData[];
}

export type { User as SaiCommonsUser } from '@saicommons/drawer';

export interface SubmitPayload {
  user_id?: string | null;
  name: string | null;
  date: string;
  count: number;
}

export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: string; status?: number };
