import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { globalBus } from '../../core/eventBus/EventBus';

export const UiDebug = () => {
  const oil = useGameStore((s) => s.resources.oil ?? 0);
  const currentView = useGameStore((s) => s.currentView);
  const [lastPlanetId, setLastPlanetId] = useState<string | null>(null);

  useEffect(() => {
    return globalBus.on('planetClicked', (data) => {
      setLastPlanetId(data.planetId);
    });
  }, []);

  // Отладочная панель нужна только в космическом прототипе.
  if (currentView !== 'galaxy') return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 12,
        right: 12,
        padding: '10px 12px',
        background: 'rgba(0,0,0,0.55)',
        color: 'white',
        borderRadius: 8,
        fontFamily: 'sans-serif',
        zIndex: 10000,
      }}
    >
      <div>oil: {oil}</div>
      <div>last planet: {lastPlanetId ?? '-'}</div>
    </div>
  );
};
