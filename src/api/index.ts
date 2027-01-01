import type { Env } from './env';
import { adminLocations, aggregate, submit, userDaily } from './data';
import { cleanUpAccount } from './account';
import { createInitiative, deleteInitiative, listInitiatives, updateInitiative } from './initiatives';
import { corsHeaders, json } from './http';

type Handler = (req: Request, env: Env) => Response | Promise<Response>;

const routes: Record<string, Partial<Record<string, Handler>>> = {
  '/aggregate': { GET: aggregate },
  '/daily': { GET: userDaily },
  '/submit': { POST: submit },
  '/admin/locations': { GET: adminLocations },
  '/account-cleanup': { POST: cleanUpAccount },
  '/initiatives': { GET: listInitiatives, POST: createInitiative },
};

/** Routes on one initiative, `/initiatives/:id`. */
const initiativeRoutes: Partial<Record<string, (req: Request, env: Env, id: string) => Promise<Response>>> = {
  PATCH: updateInitiative,
  DELETE: deleteInitiative,
};

async function route(request: Request, env: Env): Promise<Response> {
  const path = new URL(request.url).pathname.replace(/\/+$/, '') || '/';
  const initiativeId = /^\/initiatives\/([A-Za-z0-9-]{1,64})$/.exec(path)?.[1];
  if (initiativeId) {
    const onOne = initiativeRoutes[request.method];
    return onOne ? onOne(request, env, initiativeId) : json(405, { error: 'Method not allowed' });
  }
  const entry = routes[path];
  if (!entry) return json(404, { error: 'Not found' });
  const handler = entry[request.method];
  if (!handler) return json(405, { error: 'Method not allowed' });
  return handler(request, env);
}

export default {
  async fetch(request: Request, env: Env, _ctx?: ExecutionContext): Promise<Response> {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    let response: Response;
    try {
      response = await route(request, env);
    } catch (err) {
      console.error('Unhandled error', err);
      response = json(500, { error: 'Internal server error' });
    }
    const out = new Response(response.body, response);
    for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
    return out;
  },
};
