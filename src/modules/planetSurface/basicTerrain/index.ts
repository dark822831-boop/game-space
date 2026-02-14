import { registerModule } from '../../../core/ModuleRegistry';

registerModule<'planet'>(
  'basicTerrain',
  () => import('./BasicTerrain.lazy').then((m) => ({ default: m.default as any })),
  {
    slot: 'planet',
    priority: 10,
  }
);
