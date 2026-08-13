import { registerModule } from '../../../../core/ModuleRegistry';

registerModule<'ui'>(
  'farmShops',
  () => import('./ShopSheets.lazy').then((m) => ({ default: m.default as any })),
  {
    slot: 'ui',
    priority: 140,
  }
);
