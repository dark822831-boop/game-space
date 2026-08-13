/** Грядки: дощатые короба, гребни земли, растущие овощи и маркер урожая. */

import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BED_SIZE, CROPS, type CropDef } from '../../shared/farmConfig';
import { bedProgress, isBedReady, useFarmStore, type BedState } from '../../shared/farmStore';
import { emojiTexture, hitboxMaterial, mat, plankTexture, soilTexture } from '../lib';

const ROWS = [-1.15, 0, 1.15];
const PLANTS_PER_ROW = 3;
const ROW_X = [-2.0, 0, 2.0];

function usePlankMaterial() {
  return useMemo(() => {
    const texture = plankTexture('#c79a63', '#8d6134', 3);
    return mat('#ffffff', { key: 'bed-plank', map: texture, flat: false, roughness: 0.95 });
  }, []);
}

function useSoilMaterial() {
  return useMemo(() => {
    const texture = soilTexture();
    return mat('#ffffff', { key: 'bed-soil', map: texture, flat: false, roughness: 1 });
  }, []);
}

/** Одно растение. Форма зависит от овоща — каждый узнаётся сверху. */
function Plant({ def, growth }: { def: CropDef; growth: number }) {
  const leaf = mat(def.leafColor, { roughness: 0.85 });
  const leafDark = mat(def.leafColor === '#3f7d35' ? '#356b2c' : '#3f7d35', { roughness: 0.85 });
  const fruit = mat(def.fruitColor, { roughness: 0.6 });
  const fruitScale = Math.max(0, (growth - 0.5) / 0.5);
  const sprout = growth < 0.25;

  if (sprout) {
    return (
      <group>
        {[-0.12, 0.12].map((x, i) => (
          <mesh
            key={x}
            position={[x, 0.1, 0]}
            rotation={[0, i * 1.2, x > 0 ? 0.5 : -0.5]}
            castShadow
            material={leaf}
          >
            <sphereGeometry args={[0.12, 6, 4]} />
          </mesh>
        ))}
        <mesh position={[0, 0.08, 0]} material={leafDark}>
          <cylinderGeometry args={[0.02, 0.03, 0.16, 5]} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      {def.shape === 'sphere' && (
        <group>
          {/* томат на подвязке */}
          <mesh position={[0, 0.42, -0.16]} castShadow material={mat('#a9793f')}>
            <cylinderGeometry args={[0.025, 0.03, 0.85, 5]} />
          </mesh>
          <mesh position={[0, 0.4, 0]} castShadow material={leaf}>
            <icosahedronGeometry args={[0.34, 0]} />
          </mesh>
          <mesh position={[0.1, 0.62, 0.06]} scale={0.7} castShadow material={leafDark}>
            <icosahedronGeometry args={[0.26, 0]} />
          </mesh>
          {fruitScale > 0.05 && (
            <group scale={fruitScale}>
              <mesh position={[0.24, 0.34, 0.08]} castShadow material={fruit}>
                <sphereGeometry args={[0.15, 10, 8]} />
              </mesh>
              <mesh position={[-0.2, 0.26, -0.08]} castShadow material={fruit}>
                <sphereGeometry args={[0.13, 10, 8]} />
              </mesh>
              <mesh position={[0.02, 0.6, -0.16]} castShadow material={fruit}>
                <sphereGeometry args={[0.11, 10, 8]} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {def.shape === 'root' && (
        <group>
          {/* морковная ботва */}
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 0.1, 0.26, Math.sin(a) * 0.1]}
                rotation={[Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5]}
                castShadow
                material={i % 2 ? leaf : leafDark}
              >
                <coneGeometry args={[0.07, 0.5, 5]} />
              </mesh>
            );
          })}
          {fruitScale > 0.05 && (
            <mesh position={[0, 0.06, 0]} scale={fruitScale} rotation={[Math.PI, 0, 0]} castShadow material={fruit}>
              <coneGeometry args={[0.11, 0.34, 7]} />
            </mesh>
          )}
        </group>
      )}

      {def.shape === 'long' && (
        <group>
          {/* огуречная плеть */}
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2 + 0.6;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 0.22, 0.12, Math.sin(a) * 0.22]}
                rotation={[-0.15, a, 0]}
                scale={[1, 0.35, 1]}
                castShadow
                material={i % 2 ? leaf : leafDark}
              >
                <icosahedronGeometry args={[0.28, 0]} />
              </mesh>
            );
          })}
          {fruitScale > 0.05 && (
            <group scale={fruitScale}>
              <mesh position={[0.2, 0.14, 0.06]} rotation={[0, 0.5, Math.PI / 2]} castShadow material={fruit}>
                <capsuleGeometry args={[0.075, 0.3, 3, 7]} />
              </mesh>
              <mesh position={[-0.16, 0.14, -0.14]} rotation={[0, -0.7, Math.PI / 2]} castShadow material={fruit}>
                <capsuleGeometry args={[0.07, 0.26, 3, 7]} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {def.shape === 'head' && (
        <group>
          {/* капуста: раскрытые листья + кочан */}
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 0.26, 0.1, Math.sin(a) * 0.26]}
                rotation={[-0.3, a, 0]}
                scale={[1, 0.32, 1]}
                castShadow
                material={leafDark}
              >
                <icosahedronGeometry args={[0.3, 0]} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.22, 0]} scale={[1, 0.85, 1]} castShadow material={leaf}>
            <icosahedronGeometry args={[0.22 + fruitScale * 0.16, 1]} />
          </mesh>
        </group>
      )}

      {def.shape === 'tuber' && (
        <group>
          {/* картофельный куст с цветками */}
          <mesh position={[0, 0.3, 0]} castShadow material={leaf}>
            <icosahedronGeometry args={[0.3, 0]} />
          </mesh>
          <mesh position={[0.14, 0.46, -0.1]} scale={0.65} castShadow material={leafDark}>
            <icosahedronGeometry args={[0.26, 0]} />
          </mesh>
          {fruitScale > 0.2 &&
            [0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 0.2, 0.52, Math.sin(a) * 0.2]}
                  scale={fruitScale}
                  material={mat('#f0e6f4', { roughness: 0.7 })}
                >
                  <sphereGeometry args={[0.05, 6, 5]} />
                </mesh>
              );
            })}
          {fruitScale > 0.05 && (
            <group scale={fruitScale}>
              <mesh position={[0.26, 0.06, 0.14]} scale={[1, 0.7, 1]} castShadow material={fruit}>
                <icosahedronGeometry args={[0.14, 0]} />
              </mesh>
              <mesh position={[-0.24, 0.05, -0.12]} scale={[1, 0.7, 1]} castShadow material={fruit}>
                <icosahedronGeometry args={[0.12, 0]} />
              </mesh>
            </group>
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
      ref.current.position.y = y + Math.sin(clock.elapsedTime * 2.4) * 0.15;
    }
  });

  return (
    <sprite ref={ref} position={[0, y, 0]} scale={[1.15, 1.15, 1.15]} renderOrder={20}>
      <spriteMaterial map={map} depthTest={false} depthWrite={false} transparent toneMapped={false} fog={false} />
    </sprite>
  );
}

const BAR_W = 2.4;

function Bed({ bed }: { bed: BedState }) {
  const plankMat = usePlankMaterial();
  const soilMat = useSoilMaterial();
  const plantsRef = useRef<THREE.Group>(null);
  const fillRef = useRef<THREE.Mesh>(null);
  const [stage, setStage] = useState(() => Math.floor(bedProgress(bed) * 4));

  useFrame(({ clock }) => {
    if (!bed.crop) return;
    const growth = bedProgress(bed);

    if (plantsRef.current) {
      const s = 0.5 + growth * 0.5;
      // рост + лёгкое покачивание на ветру
      plantsRef.current.children.forEach((child, i) => {
        child.scale.setScalar(s);
        child.rotation.z = Math.sin(clock.elapsedTime * 1.3 + i * 0.7 + bed.x) * 0.045;
        child.rotation.x = Math.cos(clock.elapsedTime * 1.1 + i * 0.5) * 0.03;
      });
    }

    if (fillRef.current) {
      const w = Math.max(0.02, growth);
      fillRef.current.scale.x = w;
      fillRef.current.position.x = -((1 - w) * BAR_W) / 2;
    }

    const next = Math.floor(growth * 4);
    if (next !== stage) setStage(next);
  });

  const def = bed.crop ? CROPS[bed.crop] : null;
  const growth = bed.crop ? bedProgress(bed) : 0;
  const ready = bed.crop ? isBedReady(bed) : false;
  const hw = BED_SIZE.w / 2;
  const hd = BED_SIZE.d / 2;
  void stage;

  return (
    <group position={[bed.x, 0, bed.z]} userData={{ farmTarget: { type: 'bed', id: bed.id } }}>
      {/* Дощатый короб */}
      {[
        { pos: [0, 0.24, hd + 0.1] as const, size: [BED_SIZE.w + 0.4, 0.48, 0.18] as const },
        { pos: [0, 0.24, -hd - 0.1] as const, size: [BED_SIZE.w + 0.4, 0.48, 0.18] as const },
        { pos: [hw + 0.1, 0.24, 0] as const, size: [0.18, 0.48, BED_SIZE.d] as const },
        { pos: [-hw - 0.1, 0.24, 0] as const, size: [0.18, 0.48, BED_SIZE.d] as const },
      ].map((plank, i) => (
        <mesh key={i} position={plank.pos as unknown as [number, number, number]} castShadow receiveShadow material={plankMat}>
          <boxGeometry args={plank.size as unknown as [number, number, number]} />
        </mesh>
      ))}

      {/* Угловые столбики */}
      {[
        [hw + 0.1, hd + 0.1],
        [-hw - 0.1, hd + 0.1],
        [hw + 0.1, -hd - 0.1],
        [-hw - 0.1, -hd - 0.1],
      ].map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, 0.3, z]} castShadow receiveShadow material={mat('#8d6134')}>
          <boxGeometry args={[0.26, 0.6, 0.26]} />
        </mesh>
      ))}

      {/* Земля */}
      <mesh position={[0, 0.22, 0]} receiveShadow material={soilMat}>
        <boxGeometry args={[BED_SIZE.w, 0.44, BED_SIZE.d]} />
      </mesh>

      {/* Гребни под посадку */}
      {ROWS.map((z) => (
        <mesh
          key={z}
          position={[0, 0.44, z]}
          rotation={[0, 0, Math.PI / 2]}
          receiveShadow
          castShadow
          material={soilMat}
        >
          <cylinderGeometry args={[0.3, 0.3, BED_SIZE.w - 0.3, 8, 1, false, 0, Math.PI]} />
        </mesh>
      ))}

      <group ref={plantsRef}>
        {def &&
          ROWS.flatMap((z, r) =>
            ROW_X.slice(0, PLANTS_PER_ROW).map((x, c) => (
              <group key={`${r}-${c}`} position={[x, 0.62, z]}>
                <Plant def={def} growth={Math.min(1, growth + (r + c) * 0.012)} />
              </group>
            ))
          )}
      </group>

      {ready && def && <Marker emoji={def.emoji} y={2.2} />}

      {/* Полоска роста, пока овощ не созрел */}
      {def && !ready && (
        <group position={[0, 1.75, 0]}>
          <mesh material={mat('#2c3327', { roughness: 0.9 })}>
            <boxGeometry args={[BAR_W + 0.16, 0.07, 0.42]} />
          </mesh>
          <mesh ref={fillRef} position={[0, 0.045, 0]} material={mat('#7ed957', { roughness: 0.6, emissive: '#3c7a2c', emissiveIntensity: 0.35 })}>
            <boxGeometry args={[BAR_W, 0.06, 0.3]} />
          </mesh>
        </group>
      )}

      <mesh position={[0, 0.9, 0]} material={hitboxMaterial}>
        <boxGeometry args={[BED_SIZE.w + 0.6, 2, BED_SIZE.d + 0.6]} />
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
