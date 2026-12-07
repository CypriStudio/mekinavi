/** ブラウザー起動不要で共通ロジックとHonoのルートを検証する。 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/__tests__/*.test.ts'],
  },
});
