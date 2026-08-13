import { registerModule } from '../../../core/ModuleRegistry';

registerModule<'planet'>(
  'farmCamera',
  () => import('./FarmCamera.lazy').then((m) => ({ default: m.default as any })),
  {
    slot: 'planet',
    priority: 100,
  }
);
