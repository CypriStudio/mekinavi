import { describe, expect, it, vi } from 'vitest';
import { DEMO_PRODUCTS } from '../../core/demo-data';
import { createAiProviders, getAiProviderStatuses } from '../ai-provider';
import { CliAiRunner, extractCliVerdict } from '../cli-ai-runner';
import { runCliProcess } from '../cli-process';
import { tmpdir } from 'node:os';
import process from 'node:process';

const [product] = DEMO_PRODUCTS;
const verdict = { rank: 'A' as const, maxPurchasePrice: 2100, summary: '少量から試します。', risks: ['価格', '競合', '保管'] };
const candidate = (text: string) => Response.json({ candidates: [{ content: { parts: [{ text }] } }] });

describe('AI プロバイダー', () => {
  it('Gemini REST API の JSON 判定を Phase 2 互換の形に変換する', async () => {
    const key = 'test-gemini-key';
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(candidate(JSON.stringify(verdict)));
    const providers = createAiProviders({ geminiApiKey: key, geminiModel: 'test-model', fetchImpl });
    expect(await providers.gemini(product, 2000)).toMatchObject({
      ...verdict, status: 'ok', provider: 'gemini', recommendation: verdict.summary, screening: '有望',
    });
    const [[url, init]] = fetchImpl.mock.calls;
    expect(url.toString()).toContain('/v1beta/models/test-model:generateContent');
    expect(url.toString()).not.toContain(key);
    expect(new Headers(init?.headers).get('x-goog-api-key')).toBe(key);
    const body = JSON.parse(init?.body as string);
    expect(body.generationConfig).toEqual({ responseMimeType: 'application/json' });
    expect(body.contents[0].parts[0].text).toContain('"販売価格円":4280');
    expect(body.contents[0].parts[0].text).toContain('"仕入額円":2000');
    expect(body.contents[0].parts[0].text).toContain('"ROIパーセント"');
  });

  it.each([
    'invalid JSON', JSON.stringify({ ...verdict, maxPurchasePrice: -1 }),
    JSON.stringify({ ...verdict, rank: 'X' }), JSON.stringify({ ...verdict, risks: ['一つだけ'] }),
  ])('Gemini の無効な形式を拒否する', async (text) => {
    const providers = createAiProviders({ geminiApiKey: 'test-key', fetchImpl: vi.fn().mockResolvedValue(candidate(text)) });
    expect(await providers.gemini(product)).toMatchObject({ status: 'unavailable', needsSetup: false });
  });

  it('設定されていないキーで API を呼ばず、接続失敗で秘密を含めない', async () => {
    const key = 'private-test-key';
    const fetchImpl = vi.fn().mockRejectedValue(new Error(key));
    const missing = createAiProviders({ geminiApiKey: ' ', fetchImpl });
    expect(await missing.gemini(product)).toMatchObject({ status: 'needsSetup', needsSetup: true, setupSteps: expect.any(Array) });
    expect(fetchImpl).not.toHaveBeenCalled();
    const configured = createAiProviders({ geminiApiKey: key, fetchImpl });
    const result = await configured.gemini(product);
    expect(result.status).toBe('unavailable');
    expect(JSON.stringify(result)).not.toContain(key);
  });

  it('CLI 依存を注入して判定し、クラウドではローカル向け案内を返す', async () => {
    const cliRunner = {
      run: vi.fn().mockResolvedValue({ status: 'ok', verdict }),
      status: vi.fn().mockResolvedValue('ready'),
    };
    const providers = createAiProviders({ cliRunner });
    expect(await providers.cli(product)).toMatchObject({ status: 'ok', rank: 'A', provider: 'cli' });
    expect(cliRunner.run).toHaveBeenCalledWith(expect.stringContaining('出品可否'));
    expect(await getAiProviderStatuses({ cliRunner })).toMatchObject({ cli: 'ready' });
    expect(await createAiProviders().cli(product)).toMatchObject({ status: 'needsSetup', message: expect.stringContaining('ローカルPC') });
    expect(await getAiProviderStatuses({})).toMatchObject({ cli: 'unavailable' });
  });

  it('ルールベースの決定的なデモ判定を継続する', async () => {
    const providers = createAiProviders();
    const first = await providers.demo(product);
    expect(first).toMatchObject({ status: 'ok', rank: 'A', maxPurchasePrice: 2829 });
    expect(await providers.demo(product)).toEqual(first);
    expect(await providers.demo(product, 4000)).toMatchObject({ status: 'ok', rank: 'D' });
  });
});

describe('ローカル CLI', () => {
  it('CLI ログ、Markdown、Gemini の出力エンベロープから JSON を抽出する', () => {
    const logged = 'CLI startup\n```json\n' + JSON.stringify(verdict, null, 2) + '\n```';
    expect(extractCliVerdict(logged)).toEqual(verdict);
    expect(extractCliVerdict('debug {n/a} result: ' + JSON.stringify(verdict))).toEqual(verdict);
    expect(extractCliVerdict(JSON.stringify({ response: logged }))).toEqual(verdict);
    expect(extractCliVerdict('{"rank":"B"}')).toBeUndefined();
  });

  it('未対応の CLI 設定に確認手順を返す', async () => {
    const runner = new CliAiRunner('unknown');
    expect(await runner.status()).toBe('needsSetup');
    expect(await runner.run('prompt')).toMatchObject({ status: 'needsSetup' });
  });

  it('シェル展開を行わず標準入力を渡し、待ち続けるプロセスを終了する', async () => {
    const echo = { file: process.execPath, args: ['-e', 'process.stdin.pipe(process.stdout)'] };
    const prompt = '¥価格 & | "$USER" %PATH%';
    expect(await runCliProcess(echo, [], prompt, tmpdir(), 3000)).toMatchObject({ stdout: prompt, code: 0 });
    const hang = { file: process.execPath, args: ['-e', 'setInterval(() => {}, 2000)'] };
    await expect(runCliProcess(hang, [], '', tmpdir(), 50)).rejects.toThrow('timeout');
  });
});
