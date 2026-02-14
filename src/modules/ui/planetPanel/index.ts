import { registerModule } from '../../../core/ModuleRegistry';

registerModule<'ui'>(
  'planetPanel',
  () => import('./PlanetPanel.lazy').then((m) => ({ default: m.default as any })),
  {
    slot: 'ui',
    priority: 500,
  }
);
