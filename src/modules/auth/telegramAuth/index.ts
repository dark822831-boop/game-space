import { registerModule } from '../../../core/ModuleRegistry';

registerModule<'ui'>(
  'telegramAuth',
  () => import('./TelegramAuth.lazy').then((m) => ({ default: m.default as any })),
  {
  slot: 'ui',
  priority: 1000,
  }
);
