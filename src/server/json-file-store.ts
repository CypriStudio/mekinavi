/** ローカル Node.js 用の JSON ファイル保存アダプター。 */
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { MemoryStore } from './storage';
import type { AppStoreData } from './storage';

export class JsonFileStore extends MemoryStore {
  constructor(private readonly filePath = join('data', 'store.json')) {
    super();
  }

  protected override async readInitialData(): Promise<AppStoreData> {
    let raw: string;
    try {
      raw = await readFile(this.filePath, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      return super.readInitialData();
    }
    const data = JSON.parse(raw) as AppStoreData | null;
    if (!Array.isArray(data?.watchlist) || !Array.isArray(data.alerts) || !Array.isArray(data.aiHistory)) {
      throw new Error('保存データの形式を確認してください。');
    }
    return data;
  }

  protected override async persist(data: AppStoreData): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${crypto.randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, JSON.stringify(data, null, 2) + '\n', {
        encoding: 'utf8', flag: 'wx', flush: true,
      });
      await rename(temporaryPath, this.filePath);
    } finally {
      await rm(temporaryPath, { force: true }).catch(() => {});
    }
  }
}
