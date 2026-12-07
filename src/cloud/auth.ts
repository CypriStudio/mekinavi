/** Web Crypto と同一オリジンの Cookie を使ったクラウド版の合言葉認証。 */
import type { MiddlewareHandler } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import type { AuthSessionResponse } from '../core/api-types';
import type { AppEnv } from '../server/app';
import { objectValue } from '../server/request-input';

const sessionCookie = 'mekinavi_session';
const maxAge = 7 * 24 * 60 * 60;
const encoder = new TextEncoder();

async function passcodesMatch(input: string, expected: string): Promise<boolean> {
  const [left, right] = await Promise.all([input, expected].map(async (value) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)))));
  let different = 0;
  for (let i = 0; i < left.length; i++) different |= left[i] ^ right[i];
  return different === 0;
}

function signingKey(passcode: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(passcode), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

function sessionMessage(expiry: string): Uint8Array<ArrayBuffer> {
  return encoder.encode(`${sessionCookie}:v1:${expiry}`);
}

async function signSession(passcode: string): Promise<string> {
  const expiry = String(Math.floor(Date.now() / 1000) + maxAge);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', await signingKey(passcode), sessionMessage(expiry)));
  return `${expiry}.${Array.from(signature, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

async function validSession(token: string | undefined, passcode: string): Promise<boolean> {
  const parts = token?.match(/^(\d{10,12})\.([0-9a-f]{64})$/);
  if (!parts || Number(parts[1]) <= Math.floor(Date.now() / 1000)) return false;
  const [, expiry, hex] = parts;
  const signature = Uint8Array.from(hex.match(/../g)!, (byte) => Number.parseInt(byte, 16));
  return crypto.subtle.verify('HMAC', await signingKey(passcode), signature, sessionMessage(expiry));
}

export function cloudAuthMiddleware(accessToken?: string): MiddlewareHandler<AppEnv> {
  const passcode = accessToken?.trim() ?? '';
  const required = Boolean(passcode);

  return async (c, next) => {
    const { path, method, url } = c.req;
    c.set('cloudAuthRequired', required);
    if (required || path.startsWith('/api/auth/')) c.header('Cache-Control', 'no-store');
    const cookieOptions = { httpOnly: true, path: '/', sameSite: 'Lax' as const, secure: url.startsWith('https:') };

    if (method === 'POST' && path === '/api/auth/login') {
      if (required) {
        const body = objectValue(await c.req.json().catch(() => null));
        if (typeof body?.passcode !== 'string') return c.json({ error: '合言葉を入力してください。' }, 400);
        if (!await passcodesMatch(body.passcode.trim(), passcode)) {
          return c.json({ error: '合言葉が違います。確認してもう一度お試しください。' }, 401);
        }
        setCookie(c, sessionCookie, await signSession(passcode), { ...cookieOptions, maxAge });
      }
      return c.json({ required, authenticated: true } satisfies AuthSessionResponse);
    }

    if (method === 'POST' && path === '/api/auth/logout') {
      setCookie(c, sessionCookie, '', { ...cookieOptions, maxAge: 0 });
      return c.json({ required, authenticated: !required } satisfies AuthSessionResponse);
    }

    const authenticated = !required || await validSession(getCookie(c, sessionCookie), passcode);
    if (method === 'GET' && path === '/api/auth/session') {
      return c.json({ required, authenticated } satisfies AuthSessionResponse);
    }
    if (!authenticated) {
      return c.json({ error: '合言葉を入力してログインしてください。', authRequired: true }, 401);
    }
    await next();
  };
}
