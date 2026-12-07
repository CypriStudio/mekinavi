import { afterEach, expect, it, vi } from 'vitest';
import { createCloudApp } from '../worker';

const baseUrl = 'https://mekinavi.example.test';
const passcode = 'テスト用の合言葉';
const loginPath = '/api/auth/login';
const sessionPath = '/api/auth/session';
const logoutPath = '/api/auth/logout';

function login(app: ReturnType<typeof createCloudApp>, input: unknown, origin = baseUrl) {
  return app.request(`${origin}${loginPath}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: input }),
  });
}

function cookieHeader(response: Response) {
  return response.headers.get('Set-Cookie')?.split(';')[0] ?? '';
}

afterEach(() => vi.restoreAllMocks());

it.each([undefined, '   '])('未設定・空白の合言葉 (%s) は認証を無効にする', async (token) => {
  const app = createCloudApp({ CLOUD_ACCESS_TOKEN: token });
  const session = await app.request(`${baseUrl}${sessionPath}`);
  await expect(session.json()).resolves.toEqual({ required: false, authenticated: true });
  expect(session.headers.get('Cache-Control')).toBe('no-store');
  expect((await app.request(`${baseUrl}/api/watchlist`)).status).toBe(200);
});

it('未認証のAPIアクセス、誤った合言葉、不正な入力をそれぞれ拒否する', async () => {
  const app = createCloudApp({ CLOUD_ACCESS_TOKEN: passcode });
  const session = await app.request(`${baseUrl}${sessionPath}`);
  await expect(session.json()).resolves.toEqual({ required: true, authenticated: false });
  const protectedApi = await app.request(`${baseUrl}/api/watchlist`);
  expect(protectedApi.status).toBe(401);
  await expect(protectedApi.json()).resolves.toEqual({ error: '合言葉を入力してログインしてください。', authRequired: true });
  const denied = await login(app, '異なる合言葉');
  expect(denied.status).toBe(401);
  expect(denied.headers.has('Set-Cookie')).toBe(false);
  await expect(denied.json()).resolves.toMatchObject({ error: expect.stringContaining('合言葉が違います') });
  expect((await login(app, 123)).status).toBe(400);
});

it('HTTPS で署名 Cookie を発行し、別のリクエストやアプリでも認証する', async () => {
  const app = createCloudApp({ CLOUD_ACCESS_TOKEN: ` ${passcode} ` });
  const accepted = await login(app, passcode);
  expect(accepted.status).toBe(200);
  expect(accepted.headers.get('Set-Cookie')).toMatch(/^mekinavi_session=.+; Max-Age=604800; Path=\/; HttpOnly; Secure; SameSite=Lax$/i);
  expect(accepted.headers.get('Cache-Control')).toBe('no-store');
  await expect(accepted.json()).resolves.toEqual({ required: true, authenticated: true });
  const next = createCloudApp({ CLOUD_ACCESS_TOKEN: passcode });
  const headers = { Cookie: cookieHeader(accepted) };
  await expect((await next.request(`${baseUrl}${sessionPath}`, { headers })).json())
    .resolves.toEqual({ required: true, authenticated: true });
  await expect((await next.request(`${baseUrl}/api/health`, { headers })).json())
    .resolves.toMatchObject({ runtime: 'cloud', cloudAuthRequired: true });
});

it('壊れた Cookie、改ざんされた署名、期限切れ、合言葉変更前の Cookie を拒否する', async () => {
  const app = createCloudApp({ CLOUD_ACCESS_TOKEN: passcode });
  const cookie = cookieHeader(await login(app, passcode));
  const tampered = cookie.slice(0, -1) + (cookie.endsWith('a') ? 'b' : 'a');
  const access = (app: ReturnType<typeof createCloudApp>, Cookie: string) => app.request(`${baseUrl}/api/watchlist`, { headers: { Cookie } });
  expect((await access(app, 'mekinavi_session=%invalid')).status).toBe(401);
  expect((await access(app, tampered)).status).toBe(401);
  expect((await access(createCloudApp({ CLOUD_ACCESS_TOKEN: '変更後の合言葉' }), cookie)).status).toBe(401);
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 7 * 24 * 60 * 60 * 1000);
  expect((await access(app, cookie)).status).toBe(401);
});

it('HTTP では Secure を付けず、ログアウトで Cookie を消去する', async () => {
  const app = createCloudApp({ CLOUD_ACCESS_TOKEN: passcode });
  const origin = 'http://127.0.0.1';
  const accepted = await login(app, passcode, origin);
  expect(accepted.headers.get('Set-Cookie')).not.toContain('Secure');
  const logout = await app.request(`${origin}${logoutPath}`, { method: 'POST', headers: { Cookie: cookieHeader(accepted) } });
  expect(logout.status).toBe(200);
  expect(logout.headers.get('Set-Cookie')).toContain('Max-Age=0');
  await expect(logout.json()).resolves.toEqual({ required: true, authenticated: false });
  const session = await app.request(`${origin}${sessionPath}`, { headers: { Cookie: cookieHeader(logout) } });
  await expect(session.json()).resolves.toEqual({ required: true, authenticated: false });
});

it('別オリジンからのログインおよびログアウトを拒否する', async () => {
  const app = createCloudApp({ CLOUD_ACCESS_TOKEN: passcode });
  const headers = { Origin: 'https://other.example.test' };
  for (const path of [loginPath, logoutPath]) {
    expect((await app.request(`${baseUrl}${path}`, { method: 'POST', headers })).status).toBe(403);
  }
});
