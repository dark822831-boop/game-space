/**
 * Конфигурация игры «Ферма».
 * Здесь собраны все каталоги (овощи, животные, магазины) и размеры мира.
 * Ядро проекта не изменяется — вся игра живёт внутри src/modules/farm.
 */

import type { GameStore } from '../../../core/types';

/**
 * Вид, в котором показывается ферма.
 * Тип GameStore['currentView'] задан в ядре ('galaxy' | 'planet' | 'space'),
 * менять ядро нельзя, поэтому под ферму занято значение 'space':
 * все старые космические модули завязаны на 'galaxy'/'planet' и в этом виде скрыты.
 */
export const FARM_VIEW: GameStore['currentView'] = 'space';

export type CropId = 'potato' | 'carrot' | 'tomato' | 'cucumber' | 'cabbage';
export type AnimalKind = 'cow' | 'chicken' | 'sheep' | 'goat' | 'pig';
export type ShopId = 'seeds' | 'pens' | 'animals';

/** Форма плода — определяет, как овощ рисуется на грядке. */
export type FruitShape = 'sphere' | 'root' | 'long' | 'head' | 'tuber';

export interface CropDef {
  id: CropId;
  name: string;
  emoji: string;
  seedPrice: number;
  sellPrice: number;
  /** Время роста в секундах (растёт и пока игра закрыта). */
  growSeconds: number;
  /** Сколько овощей даёт одна грядка. */
  yield: number;
  leafColor: string;
  fruitColor: string;
  shape: FruitShape;
}

export const CROP_ORDER: CropId[] = ['potato', 'carrot', 'tomato', 'cucumber', 'cabbage'];

export const CROPS: Record<CropId, CropDef> = {
  potato: {
    id: 'potato',
    name: 'Картофель',
    emoji: '🥔',
    seedPrice: 10,
    sellPrice: 9,
    growSeconds: 45,
    yield: 3,
    leafColor: '#4c8b3f',
    fruitColor: '#c9a35f',
    shape: 'tuber',
  },
  carrot: {
    id: 'carrot',
    name: 'Морковь',
    emoji: '🥕',
    seedPrice: 8,
    sellPrice: 7,
    growSeconds: 35,
    yield: 3,
    leafColor: '#5aa64b',
    fruitColor: '#f4801f',
    shape: 'root',
  },
  tomato: {
    id: 'tomato',
    name: 'Томат',
    emoji: '🍅',
    seedPrice: 15,
    sellPrice: 13,
    growSeconds: 60,
    yield: 4,
    leafColor: '#3f7d35',
    fruitColor: '#e0392b',
    shape: 'sphere',
  },
  cucumber: {
    id: 'cucumber',
    name: 'Огурец',
    emoji: '🥒',
    seedPrice: 12,
    sellPrice: 10,
    growSeconds: 50,
    yield: 4,
    leafColor: '#4f9a41',
    fruitColor: '#3f9c35',
    shape: 'long',
  },
  cabbage: {
    id: 'cabbage',
    name: 'Капуста',
    emoji: '🥬',
    seedPrice: 20,
    sellPrice: 19,
    growSeconds: 75,
    yield: 3,
    leafColor: '#6bbf59',
    fruitColor: '#93c96a',
    shape: 'head',
  },
};

export interface AnimalDef {
  kind: AnimalKind;
  name: string;
  emoji: string;
  price: number;
  productName: string;
  productEmoji: string;
  productPrice: number;
  /** Через сколько секунд животное снова даёт продукт. */
  produceSeconds: number;
  bodyColor: string;
  spotColor: string;
  /** Общий масштаб модели. */
  scale: number;
  /** Скорость передвижения внутри загона. */
  speed: number;
}

export const ANIMAL_ORDER: AnimalKind[] = ['chicken', 'goat', 'sheep', 'pig', 'cow'];

export const ANIMALS: Record<AnimalKind, AnimalDef> = {
  chicken: {
    kind: 'chicken',
    name: 'Курица',
    emoji: '🐔',
    price: 90,
    productName: 'Яйца',
    productEmoji: '🥚',
    productPrice: 14,
    produceSeconds: 30,
    bodyColor: '#f4f1e8',
    spotColor: '#e0402f',
    scale: 0.75,
    speed: 1.5,
  },
  goat: {
    kind: 'goat',
    name: 'Коза',
    emoji: '🐐',
    price: 170,
    productName: 'Козье молоко',
    productEmoji: '🍶',
    productPrice: 30,
    produceSeconds: 65,
    bodyColor: '#d9cfc0',
    spotColor: '#6b5844',
    scale: 1.05,
    speed: 1.2,
  },
  sheep: {
    kind: 'sheep',
    name: 'Овца',
    emoji: '🐑',
    price: 190,
    productName: 'Шерсть',
    productEmoji: '🧶',
    productPrice: 35,
    produceSeconds: 80,
    bodyColor: '#f2efe6',
    spotColor: '#3c3630',
    scale: 1.1,
    speed: 0.9,
  },
  pig: {
    kind: 'pig',
    name: 'Свинья',
    emoji: '🐖',
    price: 150,
    productName: 'Трюфели',
    productEmoji: '🍄',
    productPrice: 45,
    produceSeconds: 110,
    bodyColor: '#eaa9a6',
    spotColor: '#c97f7c',
    scale: 1.05,
    speed: 1.0,
  },
  cow: {
    kind: 'cow',
    name: 'Корова',
    emoji: '🐄',
    price: 260,
    productName: 'Молоко',
    productEmoji: '🥛',
    productPrice: 40,
    produceSeconds: 70,
    bodyColor: '#f5f2ea',
    spotColor: '#3a3128',
    scale: 1.3,
    speed: 0.8,
  },
};

/** Круглый загон для животных (покупается во втором магазине). */
export const PEN = {
  price: 150,
  radius: 4,
  capacity: 4,
};

/** Геометрия фермы. Ферма — квадрат [-half..half] по X и Z, вход со стороны +Z. */
export const FARM = {
  half: 18,
  /** Половина ширины ворот на южной стороне. */
  gateHalf: 3,
  /** Шаг столбов забора. */
  fenceStep: 2,
  /** Отступ от забора, ближе которого нельзя ставить загон. */
  innerMargin: 1,
};

export const BED_SIZE = { w: 6.4, d: 3.6 };

export interface BedSlot {
  id: string;
  x: number;
  z: number;
}

/** Фиксированные 12 грядок в северной половине фермы (4 × 3). */
export const BED_SLOTS: BedSlot[] = (() => {
  const slots: BedSlot[] = [];
  const xs = [-12.4, -5, 5, 12.4];
  const zs = [-13, -8, -3];
  zs.forEach((z, r) => {
    xs.forEach((x, c) => {
      slots.push({ id: `bed_${r}_${c}`, x, z });
    });
  });
  return slots;
})();

export interface ShopDef {
  id: ShopId;
  title: string;
  subtitle: string;
  emoji: string;
  /** Позиция здания в мире (за периметром фермы). */
  position: [number, number];
  /** Поворот здания вокруг Y. */
  rotation: number;
  wallColor: string;
  roofColor: string;
  signColor: string;
}

/**
 * Все три магазина стоят за забором, южнее фермы —
 * «торговая улица» прямо перед входом на ферму.
 */
export const SHOPS: Record<ShopId, ShopDef> = {
  seeds: {
    id: 'seeds',
    title: 'Лавка семян',
    subtitle: '5 видов овощей',
    emoji: '🌱',
    position: [0, 28],
    rotation: Math.PI,
    wallColor: '#e8d9b5',
    roofColor: '#3f8f4a',
    signColor: '#2f7a3b',
  },
  pens: {
    id: 'pens',
    title: 'Загоны',
    subtitle: 'Круглый загон для животных',
    emoji: '⭕',
    position: [-16, 26],
    rotation: Math.PI - 0.35,
    wallColor: '#dcc79c',
    roofColor: '#b4623a',
    signColor: '#9c5330',
  },
  animals: {
    id: 'animals',
    title: 'Живность',
    subtitle: 'Куры, козы, овцы, свиньи, коровы',
    emoji: '🐄',
    position: [16, 26],
    rotation: Math.PI + 0.35,
    wallColor: '#e4d3c2',
    roofColor: '#3f6f9f',
    signColor: '#2f5c86',
  },
};

export const SHOP_ORDER: ShopId[] = ['seeds', 'pens', 'animals'];

/** Занятые декором места внутри фермы (амбар, колодец) — сюда нельзя ставить загон. */
export const OBSTACLES: { x: number; z: number; r: number }[] = [
  { x: -12.5, z: 12.5, r: 4.6 },
  { x: -6.2, z: 13.6, r: 2.2 },
  { x: -2.8, z: 10.5, r: 1.8 },
  { x: 13, z: 13, r: 2.6 },
];

export const START_COINS = 250;

/** Границы, за которые нельзя увести камеру. */
export const CAMERA_BOUNDS = { x: 42, minZ: -40, maxZ: 44 };
