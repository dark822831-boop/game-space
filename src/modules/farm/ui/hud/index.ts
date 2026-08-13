import { registerModule } from '../../../../core/ModuleRegistry';

registerModule<'ui'>(
  'farmHud',
  () => import('./FarmHud.lazy').then((m) => ({ default: m.default as any })),
  {
    slot: 'ui',
    priority: 150,
  }
);
