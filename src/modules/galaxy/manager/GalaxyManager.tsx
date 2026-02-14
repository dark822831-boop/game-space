import React, { useEffect, useMemo, useState } from 'react';
import { globalBus } from '../../../core/eventBus/EventBus';
import { useGameStore } from '../../../store/gameStore';
import { SandPlanet } from '../../sandPlanet/SandPlanet';

interface PlanetData {
  id: string;
  type: 'sand' | 'forest' | 'rock';
  position: [number, number, number];
  resources: Record<string, number>;
}

const STORAGE_KEY = 'galaxy_planets_v1';

function loadPlanets(): PlanetData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as PlanetData[];
  } catch {
    return [];
  }
}

function savePlanets(planets: PlanetData[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(planets));
  } catch {
    // ignore
  }
}

export function GalaxyManager(_props: any) {
  const currentView = useGameStore((s) => s.currentView);

  const [planets, setPlanets] = useState<PlanetData[]>(() => loadPlanets());

  useEffect(() => {
    savePlanets(planets);
  }, [planets]);

  useEffect(() => {
    const off = (globalBus as any).on('firstTimePlayer', (_data: { userId: string }) => {
      setPlanets((prev) => {
        if (prev.length > 0) return prev;
        const next: PlanetData[] = [
          {
            id: `planet_${Date.now()}`,
            type: 'sand',
            position: [0, 0, 0],
            resources: { oil: 100 },
          },
        ];
        return next;
      });
    });

    return () => {
      off?.();
    };
  }, []);

  const rendered = useMemo(() => {
    return planets.map((planet) => {
      return (
        <group key={planet.id} position={planet.position}>
          <SandPlanet instanceId={planet.id} size={2.5} />
        </group>
      );
    });
  }, [planets]);

  if (currentView !== 'galaxy') return null;

  return <group>{rendered}</group>;
}
