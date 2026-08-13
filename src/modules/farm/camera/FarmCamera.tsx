/**
 * Камера фермы — вид сверху.
 * Каждый кадр плавно подтягивает камеру к значениям из farmCameraState
 * (их меняет мобильный слой жестов) и перекрывает базовые OrbitControls сцены.
 */

import React, { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../../store/gameStore';
import { FARM_VIEW } from '../shared/farmConfig';
import { farmCamera, fitCameraToScreen } from '../shared/farmCameraState';

export function FarmCamera() {
  const currentView = useGameStore((s) => s.currentView);
  const active = currentView === FARM_VIEW;
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);

  // Отключаем жесты браузера (скролл/зум страницы) на самом канвасе
  useEffect(() => {
    const canvas = gl.domElement;
    const prev = canvas.style.touchAction;
    canvas.style.touchAction = 'none';
    return () => {
      canvas.style.touchAction = prev;
    };
  }, [gl]);

  // Подгоняем стартовую дистанцию под экран: на телефоне в портрете нужен больший отлёт
  useEffect(() => {
    const fov = 'fov' in camera ? (camera as THREE.PerspectiveCamera).fov : 45;
    const dist = fitCameraToScreen(fov, size.width / Math.max(1, size.height));
    if (!farmCamera.initialized) {
      farmCamera.dist = dist;
      farmCamera.curDist = dist;
    }
  }, [camera, size.width, size.height]);

  useFrame(({ camera: cam }, rawDelta) => {
    if (!active) return;

    const delta = Math.min(rawDelta, 0.1);
    const t = farmCamera.initialized ? 1 - Math.exp(-14 * delta) : 1;
    farmCamera.initialized = true;

    farmCamera.curX += (farmCamera.targetX - farmCamera.curX) * t;
    farmCamera.curZ += (farmCamera.targetZ - farmCamera.curZ) * t;
    farmCamera.curYaw += (farmCamera.yaw - farmCamera.curYaw) * t;
    farmCamera.curPitch += (farmCamera.pitch - farmCamera.curPitch) * t;
    farmCamera.curDist += (farmCamera.dist - farmCamera.curDist) * t;

    const cosPitch = Math.cos(farmCamera.curPitch);
    const sinPitch = Math.sin(farmCamera.curPitch);

    cam.position.set(
      farmCamera.curX + Math.sin(farmCamera.curYaw) * cosPitch * farmCamera.curDist,
      Math.max(2, sinPitch * farmCamera.curDist),
      farmCamera.curZ + Math.cos(farmCamera.curYaw) * cosPitch * farmCamera.curDist
    );
    cam.lookAt(farmCamera.curX, 0, farmCamera.curZ);
    cam.updateMatrixWorld();
  });

  return null;
}
