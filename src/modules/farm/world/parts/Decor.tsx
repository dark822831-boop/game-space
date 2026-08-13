/** Декор фермы: амбар, силос, колодец, деревья, кусты, цветы, стога и пруд. */

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FARM, SHOPS } from '../../shared/farmConfig';
import { makeRandom, mat, plankTexture, shingleTexture } from '../lib';

interface Spot {
  x: number;
  z: number;
  scale: number;
  rot: number;
  kind: number;
}

function Instanced({
  spots,
  material,
  build,
  children,
}: {
  spots: Spot[];
  material: THREE.Material;
  build: (dummy: THREE.Object3D, spot: Spot) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || spots.length === 0) return;
    const dummy = new THREE.Object3D();
    spots.forEach((spot, i) => {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      build(dummy, spot);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [spots, build]);

  if (spots.length === 0) return null;

  return (
    <instancedMesh
      ref={ref}
      args={[undefined as unknown as THREE.BufferGeometry, material, spots.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    >
      {children}
    </instancedMesh>
  );
}

function useTreeSpots() {
  return useMemo(() => {
    const random = makeRandom(1337);
    const spots: Spot[] = [];
    const half = FARM.half;
    const shopSpots = Object.values(SHOPS).map((s) => s.position);

    let guard = 0;
    while (spots.length < 70 && guard < 1400) {
      guard += 1;
      const x = (random() - 0.5) * 170;
      const z = (random() - 0.5) * 170 + 6;

      const insideFarm = Math.abs(x) < half + 4 && Math.abs(z) < half + 4;
      const onRoad = Math.abs(x) < 7 && z > half && z < half + 15;
      const onStreet = Math.abs(z - (half + 7)) < 7 && Math.abs(x) < 28;
      const nearShop = shopSpots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 13);
      const inPond = Math.hypot(x + 34, z - 6) < 14;
      if (insideFarm || onRoad || onStreet || nearShop || inPond) continue;

      spots.push({ x, z, scale: 0.85 + random() * 0.8, rot: random() * Math.PI, kind: random() > 0.62 ? 1 : 0 });
    }

    return spots;
  }, []);
}

function Trees() {
  const all = useTreeSpots();
  const broad = useMemo(() => all.filter((s) => s.kind === 0), [all]);
  const pine = useMemo(() => all.filter((s) => s.kind === 1), [all]);

  const trunkBuild = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 1.05 * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const crownLow = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 2.5 * spot.scale, spot.z);
      dummy.scale.set(spot.scale * 1.05, spot.scale * 0.95, spot.scale * 1.05);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const crownTop = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 3.7 * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale * 0.72);
      dummy.rotation.set(0, spot.rot + 0.7, 0);
    },
    []
  );

  const pineTrunk = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 0.9 * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const pineTier = (height: number, size: number) =>
    (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, height * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale * size);
      dummy.rotation.set(0, spot.rot, 0);
    };

  const tier1 = useMemo(() => pineTier(2.1, 1), []);
  const tier2 = useMemo(() => pineTier(3.2, 0.78), []);
  const tier3 = useMemo(() => pineTier(4.1, 0.55), []);

  return (
    <group>
      <Instanced spots={broad} material={mat('#7d5433', { roughness: 1 })} build={trunkBuild}>
        <cylinderGeometry args={[0.22, 0.32, 2.1, 6]} />
      </Instanced>
      <Instanced spots={broad} material={mat('#4b8f3f', { roughness: 1 })} build={crownLow}>
        <icosahedronGeometry args={[1.6, 1]} />
      </Instanced>
      <Instanced spots={broad} material={mat('#5da84a', { roughness: 1 })} build={crownTop}>
        <icosahedronGeometry args={[1.4, 1]} />
      </Instanced>

      <Instanced spots={pine} material={mat('#6b4a2c', { roughness: 1 })} build={pineTrunk}>
        <cylinderGeometry args={[0.18, 0.26, 1.8, 6]} />
      </Instanced>
      <Instanced spots={pine} material={mat('#2f7040', { roughness: 1 })} build={tier1}>
        <coneGeometry args={[1.5, 1.8, 8]} />
      </Instanced>
      <Instanced spots={pine} material={mat('#357c46', { roughness: 1 })} build={tier2}>
        <coneGeometry args={[1.5, 1.8, 8]} />
      </Instanced>
      <Instanced spots={pine} material={mat('#3d8a4d', { roughness: 1 })} build={tier3}>
        <coneGeometry args={[1.5, 1.8, 8]} />
      </Instanced>
    </group>
  );
}

/** Цветы и кустики вдоль забора — оживляют периметр. */
function Flowers() {
  const spots = useMemo(() => {
    const random = makeRandom(2211);
    const list: Spot[] = [];
    const half = FARM.half;

    for (let i = 0; i < 120; i += 1) {
      const side = Math.floor(random() * 4);
      const t = random() * 2 - 1;
      const offset = 0.75 + random() * 0.8;
      let x = 0;
      let z = 0;
      if (side === 0) {
        x = t * half;
        z = -half + offset;
      } else if (side === 1) {
        x = t * half;
        z = half - offset;
        if (Math.abs(x) < FARM.gateHalf + 1.5) continue;
      } else if (side === 2) {
        x = -half + offset;
        z = t * half;
      } else {
        x = half - offset;
        z = t * half;
      }
      list.push({ x, z, scale: 0.7 + random() * 0.6, rot: random() * Math.PI, kind: Math.floor(random() * 3) });
    }
    return list;
  }, []);

  const stemBuild = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 0.17 * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const headBuild = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 0.36 * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const byKind = useMemo(
    () => [0, 1, 2].map((k) => spots.filter((s) => s.kind === k)),
    [spots]
  );
  const colors = ['#e8607a', '#f2c14e', '#d98be0'];

  return (
    <group>
      <Instanced spots={spots} material={mat('#4f9a41', { roughness: 1 })} build={stemBuild}>
        <sphereGeometry args={[0.18, 6, 5]} />
      </Instanced>
      {byKind.map((group, i) => (
        <Instanced key={i} spots={group} material={mat(colors[i], { roughness: 0.75 })} build={headBuild}>
          <sphereGeometry args={[0.1, 6, 5]} />
        </Instanced>
      ))}
    </group>
  );
}

function Barn() {
  const plank = useMemo(() => {
    const texture = plankTexture('#c14b3d', '#8f3227', 5).clone();
    texture.needsUpdate = true;
    texture.repeat.set(2, 1);
    return mat('#ffffff', { key: 'barn-plank', map: texture, flat: false, roughness: 0.95 });
  }, []);

  const roof = useMemo(() => {
    const texture = shingleTexture('#5c6b74', '#3f4c54').clone();
    texture.needsUpdate = true;
    texture.repeat.set(3, 2);
    return mat('#ffffff', { key: 'barn-roof', map: texture, flat: false, roughness: 0.95 });
  }, []);

  return (
    <group position={[-12.5, 0, 12.5]} rotation={[0, 0.3, 0]}>
      <mesh position={[0, 1.7, 0]} castShadow receiveShadow material={plank}>
        <boxGeometry args={[6.4, 3.4, 4.8]} />
      </mesh>
      {/* ломаная (голландская) крыша */}
      {[1, -1].map((dir) => (
        <group key={dir}>
          <mesh
            position={[0, 3.75, dir * 1.75]}
            rotation={[dir * 0.72, 0, 0]}
            castShadow
            receiveShadow
            material={roof}
          >
            <boxGeometry args={[6.8, 0.16, 1.7]} />
          </mesh>
          <mesh
            position={[0, 4.62, dir * 0.72]}
            rotation={[dir * 0.32, 0, 0]}
            castShadow
            receiveShadow
            material={roof}
          >
            <boxGeometry args={[6.8, 0.16, 1.6]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4.86, 0]} castShadow material={mat('#3f4c54', { roughness: 0.95 })}>
        <boxGeometry args={[6.9, 0.18, 0.3]} />
      </mesh>
      {[1, -1].map((dir) => (
        <mesh key={`gable${dir}`} position={[dir * 3.35, 4.05, 0]} castShadow material={mat('#a83c30', { roughness: 0.95 })}>
          <boxGeometry args={[0.12, 1.5, 3.4]} />
        </mesh>
      ))}
      {/* белая отделка и ворота */}
      <mesh position={[0, 1.3, 2.45]} castShadow material={mat('#f0e6d2', { roughness: 0.9 })}>
        <boxGeometry args={[2.6, 2.6, 0.14]} />
      </mesh>
      <mesh position={[0, 1.3, 2.53]} material={mat('#8f3227', { roughness: 0.9 })}>
        <boxGeometry args={[2.2, 2.3, 0.06]} />
      </mesh>
      <mesh position={[0, 3.35, 2.45]} castShadow material={mat('#f0e6d2', { roughness: 0.9 })}>
        <boxGeometry args={[1.1, 1.1, 0.12]} />
      </mesh>
      {/* сено на сеновале */}
      <mesh position={[0, 3.35, 2.55]} rotation={[0, 0, 0.2]} material={mat('#dcb85e', { roughness: 1 })}>
        <boxGeometry args={[0.8, 0.6, 0.06]} />
      </mesh>
    </group>
  );
}

function Silo() {
  return (
    <group position={[-6.2, 0, 13.6]}>
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow material={mat('#c9cdd2', { flat: false, roughness: 0.6, metalness: 0.25 })}>
        <cylinderGeometry args={[1.5, 1.5, 6.4, 14]} />
      </mesh>
      {[1.6, 3.2, 4.8].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={mat('#9aa1a8', { flat: false, roughness: 0.5, metalness: 0.3 })}>
          <cylinderGeometry args={[1.54, 1.54, 0.12, 14]} />
        </mesh>
      ))}
      <mesh position={[0, 6.9, 0]} castShadow material={mat('#8d959c', { flat: false, roughness: 0.5, metalness: 0.3 })}>
        <sphereGeometry args={[1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
}

function Well() {
  return (
    <group position={[13, 0, 13]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow material={mat('#9aa0a0', { roughness: 1 })}>
        <cylinderGeometry args={[1.15, 1.25, 0.9, 12]} />
      </mesh>
      {/* кладка */}
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 1.16, 0.72, Math.sin(a) * 1.16]}
            rotation={[0, -a, 0]}
            castShadow
            material={mat('#b3b8b8', { roughness: 1 })}
          >
            <boxGeometry args={[0.5, 0.24, 0.2]} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.92, 0]} material={mat('#3f8fd0', { flat: false, roughness: 0.1, metalness: 0.2 })}>
        <cylinderGeometry args={[1, 1, 0.06, 14]} />
      </mesh>
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.95, 1.6, 0]} castShadow material={mat('#8d6134', { roughness: 0.95 })}>
          <boxGeometry args={[0.18, 2, 0.18]} />
        </mesh>
      ))}
      <mesh position={[0, 2.35, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mat('#8d6134')}>
        <cylinderGeometry args={[0.12, 0.12, 2, 8]} />
      </mesh>
      <mesh position={[0, 2.85, 0]} rotation={[0, Math.PI / 4, 0]} castShadow material={mat('#b8453c', { roughness: 0.9 })}>
        <coneGeometry args={[1.85, 1.1, 4]} />
      </mesh>
      <mesh position={[0, 1.85, 0]} castShadow material={mat('#7a5230')}>
        <boxGeometry args={[0.42, 0.4, 0.42]} />
      </mesh>
    </group>
  );
}

/** Стога сена возле амбара. */
function HayStacks() {
  return (
    <group>
      {[
        [-3.4, 9.6, 0.9],
        [-2.2, 11.4, 0.75],
      ].map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 0.45, 0]} rotation={[0, i * 0.6, 0]} castShadow receiveShadow material={mat('#dcb85e', { roughness: 1 })}>
            <cylinderGeometry args={[0.75, 0.95, 0.9, 10]} />
          </mesh>
          <mesh position={[0, 1.05, 0]} castShadow material={mat('#e8cf82', { roughness: 1 })}>
            <coneGeometry args={[0.9, 0.6, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Пруд с камышом за фермой. */
function Pond() {
  const waterRef = useRef<THREE.Mesh>(null);

  const waterMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#4a9ecb'),
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.92,
      }),
    []
  );

  useFrame(({ clock }) => {
    if (waterRef.current) {
      const s = 1 + Math.sin(clock.elapsedTime * 0.6) * 0.004;
      waterRef.current.scale.set(s, 1, s);
    }
  });

  const reeds = useMemo(() => {
    const random = makeRandom(606);
    return Array.from({ length: 26 }, () => {
      const a = random() * Math.PI * 2;
      const r = 7.4 + random() * 1.2;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.75, h: 0.9 + random() * 0.8, rot: random() };
    });
  }, []);

  return (
    <group position={[-34, 0, 6]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[1, 0.75, 1]} receiveShadow material={mat('#7d6a4a', { flat: false, roughness: 1 })}>
        <circleGeometry args={[8.4, 28]} />
      </mesh>
      <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} scale={[1, 0.75, 1]} material={waterMat}>
        <circleGeometry args={[7.6, 28]} />
      </mesh>
      {reeds.map((reed, i) => (
        <group key={i} position={[reed.x, 0, reed.z]}>
          <mesh position={[0, reed.h / 2, 0]} rotation={[0, reed.rot, 0.1]} castShadow material={mat('#5f9445', { roughness: 1 })}>
            <cylinderGeometry args={[0.04, 0.05, reed.h, 5]} />
          </mesh>
          <mesh position={[0, reed.h + 0.1, 0]} castShadow material={mat('#7a5230', { roughness: 1 })}>
            <capsuleGeometry args={[0.06, 0.16, 3, 6]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Камни и кустики по лугу. */
function Scatter() {
  const bushes = useMemo(() => {
    const random = makeRandom(99);
    const list: Spot[] = [];
    for (let i = 0; i < 44; i += 1) {
      const a = random() * Math.PI * 2;
      const r = FARM.half + 4 + random() * 55;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r + 4;
      if (Math.abs(z - (FARM.half + 7)) < 6 && Math.abs(x) < 26) continue;
      list.push({ x, z, scale: 0.7 + random() * 0.7, rot: random() * Math.PI, kind: 0 });
    }
    return list;
  }, []);

  const rocks = useMemo(() => {
    const random = makeRandom(151);
    return Array.from({ length: 26 }, () => {
      const a = random() * Math.PI * 2;
      const r = FARM.half + 6 + random() * 55;
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r + 4,
        scale: 0.35 + random() * 0.7,
        rot: random() * Math.PI,
        kind: 0,
      };
    });
  }, []);

  const bushBuild = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 0.45 * spot.scale, spot.z);
      dummy.scale.set(spot.scale, spot.scale * 0.8, spot.scale);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const rockBuild = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 0.2 * spot.scale, spot.z);
      dummy.scale.set(spot.scale, spot.scale * 0.7, spot.scale);
      dummy.rotation.set(spot.rot * 0.3, spot.rot, 0);
    },
    []
  );

  return (
    <group>
      <Instanced spots={bushes} material={mat('#4b8f3f', { roughness: 1 })} build={bushBuild}>
        <icosahedronGeometry args={[0.85, 1]} />
      </Instanced>
      <Instanced spots={rocks} material={mat('#9aa0a0', { roughness: 1 })} build={rockBuild}>
        <icosahedronGeometry args={[0.7, 0]} />
      </Instanced>
    </group>
  );
}

export function Decor() {
  return (
    <group>
      <Trees />
      <Scatter />
      <Flowers />
      <Barn />
      <Silo />
      <Well />
      <HayStacks />
      <Pond />
    </group>
  );
}
