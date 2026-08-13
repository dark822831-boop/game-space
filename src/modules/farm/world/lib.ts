/**
 * Мелкие помощники для 3D-сцены фермы:
 * кэш материалов (меньше draw-call'ов) и генерация текстур на canvas
 * (никаких внешних ассетов — всё рисуется в рантайме).
 */

import * as THREE from 'three';

interface MatOptions {
  flat?: boolean;
  roughness?: number;
  metalness?: number;
  opacity?: number;
  transparent?: boolean;
  depthWrite?: boolean;
  side?: THREE.Side;
  emissive?: string;
  emissiveIntensity?: number;
}

const materialCache = new Map<string, THREE.MeshStandardMaterial>();

/** Кэшированный MeshStandardMaterial — один материал на цвет/настройки. */
export function mat(color: string, options: MatOptions = {}) {
  const key = `${color}|${JSON.stringify(options)}`;
  const cached = materialCache.get(key);
  if (cached) return cached;

  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    flatShading: options.flat ?? true,
    roughness: options.roughness ?? 0.9,
    metalness: options.metalness ?? 0,
    transparent: options.transparent ?? (options.opacity !== undefined && options.opacity < 1),
    opacity: options.opacity ?? 1,
    depthWrite: options.depthWrite ?? true,
    side: options.side ?? THREE.FrontSide,
  });

  if (options.emissive) {
    material.emissive = new THREE.Color(options.emissive);
    material.emissiveIntensity = options.emissiveIntensity ?? 1;
  }

  materialCache.set(key, material);
  return material;
}

/** Полностью прозрачный материал для «хитбоксов» (кликается, но не виден). */
export const hitboxMaterial = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

/** Материал мягкой тени-пятна под объектами. */
export const shadowMaterial = new THREE.MeshBasicMaterial({
  color: new THREE.Color('#20301c'),
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
});

const emojiTextures = new Map<string, THREE.CanvasTexture>();

/** Текстура-иконка с эмодзи (для спрайтов-маркеров). */
export function emojiTexture(emoji: string) {
  const cached = emojiTextures.get(emoji);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(60,90,40,0.85)';
    ctx.stroke();

    ctx.font = '68px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, size / 2, size / 2 + 4);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  emojiTextures.set(emoji, texture);
  return texture;
}

const signTextures = new Map<string, THREE.CanvasTexture>();

/** Текстура вывески магазина: заголовок + подпись. */
export function signTexture(title: string, subtitle: string, bg: string, fg = '#ffffff') {
  const key = `${title}|${subtitle}|${bg}|${fg}`;
  const cached = signTextures.get(key);
  if (cached) return cached;

  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 68px system-ui, sans-serif';
    ctx.fillText(title, w / 2, subtitle ? h / 2 - 24 : h / 2);

    if (subtitle) {
      ctx.font = '38px system-ui, sans-serif';
      ctx.globalAlpha = 0.9;
      ctx.fillText(subtitle, w / 2, h / 2 + 44);
      ctx.globalAlpha = 1;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  signTextures.set(key, texture);
  return texture;
}

let skyTexture: THREE.CanvasTexture | null = null;

/** Вертикальный градиент неба для купола. */
export function skyGradientTexture() {
  if (skyTexture) return skyTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#dff0c8');
    gradient.addColorStop(0.35, '#9fd6f2');
    gradient.addColorStop(1, '#3f8fd0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 4, 256);
  }

  skyTexture = new THREE.CanvasTexture(canvas);
  return skyTexture;
}

/** Детерминированный псевдослучайный генератор (одинаковый декор при перезагрузке). */
export function makeRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** Тип цели, по которой можно тапнуть. */
export type FarmTarget =
  | { type: 'shop'; id: string }
  | { type: 'bed'; id: string }
  | { type: 'animal'; id: string }
  | { type: 'ground' };
