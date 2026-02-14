import { registerModule } from '../../../core/ModuleRegistry';

registerModule<'galaxy'>(
  'galaxyManager',
  () => import('./GalaxyManager.lazy').then((m) => ({ default: m.default as any })),
  {
    slot: 'galaxy',
    priority: 10,
  }
);
