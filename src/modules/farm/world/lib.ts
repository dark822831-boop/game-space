/**
 * Художественная база фермы: кэш материалов и процедурные текстуры.
 * Все текстуры рисуются на canvas в рантайме — внешних ассетов нет,
 * но картинка перестаёт быть «плоскими цветными кубиками».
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
  map?: THREE.Texture;
  /** Ключ для кэша, если передана текстура. */
  key?: string;
}

const materialCache = new Map<string, THREE.MeshStandardMaterial>();

/** Кэшированный MeshStandardMaterial — один материал на комбинацию настроек. */
export function mat(color: string, options: MatOptions = {}) {
  const { map, key, ...rest } = options;
  const cacheKey = `${color}|${key ?? ''}|${JSON.stringify(rest)}`;
  const cached = materialCache.get(cacheKey);
  if (cached) return cached;

  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    map,
    flatShading: rest.flat ?? true,
    roughness: rest.roughness ?? 0.85,
    metalness: rest.metalness ?? 0,
    transparent: rest.transparent ?? (rest.opacity !== undefined && rest.opacity < 1),
    opacity: rest.opacity ?? 1,
    depthWrite: rest.depthWrite ?? true,
    side: rest.side ?? THREE.FrontSide,
  });

  if (rest.emissive) {
    material.emissive = new THREE.Color(rest.emissive);
    material.emissiveIntensity = rest.emissiveIntensity ?? 1;
  }

  materialCache.set(cacheKey, material);
  return material;
}

/** После включения теней уже скомпилированные материалы нужно пересобрать. */
export function refreshMaterials() {
  materialCache.forEach((material) => {
    material.needsUpdate = true;
  });
}

/** Полностью прозрачный материал для «хитбоксов» (кликается, но не виден). */
export const hitboxMaterial = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

// ---------------------------------------------------------------------------
// Процедурные текстуры
// ---------------------------------------------------------------------------

type Ctx = CanvasRenderingContext2D;

function canvas2d(size: number): [HTMLCanvasElement, Ctx | null] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext('2d')];
}

function finish(canvas: HTMLCanvasElement, repeat = 1) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Рисует содержимое 9 раз со сдвигом — тайл получается бесшовным. */
function tiled(ctx: Ctx, size: number, draw: () => void) {
  for (let ox = -1; ox <= 1; ox += 1) {
    for (let oy = -1; oy <= 1; oy += 1) {
      ctx.save();
      ctx.translate(ox * size, oy * size);
      draw();
      ctx.restore();
    }
  }
}

const textureCache = new Map<string, THREE.Texture>();

function cachedTexture(key: string, build: () => THREE.Texture) {
  const cached = textureCache.get(key);
  if (cached) return cached;
  const texture = build();
  textureCache.set(key, texture);
  return texture;
}

/** Детерминированный псевдослучайный генератор (одинаковый мир при перезагрузке). */
export function makeRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

/** Луговая трава: мягкие пятна и травинки, тайл бесшовный. */
export function grassTexture(base = '#6aa84a', light = '#7fb857', dark = '#5b9442') {
  return cachedTexture(`grass|${base}|${light}|${dark}`, () => {
    const size = 512;
    const [canvas, ctx] = canvas2d(size);
    if (!ctx) return finish(canvas, 55);
    const random = makeRandom(7);

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    const patches = Array.from({ length: 70 }, () => ({
      x: random() * size,
      y: random() * size,
      r: 18 + random() * 46,
      light: random() > 0.5,
    }));

    const blades = Array.from({ length: 1500 }, () => ({
      x: random() * size,
      y: random() * size,
      len: 3 + random() * 5,
      a: -Math.PI / 2 + (random() - 0.5) * 1.0,
      light: random() > 0.45,
    }));

    tiled(ctx, size, () => {
      ctx.globalAlpha = 0.14;
      patches.forEach((patch) => {
        const gradient = ctx.createRadialGradient(patch.x, patch.y, 0, patch.x, patch.y, patch.r);
        gradient.addColorStop(0, patch.light ? light : dark);
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(patch.x, patch.y, patch.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 1.5;
      blades.forEach((blade) => {
        ctx.strokeStyle = blade.light ? light : dark;
        ctx.beginPath();
        ctx.moveTo(blade.x, blade.y);
        ctx.lineTo(blade.x + Math.cos(blade.a) * blade.len, blade.y + Math.sin(blade.a) * blade.len);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    });

    return finish(canvas, 55);
  });
}

/** Подстриженный газон фермы: трава + полосы от газонокосилки. */
export function lawnTexture() {
  return cachedTexture('lawn', () => {
    const size = 512;
    const [canvas, ctx] = canvas2d(size);
    if (!ctx) return finish(canvas, 5);
    const random = makeRandom(303);

    ctx.fillStyle = '#79b452';
    ctx.fillRect(0, 0, size, size);

    // полосы кошения
    ctx.globalAlpha = 0.09;
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#2f5c25';
      ctx.fillRect((i * size) / 2, 0, size / 2, size);
    }
    ctx.globalAlpha = 1;

    const blades = Array.from({ length: 1400 }, () => ({
      x: random() * size,
      y: random() * size,
      len: 3 + random() * 4,
      a: -Math.PI / 2 + (random() - 0.5) * 0.9,
      light: random() > 0.5,
    }));

    tiled(ctx, size, () => {
      ctx.globalAlpha = 0.26;
      ctx.lineWidth = 1.4;
      blades.forEach((blade) => {
        ctx.strokeStyle = blade.light ? '#8ac263' : '#649a45';
        ctx.beginPath();
        ctx.moveTo(blade.x, blade.y);
        ctx.lineTo(blade.x + Math.cos(blade.a) * blade.len, blade.y + Math.sin(blade.a) * blade.len);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    });

    return finish(canvas, 5);
  });
}

/** Земля грядки: комья и мелкие камешки. */
export function soilTexture() {
  return cachedTexture('soil', () => {
    const size = 256;
    const [canvas, ctx] = canvas2d(size);
    if (!ctx) return finish(canvas, 2);
    const random = makeRandom(21);

    ctx.fillStyle = '#5b3d26';
    ctx.fillRect(0, 0, size, size);

    const clods = Array.from({ length: 320 }, () => ({
      x: random() * size,
      y: random() * size,
      r: 2 + random() * 7,
      ry: 0.6 + random() * 0.5,
      rot: random() * Math.PI,
      light: random() > 0.5,
      alpha: 0.35 + random() * 0.3,
    }));
    const stones = Array.from({ length: 34 }, () => ({
      x: random() * size,
      y: random() * size,
      r: 1 + random() * 1.8,
    }));

    tiled(ctx, size, () => {
      clods.forEach((clod) => {
        ctx.globalAlpha = clod.alpha;
        ctx.fillStyle = clod.light ? '#6d4a2d' : '#48301d';
        ctx.beginPath();
        ctx.ellipse(clod.x, clod.y, clod.r, clod.r * clod.ry, clod.rot, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#8d7a63';
      stones.forEach((stone) => {
        ctx.beginPath();
        ctx.arc(stone.x, stone.y, stone.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    });

    return finish(canvas, 2);
  });
}

/** Грунтовая дорога: светлая земля и камешки. */
export function dirtTexture() {
  return cachedTexture('dirt', () => {
    const size = 256;
    const [canvas, ctx] = canvas2d(size);
    if (!ctx) return finish(canvas, 4);
    const random = makeRandom(33);

    ctx.fillStyle = '#c6a578';
    ctx.fillRect(0, 0, size, size);

    const spots = Array.from({ length: 220 }, () => ({
      x: random() * size,
      y: random() * size,
      rx: 3 + random() * 9,
      ry: 2 + random() * 5,
      rot: random() * Math.PI,
      light: random() > 0.5,
      alpha: 0.2 + random() * 0.25,
    }));
    const pebbles = Array.from({ length: 60 }, () => ({
      x: random() * size,
      y: random() * size,
      r: 1 + random() * 2,
    }));

    tiled(ctx, size, () => {
      spots.forEach((spot) => {
        ctx.globalAlpha = spot.alpha;
        ctx.fillStyle = spot.light ? '#b8956a' : '#d6b98f';
        ctx.beginPath();
        ctx.ellipse(spot.x, spot.y, spot.rx, spot.ry, spot.rot, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#9c8262';
      pebbles.forEach((pebble) => {
        ctx.beginPath();
        ctx.arc(pebble.x, pebble.y, pebble.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    });

    return finish(canvas, 4);
  });
}

/** Утоптанная земля загона с мягким переходом в траву (RGBA-декаль). */
export function penGroundTexture() {
  return cachedTexture('pen-ground', () => {
    const size = 512;
    const [canvas, ctx] = canvas2d(size);
    if (!ctx) {
      const texture = new THREE.CanvasTexture(canvas);
      return texture;
    }
    const random = makeRandom(51);
    const c = size / 2;

    ctx.clearRect(0, 0, size, size);

    // основа с рваным краем
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= 64; i += 1) {
      const a = (i / 64) * Math.PI * 2;
      const r = c * (0.9 + Math.sin(a * 7) * 0.015 + (random() - 0.5) * 0.02);
      const x = c + Math.cos(a) * r;
      const y = c + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = '#a98a5f';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 420; i += 1) {
      ctx.globalAlpha = 0.18 + random() * 0.28;
      ctx.fillStyle = random() > 0.5 ? '#95784f' : '#bb9e73';
      ctx.beginPath();
      ctx.ellipse(random() * size, random() * size, 6 + random() * 20, 4 + random() * 12, random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#d7b866';
    ctx.lineWidth = 2;
    for (let i = 0; i < 160; i += 1) {
      const x = random() * size;
      const y = random() * size;
      const a = random() * Math.PI;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
      ctx.stroke();
    }
    ctx.restore();

    // мягкое затухание к краю
    ctx.globalCompositeOperation = 'destination-in';
    const fade = ctx.createRadialGradient(c, c, c * 0.62, c, c, c * 0.92);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  });
}

/** Доски: горизонтальные планки с текстурой дерева. */
export function plankTexture(base = '#d9b382', gap = '#a8814f', rows = 6) {
  return cachedTexture(`plank|${base}|${gap}|${rows}`, () => {
    const size = 256;
    const [canvas, ctx] = canvas2d(size);
    if (!ctx) return finish(canvas, 1);
    const random = makeRandom(77);
    const rowH = size / rows;

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    for (let r = 0; r < rows; r += 1) {
      const y = r * rowH;
      // лёгкая разница тона у досок
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = r % 2 ? '#ffffff' : '#000000';
      ctx.fillRect(0, y, size, rowH);

      // волокна
      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = gap;
      ctx.lineWidth = 1;
      for (let i = 0; i < 7; i += 1) {
        const yy = y + 3 + random() * (rowH - 6);
        ctx.beginPath();
        ctx.moveTo(0, yy);
        ctx.bezierCurveTo(size * 0.3, yy + (random() - 0.5) * 4, size * 0.7, yy + (random() - 0.5) * 4, size, yy);
        ctx.stroke();
      }

      // шов между досками
      ctx.globalAlpha = 1;
      ctx.fillStyle = gap;
      ctx.fillRect(0, y + rowH - 2, size, 2);
    }
    ctx.globalAlpha = 1;

    return finish(canvas, 1);
  });
}

/** Черепица / дранка на крыше. */
export function shingleTexture(base = '#c25a3f', dark = '#8f3c28') {
  return cachedTexture(`shingle|${base}|${dark}`, () => {
    const size = 256;
    const [canvas, ctx] = canvas2d(size);
    if (!ctx) return finish(canvas, 1);
    const rows = 8;
    const cols = 8;
    const h = size / rows;
    const w = size / cols;

    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, size, size);

    for (let r = 0; r < rows; r += 1) {
      const offset = r % 2 ? w / 2 : 0;
      for (let c = -1; c <= cols; c += 1) {
        const x = c * w + offset;
        const y = r * h;
        ctx.fillStyle = base;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + 1);
        ctx.lineTo(x + w - 1, y + 1);
        ctx.lineTo(x + w - 1, y + h - 3);
        ctx.quadraticCurveTo(x + w / 2, y + h + 1, x + 1, y + h - 3);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#000000';
        ctx.fillRect(x + 1, y + h - 5, w - 2, 4);
        ctx.globalAlpha = 1;
      }
    }

    return finish(canvas, 1);
  });
}

/** Полосатый тент навеса. */
export function stripeTexture(a: string, b: string, stripes = 8) {
  return cachedTexture(`stripe|${a}|${b}|${stripes}`, () => {
    const size = 256;
    const [canvas, ctx] = canvas2d(size);
    if (!ctx) return finish(canvas, 1);
    const w = size / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 ? a : b;
      ctx.fillRect(i * w, 0, w, size);
    }
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, size * 0.82, size, size * 0.18);
    ctx.globalAlpha = 1;
    return finish(canvas, 1);
  });
}

/** Штукатурка/побелка стен с лёгким шумом. */
export function plasterTexture(base: string) {
  return cachedTexture(`plaster|${base}`, () => {
    const size = 256;
    const [canvas, ctx] = canvas2d(size);
    if (!ctx) return finish(canvas, 1);
    const random = makeRandom(91);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i += 1) {
      ctx.globalAlpha = 0.05 + random() * 0.08;
      ctx.fillStyle = random() > 0.5 ? '#ffffff' : '#000000';
      ctx.beginPath();
      ctx.arc(random() * size, random() * size, 1 + random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return finish(canvas, 1);
  });
}

const emojiTextures = new Map<string, THREE.CanvasTexture>();

/** Текстура-иконка с эмодзи (для спрайтов-маркеров). */
export function emojiTexture(emoji: string) {
  const cached = emojiTextures.get(emoji);
  if (cached) return cached;

  const size = 128;
  const [canvas, ctx] = canvas2d(size);

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // мягкая тень «пузыря»
    ctx.shadowColor = 'rgba(20, 40, 15, 0.35)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.lineWidth = 5;
    ctx.strokeStyle = '#7ac04f';
    ctx.stroke();

    ctx.font = '62px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, size / 2, size / 2 + 4);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  emojiTextures.set(emoji, texture);
  return texture;
}

const signTextures = new Map<string, THREE.CanvasTexture>();

/** Текстура вывески: заголовок, подпись и деревянная рамка. */
export function signTexture(title: string, subtitle: string, bg: string, fg = '#fff6e0') {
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

    // фактура дерева на вывеске
    const random = makeRandom(13);
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const y = random() * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + (random() - 0.5) * 10, w * 0.7, y + (random() - 0.5) * 10, w, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 66px system-ui, sans-serif';
    ctx.fillText(title, w / 2, subtitle ? h / 2 - 22 : h / 2);

    if (subtitle) {
      ctx.font = '34px system-ui, sans-serif';
      ctx.globalAlpha = 0.88;
      ctx.fillText(subtitle, w / 2, h / 2 + 42);
      ctx.globalAlpha = 1;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  signTextures.set(key, texture);
  return texture;
}

let skyTexture: THREE.CanvasTexture | null = null;

/** Градиент неба для купола. */
export function skyGradientTexture() {
  if (skyTexture) return skyTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#7fc9e8');
    gradient.addColorStop(0.42, '#a9dcef');
    gradient.addColorStop(0.62, '#d6ecdd');
    gradient.addColorStop(0.78, '#e8e2c2');
    gradient.addColorStop(1, '#cbd9a8');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 8, 512);
  }

  skyTexture = new THREE.CanvasTexture(canvas);
  skyTexture.colorSpace = THREE.SRGBColorSpace;
  return skyTexture;
}

let cloudTex: THREE.CanvasTexture | null = null;

/** Мягкое облако для спрайтов на небе. */
export function cloudTexture() {
  if (cloudTex) return cloudTex;

  const size = 256;
  const [canvas, ctx] = canvas2d(size);
  if (ctx) {
    const random = makeRandom(5);
    ctx.clearRect(0, 0, size, size);
    for (let i = 0; i < 14; i += 1) {
      const x = size * (0.2 + random() * 0.6);
      const y = size * (0.4 + random() * 0.25);
      const r = size * (0.1 + random() * 0.16);
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
      gradient.addColorStop(0.7, 'rgba(255,255,255,0.55)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  cloudTex = new THREE.CanvasTexture(canvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;
  return cloudTex;
}

/** Тип цели, по которой можно тапнуть. */
export type FarmTarget =
  | { type: 'shop'; id: string }
  | { type: 'bed'; id: string }
  | { type: 'animal'; id: string }
  | { type: 'ground' };
