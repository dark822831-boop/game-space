import React from 'react';
import { useGameStore } from '../../../store/gameStore';

export function BasicTerrain(_props: any) {
  const currentView = useGameStore((s) => s.currentView);
  const planetId = useGameStore((s) => s.selectedPlanetId);

  if (currentView !== 'planet') return null;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
        <planeGeometry args={[80, 80, 1, 1]} />
        <meshStandardMaterial color="#2e7d32" />
      </mesh>

      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[1.6, 0.5, 1.6]} />
        <meshStandardMaterial color="#90a4ae" />
      </mesh>

      <mesh position={[3, 0.5, -2]} castShadow>
        <boxGeometry args={[1.2, 1.0, 1.2]} />
        <meshStandardMaterial color="#ffb74d" />
      </mesh>

      <mesh position={[-3, 0.4, 2.5]} castShadow>
        <boxGeometry args={[1.0, 0.8, 1.4]} />
        <meshStandardMaterial color="#ba68c8" />
      </mesh>

      <mesh position={[1.5, 0.35, 3.5]} castShadow>
        <boxGeometry args={[0.9, 0.7, 0.9]} />
        <meshStandardMaterial color="#4fc3f7" />
      </mesh>

      {planetId ? null : null}
    </group>
  );
}
