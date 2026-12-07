/** 有効なモジュールの準備と後片付けを順番に実行する。 */
import { useEffect, useRef } from 'react';
import type { AppModuleContext, AppModuleDefinition } from '../module-types';

export function ModuleLifecycle({ module, context, enabled }: {
  module: AppModuleDefinition;
  context: AppModuleContext;
  enabled: boolean;
}) {
  const pending = useRef(Promise.resolve());

  useEffect(() => {
    if (!enabled || (!module.activate && !module.deactivate)) return;
    let started = false;
    let cancelled = false;
    pending.current = pending.current.then(async () => {
      if (cancelled) return;
      started = true;
      await module.activate?.(context);
    }).catch((error: unknown) => {
      console.error(`${module.manifest.name} を有効にできませんでした。`, error);
    });

    return () => {
      cancelled = true;
      pending.current = pending.current.then(async () => {
        if (started) await module.deactivate?.(context);
      }).catch((error: unknown) => {
        console.error(`${module.manifest.name} を無効にできませんでした。`, error);
      });
    };
  }, [module, context, enabled]);

  return null;
}
