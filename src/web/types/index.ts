
export interface DailyCount {
  date: string;
  count: number;
}

export interface AggregateData {
  total: number;
  daily: DailyCount[];
}

export interface LocationStats {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  users: number;
  chants: number;
}

export interface AdminLocations {
  users: number;
  chants: number;
  unmappedChants: number;
  locations: LocationStats[];
}

export type { User as SaiCommonsUser } from '@saicommons/drawer';

export interface SubmitPayload {
  user_id?: string | null;
  name: string | null;
  date: string;
  count: number;
}

export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: string; status?: number };
