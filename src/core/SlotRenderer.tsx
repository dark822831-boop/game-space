import React from 'react';
import type { SlotName, SlotPropsMap } from './types';
import { getModulesBySlot } from './ModuleRegistry';

export function SlotRenderer<T extends SlotName>({
  slot,
  ...additionalProps
}: { slot: T } & SlotPropsMap[T]) {
  const modules = getModulesBySlot(slot);

  return (
    <>
      {modules.map(({ Component, manifest, registryId }) => {
        const instanceId = registryId;

        const props = {
          ...(additionalProps as unknown as SlotPropsMap[T]),
          slot,
          instanceId,
        } as React.ComponentProps<typeof Component>;

        return (
          <Component
            key={`${slot}-${registryId}`}
            {...props}
          />
        );
      })}
    </>
  );
}
