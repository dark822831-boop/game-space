/**
 * 3D-сцена фермы: земля, забор с воротами, грядки, загоны, животные и три магазина.
 * Слот 'planet' — рендерится, когда активен вид фермы.
 */

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../../../store/gameStore';
import { FARM_VIEW } from '../shared/farmConfig';
import { Beds } from './parts/Beds';
import { Decor } from './parts/Decor';
import { FarmEnvironment } from './parts/Environment';
import { Fence } from './parts/Fence';
import { Pens } from './parts/Pens';
import { Picker } from './parts/Picker';
import { Shops } from './parts/Shops';

export function FarmWorld() {
  const currentView = useGameStore((s) => s.currentView);
  const rootRef = useRef<THREE.Group>(null);

  if (currentView !== FARM_VIEW) return null;

  return (
    <group ref={rootRef}>
      <FarmEnvironment />
      <Fence />
      <Beds />
      <Pens />
      <Shops />
      <Decor />
      <Picker rootRef={rootRef} />
    </group>
  );
}
