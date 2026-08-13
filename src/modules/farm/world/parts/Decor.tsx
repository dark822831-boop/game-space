/**
 * Постройки и декор мира.
 * Двор фермы: амбар, силос, стога, колодец, телега, пугало.
 * Снаружи: рыночная площадь с лавками и фонарями, мельница, сад, пруд, лес.
 */

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FARM, MARKET, SHOPS } from '../../shared/farmConfig';
import { makeRandom, mat, plankTexture, shingleTexture, signTexture, stripeTexture } from '../lib';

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
  sway = 0,
}: {
  spots: Spot[];
  material: THREE.Material;
  build: (dummy: THREE.Object3D, spot: Spot) => void;
  children: React.ReactNode;
  /** Амплитуда покачивания на ветру (рад). */
  sway?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const write = (time: number) => {
    const mesh = ref.current;
    if (!mesh || spots.length === 0) return;
    spots.forEach((spot, i) => {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      build(dummy, spot);
      if (sway > 0) {
        const phase = spot.x * 0.35 + spot.z * 0.2;
        dummy.rotation.z += Math.sin(time * 0.9 + phase) * sway;
        dummy.rotation.x += Math.cos(time * 0.7 + phase) * sway * 0.6;
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    write(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spots, build]);

  useFrame(({ clock }) => {
    if (sway > 0) write(clock.elapsedTime);
  });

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

// ---------------------------------------------------------------------------
// Лес вокруг мира
// ---------------------------------------------------------------------------

function useTreeSpots() {
  return useMemo(() => {
    const random = makeRandom(1337);
    const spots: Spot[] = [];
    const half = FARM.half;
    const shopSpots = Object.values(SHOPS).map((s) => s.position);

    let guard = 0;
    while (spots.length < 78 && guard < 1800) {
      guard += 1;
      const x = (random() - 0.5) * 185;
      const z = (random() - 0.5) * 185 + 8;

      const insideFarm = Math.abs(x) < half + 4 && Math.abs(z) < half + 4;
      const onRoad = Math.abs(x) < 7 && z > half && z < MARKET.centerZ;
      const onMarket = Math.abs(x) < MARKET.halfX + 5 && Math.abs(z - MARKET.centerZ) < MARKET.halfZ + 6;
      const nearShop = shopSpots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 11);
      const inOrchard = x > 21 && x < 47 && z > -18 && z < 16;
      const inPond = Math.hypot(x + 36, z - 2) < 14;
      const nearMill = Math.hypot(x + 33, z - 26) < 12;
      if (insideFarm || onRoad || onMarket || nearShop || inOrchard || inPond || nearMill) continue;

      spots.push({ x, z, scale: 0.85 + random() * 0.85, rot: random() * Math.PI, kind: random() > 0.62 ? 1 : 0 });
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
      <Instanced spots={broad} material={mat('#4b8f3f', { roughness: 1 })} build={crownLow} sway={0.02}>
        <icosahedronGeometry args={[1.6, 1]} />
      </Instanced>
      <Instanced spots={broad} material={mat('#5da84a', { roughness: 1 })} build={crownTop} sway={0.03}>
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
      <Instanced spots={pine} material={mat('#3d8a4d', { roughness: 1 })} build={tier3} sway={0.015}>
        <coneGeometry args={[1.5, 1.8, 8]} />
      </Instanced>
    </group>
  );
}

/** Яблоневый сад ровными рядами восточнее фермы. */
function Orchard() {
  const spots = useMemo(() => {
    const random = makeRandom(515);
    const list: Spot[] = [];
    for (let col = 0; col < 4; col += 1) {
      for (let row = 0; row < 6; row += 1) {
        list.push({
          x: 26 + col * 5.4 + (random() - 0.5) * 0.5,
          z: -14 + row * 5.4 + (random() - 0.5) * 0.5,
          scale: 0.8 + random() * 0.2,
          rot: random() * Math.PI,
          kind: 0,
        });
      }
    }
    return list;
  }, []);

  const trunk = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 0.85 * spot.scale, spot.z);
      dummy.scale.setScalar(spot.scale);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const crown = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, 2.15 * spot.scale, spot.z);
      dummy.scale.set(spot.scale, spot.scale * 0.88, spot.scale);
      dummy.rotation.set(0, spot.rot, 0);
    },
    []
  );

  const apples = useMemo(() => {
    const random = makeRandom(777);
    const list: Spot[] = [];
    spots.forEach((tree) => {
      for (let i = 0; i < 4; i += 1) {
        const a = random() * Math.PI * 2;
        const r = 0.85 + random() * 0.35;
        list.push({
          x: tree.x + Math.cos(a) * r * tree.scale,
          z: tree.z + Math.sin(a) * r * tree.scale,
          scale: tree.scale * (0.8 + random() * 0.4),
          rot: 1.9 + random() * 0.7,
          kind: 0,
        });
      }
    });
    return list;
  }, [spots]);

  const appleBuild = useMemo(
    () => (dummy: THREE.Object3D, spot: Spot) => {
      dummy.position.set(spot.x, spot.rot, spot.z);
      dummy.scale.setScalar(spot.scale);
    },
    []
  );

  return (
    <group>
      <Instanced spots={spots} material={mat('#7d5433', { roughness: 1 })} build={trunk}>
        <cylinderGeometry args={[0.2, 0.28, 1.7, 6]} />
      </Instanced>
      <Instanced spots={spots} material={mat('#57a444', { roughness: 1 })} build={crown} sway={0.02}>
        <icosahedronGeometry args={[1.35, 1]} />
      </Instanced>
      <Instanced spots={apples} material={mat('#d9412f', { roughness: 0.55 })} build={appleBuild}>
        <sphereGeometry args={[0.13, 6, 5]} />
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

    for (let i = 0; i < 130; i += 1) {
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

  const byKind = useMemo(() => [0, 1, 2].map((k) => spots.filter((s) => s.kind === k)), [spots]);
  const colors = ['#e8607a', '#f2c14e', '#d98be0'];

  return (
    <group>
      <Instanced spots={spots} material={mat('#4f9a41', { roughness: 1 })} build={stemBuild}>
        <sphereGeometry args={[0.18, 6, 5]} />
      </Instanced>
      {byKind.map((group, i) => (
        <Instanced key={i} spots={group} material={mat(colors[i], { roughness: 0.75 })} build={headBuild} sway={0.05}>
          <sphereGeometry args={[0.1, 6, 5]} />
        </Instanced>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Двор фермы
// ---------------------------------------------------------------------------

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
    <group position={[-12, 0, 8.5]} rotation={[0, 0.22, 0]}>
      <mesh position={[0, 1.7, 0]} castShadow receiveShadow material={plank}>
        <boxGeometry args={[6.4, 3.4, 4.8]} />
      </mesh>

      {/* ломаная (голландская) крыша */}
      {[1, -1].map((dir) => (
        <group key={dir}>
          <mesh position={[0, 3.75, dir * 1.75]} rotation={[dir * 0.72, 0, 0]} castShadow receiveShadow material={roof}>
            <boxGeometry args={[6.8, 0.16, 1.7]} />
          </mesh>
          <mesh position={[0, 4.62, dir * 0.72]} rotation={[dir * 0.32, 0, 0]} castShadow receiveShadow material={roof}>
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

      {/* ворота и отделка */}
      <mesh position={[0, 1.3, 2.45]} castShadow material={mat('#f0e6d2', { roughness: 0.9 })}>
        <boxGeometry args={[2.6, 2.6, 0.14]} />
      </mesh>
      <mesh position={[0, 1.3, 2.53]} material={mat('#8f3227', { roughness: 0.9 })}>
        <boxGeometry args={[2.2, 2.3, 0.06]} />
      </mesh>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 1.3, 2.58]} rotation={[0, 0, x > 0 ? -0.35 : 0.35]} material={mat('#f0e6d2')}>
          <boxGeometry args={[0.12, 2.6, 0.04]} />
        </mesh>
      ))}
      <mesh position={[0, 3.35, 2.45]} castShadow material={mat('#f0e6d2', { roughness: 0.9 })}>
        <boxGeometry args={[1.1, 1.1, 0.12]} />
      </mesh>
      <mesh position={[0, 3.35, 2.55]} rotation={[0, 0, 0.2]} material={mat('#dcb85e', { roughness: 1 })}>
        <boxGeometry args={[0.8, 0.6, 0.06]} />
      </mesh>
    </group>
  );
}

function Silo() {
  return (
    <group position={[-5.6, 0, 12.4]}>
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow material={mat('#c9cdd2', { flat: false, roughness: 0.6, metalness: 0.25 })}>
        <cylinderGeometry args={[1.5, 1.5, 6.4, 14]} />
      </mesh>
      {[1.6, 3.2, 4.8].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={mat('#9aa1a8', { flat: false, roughness: 0.5, metalness: 0.3 })}>
          <cylinderGeometry args={[1.54, 1.54, 0.12, 14]} />
        </mesh>
      ))}
      <mesh position={[0, 6.5, 0]} castShadow material={mat('#8d959c', { flat: false, roughness: 0.5, metalness: 0.3 })}>
        <sphereGeometry args={[1.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* лесенка */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[0, 0.7 + i * 0.6, 1.56]} material={mat('#7f878d', { metalness: 0.4, roughness: 0.5 })}>
          <boxGeometry args={[0.5, 0.06, 0.06]} />
        </mesh>
      ))}
    </group>
  );
}

function Well() {
  return (
    <group position={[13, 0, 13.5]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow material={mat('#9aa0a0', { roughness: 1 })}>
        <cylinderGeometry args={[1.15, 1.25, 0.9, 12]} />
      </mesh>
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

function HayStacks() {
  return (
    <group>
      {[
        [-12.6, 14.8, 0.95],
        [-9.8, 15.6, 0.8],
        [-14.6, 12.6, 0.7],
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

/** Телега с сеном у двора. */
function Cart({ position, rotation = 0 }: { position: [number, number]; rotation?: number }) {
  const wood = mat('#a5713e', { roughness: 0.95 });
  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow material={wood}>
        <boxGeometry args={[2.6, 0.7, 1.5]} />
      </mesh>
      {[-0.72, 0.72].map((z) => (
        <mesh key={z} position={[0, 1.25, z]} castShadow material={wood}>
          <boxGeometry args={[2.6, 0.6, 0.1]} />
        </mesh>
      ))}
      <mesh position={[0, 1.4, 0]} castShadow material={mat('#dcb85e', { roughness: 1 })}>
        <boxGeometry args={[2.3, 0.5, 1.3]} />
      </mesh>
      {[-1, 1].map((x) =>
        [-0.85, 0.85].map((z) => (
          <mesh
            key={`${x}${z}`}
            position={[x * 0.95, 0.55, z]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            material={mat('#7a5230', { roughness: 0.95 })}
          >
            <torusGeometry args={[0.5, 0.11, 6, 14]} />
          </mesh>
        ))
      )}
      <mesh position={[1.7, 0.75, 0]} rotation={[0, 0, -0.35]} castShadow material={wood}>
        <boxGeometry args={[1.6, 0.12, 0.12]} />
      </mesh>
    </group>
  );
}

/** Пугало на огороде. */
function Scarecrow({ position }: { position: [number, number] }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.1) * 0.035;
    }
  });

  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, 0.4, 0]}>
      <group ref={groupRef}>
        <mesh position={[0, 1.1, 0]} castShadow material={mat('#8d6134', { roughness: 1 })}>
          <cylinderGeometry args={[0.08, 0.08, 2.2, 6]} />
        </mesh>
        <mesh position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mat('#8d6134', { roughness: 1 })}>
          <cylinderGeometry args={[0.07, 0.07, 1.9, 6]} />
        </mesh>
        {/* рубаха */}
        <mesh position={[0, 1.42, 0]} castShadow material={mat('#c9534a', { roughness: 0.95 })}>
          <boxGeometry args={[0.9, 0.8, 0.4]} />
        </mesh>
        {/* солома из рукавов */}
        {[-1, 1].map((dir) => (
          <mesh key={dir} position={[dir * 0.98, 1.55, 0]} rotation={[0, 0, dir * 0.2]} castShadow material={mat('#e8cf82', { roughness: 1 })}>
            <coneGeometry args={[0.14, 0.4, 5]} />
          </mesh>
        ))}
        {/* голова-мешок и шляпа */}
        <mesh position={[0, 2.05, 0]} castShadow material={mat('#e2cf9f', { roughness: 1 })}>
          <sphereGeometry args={[0.3, 10, 8]} />
        </mesh>
        {[-0.11, 0.11].map((x) => (
          <mesh key={x} position={[x, 2.1, 0.26]} material={mat('#3a3128')}>
            <sphereGeometry args={[0.045, 6, 5]} />
          </mesh>
        ))}
        <mesh position={[0, 2.3, 0]} castShadow material={mat('#b58248', { roughness: 1 })}>
          <cylinderGeometry args={[0.5, 0.55, 0.08, 12]} />
        </mesh>
        <mesh position={[0, 2.42, 0]} castShadow material={mat('#b58248', { roughness: 1 })}>
          <cylinderGeometry args={[0.26, 0.28, 0.28, 12]} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Рыночная площадь и окрестности
// ---------------------------------------------------------------------------

function Bench({ position, rotation = 0 }: { position: [number, number]; rotation?: number }) {
  const wood = mat('#a5713e', { roughness: 0.95 });
  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow material={wood}>
        <boxGeometry args={[1.9, 0.12, 0.5]} />
      </mesh>
      <mesh position={[0, 0.78, -0.22]} rotation={[0.25, 0, 0]} castShadow material={wood}>
        <boxGeometry args={[1.9, 0.12, 0.34]} />
      </mesh>
      {[-0.75, 0.75].map((x) => (
        <mesh key={x} position={[x, 0.22, 0]} castShadow material={mat('#7a5230')}>
          <boxGeometry args={[0.12, 0.45, 0.44]} />
        </mesh>
      ))}
    </group>
  );
}

function Lantern({ position }: { position: [number, number] }) {
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 1.3, 0]} castShadow material={mat('#4a4a4a', { roughness: 0.6, metalness: 0.4 })}>
        <cylinderGeometry args={[0.08, 0.12, 2.6, 8]} />
      </mesh>
      <mesh position={[0, 2.72, 0]} castShadow material={mat('#ffd88a', { roughness: 0.3, emissive: '#ffb020', emissiveIntensity: 0.7 })}>
        <boxGeometry args={[0.34, 0.42, 0.34]} />
      </mesh>
      <mesh position={[0, 3.02, 0]} rotation={[0, Math.PI / 4, 0]} castShadow material={mat('#4a4a4a', { roughness: 0.6, metalness: 0.4 })}>
        <coneGeometry args={[0.34, 0.24, 4]} />
      </mesh>
    </group>
  );
}

/** Торговая палатка с полосатым тентом. */
function MarketStall({ position, rotation = 0, colorA, colorB }: { position: [number, number]; rotation?: number; colorA: string; colorB: string }) {
  const canopy = useMemo(() => {
    const texture = stripeTexture(colorA, colorB, 8).clone();
    texture.needsUpdate = true;
    return mat('#ffffff', { key: `stall-${colorA}-${colorB}`, map: texture, flat: false, roughness: 0.9, side: THREE.DoubleSide });
  }, [colorA, colorB]);
  const wood = mat('#a5713e', { roughness: 0.95 });

  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, rotation, 0]}>
      {[-1.3, 1.3].map((x) =>
        [-0.8, 0.8].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 1.1, z]} castShadow material={wood}>
            <cylinderGeometry args={[0.08, 0.08, 2.2, 6]} />
          </mesh>
        ))
      )}
      <mesh position={[0, 2.35, 0]} rotation={[0, 0, 0]} castShadow receiveShadow material={canopy}>
        <boxGeometry args={[3.2, 0.12, 2.2]} />
      </mesh>
      <mesh position={[0, 2.12, 1.14]} material={canopy}>
        <boxGeometry args={[3.2, 0.36, 0.06]} />
      </mesh>
      <mesh position={[0, 0.55, 0.6]} castShadow receiveShadow material={wood}>
        <boxGeometry args={[2.9, 1.1, 0.7]} />
      </mesh>
      {[-0.8, 0, 0.8].map((x, i) => (
        <mesh key={x} position={[x, 1.24, 0.6]} castShadow material={mat(['#e0392b', '#f4801f', '#93c96a'][i], { roughness: 0.6 })}>
          <sphereGeometry args={[0.17, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/** Указатель на площади. */
function SignPost({ position }: { position: [number, number] }) {
  const farmSign = useMemo(() => signTexture('ФЕРМА', '', '#7b4f2c', '#ffe9b8'), []);
  const marketSign = useMemo(() => signTexture('РЫНОК', '', '#5c6b74', '#f2f6ff'), []);

  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 1.5, 0]} castShadow material={mat('#8d6134', { roughness: 0.95 })}>
        <cylinderGeometry args={[0.12, 0.14, 3, 8]} />
      </mesh>
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow material={mat('#9aa0a0', { roughness: 1 })}>
        <cylinderGeometry args={[0.5, 0.6, 0.32, 10]} />
      </mesh>

      {[
        { y: 2.55, map: farmSign, dir: -1 },
        { y: 1.95, map: marketSign, dir: 1 },
      ].map((board, i) => (
        <group key={i} position={[board.dir * 0.75, board.y, 0]} rotation={[0, 0, 0]}>
          <mesh castShadow material={mat('#a5713e', { roughness: 0.95 })}>
            <boxGeometry args={[1.7, 0.55, 0.1] } />
          </mesh>
          {[0.055, -0.055].map((z, j) => (
            <mesh key={z} position={[0, 0, z]} rotation={[0, j ? Math.PI : 0, 0]}>
              <planeGeometry args={[1.55, 0.44]} />
              <meshBasicMaterial map={board.map} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Ветряная мельница — ориентир на западе. */
function Windmill({ position }: { position: [number, number] }) {
  const bladesRef = useRef<THREE.Group>(null);

  const wall = useMemo(() => {
    const texture = plankTexture('#e0d3b4', '#a8926b', 6).clone();
    texture.needsUpdate = true;
    texture.repeat.set(3, 2);
    return mat('#ffffff', { key: 'mill-wall', map: texture, flat: false, roughness: 0.95 });
  }, []);

  useFrame((_, delta) => {
    if (bladesRef.current) bladesRef.current.rotation.z += delta * 0.35;
  });

  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, -0.5, 0]}>
      {/* насыпь */}
      <mesh position={[0, -0.4, 0]} scale={[7, 1.6, 7]} receiveShadow material={mat('#66a247', { flat: false, roughness: 1 })}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>

      <mesh position={[0, 3.4, 0]} castShadow receiveShadow material={wall}>
        <cylinderGeometry args={[1.9, 2.7, 6.8, 12]} />
      </mesh>
      <mesh position={[0, 7.4, 0]} castShadow material={mat('#8b4830', { roughness: 0.95 })}>
        <coneGeometry args={[2.3, 1.9, 12]} />
      </mesh>
      <mesh position={[0, 2.1, 2.35]} castShadow material={mat('#7a4f2b', { roughness: 0.9 })}>
        <boxGeometry args={[1.1, 2, 0.14]} />
      </mesh>

      {/* крылья */}
      <group ref={bladesRef} position={[0, 6.2, 2.1]}>
        <mesh castShadow material={mat('#6b4a29', { roughness: 0.9 })}>
          <cylinderGeometry args={[0.22, 0.22, 0.5, 8]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
            <mesh position={[0, 2.1, 0]} castShadow material={mat('#8d6134', { roughness: 0.95 })}>
              <boxGeometry args={[0.16, 4.2, 0.12]} />
            </mesh>
            <mesh position={[0.42, 2.1, 0]} castShadow material={mat('#f2ead6', { roughness: 0.9 })}>
              <boxGeometry args={[0.7, 3.6, 0.06]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Пруд с камышом. */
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
    return Array.from({ length: 30 }, () => {
      const a = random() * Math.PI * 2;
      const r = 7.4 + random() * 1.2;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.75, h: 0.9 + random() * 0.8, rot: random() };
    });
  }, []);

  return (
    <group position={[-36, 0, 2]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.02, 0]}
        scale={[1, 0.75, 1]}
        receiveShadow
        material={mat('#7d6a4a', { flat: false, roughness: 1 })}
      >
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
      {/* мостки */}
      <group position={[6.2, 0, -2.4]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.32, 0]} castShadow receiveShadow material={mat('#a5713e', { roughness: 0.95 })}>
          <boxGeometry args={[4.2, 0.14, 1.2]} />
        </mesh>
        {[-1.6, 0, 1.6].map((x) => (
          <mesh key={x} position={[x, 0.14, 0]} material={mat('#7a5230')}>
            <boxGeometry args={[0.16, 0.36, 1.1]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Камни и кустики по лугу. */
function Scatter() {
  const bushes = useMemo(() => {
    const random = makeRandom(99);
    const list: Spot[] = [];
    for (let i = 0; i < 48; i += 1) {
      const a = random() * Math.PI * 2;
      const r = FARM.half + 4 + random() * 58;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r + 4;
      if (Math.abs(x) < MARKET.halfX + 4 && Math.abs(z - MARKET.centerZ) < MARKET.halfZ + 4) continue;
      if (x > 22 && x < 46 && z > -18 && z < 16) continue;
      list.push({ x, z, scale: 0.7 + random() * 0.7, rot: random() * Math.PI, kind: 0 });
    }
    return list;
  }, []);

  const rocks = useMemo(() => {
    const random = makeRandom(151);
    return Array.from({ length: 28 }, () => {
      const a = random() * Math.PI * 2;
      const r = FARM.half + 6 + random() * 58;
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
      <Instanced spots={bushes} material={mat('#4b8f3f', { roughness: 1 })} build={bushBuild} sway={0.02}>
        <icosahedronGeometry args={[0.85, 1]} />
      </Instanced>
      <Instanced spots={rocks} material={mat('#9aa0a0', { roughness: 1 })} build={rockBuild}>
        <icosahedronGeometry args={[0.7, 0]} />
      </Instanced>
    </group>
  );
}

/** Обстановка рыночной площади. */
/** Клумба в центре площади. */
function Planter({ position }: { position: [number, number] }) {
  const random = useMemo(() => makeRandom(1212), []);
  const flowers = useMemo(
    () =>
      Array.from({ length: 14 }, () => {
        const a = random() * Math.PI * 2;
        const r = random() * 1.3;
        return { x: Math.cos(a) * r, z: Math.sin(a) * r, c: ['#e8607a', '#f2c14e', '#d98be0'][Math.floor(random() * 3)] };
      }),
    [random]
  );

  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow material={mat('#9aa0a0', { roughness: 1 })}>
        <cylinderGeometry args={[1.8, 1.9, 0.56, 14]} />
      </mesh>
      <mesh position={[0, 0.58, 0]} receiveShadow material={mat('#5b3d26', { flat: false, roughness: 1 })}>
        <cylinderGeometry args={[1.65, 1.65, 0.08, 14]} />
      </mesh>
      {flowers.map((flower, i) => (
        <group key={i} position={[flower.x, 0.62, flower.z]}>
          <mesh castShadow material={mat('#4f9a41', { roughness: 1 })}>
            <sphereGeometry args={[0.18, 6, 5]} />
          </mesh>
          <mesh position={[0, 0.18, 0]} material={mat(flower.c, { roughness: 0.75 })}>
            <sphereGeometry args={[0.11, 6, 5]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Market() {
  const { centerZ, halfX } = MARKET;

  return (
    <group>
      <Planter position={[0, centerZ]} />
      <SignPost position={[-4.6, centerZ - 5.6]} />
      <MarketStall position={[-7.5, centerZ + 5.2]} rotation={0.3} colorA="#f4f0e2" colorB="#d1603d" />
      <MarketStall position={[7.5, centerZ + 5.2]} rotation={-0.3} colorA="#f2f2ec" colorB="#4a7fae" />
      <Bench position={[-3.4, centerZ + 3.6]} rotation={-0.35} />
      <Bench position={[3.4, centerZ + 3.6]} rotation={0.35} />
      <Bench position={[0, centerZ - 3.4]} rotation={Math.PI} />
      <Cart position={[9.2, centerZ - 4.4]} rotation={-0.6} />

      {[
        [-halfX + 1.5, centerZ - 7.5],
        [halfX - 1.5, centerZ - 7.5],
        [-halfX + 1.5, centerZ + 7.5],
        [halfX - 1.5, centerZ + 7.5],
      ].map(([x, z]) => (
        <Lantern key={`${x},${z}`} position={[x, z]} />
      ))}

      {/* бочки и ящики у лавок */}
      {[
        [-9.4, centerZ - 3.4],
        [-9.9, centerZ - 2.2],
        [9.6, centerZ + 2.6],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.55, z]} castShadow receiveShadow material={mat('#a5713e', { roughness: 0.95 })}>
          <cylinderGeometry args={[0.48, 0.42, 1.1, 10]} />
        </mesh>
      ))}
    </group>
  );
}

export function Decor() {
  return (
    <group>
      <Trees />
      <Orchard />
      <Scatter />
      <Flowers />

      {/* двор фермы */}
      <Barn />
      <Silo />
      <HayStacks />
      <Well />
      <Cart position={[5.6, 14.6]} rotation={0.9} />
      <Scarecrow position={[0, -16.6]} />
      <Bench position={[3.4, 16.2]} rotation={Math.PI} />

      {/* снаружи */}
      <Market />
      <Windmill position={[-33, 26]} />
      <Pond />
    </group>
  );
}
