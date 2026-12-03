import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const cookieName = '__Host-nuccia_demo_admin';
const lifetime = 8 * 60 * 60;
const json = (body: object, status = 200, headers?: Record<string, string>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

function equal(a: string, b: string) {
  return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}

function sign(secret: string, value: string) {
  return createHmac('sha256', secret).update(value).digest('base64url');
}

export function demoSession(request: Request) {
  const secret = process.env.PERGOLA_DEMO_ADMIN_TOKEN;
  const cookie = request.headers.get('cookie')?.split(';').map(c => c.trim())
    .find(c => c.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  const [expires, signature, extra] = cookie?.split('.') ?? [];
  const now = Math.floor(Date.now() / 1000);

  if (!secret || extra || !/^[0-9]+$/.test(expires ?? '') || !signature ||
      Number(expires) <= now || Number(expires) > now + lifetime ||
      !equal(signature, sign(secret, `session:${expires}`))) {
    return json({ error: 'Inserisci il codice di accesso amministratore per continuare.' }, 401);
  }
  return json({ archiveKey: sign(secret, 'nuccia-tende:browser-archive:v1') });
}

export async function signInDemo(request: Request) {
  const origin = request.headers.get('origin');
  const url = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host;
  const protocol = request.headers.get('x-forwarded-proto') ?? url.protocol.slice(0, -1);
  if (request.headers.get('sec-fetch-site') === 'cross-site' || (origin && origin !== `${protocol}://${host}`)) {
    return json({ error: 'Origine non consentita.' }, 403);
  }
  const secret = process.env.PERGOLA_DEMO_ADMIN_TOKEN;
  if (!secret) return json({ error: 'Accesso non configurato.' }, 503);
  if (Number(request.headers.get('content-length')) > 2000) return json({ error: 'Richiesta troppo grande.' }, 413);
  let input: { token?: unknown } | null;
  try {
    const raw = await request.text();
    if (raw.length > 2000) return json({ error: 'Richiesta troppo grande.' }, 413);
    input = JSON.parse(raw);
  } catch {
    return json({ error: 'Richiesta non valida.' }, 400);
  }
  if (!input || typeof input.token !== 'string' || !equal(input.token, secret)) {
    return json({ error: 'Codice di accesso non valido.' }, 401);
  }
  const expires = String(Math.floor(Date.now() / 1000) + lifetime);
  return json({ ok: true }, 200, {
    'Set-Cookie': `${cookieName}=${expires}.${sign(secret, `session:${expires}`)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${lifetime}`,
  });
}
