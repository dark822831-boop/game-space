/** Небо, свет, трава и дороги. */

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { FARM } from '../../shared/farmConfig';
import { mat, skyGradientTexture } from '../lib';

function SkyDome() {
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: skyGradientTexture(),
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      }),
    []
  );

  return (
    <mesh material={material} renderOrder={-100} frustumCulled={false}>
      <sphereGeometry args={[400, 24, 16]} />
    </mesh>
  );
}

export function FarmEnvironment() {
  const half = FARM.half;
  const gate = FARM.gateHalf;

  return (
    <group>
      <SkyDome />

      {/* Свой «дневной» свет фермы поверх базового освещения сцены */}
      <ambientLight intensity={1.45} color="#fff4dd" />
      <hemisphereLight args={['#dff1ff', '#6b9a4a', 1.1]} />
      <directionalLight position={[34, 46, 22]} intensity={1.8} color="#fff1c9" />

      {/* Луг */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat('#6aa848', { flat: false })} receiveShadow>
        <planeGeometry args={[420, 420]} />
      </mesh>

      {/* Земля внутри забора — чуть светлее */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
        material={mat('#82bb56', { flat: false })}
      >
        <planeGeometry args={[half * 2, half * 2]} />
      </mesh>

      {/* Дорога от ворот к торговой улице */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.02, half + 4]}
        material={mat('#c8a878', { flat: false })}
      >
        <planeGeometry args={[gate * 2, 12]} />
      </mesh>

      {/* Торговая улица вдоль магазинов */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.02, half + 6]}
        material={mat('#c8a878', { flat: false })}
      >
        <planeGeometry args={[46, 5]} />
      </mesh>

      {/* Дорожка внутри фермы к грядкам */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, 2]}
        material={mat('#b8a279', { flat: false })}
      >
        <planeGeometry args={[3.2, half * 2 - 4]} />
      </mesh>
    </group>
  );
}
