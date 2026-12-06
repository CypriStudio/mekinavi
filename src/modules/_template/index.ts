/** 追加オプションをアプリに登録する入口。 */
import type { AppModuleDefinition, ModuleManifest } from '../../core/module-types';
import manifest from './module.json';

const templateOption: AppModuleDefinition = {
  // module.json の値と型は npm run harness:check で確認できます。
  manifest: manifest as ModuleManifest,

  // 必要になったら、この定義に activate、deactivate、render を追加できます。
  // 各フックでは context.mode でデモと実データを切り替えられます。
};

export default templateOption;
