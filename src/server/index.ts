/** .envを読み込み、PC内でHono APIを起動する。 */
import { serve } from '@hono/node-server';
import { existsSync } from 'node:fs';
import process from 'node:process';
import { createApp } from './app';

if (existsSync('.env')) {
  if (!process.loadEnvFile) throw new Error('.env を使うには Node.js 20.12 以降が必要です。');
  process.loadEnvFile();
}

const port = Number(process.env.API_PORT || 8787);
const hostname = '127.0.0.1';
const app = createApp({
  runtimeMode: process.env.APP_MODE === 'live' ? 'live' : 'demo',
  geminiApiKey: process.env.GEMINI_API_KEY,
});

serve({ fetch: app.fetch, hostname, port }, ({ port: activePort }) => {
  console.log(`ローカルAPI http://${hostname}:${activePort}`);
});
