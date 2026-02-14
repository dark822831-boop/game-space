import { registerModule } from '../../core/ModuleRegistry';

registerModule('uiDebug', () => import('./UiDebug.lazy').then((m) => ({ default: m.default })), {
  slot: 'ui',
  priority: 1000,
});
