/** Грядки: земля, растущие овощи и маркер готового урожая. */

import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BED_SIZE, CROPS, type CropDef } from '../../shared/farmConfig';
import { bedProgress, isBedReady, useFarmStore, type BedState } from '../../shared/farmStore';
import { emojiTexture, hitboxMaterial, mat } from '../lib';

const PLANT_SPOTS: [number, number][] = [
  [-1.9, -0.85],
  [-0.65, 0.85],
  [0.65, -0.85],
  [1.9, 0.85],
];

/** Одно растение. Форма плода зависит от овоща. */
function Plant({ def, growth }: { def: CropDef; growth: number }) {
  const bushScale = 0.35 + growth * 0.65;
  const fruitGrowth = Math.max(0, (growth - 0.55) / 0.45);
  const leafMat = mat(def.leafColor);
  const fruitMat = mat(def.fruitColor);

  return (
    <group>
      <mesh position={[0, 0.22 * bushScale, 0]} scale={[bushScale, bushScale * 0.9, bushScale]} material={leafMat}>
        <icosahedronGeometry args={[0.42, 0]} />
      </mesh>

      {growth > 0.25 && (
        <mesh
          position={[0.16, 0.16 * bushScale, -0.12]}
          scale={bushScale * 0.7}
          rotation={[0.3, 0.6, 0.2]}
          material={leafMat}
        >
          <icosahedronGeometry args={[0.3, 0]} />
        </mesh>
      )}

      {fruitGrowth > 0.02 && (
        <group scale={fruitGrowth}>
          {def.shape === 'sphere' && (
            <>
              <mesh position={[0.22, 0.42, 0.05]} material={fruitMat}>
                <sphereGeometry args={[0.17, 8, 6]} />
              </mesh>
              <mesh position={[-0.2, 0.3, -0.1]} material={fruitMat}>
                <sphereGeometry args={[0.14, 8, 6]} />
              </mesh>
            </>
          )}

          {def.shape === 'root' && (
            <mesh position={[0, 0.16, 0]} rotation={[Math.PI, 0, 0]} material={fruitMat}>
              <coneGeometry args={[0.13, 0.5, 7]} />
            </mesh>
          )}

          {def.shape === 'long' && (
            <mesh position={[0.18, 0.2, 0.1]} rotation={[0, 0.4, Math.PI / 2.4]} material={fruitMat}>
              <capsuleGeometry args={[0.09, 0.34, 3, 6]} />
            </mesh>
          )}

          {def.shape === 'head' && (
            <mesh position={[0, 0.28, 0]} scale={[1, 0.8, 1]} material={fruitMat}>
              <icosahedronGeometry args={[0.32, 0]} />
            </mesh>
          )}

          {def.shape === 'tuber' && (
            <>
              <mesh position={[0.26, 0.06, 0.12]} scale={[1, 0.75, 1]} material={fruitMat}>
                <icosahedronGeometry args={[0.16, 0]} />
              </mesh>
              <mesh position={[-0.24, 0.05, -0.14]} scale={[1, 0.75, 1]} material={fruitMat}>
                <icosahedronGeometry args={[0.13, 0]} />
              </mesh>
            </>
          )}
        </group>
      )}
    </group>
  );
}

/** Спрайт-маркер над грядкой/животным. */
export function Marker({ emoji, y }: { emoji: string; y: number }) {
  const ref = useRef<THREE.Sprite>(null);
  const map = useMemo(() => emojiTexture(emoji), [emoji]);

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = y + Math.sin(clock.elapsedTime * 2.5) * 0.16;
    }
  });

  return (
    <sprite ref={ref} position={[0, y, 0]} scale={[1.05, 1.05, 1.05]} renderOrder={20}>
      <spriteMaterial map={map} depthTest={false} depthWrite={false} transparent toneMapped={false} />
    </sprite>
  );
}

function Bed({ bed }: { bed: BedState }) {
  const plantsRef = useRef<THREE.Group>(null);
  const [stage, setStage] = useState(() => Math.floor(bedProgress(bed) * 4));

  // Размер куста плавно тянем каждый кадр, а React перерисовываем
  // только при смене стадии роста (появление плодов, готовность).
  useFrame(() => {
    if (!bed.crop) return;
    const growth = bedProgress(bed);
    if (plantsRef.current) {
      const s = 0.45 + growth * 0.55;
      plantsRef.current.children.forEach((child) => child.scale.setScalar(s));
    }
    const nextStage = Math.floor(growth * 4);
    if (nextStage !== stage) setStage(nextStage);
  });

  const def = bed.crop ? CROPS[bed.crop] : null;
  const growth = bed.crop ? bedProgress(bed) : 0;
  const ready = bed.crop ? isBedReady(bed) : false;
  void stage;

  return (
    <group position={[bed.x, 0, bed.z]} userData={{ farmTarget: { type: 'bed', id: bed.id } }}>
      {/* Борт грядки */}
      <mesh position={[0, 0.11, 0]} material={mat('#8a5f36')}>
        <boxGeometry args={[BED_SIZE.w + 0.36, 0.22, BED_SIZE.d + 0.36]} />
      </mesh>

      {/* Земля */}
      <mesh position={[0, 0.2, 0]} material={mat(bed.crop ? '#5b3d26' : '#6b4a2f')}>
        <boxGeometry args={[BED_SIZE.w, 0.2, BED_SIZE.d]} />
      </mesh>

      {/* Борозды */}
      {[-1.1, 0, 1.1].map((z) => (
        <mesh key={z} position={[0, 0.3, z]} material={mat('#4d3320')}>
          <boxGeometry args={[BED_SIZE.w - 0.5, 0.04, 0.3]} />
        </mesh>
      ))}

      <group ref={plantsRef}>
        {def &&
          PLANT_SPOTS.map(([px, pz], i) => (
            <group key={i} position={[px, 0.3, pz]}>
              <Plant def={def} growth={Math.min(1, growth + i * 0.02)} />
            </group>
          ))}
      </group>

      {ready && def && <Marker emoji={def.emoji} y={2.1} />}

      {/* Зона касания */}
      <mesh position={[0, 0.8, 0]} material={hitboxMaterial}>
        <boxGeometry args={[BED_SIZE.w + 0.5, 1.8, BED_SIZE.d + 0.5]} />
      </mesh>
    </group>
  );
}

export function Beds() {
  const beds = useFarmStore((s) => s.beds);
  return (
    <group>
      {beds.map((bed) => (
        <Bed key={bed.id} bed={bed} />
      ))}
    </group>
  );
}
