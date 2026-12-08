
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

export interface SaiCommonsUser {
  id: string;
  email: string | null;
  name: string;
  gender: string | null;
  associated_centers: number[];
  is_admin: boolean;
  editor_for: number[];
  role: 'admin' | 'editor' | 'viewer';
}

export interface SaiCommonsCenter {
  id: number;
  name: string;
  badge_text_color: string;
  editor_ids: string[];
  member_count: number;
}

export interface SaiCommonsUserInput {
  email?: string;
  name: string;
  gender: string | null;
  is_admin: boolean;
  associated_centers: number[];
  editor_for: number[];
}

export interface SaiCommonsGenders {
  Male: 'Male';
  Female: 'Female';
  Boy: 'Boy';
  Girl: 'Girl';
  Other: 'Other';
}

export const SAICOMMONS_GENDERS: SaiCommonsGenders = {
  Male: 'Male',
  Female: 'Female',
  Boy: 'Boy',
  Girl: 'Girl',
  Other: 'Other',
};

export interface SubmitPayload {
  user_id?: string | null;
  name: string | null;
  date: string;
  count: number;
}

export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: string; status?: number };
