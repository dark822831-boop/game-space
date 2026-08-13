import { registerModule } from '../../../core/ModuleRegistry';

registerModule<'planet'>(
  'farmWorld',
  () => import('./FarmWorld.lazy').then((m) => ({ default: m.default as any })),
  {
    slot: 'planet',
    priority: 50,
  }
);
