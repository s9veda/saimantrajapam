import type { Env } from './env';

function matchesWildcardOrigin(pattern: string, origin: string): boolean {
  const match = /^(https?):\/\/(\*\.)?([a-z0-9.-]+)(?::(\*|[0-9]+))?$/i.exec(pattern);
  const hostname = match?.[3].toLowerCase();
  const validLabels = hostname?.split('.').every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label));
  const port = match?.[4];
  if (!match || !hostname || hostname.length > 253 || !validLabels || (!match[2] && port !== '*')
    || (port && port !== '*' && (port.length > 5 || Number(port) > 65535))) {
    console.error('Invalid wildcard pattern in ALLOWED_ORIGINS:', pattern);
    return false;
  }

  let allowed: URL;
  try {
    allowed = new URL(`${match[1]}://${hostname}${port && port !== '*' ? `:${port}` : ''}`);
  } catch {
    console.error('Invalid wildcard pattern in ALLOWED_ORIGINS:', pattern);
    return false;
  }
  if (allowed.hostname !== hostname) {
    console.error('Invalid wildcard pattern in ALLOWED_ORIGINS:', pattern);
    return false;
  }

  let requested: URL;
  try {
    requested = new URL(origin);
  } catch {
    return false;
  }
  if (requested.origin !== origin || requested.protocol !== allowed.protocol
    || (port !== '*' && requested.port !== allowed.port)) return false;
  if (requested.hostname === hostname) return true;
  if (!match[2] || !requested.hostname.endsWith(`.${hostname}`)) return false;
  const subdomain = requested.hostname.slice(0, -hostname.length - 1);
  return subdomain.length > 0 && !subdomain.includes('.');
}

export function corsHeaders(request: Request, env: Env): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key',
    'Access-Control-Max-Age': '86400',
  };
  const allowed = (env.ALLOWED_ORIGINS || '*')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowed.includes('*')) {
    headers['Access-Control-Allow-Origin'] = '*';
  } else {
    headers['Vary'] = 'Origin';
    const origin = request.headers.get('Origin');
    const isAllowed = origin && allowed.some((entry) => (
      entry.includes('*') ? matchesWildcardOrigin(entry, origin) : entry === origin
    ));
    if (origin && isAllowed) headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    const parsed = text ? JSON.parse(text) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Compares two secrets without leaking their contents through timing. */
export async function equalSecret(provided: string | null, expected: string): Promise<boolean> {
  if (!provided) return false;
  const digest = async (value: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
  const [a, b] = await Promise.all([digest(provided), digest(expected)]);
  return a.reduce((diff, byte, index) => diff | (byte ^ b[index]), 0) === 0;
}
