export interface Geo {
  country?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
/** Where the standard English name differs from the short one already stored or commonly used. */
const SHORT_NAMES: Record<string, string> = { HK: 'Hong Kong', MO: 'Macao', MM: 'Myanmar' };

function countryName(code: unknown): string | null {
  // Cloudflare sends ISO 3166-1 codes, plus "XX" for unknown and "T1" for Tor.
  if (typeof code !== 'string' || !/^[A-Z]{2}$/.test(code) || code === 'XX') return null;
  return SHORT_NAMES[code] ?? countryNames.of(code) ?? null;
}

function coordinate(value: unknown): number | null {
  const parsed = typeof value === 'string' && value.trim() ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

export function clientIp(request: Request): string | null {
  const ip = request.headers.get('CF-Connecting-IP')?.trim();
  return ip || null;
}

/** The approximate location Cloudflare attaches to each request; no outside lookup is made. */
export function requestLocation(request: Request): Geo {
  const cf = (request as Request & { cf?: Record<string, unknown> }).cf;
  if (!cf) return {};
  return {
    country: countryName(cf.country),
    city: typeof cf.city === 'string' && cf.city ? cf.city : null,
    latitude: coordinate(cf.latitude),
    longitude: coordinate(cf.longitude),
  };
}
