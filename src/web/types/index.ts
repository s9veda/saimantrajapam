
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

export interface InitiativeInput {
  name: string;
  description: string;
  /** YYYY-MM-DD, or empty when that side is open. */
  start_date: string;
  end_date: string;
  goal: number | null;
  max_per_day: number | null;
  center_id: number | null;
  archived: boolean;
}

export interface Initiative extends InitiativeInput {
  id: string;
  total: number;
  entries: number;
}

export type { User as SaiCommonsUser } from '@saicommons/drawer';

export interface SubmitPayload {
  initiative_id?: string;
  device_id?: string;
  user_id?: string | null;
  name: string | null;
  date: string;
  count: number;
}

export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: string; status?: number };
