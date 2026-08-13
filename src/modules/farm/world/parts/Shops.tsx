/** Три магазина за периметром фермы: семена, загоны, животные. */

import React, { useMemo } from 'react';
import { SHOPS, SHOP_ORDER, type ShopDef } from '../../shared/farmConfig';
import { emojiTexture, hitboxMaterial, mat, shadowMaterial, signTexture } from '../lib';

function Shop({ def }: { def: ShopDef }) {
  const signMap = useMemo(() => signTexture(def.title, def.subtitle, def.signColor), [def]);
  const iconMap = useMemo(() => emojiTexture(def.emoji), [def.emoji]);

  const wall = mat(def.wallColor);
  const roof = mat(def.roofColor);
  const wood = mat('#8a5f36');

  return (
    <group
      position={[def.position[0], 0, def.position[1]]}
      rotation={[0, def.rotation, 0]}
      userData={{ farmTarget: { type: 'shop', id: def.id } }}
    >
      {/* Тень-пятно */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.4]} material={shadowMaterial}>
        <circleGeometry args={[5, 20]} />
      </mesh>

      {/* Стены */}
      <mesh position={[0, 2, 0]} material={wall}>
        <boxGeometry args={[7, 4, 5]} />
      </mesh>

      {/* Крыша-пирамида */}
      <mesh position={[0, 5.1, 0]} rotation={[0, Math.PI / 4, 0]} material={roof}>
        <coneGeometry args={[5.6, 2.4, 4]} />
      </mesh>

      {/* Дверь */}
      <mesh position={[0, 1.3, 2.53]} material={mat('#6b4a2f')}>
        <boxGeometry args={[1.7, 2.6, 0.12]} />
      </mesh>
      <mesh position={[0.6, 1.3, 2.62]} material={mat('#e8c96a', { roughness: 0.4 })}>
        <sphereGeometry args={[0.08, 6, 6]} />
      </mesh>

      {/* Окна */}
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} position={[x, 2.3, 2.53]} material={mat('#8fd3f0', { roughness: 0.25 })}>
          <boxGeometry args={[1.5, 1.2, 0.1]} />
        </mesh>
      ))}

      {/* Прилавок с навесом */}
      <mesh position={[0, 0.5, 3.6]} material={wood}>
        <boxGeometry args={[5.4, 1, 0.8]} />
      </mesh>
      <mesh position={[0, 3.35, 3.5]} rotation={[-0.28, 0, 0]} material={mat(def.roofColor)}>
        <boxGeometry args={[7.2, 0.16, 2.6]} />
      </mesh>
      {[-3.2, 3.2].map((x) => (
        <mesh key={x} position={[x, 1.6, 4.3]} material={wood}>
          <boxGeometry args={[0.16, 3.2, 0.16]} />
        </mesh>
      ))}

      {/* Вывеска */}
      <mesh position={[0, 3.35, 2.62]}>
        <planeGeometry args={[5.4, 1.5]} />
        <meshBasicMaterial map={signMap} toneMapped={false} />
      </mesh>

      {/* Иконка над крышей */}
      <sprite position={[0, 7.4, 0]} scale={[2.2, 2.2, 2.2]} renderOrder={20}>
        <spriteMaterial map={iconMap} depthTest={false} depthWrite={false} transparent toneMapped={false} />
      </sprite>

      {/* Зона касания */}
      <mesh position={[0, 2.4, 1]} material={hitboxMaterial}>
        <boxGeometry args={[8.4, 6, 8]} />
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
