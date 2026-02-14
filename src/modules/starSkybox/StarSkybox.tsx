import React, { useEffect, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import modelUrl from './assets/billions_stars_skybox_hdri_panorama.glb?url';
import { withAssetErrorBoundary } from '../../core/withAssetErrorBoundary';

const _StarSkybox = () => {
  const { scene } = useGLTF(modelUrl);
  const groupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!scene) return;

    // Вычисляем bounding box модели, чтобы узнать её реальный размер и центр
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    console.log('[Skybox] размер:', size, 'центр:', center);

    // Обходим все меши
    scene.traverse((obj: THREE.Object3D) => {
      if (!obj.isMesh) return;
      obj.frustumCulled = false;
      if (obj.material) {
        // Пробуем без BackSide, возможно модель уже внутри ориентирована
        // obj.material.side = THREE.BackSide;
        obj.material.depthWrite = false;
        obj.material.depthTest = false;
        obj.material.toneMapped = false;
      }
      obj.renderOrder = -1000;
    });

    // Если центр не в (0,0,0), скорректируем позицию группы
    if (groupRef.current) {
      // Смещаем группу так, чтобы центр модели оказался в начале координат
      groupRef.current.position.copy(center.clone().negate());
    }
  }, [scene]);

  // Масштаб подбираем так, чтобы сфера гарантированно охватывала камеру.
  // Поскольку камера обычно в радиусе 50, а размер модели может быть 2-10,
  // ставим масштаб 1000, чтобы получить радиус 1000-5000.
  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <primitive object={scene} scale={5000} />
    </group>
  );
};

export const StarSkybox = withAssetErrorBoundary(_StarSkybox, 'StarSkybox');