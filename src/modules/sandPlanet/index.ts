import { registerModule } from '../../core/ModuleRegistry';

registerModule('sandPlanet', () => import('./SandPlanet.lazy').then((m) => ({ default: m.default })), {
  slot: 'galaxy',
  priority: 10,
});