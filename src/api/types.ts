export interface DailyCount {
  date: string;
  count: number;
}

export interface LocationCount {
  country: string;
  city: string;
  latitude: number;
  longitude: number;
  count: number;
}

/** GET /aggregate */
export interface AggregateResponse {
  ok: true;
  total: number;
  daily: DailyCount[];
  locations: LocationCount[];
}

export interface SubmitRequest {
  user_id?: string | null;
  name?: string | null;
  date: string;
  count: number | string;
}
export interface InsertedChant {
  id: string;
  user_id: string | null;
  name: string | null;
  date: string;
  count: number;
  ip: string | null;
  country: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface SubmitResponse {
  ok: true;
  inserted: InsertedChant[];
}
