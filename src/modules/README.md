# Modules

## Structure

Each module lives in its own folder under `src/modules/<moduleName>/`.

Recommended structure:

- `index.ts` — module entry. Exports the module component and self-registers it.
- `*.tsx` — the module component(s).
- `assets/` — module-local assets referenced from code via `?url`.

## Module entry (`index.ts`)

A module registers itself at import-time via `registerModule`.

### Minimal example

Folder:

- `src/modules/myModule/`
  - `index.ts`
  - `MyModule.lazy.ts`
  - `MyModule.tsx`

`index.ts`:

```ts
import { registerModule } from '../../core/ModuleRegistry';

registerModule('myModule', () => import('./MyModule.lazy').then((m) => ({ default: m.default })), {
  slot: 'ui',
  priority: 0,
});
```

`MyModule.lazy.ts`:

```ts
export { MyModule as default } from './MyModule';
```

`MyModule.tsx`:

```tsx
import React from 'react';

type Props = {
  instanceId?: string;
};

export function MyModule({ instanceId }: Props) {
  return (
    <div style={{ position: 'absolute', top: 12, left: 12, color: '#fff' }}>
      myModule: {instanceId}
    </div>
  );
}
```

## Assets

Import assets via Vite `?url` so the module is fully portable:

- `import texUrl from './assets/myTexture.jpg?url'`

## Store

Use the global store:

- `useGameStore(...)` from `src/store/gameStore.ts`

## Event bus

Use `globalBus` from `src/core/eventBus/EventBus.ts`.

## Metadata

Set `slot` and `priority` in `registerModule(..., manifest)` to control where and in which order it renders.
