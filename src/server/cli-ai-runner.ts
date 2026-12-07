/** インストール済みの AI CLI を使ったローカル仕入れ判定。 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CliRunner, CliRunResult } from './ai-provider';
import { parseAiVerdict } from './ai-verdict';
import type { AiVerdict } from './ai-verdict';
import { resolveCli, runCliProcess } from './cli-process';
import type { CliName } from './cli-process';

const cliNames: readonly CliName[] = ['codex', 'claude', 'gemini'];

function parseVerdictJson(text: string): AiVerdict | undefined {
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === 'object' && 'response' in parsed && typeof parsed.response === 'string') {
      return extractCliVerdict(parsed.response);
    }
    return parseAiVerdict(parsed);
  } catch {
    return undefined;
  }
}

export function extractCliVerdict(output: string): AiVerdict | undefined {
  const direct = parseVerdictJson(output);
  if (direct) return direct;
  // CLI の起動メッセージや Markdown が付いても JSON オブジェクトを抽出する。
  let start = 0;
  let depth = 0;
  let quoted = false;
  for (let index = 0; index < output.length; index++) {
    const char = output[index];
    if (quoted) {
      if (char === '\\') index++;
      else if (char === '"') quoted = false;
      continue;
    }
    if (char === '{') {
      if (depth === 0) start = index;
      depth++;
    } else if (depth > 0 && char === '"') {
      quoted = true;
    } else if (depth > 0 && char === '}') {
      depth--;
      if (depth === 0) {
        const verdict = parseVerdictJson(output.slice(start, index + 1));
        if (verdict) return verdict;
      }
    }
  }
  return undefined;
}

async function cliArguments(cli: CliName, cwd: string): Promise<string[]> {
  if (cli === 'codex') {
    return ['--ask-for-approval', 'never', 'exec', '--sandbox', 'read-only', '--ephemeral', '--ignore-user-config',
      '--skip-git-repo-check', '-'];
  }
  if (cli === 'claude') {
    return ['--print', '--tools', '', '--strict-mcp-config', '--setting-sources', '',
      '--disable-slash-commands', '--no-session-persistence'];
  }
  const policy = join(cwd, 'no-tools.toml');
  await writeFile(policy, '[[rule]]\ntoolName = "*"\ndecision = "deny"\npriority = 999\n', 'utf8');
  return ['--admin-policy', policy, '--extensions', 'none', '--output-format', 'json'];
}

export class CliAiRunner implements CliRunner {
  private readonly names: readonly CliName[];

  constructor(mode = 'auto', private readonly timeoutMs = 45_000) {
    this.names = mode === 'auto' ? cliNames : cliNames.filter((name) => name === mode.trim().toLowerCase());
  }

  private async findCli() {
    for (const name of this.names) {
      const command = await resolveCli(name);
      if (command) return { name, command };
    }
    return undefined;
  }

  async status(): Promise<'ready' | 'needsSetup'> {
    return await this.findCli() ? 'ready' : 'needsSetup';
  }

  async run(prompt: string): Promise<CliRunResult> {
    const cli = await this.findCli();
    if (!cli) {
      return { status: 'needsSetup', message: 'AI の CLI が見つかりません。CLI をインストールし、LOCAL_AI_CLI と PATH を確認してください。' };
    }

    let cwd: string | undefined;
    try {
      cwd = await mkdtemp(join(tmpdir(), 'mekinavi-ai-'));
      const args = await cliArguments(cli.name, cwd);
      const { code, stdout, stderr } = await runCliProcess(cli.command, args, prompt, cwd, this.timeoutMs);
      if (code === 0) {
        const verdict = extractCliVerdict(stdout);
        if (verdict) return { status: 'ok', verdict };
        return { status: 'unavailable', message: 'CLI の判定結果を読み取れませんでした。' };
      }
      if (/not logged in|log\s?in|sign\s?in|authenticat|auth method|unauthorized|oauth|credential/i.test(stdout + stderr)) {
        return { status: 'needsSetup', message: `${cli.name} の認証を確認してください。PC のターミナルでログインして再試行できます。` };
      }
      return { status: 'unavailable', message: 'CLI が正常に完了しませんでした。PC のターミナルで動作を確認してください。' };
    } catch (error) {
      return {
        status: 'unavailable',
        message: error instanceof Error && error.message === 'timeout'
          ? 'CLI の応答が制限時間を超えました。時間をおいて再試行してください。'
          : 'CLI を実行できませんでした。PC のターミナルで動作を確認してください。',
      };
    } finally {
      if (cwd) await rm(cwd, { recursive: true, force: true }).catch(() => {});
    }
  }
}
