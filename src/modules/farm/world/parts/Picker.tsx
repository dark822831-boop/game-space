/**
 * Обработка тапа: луч из камеры в сцену фермы.
 * Событие приходит из HTML-слоя управления (мобильные жесты).
 */

import React, { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CROPS, SHOPS, type ShopId } from '../../shared/farmConfig';
import { farmCamera, focusCamera } from '../../shared/farmCameraState';
import { farmBus } from '../../shared/farmBus';
import { isBedReady, useFarmStore } from '../../shared/farmStore';
import type { FarmTarget } from '../lib';

function findTarget(object: THREE.Object3D): FarmTarget | null {
  let current: THREE.Object3D | null = object;
  while (current) {
    const target = current.userData?.farmTarget as FarmTarget | undefined;
    if (target) return target;
    current = current.parent;
  }
  return null;
}

export function Picker({ rootRef }: { rootRef: React.RefObject<THREE.Group> }) {
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();

    return farmBus.on('tap', ({ ndcX, ndcY }) => {
      const store = useFarmStore.getState();
      pointer.set(ndcX, ndcY);
      raycaster.setFromCamera(pointer, camera);

      // Режим установки загона: ставим туда, куда попал луч по земле
      if (store.placement?.kind === 'pen') {
        if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
          store.placePen(hitPoint.x, hitPoint.z);
        }
        return;
      }

      const root = rootRef.current;
      if (!root) return;

      const hits = raycaster.intersectObjects(root.children, true);
      for (const hit of hits) {
        const target = findTarget(hit.object);
        if (!target) continue;

        if (target.type === 'shop') {
          const shop = SHOPS[target.id as ShopId];
          // подводим камеру к лавке, чтобы товар был виден за панелью
          focusCamera(shop.position[0], shop.position[1] - 9, Math.min(farmCamera.dist, farmCamera.fitDist * 0.75));
          store.setOpenShop(shop.id);
          return;
        }

        if (target.type === 'bed') {
          const bed = store.beds.find((b) => b.id === target.id);
          if (!bed) return;
          if (!bed.crop) {
            store.setPlantingBed(bed.id);
          } else if (isBedReady(bed)) {
            store.harvestBed(bed.id);
          } else {
            const def = CROPS[bed.crop];
            const left = Math.ceil((def.growSeconds * 1000 - (Date.now() - bed.plantedAt)) / 1000);
            store.notify(`${def.emoji} ${def.name}: осталось ${left} c`);
          }
          return;
        }

        if (target.type === 'animal') {
          store.collectProduct(target.id);
          return;
        }
      }

      // Промах по объектам — закрываем открытые панели
      if (store.openShop || store.plantingBedId || store.inventoryOpen) {
        store.setOpenShop(null);
        store.setInventoryOpen(false);
        store.setPlantingBed(null);
      }
    });
  }, [camera, rootRef]);

  return null;
}
