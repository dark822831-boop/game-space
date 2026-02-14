import { registerModule } from '../../core/ModuleRegistry';

registerModule('starSkybox', () => import('./StarSkybox.lazy').then((m) => ({ default: m.default })), {
  slot: 'background',
  priority: 100,
});