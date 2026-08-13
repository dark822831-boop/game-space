/**
 * Состояние камеры фермы (вид сверху).
 * Обычный объект, а не React-state: слой жестов пишет сюда каждый кадр,
 * а модуль FarmCamera плавно подтягивает камеру к этим значениям.
 */

import { CAMERA_BOUNDS } from './farmConfig';

export const MIN_DIST = 12;
export const MAX_DIST = 140;
/** Угол наклона: 0 — горизонт, PI/2 — строго сверху. */
export const MIN_PITCH = 0.55;
export const MAX_PITCH = 1.45;

export interface FarmCameraState {
  /** Куда смотрим (точка на земле). */
  targetX: number;
  targetZ: number;
  /** Поворот вокруг вертикальной оси, рад. */
  yaw: number;
  /** Наклон, рад. */
  pitch: number;
  /** Дистанция до точки взгляда. */
  dist: number;
  /** Сглаженные значения, применяемые к камере. */
  curX: number;
  curZ: number;
  curYaw: number;
  curPitch: number;
  curDist: number;
  /** Первый кадр — ставим камеру мгновенно, без интерполяции. */
  initialized: boolean;
  /** Дистанция «вся ферма в кадре», зависит от размера экрана. */
  fitDist: number;
}

const DEFAULTS = {
  targetX: 0,
  targetZ: 4,
  yaw: 0,
  pitch: 1.0,
  dist: 60,
};

export const farmCamera: FarmCameraState = {
  ...DEFAULTS,
  curX: DEFAULTS.targetX,
  curZ: DEFAULTS.targetZ,
  curYaw: DEFAULTS.yaw,
  curPitch: DEFAULTS.pitch,
  curDist: DEFAULTS.dist,
  initialized: false,
  fitDist: DEFAULTS.dist,
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Горизонтальное направление «вперёд» (вглубь экрана) при текущем повороте. */
export function forwardVector(yaw: number): [number, number] {
  return [-Math.sin(yaw), -Math.cos(yaw)];
}

/** Горизонтальное направление «вправо» на экране. */
export function rightVector(yaw: number): [number, number] {
  return [Math.cos(yaw), -Math.sin(yaw)];
}

/** Сдвиг камеры в мировых единицах. */
export function panCamera(dx: number, dz: number) {
  farmCamera.targetX = clamp(farmCamera.targetX + dx, -CAMERA_BOUNDS.x, CAMERA_BOUNDS.x);
  farmCamera.targetZ = clamp(farmCamera.targetZ + dz, CAMERA_BOUNDS.minZ, CAMERA_BOUNDS.maxZ);
}

/** Приближение/отдаление (factor < 1 — ближе). */
export function zoomCamera(factor: number) {
  farmCamera.dist = clamp(farmCamera.dist * factor, MIN_DIST, MAX_DIST);
}

/** Поворот вокруг точки взгляда. */
export function rotateCamera(deltaYaw: number) {
  farmCamera.yaw += deltaYaw;
}

/** Наклон камеры (жест двумя пальцами вверх/вниз). */
export function tiltCamera(deltaPitch: number) {
  farmCamera.pitch = clamp(farmCamera.pitch + deltaPitch, MIN_PITCH, MAX_PITCH);
}

/** Мгновенно перевести взгляд на точку. */
export function focusCamera(x: number, z: number, dist?: number) {
  farmCamera.targetX = clamp(x, -CAMERA_BOUNDS.x, CAMERA_BOUNDS.x);
  farmCamera.targetZ = clamp(z, CAMERA_BOUNDS.minZ, CAMERA_BOUNDS.maxZ);
  if (dist !== undefined) farmCamera.dist = clamp(dist, MIN_DIST, MAX_DIST);
}

/**
 * Подобрать дистанцию так, чтобы ферма помещалась по ширине экрана.
 * На вертикальном телефоне поле зрения узкое, поэтому камера отъезжает дальше.
 */
export function fitCameraToScreen(fovDeg: number, aspect: number) {
  const halfV = Math.tan((fovDeg / 2) * (Math.PI / 180));
  const halfH = Math.max(0.05, halfV * aspect);
  const dist = clamp(15.5 / halfH, MIN_DIST, MAX_DIST);
  farmCamera.fitDist = dist;
  return dist;
}

/** Сброс к стартовому виду сверху. */
export function resetCamera() {
  farmCamera.targetX = DEFAULTS.targetX;
  farmCamera.targetZ = DEFAULTS.targetZ;
  farmCamera.yaw = DEFAULTS.yaw;
  farmCamera.pitch = DEFAULTS.pitch;
  farmCamera.dist = farmCamera.fitDist;
}
