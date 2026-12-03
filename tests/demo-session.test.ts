import test from 'node:test';
import assert from 'node:assert/strict';
import { demoSession, signInDemo } from '../vercel/lib/demo-session.ts';

test('demo administrator session is isolated from the legacy backend credentials', async () => {
  const request = (options?: RequestInit) => new Request('https://demo.example/api/session', options);
  const post = (token: string, origin = 'https://demo.example') =>
    request({ method: 'POST', headers: { origin }, body: JSON.stringify({ token }) });
  process.env.ADMIN_TOKEN = 'legacy-test-credential';
  process.env.PERGOLA_DEMO_ADMIN_TOKEN = 'v2-test-credential';
  assert.equal(demoSession(request()).status, 401);
  assert.equal((await signInDemo(post(process.env.ADMIN_TOKEN))).status, 401);
  assert.equal((await signInDemo(post(process.env.PERGOLA_DEMO_ADMIN_TOKEN, 'https://other.example'))).status, 403);
  const login = await signInDemo(post(process.env.PERGOLA_DEMO_ADMIN_TOKEN));
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie')!;
  assert.match(cookie, /^__Host-nuccia_demo_admin=.+; Path=\/; HttpOnly; Secure; SameSite=Strict;/);
  assert.ok(!cookie.includes(process.env.PERGOLA_DEMO_ADMIN_TOKEN));
  const session = demoSession(request({ headers: { cookie: cookie.split(';')[0] } }));
  assert.equal(session.status, 200);
  assert.equal(session.headers.get('cache-control'), 'no-store');
  const payload: unknown = await session.json();
  assert.ok(payload && typeof payload === 'object' && 'archiveKey' in payload && typeof payload.archiveKey === 'string');
  assert.match(payload.archiveKey, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(demoSession(request({ headers: { cookie: '__Host-nuccia_demo_admin=0.forged' } })).status, 401);
  delete process.env.PERGOLA_DEMO_ADMIN_TOKEN;
  assert.equal(demoSession(request({ headers: { cookie } })).status, 401);
});
