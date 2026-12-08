import type { TursoEnv } from './turso';

export interface Env extends TursoEnv {
  ALLOWED_ORIGINS?: string;
}
