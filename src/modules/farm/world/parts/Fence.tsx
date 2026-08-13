/** Забор по периметру фермы: столбы с шапками, провисающие жерди, ворота с вывеской. */

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FARM } from '../../shared/farmConfig';
import { mat, makeRandom, plankTexture, signTexture } from '../lib';

const POST_H = 1.75;
const WOOD = '#c08f56';
const WOOD_DARK = '#96683b';
const WOOD_DEEP = '#6f4a29';

interface PostSpot {
  x: number;
  z: number;
  angle: number;
  height: number;
}

function useFenceLayout() {
  return useMemo(() => {
    const { half, gateHalf, fenceStep } = FARM;
    const random = makeRandom(2024);
    const posts: PostSpot[] = [];

    const push = (x: number, z: number, angle: number) => {
      posts.push({ x, z, angle, height: POST_H * (0.94 + random() * 0.12) });
    };

    // северная и южная стороны (южная — с проёмом под ворота)
    for (let x = -half; x <= half + 0.001; x += fenceStep) {
      push(x, -half, 0);
      if (Math.abs(x) > gateHalf + 0.1) push(x, half, 0);
    }
    // западная и восточная
    for (let z = -half + fenceStep; z <= half - fenceStep + 0.001; z += fenceStep) {
      push(-half, z, Math.PI / 2);
      push(half, z, Math.PI / 2);
    }

    // пролёты между соседними столбами одной линии
    const spans: { x: number; z: number; len: number; angle: number; tilt: number }[] = [];
    const line = (from: [number, number], to: [number, number]) => {
      const steps = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / FARM.fenceStep);
      for (let i = 0; i < steps; i += 1) {
        const ax = from[0] + ((to[0] - from[0]) * i) / steps;
        const az = from[1] + ((to[1] - from[1]) * i) / steps;
        const bx = from[0] + ((to[0] - from[0]) * (i + 1)) / steps;
        const bz = from[1] + ((to[1] - from[1]) * (i + 1)) / steps;
        spans.push({
          x: (ax + bx) / 2,
          z: (az + bz) / 2,
          len: Math.hypot(bx - ax, bz - az) + 0.12,
          angle: Math.atan2(bz - az, bx - ax),
          tilt: (random() - 0.5) * 0.05,
        });
      }
    };

    line([-half, -half], [half, -half]);
    line([-half, -half], [-half, half]);
    line([half, -half], [half, half]);
    line([-half, half], [-gateHalf, half]);
    line([gateHalf, half], [half, half]);

    return { posts, spans };
  }, []);
}

function InstancedGroup({
  count,
  material,
  build,
  children,
  castShadow = true,
}: {
  count: number;
  material: THREE.Material;
  build: (dummy: THREE.Object3D, index: number) => void;
  children: React.ReactNode;
  castShadow?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      build(dummy, i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [count, build]);

  return (
    <instancedMesh
      ref={ref}
      args={[undefined as unknown as THREE.BufferGeometry, material, count]}
      castShadow={castShadow}
      receiveShadow
      frustumCulled={false}
    >
      {children}
    </instancedMesh>
  );
}

export function Fence() {
  const { posts, spans } = useFenceLayout();

  const buildPost = useMemo(
    () => (dummy: THREE.Object3D, i: number) => {
      const post = posts[i];
      dummy.position.set(post.x, post.height / 2, post.z);
      dummy.scale.set(1, post.height / POST_H, 1);
      dummy.rotation.set(0, post.angle + (i % 3) * 0.04, 0);
    },
    [posts]
  );

  const buildCap = useMemo(
    () => (dummy: THREE.Object3D, i: number) => {
      const post = posts[i];
      dummy.position.set(post.x, post.height + 0.09, post.z);
      dummy.rotation.set(0, post.angle + Math.PI / 4, 0);
    },
    [posts]
  );

  const buildRail = useMemo(
    () => (dummy: THREE.Object3D, i: number) => {
      const span = spans[i % spans.length];
      const upper = i < spans.length;
      dummy.position.set(span.x, upper ? 1.24 : 0.66, span.z);
      dummy.rotation.set(0, -span.angle, span.tilt);
      dummy.scale.set(span.len, 1, 1);
    },
    [spans]
  );

  return (
    <group>
      <InstancedGroup count={posts.length} material={mat(WOOD_DARK, { roughness: 0.95 })} build={buildPost}>
        <boxGeometry args={[0.22, POST_H, 0.22]} />
      </InstancedGroup>

      <InstancedGroup count={posts.length} material={mat(WOOD_DEEP, { roughness: 0.95 })} build={buildCap}>
        <coneGeometry args={[0.2, 0.22, 4]} />
      </InstancedGroup>

      <InstancedGroup count={spans.length * 2} material={mat(WOOD, { roughness: 0.9 })} build={buildRail}>
        <boxGeometry args={[1, 0.15, 0.1]} />
      </InstancedGroup>

      <Gate />
    </group>
  );
}

function Gate() {
  const { half, gateHalf } = FARM;
  const signMap = useMemo(() => signTexture('МОЯ ФЕРМА', '', '#7b4f2c', '#ffe9b8'), []);
  const boardMap = useMemo(() => plankTexture('#d3a469', '#9c6c3c', 4), []);
  const boardMat = useMemo(
    () => mat('#ffffff', { key: 'gate-board', map: boardMap, flat: false, roughness: 0.9 }),
    [boardMap]
  );

  return (
    <group position={[0, 0, half]}>
      {/* Опоры ворот */}
      {[-gateHalf, gateHalf].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.6, 0]} castShadow receiveShadow material={mat(WOOD_DEEP, { roughness: 0.95 })}>
            <boxGeometry args={[0.4, 3.2, 0.4]} />
          </mesh>
          {/* каменное основание */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow material={mat('#9aa0a0', { roughness: 1 })}>
            <boxGeometry args={[0.72, 0.44, 0.72]} />
          </mesh>
        </group>
      ))}

      {/* Перекладина и вывеска */}
      <mesh position={[0, 3.28, 0]} castShadow material={mat(WOOD_DEEP, { roughness: 0.95 })}>
        <boxGeometry args={[gateHalf * 2 + 0.9, 0.32, 0.34]} />
      </mesh>

      <group position={[0, 2.62, 0]}>
        {[-1.6, 1.6].map((x) => (
          <mesh key={x} position={[x, 0.55, 0]} material={mat(WOOD_DEEP)}>
            <boxGeometry args={[0.07, 0.5, 0.07]} />
          </mesh>
        ))}
        <mesh castShadow material={boardMat}>
          <boxGeometry args={[4.6, 1.25, 0.12]} />
        </mesh>
        {[0.075, -0.075].map((z, i) => (
          <mesh key={z} position={[0, 0, z]} rotation={[0, i ? Math.PI : 0, 0]}>
            <planeGeometry args={[4.3, 1.05]} />
            <meshBasicMaterial map={signMap} toneMapped={false} transparent />
          </mesh>
        ))}
      </group>

      {/* Створки ворот — открыты внутрь */}
      {[-1, 1].map((dir) => (
        <group key={dir} position={[dir * gateHalf, 0, 0]} rotation={[0, dir * 1.15, 0]}>
          {[0.5, 1.0, 1.5].map((y) => (
            <mesh key={y} position={[dir * 1.4, y, 0]} castShadow material={mat(WOOD)}>
              <boxGeometry args={[2.7, 0.15, 0.09]} />
            </mesh>
          ))}
          <mesh position={[dir * 1.4, 1.0, 0]} rotation={[0, 0, dir * 0.42]} castShadow material={mat(WOOD)}>
            <boxGeometry args={[2.9, 0.13, 0.08]} />
          </mesh>
          <mesh position={[dir * 2.68, 1.0, 0]} castShadow material={mat(WOOD_DARK)}>
            <boxGeometry args={[0.16, 1.5, 0.11]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
