/** .env を読み込み、PC 内で Hono API を起動する。 */
import { serve } from '@hono/node-server';
import { existsSync } from 'node:fs';
import process from 'node:process';
import { createApp } from './app';
import { CliAiRunner } from './cli-ai-runner';
import { JsonFileStore } from './json-file-store';
import { sendDiscordAlert } from './notifier';
import { isSpApiConfigured, SpApiClient } from './sp-api-client';

if (existsSync('.env')) {
  if (!process.loadEnvFile) throw new Error('.env を使うには Node.js 20.12 以降が必要です。');
  process.loadEnvFile();
}

const port = Number(process.env.API_PORT || 8787);
const appPort = Number(process.env.APP_PORT || 5173);
const hostname = '127.0.0.1';
const config = {
  clientId: process.env.SP_API_CLIENT_ID,
  clientSecret: process.env.SP_API_CLIENT_SECRET,
  refreshToken: process.env.SP_API_REFRESH_TOKEN,
  sellerId: process.env.SP_API_SELLER_ID,
  marketplaceId: process.env.SP_API_MARKETPLACE_ID?.trim() || 'A1VC38T7YXB528',
};
const webhookUrl = process.env.NOTIFY_DISCORD_WEBHOOK_URL?.trim();
const app = createApp({
  allowedOrigins: [`http://${hostname}:${appPort}`, `http://localhost:${appPort}`],
  runtimeMode: process.env.APP_MODE === 'live' ? 'live' : 'demo',
  store: new JsonFileStore(),
  spApiClient: isSpApiConfigured(config) ? new SpApiClient(config) : undefined,
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL,
  cliRunner: new CliAiRunner(process.env.LOCAL_AI_CLI?.trim() || 'auto'),
  notifier: webhookUrl ? (alert) => sendDiscordAlert(webhookUrl, alert) : undefined,
});

serve({
  fetch: (request) => {
    const host = new URL(request.url).hostname;
    if (host !== hostname && host !== 'localhost') return new Response(null, { status: 403 });
    return app.fetch(request);
  },
  hostname, port,
}, ({ port: activePort }) => {
  console.log(`ローカルAPI http://${hostname}:${activePort}`);
});
