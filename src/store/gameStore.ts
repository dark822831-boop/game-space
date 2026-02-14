import { create } from 'zustand';
import type { GameStore } from '../core/types';

const initialState: Omit<GameStore, keyof Pick<
  GameStore,
  | 'setPlayer'
  | 'collectResource'
  | 'consumeResource'
  | 'upgradeBuilding'
  | 'constructBuilding'
  | 'setView'
  | 'selectPlanet'
>> = {
  player: { id: 'guest', name: 'Guest', level: 1, experience: 0 },
  resources: {},
  buildings: {},
  currentView: 'galaxy',
  selectedPlanetId: null,
};

export const useGameStore = create<GameStore>((set, get) => ({
  ...initialState,

  setPlayer: (data) => set({ player: data }),

  collectResource: (type, amount, source) => {
    const prev = get().resources[type] ?? 0;
    set({
      resources: {
        ...get().resources,
        [type]: prev + amount,
      },
    });

    void source;
  },

  consumeResource: (type, amount) => {
    const prev = get().resources[type] ?? 0;
    if (prev < amount) return false;

    set({
      resources: {
        ...get().resources,
        [type]: prev - amount,
      },
    });

    return true;
  },

  upgradeBuilding: (buildingId) => {
    const building = get().buildings[buildingId];
    if (!building) return;

    set({
      buildings: {
        ...get().buildings,
        [buildingId]: { ...building, level: building.level + 1 },
      },
    });
  },

  constructBuilding: (type, position, planetId) => {
    const id = `${type}-${Date.now()}-${Math.random().toString(16).slice(2)}`;

    set({
      buildings: {
        ...get().buildings,
        [id]: { level: 1, position, planetId },
      },
    });

    return id;
  },

  setView: (view) => set({ currentView: view }),

  selectPlanet: (planetId) => set({ selectedPlanetId: planetId }),
}));
