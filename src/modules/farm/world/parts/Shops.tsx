/** Три магазина за периметром: домики с двускатной крышей, навесом и товаром на прилавке. */

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CROPS, CROP_ORDER, SHOPS, SHOP_ORDER, type ShopDef, type ShopId } from '../../shared/farmConfig';
import {
  emojiTexture,
  hitboxMaterial,
  mat,
  plankTexture,
  plasterTexture,
  shingleTexture,
  signTexture,
  stripeTexture,
} from '../lib';

const W = 7.2;
const D = 5.4;
const H = 3.4;
const ROOF_H = 2.1;
const OVERHANG = 0.7;

const ACCENTS: Record<ShopId, { stripeA: string; stripeB: string; beam: string; roofDark: string }> = {
  seeds: { stripeA: '#f4f0e2', stripeB: '#4d9a4f', beam: '#7c5230', roofDark: '#2f6b39' },
  pens: { stripeA: '#f6efe0', stripeB: '#c07040', beam: '#7a4b2c', roofDark: '#8b4830' },
  animals: { stripeA: '#f2f2ec', stripeB: '#4a7fae', beam: '#6f5237', roofDark: '#2f5680' },
};

/** Треугольный фронтон крыши. */
function Gable({ x, color }: { x: number; color: string }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-D / 2, 0);
    shape.lineTo(D / 2, 0);
    shape.lineTo(0, ROOF_H);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);

  return (
    <mesh
      geometry={geometry}
      position={[x, 0, 0]}
      rotation={[0, Math.PI / 2, 0]}
      castShadow
      material={mat(color, { roughness: 0.95, side: THREE.DoubleSide })}
    />
  );
}

function Roof({ def }: { def: ShopDef }) {
  const accent = ACCENTS[def.id];
  const slant = Math.hypot(D / 2 + OVERHANG * 0.6, ROOF_H);
  const angle = Math.atan2(ROOF_H, D / 2 + OVERHANG * 0.6);

  const shingles = useMemo(() => {
    const texture = shingleTexture(def.roofColor, accent.roofDark).clone();
    texture.needsUpdate = true;
    texture.repeat.set(3, 1.6);
    return mat('#ffffff', { key: `roof-${def.id}`, map: texture, flat: false, roughness: 0.95 });
  }, [def.id, def.roofColor, accent.roofDark]);

  return (
    <group position={[0, H, 0]}>
      {[1, -1].map((dir) => (
        <mesh
          key={dir}
          position={[0, (ROOF_H / 2) * 0.98, (dir * (D / 2 + OVERHANG * 0.6)) / 2]}
          rotation={[dir * angle, 0, 0]}
          castShadow
          receiveShadow
          material={shingles}
        >
          <boxGeometry args={[W + OVERHANG * 2, 0.18, slant]} />
        </mesh>
      ))}

      {/* Конёк */}
      <mesh position={[0, ROOF_H + 0.02, 0]} castShadow material={mat(accent.roofDark, { roughness: 0.9 })}>
        <boxGeometry args={[W + OVERHANG * 2 + 0.1, 0.22, 0.34]} />
      </mesh>

      <Gable x={W / 2 - 0.02} color={def.wallColor} />
      <Gable x={-W / 2 + 0.02} color={def.wallColor} />
    </group>
  );
}

function ShopSign({ def }: { def: ShopDef }) {
  const signMap = useMemo(() => signTexture(def.title, def.subtitle, def.signColor), [def]);
  const frame = mat(ACCENTS[def.id].beam, { roughness: 0.9 });

  // Дом развёрнут к ферме, поэтому вывеску доворачиваем обратно
  // и наклоняем к камере — с вида сверху текст читается без зеркала.
  return (
    <group position={[0, H + 1.05, D / 2 + 1.0]} rotation={[0, -def.rotation, 0]}>
      <group rotation={[-0.95, 0, 0]}>
        <mesh castShadow material={frame}>
          <boxGeometry args={[5.6, 1.7, 0.16]} />
        </mesh>
        <mesh position={[0, 0, 0.1]}>
          <planeGeometry args={[5.2, 1.42]} />
          <meshBasicMaterial map={signMap} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Awning({ def }: { def: ShopDef }) {
  const accent = ACCENTS[def.id];
  const stripes = useMemo(() => {
    const texture = stripeTexture(accent.stripeA, accent.stripeB, 10).clone();
    texture.needsUpdate = true;
    return mat('#ffffff', { key: `awning-${def.id}`, map: texture, flat: false, roughness: 0.85, side: THREE.DoubleSide });
  }, [accent.stripeA, accent.stripeB, def.id]);

  return (
    <group>
      <mesh position={[0, 2.85, D / 2 + 1.15]} rotation={[-0.34, 0, 0]} castShadow receiveShadow material={stripes}>
        <boxGeometry args={[W - 0.4, 0.12, 2.6]} />
      </mesh>
      {/* фестоны по краю */}
      <mesh position={[0, 2.42, D / 2 + 2.28]} material={stripes}>
        <boxGeometry args={[W - 0.4, 0.34, 0.06]} />
      </mesh>
      {[-(W / 2 - 0.5), W / 2 - 0.5].map((x) => (
        <mesh key={x} position={[x, 1.3, D / 2 + 2.2]} castShadow material={mat(ACCENTS[def.id].beam)}>
          <cylinderGeometry args={[0.09, 0.11, 2.6, 6]} />
        </mesh>
      ))}
    </group>
  );
}

function Counter({ def, children }: { def: ShopDef; children?: React.ReactNode }) {
  const plank = useMemo(() => {
    const texture = plankTexture('#cfa06a', '#8f6236', 3).clone();
    texture.needsUpdate = true;
    texture.repeat.set(2, 1);
    return mat('#ffffff', { key: 'counter', map: texture, flat: false, roughness: 0.95 });
  }, []);

  return (
    <group position={[0, 0, D / 2 + 1.5]}>
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow material={plank}>
        <boxGeometry args={[W - 1.2, 1.04, 0.9]} />
      </mesh>
      <mesh position={[0, 1.08, 0]} castShadow material={mat(ACCENTS[def.id].beam, { roughness: 0.9 })}>
        <boxGeometry args={[W - 0.9, 0.12, 1.15]} />
      </mesh>
      <group position={[0, 1.14, 0]}>{children}</group>
    </group>
  );
}

function Crate({ position, color = '#b58248' }: { position: [number, number, number]; color?: string }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow material={mat(color, { roughness: 0.95 })}>
        <boxGeometry args={[0.9, 0.55, 0.7]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={mat('#8d6134', { roughness: 0.95 })}>
        <boxGeometry args={[0.94, 0.1, 0.74]} />
      </mesh>
    </group>
  );
}

/** Товар лавки семян: ящики с овощами. */
function SeedGoods() {
  return (
    <group>
      {CROP_ORDER.slice(0, 3).map((id, i) => {
        const def = CROPS[id];
        const x = -1.9 + i * 1.9;
        return (
          <group key={id} position={[x, 0.28, 0]}>
            <Crate position={[0, 0, 0]} />
            {[-0.22, 0.05, 0.28].map((dx, j) => (
              <mesh
                key={j}
                position={[dx, 0.36, (j - 1) * 0.14]}
                castShadow
                material={mat(def.fruitColor, { roughness: 0.6 })}
              >
                <sphereGeometry args={[0.16, 8, 6]} />
              </mesh>
            ))}
          </group>
        );
      })}
      {/* мешки семян */}
      {[-2.6, 2.6].map((x) => (
        <mesh key={x} position={[x, 0.36, 0.05]} scale={[1, 1.15, 1]} castShadow material={mat('#d8c79b', { roughness: 1 })}>
          <sphereGeometry args={[0.32, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/** Товар магазина загонов: жерди, кольца ограды, инструмент. */
function PenGoods() {
  return (
    <group>
      <group position={[-1.7, 0.3, 0]} rotation={[0, 0.3, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            position={[0, i * 0.2, i % 2 ? 0.1 : -0.05]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            material={mat('#c08f56', { roughness: 0.95 })}
          >
            <cylinderGeometry args={[0.09, 0.09, 1.7, 6]} />
          </mesh>
        ))}
      </group>

      <mesh position={[0.6, 0.42, 0]} rotation={[Math.PI / 2.3, 0, 0.2]} castShadow material={mat('#96683b', { roughness: 0.95 })}>
        <torusGeometry args={[0.42, 0.07, 6, 20]} />
      </mesh>

      <group position={[2.3, 0.3, 0]}>
        <Crate position={[0, 0, 0]} color="#a8763f" />
        <mesh position={[0, 0.5, 0]} rotation={[0, 0, 0.4]} castShadow material={mat('#8d99a6', { roughness: 0.5, metalness: 0.3 })}>
          <boxGeometry args={[0.12, 0.9, 0.12]} />
        </mesh>
      </group>
    </group>
  );
}

/** Товар магазина живности: сено, корм, поилка. */
function AnimalGoods() {
  return (
    <group>
      <mesh position={[-2.0, 0.42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow material={mat('#dcb85e', { roughness: 1 })}>
        <cylinderGeometry args={[0.4, 0.4, 0.9, 9]} />
      </mesh>
      <mesh position={[-0.7, 0.36, 0.05]} scale={[1, 1.2, 1]} castShadow material={mat('#cdbb92', { roughness: 1 })}>
        <sphereGeometry args={[0.32, 8, 6]} />
      </mesh>
      <group position={[0.9, 0.3, 0]}>
        <Crate position={[0, 0, 0]} color="#b08252" />
        <mesh position={[0, 0.42, 0]} castShadow material={mat('#f2efe6', { roughness: 0.8 })}>
          <sphereGeometry args={[0.2, 8, 6]} />
        </mesh>
      </group>
      <group position={[2.4, 0.3, 0]}>
        <mesh castShadow material={mat('#96683b', { roughness: 0.95 })}>
          <boxGeometry args={[1.1, 0.36, 0.6]} />
        </mesh>
        <mesh position={[0, 0.12, 0]} material={mat('#5fb0da', { flat: false, roughness: 0.2, metalness: 0.1 })}>
          <boxGeometry args={[0.95, 0.14, 0.46]} />
        </mesh>
      </group>
    </group>
  );
}

function FlowerBox({ x }: { x: number }) {
  return (
    <group position={[x, 1.55, D / 2 + 0.28]}>
      <mesh castShadow receiveShadow material={mat('#8d6134', { roughness: 0.95 })}>
        <boxGeometry args={[1.7, 0.36, 0.36]} />
      </mesh>
      {[-0.55, -0.18, 0.18, 0.55].map((dx, i) => (
        <group key={dx} position={[dx, 0.26, 0]}>
          <mesh castShadow material={mat('#4f9a41', { roughness: 0.9 })}>
            <sphereGeometry args={[0.16, 6, 5]} />
          </mesh>
          <mesh position={[0, 0.14, 0]} material={mat(['#e8607a', '#f2c14e', '#e08bd0', '#f28b50'][i], { roughness: 0.7 })}>
            <sphereGeometry args={[0.09, 6, 5]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Shop({ def }: { def: ShopDef }) {
  const accent = ACCENTS[def.id];
  const iconMap = useMemo(() => emojiTexture(def.emoji), [def.emoji]);

  const wallMat = useMemo(() => {
    const texture = plasterTexture(def.wallColor);
    return mat('#ffffff', { key: `wall-${def.id}`, map: texture, flat: false, roughness: 0.95 });
  }, [def.id, def.wallColor]);

  const beam = mat(accent.beam, { roughness: 0.9 });

  return (
    <group
      position={[def.position[0], 0, def.position[1]]}
      rotation={[0, def.rotation, 0]}
      userData={{ farmTarget: { type: 'shop', id: def.id } }}
    >
      {/* Каменный цоколь */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow material={mat('#9ba0a0', { roughness: 1 })}>
        <boxGeometry args={[W + 0.5, 0.36, D + 0.5]} />
      </mesh>

      {/* Стены */}
      <mesh position={[0, H / 2 + 0.3, 0]} castShadow receiveShadow material={wallMat}>
        <boxGeometry args={[W, H, D]} />
      </mesh>

      {/* Фахверк: угловые стойки и пояс */}
      {[
        [W / 2 - 0.1, D / 2 - 0.1],
        [-W / 2 + 0.1, D / 2 - 0.1],
        [W / 2 - 0.1, -D / 2 + 0.1],
        [-W / 2 + 0.1, -D / 2 + 0.1],
      ].map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, H / 2 + 0.3, z]} castShadow material={beam}>
          <boxGeometry args={[0.3, H, 0.3]} />
        </mesh>
      ))}
      <mesh position={[0, H + 0.22, 0]} castShadow material={beam}>
        <boxGeometry args={[W + 0.16, 0.26, D + 0.16]} />
      </mesh>

      <Roof def={def} />
      <ShopSign def={def} />
      <Awning def={def} />

      {/* Дверь */}
      <group position={[0, 0, D / 2 + 0.02]}>
        <mesh position={[0, 1.5, 0]} castShadow material={beam}>
          <boxGeometry args={[2.1, 2.9, 0.14]} />
        </mesh>
        <mesh position={[0, 1.5, 0.09]} material={mat('#7a4f2b', { roughness: 0.9 })}>
          <boxGeometry args={[1.8, 2.6, 0.06]} />
        </mesh>
        <mesh position={[0.6, 1.45, 0.15]} material={mat('#e8c96a', { roughness: 0.35, metalness: 0.5 })}>
          <sphereGeometry args={[0.09, 8, 6]} />
        </mesh>
      </group>

      {/* Окна со ставнями */}
      {[-2.35, 2.35].map((x) => (
        <group key={x} position={[x, 2.25, D / 2 + 0.04]}>
          <mesh castShadow material={beam}>
            <boxGeometry args={[1.5, 1.3, 0.12]} />
          </mesh>
          <mesh position={[0, 0, 0.08]} material={mat('#a8e0f2', { flat: false, roughness: 0.15, metalness: 0.1 })}>
            <boxGeometry args={[1.22, 1.02, 0.05]} />
          </mesh>
          <mesh position={[0, 0, 0.12]} material={beam}>
            <boxGeometry args={[0.08, 1.02, 0.04]} />
          </mesh>
        </group>
      ))}

      <FlowerBox x={-2.35} />
      <FlowerBox x={2.35} />

      <Counter def={def}>
        {def.id === 'seeds' && <SeedGoods />}
        {def.id === 'pens' && <PenGoods />}
        {def.id === 'animals' && <AnimalGoods />}
      </Counter>

      {/* Бочка сбоку */}
      <mesh position={[W / 2 + 0.9, 0.55, D / 2 - 0.6]} castShadow receiveShadow material={mat('#a5713e', { roughness: 0.95 })}>
        <cylinderGeometry args={[0.5, 0.44, 1.1, 10]} />
      </mesh>

      {/* Иконка над крышей */}
      <sprite position={[0, H + ROOF_H + 1.5, 0]} scale={[2, 2, 2]} renderOrder={20}>
        <spriteMaterial map={iconMap} depthTest={false} depthWrite={false} transparent toneMapped={false} fog={false} />
      </sprite>

      {/* Зона касания */}
      <mesh position={[0, 2.4, 1]} material={hitboxMaterial}>
        <boxGeometry args={[W + 2, 6.5, D + 5]} />
      </mesh>
    </group>
  );
}

export function Shops() {
  return (
    <group>
      {SHOP_ORDER.map((id) => (
        <Shop key={id} def={SHOPS[id]} />
      ))}
    </group>
  );
}
