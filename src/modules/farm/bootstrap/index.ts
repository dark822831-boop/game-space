import { registerModule } from '../../../core/ModuleRegistry';

registerModule<'ui'>(
  'farmBootstrap',
  () => import('./FarmBootstrap.lazy').then((m) => ({ default: m.default as any })),
  {
    slot: 'ui',
    priority: 2000,
  }
);
