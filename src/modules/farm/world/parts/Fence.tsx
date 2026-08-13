/** Забор по периметру фермы + ворота со стороны магазинов. */

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FARM } from '../../shared/farmConfig';
import { mat, signTexture } from '../lib';

const POST_H = 1.7;
const RAIL_A = 0.65;
const RAIL_B = 1.25;
const WOOD = '#b07d4c';
const WOOD_DARK = '#8a5f36';

function Rail({
  position,
  length,
  horizontal,
}: {
  position: [number, number, number];
  length: number;
  horizontal: boolean;
}) {
  return (
    <mesh position={position} material={mat(WOOD_DARK)}>
      <boxGeometry args={horizontal ? [length, 0.14, 0.12] : [0.12, 0.14, length]} />
    </mesh>
  );
}

export function Fence() {
  const { half, gateHalf, fenceStep } = FARM;
  const postsRef = useRef<THREE.InstancedMesh>(null);

  const postPositions = useMemo(() => {
    const list: [number, number][] = [];

    for (let x = -half; x <= half + 0.001; x += fenceStep) {
      list.push([x, -half]);
      if (Math.abs(x) > gateHalf + 0.1) list.push([x, half]);
    }
    for (let z = -half + fenceStep; z <= half - fenceStep + 0.001; z += fenceStep) {
      list.push([-half, z]);
      list.push([half, z]);
    }

    return list;
  }, [half, gateHalf, fenceStep]);

  useLayoutEffect(() => {
    const mesh = postsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    postPositions.forEach(([x, z], i) => {
      dummy.position.set(x, POST_H / 2, z);
      dummy.rotation.set(0, (i % 4) * 0.08, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [postPositions]);

  const sideLength = half * 2 + 0.12;
  const southSegment = half - gateHalf;
  const southCenter = (half + gateHalf) / 2;

  return (
    <group>
      <instancedMesh
        ref={postsRef}
        args={[undefined as unknown as THREE.BufferGeometry, mat(WOOD), postPositions.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.2, POST_H, 0.2]} />
      </instancedMesh>

      {/* Северная сторона */}
      <Rail position={[0, RAIL_A, -half]} length={sideLength} horizontal />
      <Rail position={[0, RAIL_B, -half]} length={sideLength} horizontal />

      {/* Западная и восточная стороны */}
      <Rail position={[-half, RAIL_A, 0]} length={sideLength} horizontal={false} />
      <Rail position={[-half, RAIL_B, 0]} length={sideLength} horizontal={false} />
      <Rail position={[half, RAIL_A, 0]} length={sideLength} horizontal={false} />
      <Rail position={[half, RAIL_B, 0]} length={sideLength} horizontal={false} />

      {/* Южная сторона — с проёмом под ворота */}
      <Rail position={[-southCenter, RAIL_A, half]} length={southSegment} horizontal />
      <Rail position={[-southCenter, RAIL_B, half]} length={southSegment} horizontal />
      <Rail position={[southCenter, RAIL_A, half]} length={southSegment} horizontal />
      <Rail position={[southCenter, RAIL_B, half]} length={southSegment} horizontal />

      <Gate />
    </group>
  );
}

function Gate() {
  const { half, gateHalf } = FARM;
  const signMap = useMemo(() => signTexture('МОЯ ФЕРМА', '', '#6b4a2f', '#ffe9b8'), []);

  return (
    <group position={[0, 0, half]}>
      {[-gateHalf, gateHalf].map((x) => (
        <mesh key={x} position={[x, 1.5, 0]} material={mat(WOOD_DARK)}>
          <boxGeometry args={[0.36, 3, 0.36]} />
        </mesh>
      ))}

      {/* Перекладина над воротами */}
      <mesh position={[0, 3.1, 0]} material={mat(WOOD_DARK)}>
        <boxGeometry args={[gateHalf * 2 + 0.7, 0.3, 0.3]} />
      </mesh>

      {/* Вывеска */}
      <mesh position={[0, 3.75, 0]}>
        <planeGeometry args={[4.4, 1.2]} />
        <meshBasicMaterial map={signMap} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>

      {/* Створки ворот — открыты внутрь */}
      {[-1, 1].map((dir) => (
        <group key={dir} position={[dir * gateHalf, 0, 0]} rotation={[0, dir * 1.1, 0]}>
          <mesh position={[dir * 1.3, 0.95, 0]} material={mat(WOOD)}>
            <boxGeometry args={[2.6, 0.16, 0.1]} />
          </mesh>
          <mesh position={[dir * 1.3, 0.45, 0]} material={mat(WOOD)}>
            <boxGeometry args={[2.6, 0.16, 0.1]} />
          </mesh>
          <mesh position={[dir * 2.5, 0.75, 0]} material={mat(WOOD)}>
            <boxGeometry args={[0.16, 1.5, 0.1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
