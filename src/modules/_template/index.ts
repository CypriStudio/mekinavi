/** 追加オプションをアプリに登録する入口。 */
import type { AppModuleDefinition, ModuleManifest } from '../../core/module-types';
import manifest from './module.json';

const templateOption: AppModuleDefinition = {
  // module.json の値と型は npm run harness:check で確認できます。
  manifest: manifest as ModuleManifest,

  // 画面は .tsx ファイルで作り、この定義の Component に指定します。
  // 必要に応じて activate と deactivate も追加できます。
  // 各フックでは context.mode でデモと実データを切り替えられます。
};

export default templateOption;
