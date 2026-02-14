import React, { useEffect, useState } from 'react';
import { globalBus } from '../../../core/eventBus/EventBus';
import { useGameStore } from '../../../store/gameStore';

export function PlanetPanel(_props: any) {
  const playerId = useGameStore((s) => s.player.id);
  const setView = useGameStore((s) => s.setView);
  const selectPlanet = useGameStore((s) => s.selectPlanet);

  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(null);

  useEffect(() => {
    const off = globalBus.on('planetClicked', (data) => {
      setSelectedPlanet(data.planetId);
    });

    return () => {
      off();
    };
  }, []);

  if (!selectedPlanet) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        bottom: 16,
        transform: 'translateX(-50%)',
        background: 'rgba(10, 12, 16, 0.92)',
        color: '#fff',
        padding: 14,
        borderRadius: 12,
        zIndex: 9999,
        minWidth: 280,
        boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
      }}
    >
      <div style={{ fontSize: 12, opacity: 0.85 }}>ID игрока: {playerId}</div>
      <div style={{ marginTop: 6, fontSize: 14 }}>Планета: {selectedPlanet}</div>

      <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
        <button
          onClick={() => {
            selectPlanet(selectedPlanet);
            setView('planet');
            setSelectedPlanet(null);
          }}
          style={{
            padding: '8px 12px',
            borderRadius: 10,
            border: '1px solid rgba(255,255,255,0.18)',
            background: 'rgba(255,255,255,0.10)',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          Приземлиться
        </button>

        <button
          onClick={() => setSelectedPlanet(null)}
          style={{
            padding: '8px 12px',
            borderRadius: 10,
            border: '1px solid rgba(255,255,255,0.18)',
            background: 'transparent',
            color: 'rgba(255,255,255,0.85)',
            cursor: 'pointer',
          }}
        >
          Отмена
        </button>
      </div>
    </div>
  );
}
