/**
 * Мобильное управление камерой (единственный способ управления игрой).
 *
 * Один палец  — движение по ферме.
 * Два пальца  — щипок: приближение/отдаление, поворот: вращение вокруг точки взгляда,
 *               вертикальное перемещение: наклон камеры.
 * Короткое касание — тап по объекту (магазин, грядка, животное, земля).
 *
 * Слой лежит поверх canvas, поэтому базовые OrbitControls сцены жестов не получают.
 */

import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../../../../store/gameStore';
import { farmBus } from '../../shared/farmBus';
import { FARM_VIEW } from '../../shared/farmConfig';
import {
  farmCamera,
  forwardVector,
  panCamera,
  rightVector,
  rotateCamera,
  tiltCamera,
  zoomCamera,
} from '../../shared/farmCameraState';

/** fov камеры из App.jsx — нужен для перевода пикселей в мировые единицы. */
const FOV = 45;
const TAP_MS = 350;
const TAP_SLOP = 14;

interface PointerInfo {
  x: number;
  y: number;
}

export function FarmTouchLayer() {
  const currentView = useGameStore((s) => s.currentView);
  const active = currentView === FARM_VIEW;
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || !active) return;

    const pointers = new Map<number, PointerInfo>();
    let multiTouch = false;
    let tap: { id: number; x: number; y: number; time: number } | null = null;
    let last2: { dist: number; angle: number; midY: number } | null = null;

    const worldPerPixel = () =>
      (2 * Math.tan((FOV / 2) * (Math.PI / 180)) * farmCamera.curDist) / window.innerHeight;

    const twoFingerState = () => {
      const list = Array.from(pointers.values()).slice(0, 2);
      const [a, b] = list;
      if (!a || !b) return null;
      return {
        dist: Math.hypot(b.x - a.x, b.y - a.y),
        angle: Math.atan2(b.y - a.y, b.x - a.x),
        midY: (a.y + b.y) / 2,
      };
    };

    const onDown = (event: PointerEvent) => {
      event.preventDefault();
      layer.setPointerCapture?.(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.size === 1) {
        multiTouch = false;
        tap = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now() };
      } else {
        multiTouch = true;
        tap = null;
        last2 = twoFingerState();
      }
    };

    const onMove = (event: PointerEvent) => {
      const prev = pointers.get(event.pointerId);
      if (!prev) return;
      event.preventDefault();

      const dx = event.clientX - prev.x;
      const dy = event.clientY - prev.y;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (tap && event.pointerId === tap.id) {
        if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > TAP_SLOP) tap = null;
      }

      if (pointers.size === 1 && !multiTouch) {
        // Движение камеры: сцена «едет» вслед за пальцем
        const k = worldPerPixel();
        const kz = k / Math.max(0.35, Math.sin(farmCamera.curPitch));
        const [rx, rz] = rightVector(farmCamera.curYaw);
        const [fx, fz] = forwardVector(farmCamera.curYaw);
        panCamera(-rx * dx * k + fx * dy * kz, -rz * dx * k + fz * dy * kz);
        return;
      }

      if (pointers.size >= 2) {
        const now = twoFingerState();
        if (now && last2) {
          if (now.dist > 8 && last2.dist > 8) zoomCamera(last2.dist / now.dist);

          let dAngle = now.angle - last2.angle;
          while (dAngle > Math.PI) dAngle -= Math.PI * 2;
          while (dAngle < -Math.PI) dAngle += Math.PI * 2;
          rotateCamera(dAngle);

          tiltCamera((now.midY - last2.midY) * 0.005);
        }
        last2 = now;
      }
    };

    const finish = (event: PointerEvent) => {
      const wasTap =
        tap !== null &&
        tap.id === event.pointerId &&
        !multiTouch &&
        performance.now() - tap.time < TAP_MS &&
        Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= TAP_SLOP;

      pointers.delete(event.pointerId);
      if (pointers.size < 2) last2 = null;
      if (pointers.size === 0) multiTouch = false;
      tap = null;

      if (wasTap) {
        farmBus.emit('tap', {
          ndcX: (event.clientX / window.innerWidth) * 2 - 1,
          ndcY: -(event.clientY / window.innerHeight) * 2 + 1,
        });
      }
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomCamera(event.deltaY > 0 ? 1.12 : 0.89);
    };

    const onContextMenu = (event: Event) => event.preventDefault();

    layer.addEventListener('pointerdown', onDown, { passive: false });
    layer.addEventListener('pointermove', onMove, { passive: false });
    layer.addEventListener('pointerup', finish);
    layer.addEventListener('pointercancel', finish);
    layer.addEventListener('wheel', onWheel, { passive: false });
    layer.addEventListener('contextmenu', onContextMenu);

    return () => {
      layer.removeEventListener('pointerdown', onDown);
      layer.removeEventListener('pointermove', onMove);
      layer.removeEventListener('pointerup', finish);
      layer.removeEventListener('pointercancel', finish);
      layer.removeEventListener('wheel', onWheel);
      layer.removeEventListener('contextmenu', onContextMenu);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      ref={layerRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 5,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
        cursor: 'grab',
      }}
    />
  );
}
