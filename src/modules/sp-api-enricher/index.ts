/** SP-API補完をアプリに登録する。 */
import type { AppModuleDefinition, ModuleManifest } from '../../core/module-types';
import manifest from './module.json';
import { ModuleView } from './ModuleView';

export default {
  manifest: manifest as ModuleManifest,
  Component: ModuleView,
} satisfies AppModuleDefinition;
