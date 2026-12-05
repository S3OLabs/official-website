import { NextRequest } from 'next/server';
async function proxy(req: NextRequest) {
  const target = (process.env.API_INTERNAL_URL || 'http://localhost:4000') + req.nextUrl.pathname + req.nextUrl.search;
  const headers = new Headers();
  for (const key of ['content-type', 'cookie', 'x-csrf-token']) { const value = req.headers.get(key); if (value) headers.set(key, value); }
  const origin = req.headers.get('origin') || req.nextUrl.origin;
  headers.set('origin', origin);
  const response = await fetch(target, { method: req.method, headers, body: ['GET','HEAD'].includes(req.method) ? undefined : await req.arrayBuffer(), cache: 'no-store', redirect: 'manual' });
  const output = new Headers({ 'Content-Type': response.headers.get('content-type') || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  const setCookie = response.headers.get('set-cookie'); if (setCookie) output.set('set-cookie', setCookie);
  return new Response(response.body, { status: response.status, headers: output });
}
export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
