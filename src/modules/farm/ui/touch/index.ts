import { registerModule } from '../../../../core/ModuleRegistry';

registerModule<'ui'>(
  'farmTouchLayer',
  () => import('./FarmTouchLayer.lazy').then((m) => ({ default: m.default as any })),
  {
    slot: 'ui',
    priority: 200,
  }
);
