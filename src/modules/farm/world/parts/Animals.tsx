/** Низкополигональные животные, которые гуляют внутри круглого загона. */

import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ANIMALS, type AnimalDef, type AnimalKind } from '../../shared/farmConfig';
import { isProductReady, type AnimalState, type PenState } from '../../shared/farmStore';
import { hitboxMaterial, mat, shadowMaterial } from '../lib';
import { Marker } from './Beds';

function Legs({ def }: { def: AnimalDef }) {
  const legMat = mat(def.spotColor);
  return (
    <>
      {[
        [-0.28, 0.22],
        [0.28, 0.22],
        [-0.28, -0.22],
        [0.28, -0.22],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.2, z]} material={legMat}>
          <boxGeometry args={[0.14, 0.4, 0.14]} />
        </mesh>
      ))}
    </>
  );
}

/** Модель животного. Голова смотрит в +Z. */
function AnimalModel({ kind }: { kind: AnimalKind }) {
  const def = ANIMALS[kind];
  const body = mat(def.bodyColor);
  const spot = mat(def.spotColor);

  if (kind === 'chicken') {
    return (
      <group>
        <mesh position={[0, 0.42, 0]} scale={[0.85, 0.9, 1]} material={body}>
          <icosahedronGeometry args={[0.32, 0]} />
        </mesh>
        <mesh position={[0, 0.68, 0.22]} material={body}>
          <sphereGeometry args={[0.17, 8, 6]} />
        </mesh>
        <mesh position={[0, 0.85, 0.2]} material={spot}>
          <coneGeometry args={[0.08, 0.16, 5]} />
        </mesh>
        <mesh position={[0, 0.67, 0.38]} rotation={[Math.PI / 2, 0, 0]} material={mat('#f0a92c')}>
          <coneGeometry args={[0.06, 0.16, 5]} />
        </mesh>
        <mesh position={[0, 0.45, -0.3]} rotation={[0.7, 0, 0]} material={body}>
          <coneGeometry args={[0.14, 0.3, 5]} />
        </mesh>
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} position={[x, 0.14, 0.05]} material={mat('#f0a92c')}>
            <boxGeometry args={[0.06, 0.28, 0.06]} />
          </mesh>
        ))}
      </group>
    );
  }

  const bodyLength = kind === 'cow' ? 1.1 : 0.95;

  return (
    <group>
      {/* Туловище */}
      <mesh position={[0, 0.55, 0]} material={body}>
        <boxGeometry args={[0.62, 0.5, bodyLength]} />
      </mesh>

      {/* Пятна / шерсть */}
      {kind === 'cow' && (
        <>
          <mesh position={[0.2, 0.72, 0.18]} rotation={[0.2, 0.3, 0]} material={spot}>
            <boxGeometry args={[0.3, 0.1, 0.3]} />
          </mesh>
          <mesh position={[-0.22, 0.66, -0.28]} rotation={[0, 0.5, 0]} material={spot}>
            <boxGeometry args={[0.24, 0.12, 0.26]} />
          </mesh>
        </>
      )}
      {kind === 'sheep' && (
        <>
          <mesh position={[0, 0.78, 0.05]} material={body}>
            <icosahedronGeometry args={[0.36, 0]} />
          </mesh>
          <mesh position={[0, 0.72, -0.32]} material={body}>
            <icosahedronGeometry args={[0.28, 0]} />
          </mesh>
        </>
      )}
      {kind === 'pig' && (
        <mesh position={[0, 0.62, 0]} scale={[1.05, 1, 1.05]} material={body}>
          <sphereGeometry args={[0.38, 10, 8]} />
        </mesh>
      )}

      {/* Голова */}
      <mesh position={[0, 0.68, bodyLength / 2 + 0.12]} material={kind === 'sheep' ? spot : body}>
        <boxGeometry args={[0.36, 0.34, 0.36]} />
      </mesh>

      {kind === 'pig' && (
        <mesh position={[0, 0.64, bodyLength / 2 + 0.32]} rotation={[Math.PI / 2, 0, 0]} material={spot}>
          <cylinderGeometry args={[0.11, 0.11, 0.1, 8]} />
        </mesh>
      )}

      {/* Уши / рога */}
      {[-0.14, 0.14].map((x) =>
        kind === 'goat' ? (
          <mesh key={x} position={[x, 0.92, bodyLength / 2 + 0.06]} rotation={[-0.5, 0, 0]} material={spot}>
            <coneGeometry args={[0.05, 0.28, 5]} />
          </mesh>
        ) : (
          <mesh key={x} position={[x * 1.6, 0.82, bodyLength / 2 + 0.08]} material={spot}>
            <boxGeometry args={[0.14, 0.1, 0.1]} />
          </mesh>
        )
      )}

      {kind === 'goat' && (
        <mesh position={[0, 0.5, bodyLength / 2 + 0.3]} material={mat('#efe6d6')}>
          <boxGeometry args={[0.1, 0.16, 0.08]} />
        </mesh>
      )}

      {/* Хвост */}
      <mesh position={[0, 0.68, -bodyLength / 2 - 0.06]} rotation={[0.6, 0, 0]} material={spot}>
        <boxGeometry args={[0.07, 0.28, 0.07]} />
      </mesh>

      <Legs def={def} />
    </group>
  );
}

interface WanderState {
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  angle: number;
  wait: number;
}

export function AnimalActor({
  animal,
  pen,
  index = 0,
  total = 1,
}: {
  animal: AnimalState;
  pen: PenState;
  index?: number;
  total?: number;
}) {
  const def = ANIMALS[animal.kind];
  const groupRef = useRef<THREE.Group>(null);
  const [ready, setReady] = useState(() => isProductReady(animal));

  const wander = useRef<WanderState>(
    (() => {
      // стартовые места равномерно по кругу, чтобы животные не стояли в одной точке
      const a = (index / Math.max(1, total)) * Math.PI * 2 + (animal.seed % 1);
      const r = (pen.radius - 1.4) * 0.7;
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        targetX: Math.cos(a) * r,
        targetZ: Math.sin(a) * r,
        angle: a,
        wait: (animal.seed % 30) / 10,
      };
    })()
  );

  const pickTarget = (state: WanderState) => {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * (pen.radius - 1.3);
    state.targetX = Math.cos(a) * r;
    state.targetZ = Math.sin(a) * r;
  };

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const state = wander.current;
    const group = groupRef.current;
    if (!group) return;

    const dx = state.targetX - state.x;
    const dz = state.targetZ - state.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.15) {
      state.wait -= delta;
      if (state.wait <= 0) {
        pickTarget(state);
        state.wait = 1.5 + Math.random() * 4;
      }
    } else {
      const step = Math.min(def.speed * delta, dist);
      state.x += (dx / dist) * step;
      state.z += (dz / dist) * step;
      const desired = Math.atan2(dx, dz);
      let diff = desired - state.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.angle += diff * Math.min(1, delta * 6);
    }

    group.position.x = state.x;
    group.position.z = state.z;
    group.rotation.y = state.angle;
    // лёгкое покачивание при ходьбе
    group.position.y = dist > 0.15 ? Math.abs(Math.sin(performance.now() * 0.008 + animal.seed)) * 0.05 : 0;

    const nowReady = isProductReady(animal);
    if (nowReady !== ready) setReady(nowReady);
  });

  const scale = useMemo(() => def.scale, [def.scale]);

  return (
    <group ref={groupRef} userData={{ farmTarget: { type: 'animal', id: animal.id } }}>
      <group scale={scale}>
        <AnimalModel kind={animal.kind} />
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} material={shadowMaterial}>
        <circleGeometry args={[0.5 * scale, 12]} />
      </mesh>

      {ready && <Marker emoji={def.productEmoji} y={1.5 * scale + 0.7} />}

      <mesh position={[0, 0.7, 0]} material={hitboxMaterial}>
        <boxGeometry args={[1.6, 1.8, 1.8]} />
      </mesh>
    </group>
  );
}
