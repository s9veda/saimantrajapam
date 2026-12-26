import type { TursoEnv } from './turso';

export interface Env extends TursoEnv {
  ALLOWED_ORIGINS?: string;
  /** Shared with Sai Commons to authorize `/account-cleanup`. */
  ACCOUNT_CLEANUP_SECRET?: string;
  /** Where administrator sign-ins are verified; defaults to production Sai Commons. */
  SAICOMMONS_API_URL?: string;
}
