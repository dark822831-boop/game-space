/** Декор: деревья вокруг фермы, амбар, колодец, кусты. */

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FARM, SHOPS } from '../../shared/farmConfig';
import { makeRandom, mat, shadowMaterial } from '../lib';

interface TreeSpot {
  x: number;
  z: number;
  scale: number;
  rot: number;
}

function useTreeSpots() {
  return useMemo<TreeSpot[]>(() => {
    const random = makeRandom(1337);
    const spots: TreeSpot[] = [];
    const half = FARM.half;
    const shopSpots = Object.values(SHOPS).map((s) => s.position);

    let guard = 0;
    while (spots.length < 34 && guard < 500) {
      guard += 1;
      const x = (random() - 0.5) * 130;
      const z = (random() - 0.5) * 130 + 4;

      // не внутри фермы и не на дороге/торговой улице
      const insideFarm = Math.abs(x) < half + 3 && Math.abs(z) < half + 3;
      const onRoad = Math.abs(x) < 6 && z > half && z < half + 14;
      const onStreet = Math.abs(z - (half + 6)) < 6 && Math.abs(x) < 26;
      const nearShop = shopSpots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 12);
      if (insideFarm || onRoad || onStreet || nearShop) continue;

      spots.push({ x, z, scale: 0.8 + random() * 0.7, rot: random() * Math.PI });
    }

    return spots;
  }, []);
}

function InstancedPart({
  spots,
  material,
  build,
  children,
}: {
  spots: TreeSpot[];
  material: THREE.Material;
  build: (dummy: THREE.Object3D, spot: TreeSpot) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    spots.forEach((spot, i) => {
      build(dummy, spot);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [spots, build]);

  return (
    <instancedMesh
      ref={ref}
      args={[undefined as unknown as THREE.BufferGeometry, material, spots.length]}
      frustumCulled={false}
    >
      {children}
    </instancedMesh>
  );
}

function Trees() {
  const spots = useTreeSpots();

  const buildTrunk = useMemo(
    () => (dummy: THREE.Object3D, spot: TreeSpot) => {
      dummy.position.set(spot.x, 0.9 * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const buildCrownLow = useMemo(
    () => (dummy: THREE.Object3D, spot: TreeSpot) => {
      dummy.position.set(spot.x, 2.2 * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const buildCrownTop = useMemo(
    () => (dummy: THREE.Object3D, spot: TreeSpot) => {
      dummy.position.set(spot.x, 3.4 * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale * 0.75);
      dummy.rotation.set(0, spot.rot + 0.6, 0);
    },
    []
  );

  return (
    <group>
      <InstancedPart spots={spots} material={mat('#7a5230')} build={buildTrunk}>
        <cylinderGeometry args={[0.22, 0.3, 1.8, 6]} />
      </InstancedPart>
      <InstancedPart spots={spots} material={mat('#3f7f3a')} build={buildCrownLow}>
        <icosahedronGeometry args={[1.5, 0]} />
      </InstancedPart>
      <InstancedPart spots={spots} material={mat('#4c9444')} build={buildCrownTop}>
        <icosahedronGeometry args={[1.3, 0]} />
      </InstancedPart>
    </group>
  );
}

function Barn() {
  return (
    <group position={[-12.5, 0, 13]} rotation={[0, 0.25, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} material={shadowMaterial}>
        <circleGeometry args={[4.4, 18]} />
      </mesh>
      <mesh position={[0, 1.6, 0]} material={mat('#b8453c')}>
        <boxGeometry args={[6, 3.2, 4.6]} />
      </mesh>
      <mesh position={[0, 3.9, 0]} rotation={[0, Math.PI / 2, 0]} material={mat('#7d3129')}>
        <cylinderGeometry args={[2.6, 2.6, 6, 3, 1, false]} />
      </mesh>
      <mesh position={[0, 1.2, 2.35]} material={mat('#efe3cf')}>
        <boxGeometry args={[2.2, 2.4, 0.12]} />
      </mesh>
      <mesh position={[0, 2.6, 2.35]} material={mat('#efe3cf')}>
        <boxGeometry args={[0.9, 0.9, 0.1]} />
      </mesh>
    </group>
  );
}

function Well() {
  return (
    <group position={[13, 0, 13]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} material={shadowMaterial}>
        <circleGeometry args={[1.6, 16]} />
      </mesh>
      <mesh position={[0, 0.45, 0]} material={mat('#9a9a9a')}>
        <cylinderGeometry args={[1.1, 1.2, 0.9, 10]} />
      </mesh>
      <mesh position={[0, 0.92, 0]} material={mat('#4f9ad1', { flat: false, roughness: 0.2 })}>
        <cylinderGeometry args={[0.95, 0.95, 0.06, 12]} />
      </mesh>
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 1.5, 0]} material={mat('#8a5f36')}>
          <boxGeometry args={[0.16, 2, 0.16]} />
        </mesh>
      ))}
      <mesh position={[0, 2.6, 0]} rotation={[0, Math.PI / 4, 0]} material={mat('#b8453c')}>
        <coneGeometry args={[1.7, 0.9, 4]} />
      </mesh>
    </group>
  );
}

function Bushes() {
  const spots = useMemo(() => {
    const random = makeRandom(99);
    const list: [number, number, number][] = [];
    for (let i = 0; i < 10; i += 1) {
      const a = random() * Math.PI * 2;
      const r = FARM.half + 2.5 + random() * 6;
      list.push([Math.cos(a) * r, Math.sin(a) * r + 2, 0.7 + random() * 0.6]);
    }
    return list;
  }, []);

  return (
    <group>
      {spots.map(([x, z, s], i) => (
        <mesh key={i} position={[x, 0.4 * s, z]} scale={s} material={mat('#4c9444')}>
          <icosahedronGeometry args={[0.7, 0]} />
        </mesh>
      ))}
    </group>
  );
}

export function Decor() {
  return (
    <group>
      <Trees />
      <Barn />
      <Well />
      <Bushes />
    </group>
  );
}
