/** Животные: округлые низкополигональные модели, прогулка по загону и сбор продукта. */

import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ANIMALS, type AnimalKind } from '../../shared/farmConfig';
import { isProductReady, type AnimalState, type PenState } from '../../shared/farmStore';
import { hitboxMaterial, mat } from '../lib';
import { Marker } from './Beds';

/** Четыре ноги-цилиндра. */
function Legs({ color, spread = 0.26, length = 0.42, radius = 0.075 }: { color: string; spread?: number; length?: number; radius?: number }) {
  const legMat = mat(color, { roughness: 0.9 });
  return (
    <>
      {[
        [-spread, spread],
        [spread, spread],
        [-spread, -spread],
        [spread, -spread],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, length / 2, z]} castShadow material={legMat}>
          <cylinderGeometry args={[radius, radius * 0.9, length, 6]} />
        </mesh>
      ))}
    </>
  );
}

function Cow({ headRef }: { headRef: React.RefObject<THREE.Group> }) {
  const body = mat('#f7f4ec', { roughness: 0.85 });
  const spot = mat('#3a3128', { roughness: 0.85 });
  const pink = mat('#e9a7a4', { roughness: 0.8 });

  return (
    <group>
      <Legs color="#3a3128" spread={0.3} length={0.5} radius={0.085} />

      <mesh position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.95]} castShadow material={body}>
        <capsuleGeometry args={[0.4, 0.62, 4, 10]} />
      </mesh>

      {/* пятна */}
      <mesh position={[0.3, 0.98, 0.16]} scale={[0.55, 0.4, 0.6]} castShadow material={spot}>
        <sphereGeometry args={[0.34, 8, 6]} />
      </mesh>
      <mesh position={[-0.28, 0.88, -0.3]} scale={[0.5, 0.45, 0.5]} castShadow material={spot}>
        <sphereGeometry args={[0.32, 8, 6]} />
      </mesh>

      {/* вымя */}
      <mesh position={[0, 0.52, -0.2]} scale={[1, 0.7, 1]} material={pink}>
        <sphereGeometry args={[0.2, 8, 6]} />
      </mesh>

      <group ref={headRef} position={[0, 0.98, 0.66]}>
        <mesh castShadow material={body}>
          <sphereGeometry args={[0.3, 10, 8]} />
        </mesh>
        <mesh position={[0, -0.08, 0.24]} scale={[1, 0.75, 0.85]} castShadow material={pink}>
          <sphereGeometry args={[0.19, 10, 8]} />
        </mesh>
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} position={[x, -0.06, 0.38]} material={mat('#c98d8a')}>
            <sphereGeometry args={[0.035, 6, 5]} />
          </mesh>
        ))}
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} position={[x, 0.06, 0]} rotation={[0, 0, x > 0 ? -0.6 : 0.6]} scale={[1, 0.45, 0.7]} castShadow material={body}>
            <sphereGeometry args={[0.14, 7, 6]} />
          </mesh>
        ))}
        {[-0.17, 0.17].map((x) => (
          <mesh key={x} position={[x, 0.26, 0.02]} rotation={[0, 0, x > 0 ? -0.4 : 0.4]} castShadow material={mat('#e8e0cc')}>
            <coneGeometry args={[0.055, 0.2, 6]} />
          </mesh>
        ))}
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} position={[x, 0.1, 0.24]} material={mat('#2b241d')}>
            <sphereGeometry args={[0.045, 6, 5]} />
          </mesh>
        ))}
      </group>

      <mesh position={[0, 0.9, -0.62]} rotation={[0.5, 0, 0]} castShadow material={body}>
        <cylinderGeometry args={[0.035, 0.03, 0.5, 5]} />
      </mesh>
      <mesh position={[0, 0.66, -0.75]} material={spot}>
        <sphereGeometry args={[0.08, 6, 5]} />
      </mesh>
    </group>
  );
}

function Sheep({ headRef }: { headRef: React.RefObject<THREE.Group> }) {
  const wool = mat('#f4f1e6', { roughness: 1 });
  const dark = mat('#3c3630', { roughness: 0.85 });

  return (
    <group>
      <Legs color="#3c3630" spread={0.22} length={0.36} radius={0.06} />

      {/* шерсть — несколько шаров */}
      <mesh position={[0, 0.72, 0]} scale={[1, 0.92, 1.15]} castShadow material={wool}>
        <icosahedronGeometry args={[0.42, 1]} />
      </mesh>
      <mesh position={[0.2, 0.82, 0.16]} scale={0.6} castShadow material={wool}>
        <icosahedronGeometry args={[0.32, 1]} />
      </mesh>
      <mesh position={[-0.22, 0.78, -0.18]} scale={0.62} castShadow material={wool}>
        <icosahedronGeometry args={[0.3, 1]} />
      </mesh>

      <group ref={headRef} position={[0, 0.8, 0.5]}>
        <mesh scale={[0.85, 1, 1.1]} castShadow material={dark}>
          <sphereGeometry args={[0.2, 10, 8]} />
        </mesh>
        <mesh position={[0, 0.16, -0.04]} scale={[1, 0.7, 0.8]} castShadow material={wool}>
          <sphereGeometry args={[0.18, 8, 6]} />
        </mesh>
        {[-0.2, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.02, 0]} rotation={[0, 0, x > 0 ? -1 : 1]} scale={[1, 0.4, 0.6]} castShadow material={dark}>
            <sphereGeometry args={[0.12, 7, 6]} />
          </mesh>
        ))}
        {[-0.09, 0.09].map((x) => (
          <mesh key={x} position={[x, 0.04, 0.16]} material={mat('#151210')}>
            <sphereGeometry args={[0.032, 6, 5]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Goat({ headRef }: { headRef: React.RefObject<THREE.Group> }) {
  const body = mat('#ddd2c2', { roughness: 0.9 });
  const dark = mat('#6b5844', { roughness: 0.9 });

  return (
    <group>
      <Legs color="#6b5844" spread={0.2} length={0.42} radius={0.055} />

      <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={body}>
        <capsuleGeometry args={[0.26, 0.5, 4, 9]} />
      </mesh>

      <group ref={headRef} position={[0, 0.9, 0.48]}>
        <mesh scale={[0.9, 0.95, 1.2]} castShadow material={body}>
          <sphereGeometry args={[0.19, 10, 8]} />
        </mesh>
        {/* рога */}
        {[-0.09, 0.09].map((x) => (
          <mesh key={x} position={[x, 0.2, -0.06]} rotation={[-0.9, 0, x > 0 ? -0.25 : 0.25]} castShadow material={dark}>
            <coneGeometry args={[0.045, 0.34, 6]} />
          </mesh>
        ))}
        {/* уши */}
        {[-0.2, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.05, 0]} rotation={[0, 0, x > 0 ? -1.2 : 1.2]} scale={[1, 0.35, 0.55]} castShadow material={dark}>
            <sphereGeometry args={[0.12, 7, 6]} />
          </mesh>
        ))}
        {/* борода */}
        <mesh position={[0, -0.16, 0.12]} rotation={[0.3, 0, 0]} castShadow material={mat('#efe6d6')}>
          <coneGeometry args={[0.06, 0.22, 6]} />
        </mesh>
        {[-0.08, 0.08].map((x) => (
          <mesh key={x} position={[x, 0.04, 0.15]} material={mat('#241f1a')}>
            <sphereGeometry args={[0.03, 6, 5]} />
          </mesh>
        ))}
      </group>

      <mesh position={[0, 0.86, -0.42]} rotation={[-0.6, 0, 0]} castShadow material={body}>
        <coneGeometry args={[0.06, 0.24, 6]} />
      </mesh>
    </group>
  );
}

function Pig({ headRef }: { headRef: React.RefObject<THREE.Group> }) {
  const body = mat('#efb0ad', { roughness: 0.85 });
  const dark = mat('#d4908d', { roughness: 0.85 });

  return (
    <group>
      <Legs color="#c98884" spread={0.22} length={0.3} radius={0.075} />

      <mesh position={[0, 0.6, 0]} scale={[1, 0.92, 1.25]} castShadow material={body}>
        <sphereGeometry args={[0.38, 12, 9]} />
      </mesh>

      <group ref={headRef} position={[0, 0.66, 0.45]}>
        <mesh scale={[0.95, 0.9, 1]} castShadow material={body}>
          <sphereGeometry args={[0.24, 10, 8]} />
        </mesh>
        <mesh position={[0, -0.02, 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow material={dark}>
          <cylinderGeometry args={[0.12, 0.12, 0.12, 10]} />
        </mesh>
        {[-0.05, 0.05].map((x) => (
          <mesh key={x} position={[x, -0.02, 0.29]} material={mat('#b9736f')}>
            <sphereGeometry args={[0.028, 6, 5]} />
          </mesh>
        ))}
        {[-0.16, 0.16].map((x) => (
          <mesh key={x} position={[x, 0.2, 0.02]} rotation={[0.5, 0, x > 0 ? -0.3 : 0.3]} scale={[1, 1, 0.4]} castShadow material={dark}>
            <coneGeometry args={[0.11, 0.2, 5]} />
          </mesh>
        ))}
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} position={[x, 0.07, 0.18]} material={mat('#2b1f1e')}>
            <sphereGeometry args={[0.032, 6, 5]} />
          </mesh>
        ))}
      </group>

      {/* хвостик крючком */}
      <mesh position={[0, 0.68, -0.44]} rotation={[0, Math.PI / 2, 0.4]} castShadow material={dark}>
        <torusGeometry args={[0.09, 0.028, 5, 12, Math.PI * 1.6]} />
      </mesh>
    </group>
  );
}

function Chicken({ headRef }: { headRef: React.RefObject<THREE.Group> }) {
  const body = mat('#f7f4ea', { roughness: 0.9 });
  const comb = mat('#e0402f', { roughness: 0.8 });
  const beak = mat('#f0a92c', { roughness: 0.7 });

  return (
    <group>
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.14, 0.02]} castShadow material={beak}>
          <cylinderGeometry args={[0.028, 0.028, 0.28, 5]} />
        </mesh>
      ))}

      <mesh position={[0, 0.44, 0]} scale={[0.9, 1, 1.15]} castShadow material={body}>
        <sphereGeometry args={[0.28, 10, 8]} />
      </mesh>

      {/* крылья */}
      {[-0.24, 0.24].map((x) => (
        <mesh key={x} position={[x, 0.46, 0]} rotation={[0, 0, x > 0 ? -0.25 : 0.25]} scale={[0.35, 0.8, 1]} castShadow material={mat('#eae4d4')}>
          <sphereGeometry args={[0.22, 8, 6]} />
        </mesh>
      ))}

      {/* хвост */}
      {[0.16, -0.02].map((y, i) => (
        <mesh key={i} position={[0, 0.5 + y, -0.28]} rotation={[0.9 + i * 0.3, 0, 0]} castShadow material={mat('#e5dcc8')}>
          <coneGeometry args={[0.12, 0.34, 5]} />
        </mesh>
      ))}

      <group ref={headRef} position={[0, 0.68, 0.18]}>
        <mesh castShadow material={body}>
          <sphereGeometry args={[0.17, 10, 8]} />
        </mesh>
        <mesh position={[0, 0.17, 0]} rotation={[0.2, 0, 0]} castShadow material={comb}>
          <coneGeometry args={[0.07, 0.16, 5]} />
        </mesh>
        <mesh position={[0, -0.02, 0.18]} rotation={[Math.PI / 2, 0, 0]} castShadow material={beak}>
          <coneGeometry args={[0.055, 0.16, 5]} />
        </mesh>
        <mesh position={[0, -0.12, 0.1]} material={comb}>
          <sphereGeometry args={[0.05, 6, 5]} />
        </mesh>
        {[-0.08, 0.08].map((x) => (
          <mesh key={x} position={[x, 0.03, 0.12]} material={mat('#241f1a')}>
            <sphereGeometry args={[0.028, 6, 5]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function AnimalModel({ kind, headRef }: { kind: AnimalKind; headRef: React.RefObject<THREE.Group> }) {
  if (kind === 'cow') return <Cow headRef={headRef} />;
  if (kind === 'sheep') return <Sheep headRef={headRef} />;
  if (kind === 'goat') return <Goat headRef={headRef} />;
  if (kind === 'pig') return <Pig headRef={headRef} />;
  return <Chicken headRef={headRef} />;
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
  const headRef = useRef<THREE.Group>(null);
  const [ready, setReady] = useState(() => isProductReady(animal));

  const wander = useRef<WanderState>(
    (() => {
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

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const state = wander.current;
    const group = groupRef.current;
    if (!group) return;

    const dx = state.targetX - state.x;
    const dz = state.targetZ - state.z;
    const dist = Math.hypot(dx, dz);
    const walking = dist > 0.15;

    if (!walking) {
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

    const t = clock.elapsedTime * 3 + animal.seed;
    group.position.x = state.x;
    group.position.z = state.z;
    group.rotation.y = state.angle;
    group.position.y = walking ? Math.abs(Math.sin(t)) * 0.05 : 0;
    group.rotation.z = walking ? Math.sin(t) * 0.03 : 0;

    if (headRef.current) {
      // на месте животное щиплет траву, на ходу слегка кивает
      headRef.current.rotation.x = walking ? Math.sin(t) * 0.08 : -0.15 + Math.sin(t * 0.35) * 0.35;
    }

    const nowReady = isProductReady(animal);
    if (nowReady !== ready) setReady(nowReady);
  });

  const scale = useMemo(() => def.scale, [def.scale]);

  return (
    <group ref={groupRef} userData={{ farmTarget: { type: 'animal', id: animal.id } }}>
      <group scale={scale}>
        <AnimalModel kind={animal.kind} headRef={headRef} />
      </group>

      {ready && <Marker emoji={def.productEmoji} y={1.6 * scale + 0.7} />}

      <mesh position={[0, 0.7, 0]} material={hitboxMaterial}>
        <boxGeometry args={[1.7, 1.9, 2]} />
      </mesh>
    </group>
  );
}
