export type SlotName =
  | 'background'
  | 'galaxy'
  | 'planet'
  | 'ui'
  | 'initializer'
  | 'environment'
  | 'building'
  | 'planetSurface';

export interface ModuleManifest {
  name: string;
  slot: SlotName;
  priority?: number;
  dependencies?: string[];
  version?: string;
}

export type ModuleManifestInput = Omit<ModuleManifest, 'name'>;

export type EventMap = {
  resourceCollected: { type: string; amount: number; source: string };
  planetClicked: { planetId: string };
};

export interface GameStore {
  player: { id: string; name: string; level: number; experience: number };
  resources: Record<string, number>;
  buildings: Record<
    string,
    { level: number; position: [number, number, number]; planetId: string }
  >;
  currentView: 'galaxy' | 'planet' | 'space';
  selectedPlanetId: string | null;

  setPlayer: (data: GameStore['player']) => void;
  collectResource: (type: string, amount: number, source?: string) => void;
  consumeResource: (type: string, amount: number) => boolean;
  upgradeBuilding: (buildingId: string) => void;
  constructBuilding: (
    type: string,
    position: [number, number, number],
    planetId: string
  ) => string;
  setView: (view: GameStore['currentView']) => void;
  selectPlanet: (planetId: string | null) => void;
}

export type GalaxyObjectProps = {
  id: string;
  instanceId?: string;
  position?: [number, number, number];
  scale?: number;
};

export type BuildingProps = {
  id: string;
  position: [number, number, number];
  level: number;
  planetId: string;
};

export type UIProps = {
  className?: string;
};

export interface SlotPropsMap {
  background: Record<string, never>;
  galaxy: Partial<GalaxyObjectProps>;
  planet: Record<string, never>;
  ui: UIProps;
  initializer: Record<string, never>;
  environment: Record<string, never>;
  building: Partial<BuildingProps>;
  planetSurface: {
    planetId: string;
  };
}
