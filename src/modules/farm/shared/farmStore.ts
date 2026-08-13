/**
 * Состояние фермы: монеты, склад, грядки, загоны, животные.
 * Собственный zustand-стор модуля (ядро src/store не изменяем).
 * Прогресс сохраняется в localStorage, урожай и продукты «дозревают» и офлайн.
 */

import { create } from 'zustand';
import {
  ANIMALS,
  ANIMAL_ORDER,
  BED_SLOTS,
  BED_SIZE,
  CROPS,
  CROP_ORDER,
  FARM,
  OBSTACLES,
  PEN,
  START_COINS,
  type AnimalKind,
  type CropId,
  type ShopId,
} from './farmConfig';

export interface BedState {
  id: string;
  x: number;
  z: number;
  crop: CropId | null;
  /** Метка времени посадки (мс). */
  plantedAt: number;
}

export interface PenState {
  id: string;
  x: number;
  z: number;
  radius: number;
  capacity: number;
}

export interface AnimalState {
  id: string;
  kind: AnimalKind;
  penId: string;
  /** Момент последнего сбора продукта (мс). */
  lastCollectAt: number;
  /** Стартовая фаза для анимации, чтобы животные ходили вразнобой. */
  seed: number;
}

export type PlacementMode = null | { kind: 'pen' };

export interface ToastState {
  id: number;
  text: string;
  tone: 'ok' | 'warn';
}

type CountMap<K extends string> = Record<K, number>;

export interface FarmState {
  coins: number;
  /** Купленные семена. */
  seeds: CountMap<CropId>;
  /** Собранный урожай (продаётся в лавке семян). */
  harvest: CountMap<CropId>;
  /** Продукты животных (продаются в магазине живности). */
  products: CountMap<AnimalKind>;
  beds: BedState[];
  pens: PenState[];
  animals: AnimalState[];

  // --- UI-состояние (не сохраняется) ---
  openShop: ShopId | null;
  placement: PlacementMode;
  /** Грядка, для которой открыт выбор семян. */
  plantingBedId: string | null;
  inventoryOpen: boolean;
  toast: ToastState | null;

  // --- Действия ---
  notify: (text: string, tone?: ToastState['tone']) => void;
  setOpenShop: (shop: ShopId | null) => void;
  setInventoryOpen: (open: boolean) => void;
  setPlantingBed: (bedId: string | null) => void;
  cancelPlacement: () => void;

  buySeed: (crop: CropId, qty?: number) => void;
  sellHarvest: (crop: CropId, qty?: number) => void;
  plant: (bedId: string, crop: CropId) => void;
  harvestBed: (bedId: string) => void;

  startPenPlacement: () => void;
  placePen: (x: number, z: number) => boolean;

  buyAnimal: (kind: AnimalKind) => void;
  collectProduct: (animalId: string) => void;
  /** Собрать сразу весь готовый урожай и все готовые продукты. */
  collectAllReady: () => void;
  sellProduct: (kind: AnimalKind, qty?: number) => void;

  resetFarm: () => void;
}

const STORAGE_KEY = 'farm_game_v1';

function zeroMap<K extends string>(keys: K[]): CountMap<K> {
  const out = {} as CountMap<K>;
  keys.forEach((k) => {
    out[k] = 0;
  });
  return out;
}

function normalizeMap<K extends string>(keys: K[], raw: unknown): CountMap<K> {
  const out = zeroMap(keys);
  if (raw && typeof raw === 'object') {
    keys.forEach((k) => {
      const value = (raw as Record<string, unknown>)[k];
      if (typeof value === 'number' && Number.isFinite(value)) out[k] = Math.max(0, Math.floor(value));
    });
  }
  return out;
}

function freshBeds(): BedState[] {
  return BED_SLOTS.map((slot) => ({ id: slot.id, x: slot.x, z: slot.z, crop: null, plantedAt: 0 }));
}

interface SavedShape {
  coins?: unknown;
  seeds?: unknown;
  harvest?: unknown;
  products?: unknown;
  beds?: unknown;
  pens?: unknown;
  animals?: unknown;
}

function loadSaved() {
  const base = {
    coins: START_COINS,
    seeds: zeroMap(CROP_ORDER),
    harvest: zeroMap(CROP_ORDER),
    products: zeroMap(ANIMAL_ORDER),
    beds: freshBeds(),
    pens: [] as PenState[],
    animals: [] as AnimalState[],
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as SavedShape;

    if (typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)) {
      base.coins = Math.max(0, Math.floor(parsed.coins));
    }
    base.seeds = normalizeMap(CROP_ORDER, parsed.seeds);
    base.harvest = normalizeMap(CROP_ORDER, parsed.harvest);
    base.products = normalizeMap(ANIMAL_ORDER, parsed.products);

    if (Array.isArray(parsed.beds)) {
      const savedById = new Map<string, BedState>();
      (parsed.beds as BedState[]).forEach((b) => {
        if (b && typeof b.id === 'string') savedById.set(b.id, b);
      });
      base.beds = freshBeds().map((bed) => {
        const saved = savedById.get(bed.id);
        if (!saved) return bed;
        const crop = typeof saved.crop === 'string' && saved.crop in CROPS ? (saved.crop as CropId) : null;
        return {
          ...bed,
          crop,
          plantedAt: crop && typeof saved.plantedAt === 'number' ? saved.plantedAt : 0,
        };
      });
    }

    if (Array.isArray(parsed.pens)) {
      base.pens = (parsed.pens as PenState[])
        .filter((p) => p && typeof p.id === 'string' && Number.isFinite(p.x) && Number.isFinite(p.z))
        .map((p) => ({
          id: p.id,
          x: p.x,
          z: p.z,
          radius: Number.isFinite(p.radius) ? p.radius : PEN.radius,
          capacity: Number.isFinite(p.capacity) ? p.capacity : PEN.capacity,
        }));
    }

    if (Array.isArray(parsed.animals)) {
      const penIds = new Set(base.pens.map((p) => p.id));
      base.animals = (parsed.animals as AnimalState[])
        .filter((a) => a && typeof a.id === 'string' && a.kind in ANIMALS && penIds.has(a.penId))
        .map((a) => ({
          id: a.id,
          kind: a.kind,
          penId: a.penId,
          lastCollectAt: Number.isFinite(a.lastCollectAt) ? a.lastCollectAt : Date.now(),
          seed: Number.isFinite(a.seed) ? a.seed : Math.random() * 1000,
        }));
    }
  } catch {
    // повреждённое сохранение — начинаем заново
  }

  return base;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSave(state: FarmState) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          coins: state.coins,
          seeds: state.seeds,
          harvest: state.harvest,
          products: state.products,
          beds: state.beds,
          pens: state.pens,
          animals: state.animals,
        })
      );
    } catch {
      // квота/приватный режим — игнорируем
    }
  }, 250);
}

let toastCounter = 0;
let idCounter = 0;

function uid(prefix: string) {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}`;
}

/** Готова ли грядка к сбору. */
export function isBedReady(bed: BedState, now = Date.now()) {
  if (!bed.crop) return false;
  return now - bed.plantedAt >= CROPS[bed.crop].growSeconds * 1000;
}

/** Прогресс роста 0..1. */
export function bedProgress(bed: BedState, now = Date.now()) {
  if (!bed.crop) return 0;
  const total = CROPS[bed.crop].growSeconds * 1000;
  return Math.min(1, Math.max(0, (now - bed.plantedAt) / total));
}

/** Готов ли продукт у животного. */
export function isProductReady(animal: AnimalState, now = Date.now()) {
  return now - animal.lastCollectAt >= ANIMALS[animal.kind].produceSeconds * 1000;
}

/** Проверка места под круглый загон: внутри забора, без пересечений. */
export function canPlacePen(x: number, z: number, pens: PenState[], radius = PEN.radius) {
  const limit = FARM.half - FARM.innerMargin - radius;
  if (Math.abs(x) > limit || Math.abs(z) > limit) {
    return { ok: false, reason: 'Загон должен полностью стоять внутри забора' } as const;
  }

  for (const slot of BED_SLOTS) {
    const dx = Math.max(Math.abs(x - slot.x) - BED_SIZE.w / 2, 0);
    const dz = Math.max(Math.abs(z - slot.z) - BED_SIZE.d / 2, 0);
    if (dx * dx + dz * dz < (radius + 0.6) * (radius + 0.6)) {
      return { ok: false, reason: 'Здесь грядки — выберите свободное место' } as const;
    }
  }

  for (const obstacle of OBSTACLES) {
    if (Math.hypot(obstacle.x - x, obstacle.z - z) < obstacle.r + radius) {
      return { ok: false, reason: 'Здесь уже стоят постройки' } as const;
    }
  }

  for (const pen of pens) {
    const dist = Math.hypot(pen.x - x, pen.z - z);
    if (dist < pen.radius + radius + 1) {
      return { ok: false, reason: 'Слишком близко к другому загону' } as const;
    }
  }

  return { ok: true, reason: '' } as const;
}

export function animalsInPen(animals: AnimalState[], penId: string) {
  return animals.filter((a) => a.penId === penId);
}

const initial = loadSaved();

export const useFarmStore = create<FarmState>((set, get) => {
  const commit = (partial: Partial<FarmState>) => {
    set(partial as FarmState);
    scheduleSave(get());
  };

  return {
    ...initial,

    openShop: null,
    placement: null,
    plantingBedId: null,
    inventoryOpen: false,
    toast: null,

    notify: (text, tone = 'warn') => {
      toastCounter += 1;
      set({ toast: { id: toastCounter, text, tone } });
    },

    setOpenShop: (shop) => set({ openShop: shop, inventoryOpen: false, plantingBedId: null }),
    setInventoryOpen: (open) => set({ inventoryOpen: open, openShop: null, plantingBedId: null }),
    setPlantingBed: (bedId) => set({ plantingBedId: bedId, openShop: null, inventoryOpen: false }),
    cancelPlacement: () => set({ placement: null }),

    buySeed: (crop, qty = 1) => {
      const def = CROPS[crop];
      const price = def.seedPrice * qty;
      const { coins, seeds, notify } = get();
      if (coins < price) {
        notify(`Не хватает монет: нужно ${price} 🪙`);
        return;
      }
      commit({
        coins: coins - price,
        seeds: { ...seeds, [crop]: seeds[crop] + qty },
      });
      notify(`Куплено: ${def.emoji} ${def.name} × ${qty}`, 'ok');
    },

    sellHarvest: (crop, qty = 1) => {
      const def = CROPS[crop];
      const { harvest, coins, notify } = get();
      const amount = Math.min(qty, harvest[crop]);
      if (amount <= 0) {
        notify(`Нет урожая: ${def.name}`);
        return;
      }
      const income = def.sellPrice * amount;
      commit({
        coins: coins + income,
        harvest: { ...harvest, [crop]: harvest[crop] - amount },
      });
      notify(`Продано ${def.emoji} × ${amount} за ${income} 🪙`, 'ok');
    },

    plant: (bedId, crop) => {
      const { beds, seeds, notify } = get();
      const bed = beds.find((b) => b.id === bedId);
      if (!bed) return;
      if (bed.crop) {
        notify('Грядка занята');
        return;
      }
      if (seeds[crop] <= 0) {
        notify(`Нет семян: ${CROPS[crop].name}. Купите в лавке семян`);
        return;
      }
      commit({
        seeds: { ...seeds, [crop]: seeds[crop] - 1 },
        beds: beds.map((b) => (b.id === bedId ? { ...b, crop, plantedAt: Date.now() } : b)),
        plantingBedId: null,
      });
      notify(`Посажено: ${CROPS[crop].emoji} ${CROPS[crop].name}`, 'ok');
    },

    harvestBed: (bedId) => {
      const { beds, harvest, notify } = get();
      const bed = beds.find((b) => b.id === bedId);
      if (!bed || !bed.crop) return;
      const def = CROPS[bed.crop];
      if (!isBedReady(bed)) {
        const left = Math.ceil((def.growSeconds * 1000 - (Date.now() - bed.plantedAt)) / 1000);
        notify(`${def.emoji} ${def.name} ещё растёт: ${left} c`);
        return;
      }
      commit({
        harvest: { ...harvest, [bed.crop]: harvest[bed.crop] + def.yield },
        beds: beds.map((b) => (b.id === bedId ? { ...b, crop: null, plantedAt: 0 } : b)),
      });
      notify(`Собрано ${def.emoji} × ${def.yield}`, 'ok');
    },

    startPenPlacement: () => {
      const { coins, notify } = get();
      if (coins < PEN.price) {
        notify(`Не хватает монет: загон стоит ${PEN.price} 🪙`);
        return;
      }
      set({ placement: { kind: 'pen' }, openShop: null, inventoryOpen: false });
      notify('Коснитесь свободного места внутри забора', 'ok');
    },

    placePen: (x, z) => {
      const { coins, pens, notify } = get();
      if (coins < PEN.price) {
        notify(`Не хватает монет: загон стоит ${PEN.price} 🪙`);
        set({ placement: null });
        return false;
      }
      const check = canPlacePen(x, z, pens);
      if (!check.ok) {
        notify(check.reason);
        return false;
      }
      commit({
        coins: coins - PEN.price,
        pens: [...pens, { id: uid('pen'), x, z, radius: PEN.radius, capacity: PEN.capacity }],
        placement: null,
      });
      notify('Загон построен! Теперь можно покупать животных', 'ok');
      return true;
    },

    buyAnimal: (kind) => {
      const def = ANIMALS[kind];
      const { coins, pens, animals, notify } = get();
      if (pens.length === 0) {
        notify('Сначала купите круглый загон во втором магазине');
        return;
      }
      const target = pens.find((pen) => animalsInPen(animals, pen.id).length < pen.capacity);
      if (!target) {
        notify('Все загоны заполнены — купите ещё один');
        return;
      }
      if (coins < def.price) {
        notify(`Не хватает монет: нужно ${def.price} 🪙`);
        return;
      }
      commit({
        coins: coins - def.price,
        animals: [
          ...animals,
          {
            id: uid('animal'),
            kind,
            penId: target.id,
            lastCollectAt: Date.now(),
            seed: Math.random() * 1000,
          },
        ],
      });
      notify(`${def.emoji} ${def.name} поселилась в загоне`, 'ok');
    },

    collectProduct: (animalId) => {
      const { animals, products, notify } = get();
      const animal = animals.find((a) => a.id === animalId);
      if (!animal) return;
      const def = ANIMALS[animal.kind];
      if (!isProductReady(animal)) {
        const left = Math.ceil((def.produceSeconds * 1000 - (Date.now() - animal.lastCollectAt)) / 1000);
        notify(`${def.productName} будет готов через ${left} c`);
        return;
      }
      commit({
        products: { ...products, [animal.kind]: products[animal.kind] + 1 },
        animals: animals.map((a) => (a.id === animalId ? { ...a, lastCollectAt: Date.now() } : a)),
      });
      notify(`Собрано: ${def.productEmoji} ${def.productName}`, 'ok');
    },

    collectAllReady: () => {
      const { beds, animals, harvest, products, notify } = get();
      const now = Date.now();
      const nextHarvest = { ...harvest };
      const nextProducts = { ...products };
      let crops = 0;
      let goods = 0;

      const nextBeds = beds.map((bed) => {
        if (!bed.crop || !isBedReady(bed, now)) return bed;
        const def = CROPS[bed.crop];
        nextHarvest[bed.crop] += def.yield;
        crops += def.yield;
        return { ...bed, crop: null, plantedAt: 0 };
      });

      const nextAnimals = animals.map((animal) => {
        if (!isProductReady(animal, now)) return animal;
        nextProducts[animal.kind] += 1;
        goods += 1;
        return { ...animal, lastCollectAt: now };
      });

      if (crops === 0 && goods === 0) {
        notify('Пока нечего собирать');
        return;
      }

      commit({
        harvest: nextHarvest,
        products: nextProducts,
        beds: nextBeds,
        animals: nextAnimals,
      });

      const parts: string[] = [];
      if (crops > 0) parts.push(`урожай × ${crops}`);
      if (goods > 0) parts.push(`продукты × ${goods}`);
      notify(`Собрано: ${parts.join(', ')}`, 'ok');
    },

    sellProduct: (kind, qty = 1) => {
      const def = ANIMALS[kind];
      const { products, coins, notify } = get();
      const amount = Math.min(qty, products[kind]);
      if (amount <= 0) {
        notify(`Нет продукта: ${def.productName}`);
        return;
      }
      const income = def.productPrice * amount;
      commit({
        coins: coins + income,
        products: { ...products, [kind]: products[kind] - amount },
      });
      notify(`Продано ${def.productEmoji} × ${amount} за ${income} 🪙`, 'ok');
    },

    resetFarm: () => {
      commit({
        coins: START_COINS,
        seeds: zeroMap(CROP_ORDER),
        harvest: zeroMap(CROP_ORDER),
        products: zeroMap(ANIMAL_ORDER),
        beds: freshBeds(),
        pens: [],
        animals: [],
        openShop: null,
        placement: null,
        plantingBedId: null,
        inventoryOpen: false,
      });
      get().notify('Ферма сброшена', 'ok');
    },
  };
});
