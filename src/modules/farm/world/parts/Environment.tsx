/** Небо, солнце с тенями, трава, дороги, рыночная площадь и дальний план. */

import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FARM, MARKET } from '../../shared/farmConfig';
import {
  cloudTexture,
  dirtTexture,
  grassTexture,
  lawnTexture,
  makeRandom,
  mat,
  refreshMaterials,
  skyGradientTexture,
} from '../lib';

const SUN_POSITION: [number, number, number] = [46, 62, 34];

/** На телефоне карта теней меньше — качество почти то же, нагрузка вдвое ниже. */
function shadowMapSize() {
  if (typeof window === 'undefined') return 2048;
  return Math.min(window.innerWidth, window.innerHeight) < 700 ? 1024 : 2048;
}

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
      <sphereGeometry args={[420, 24, 16]} />
    </mesh>
  );
}

function Clouds() {
  const groupRef = useRef<THREE.Group>(null);

  const material = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: cloudTexture(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    []
  );

  const clouds = useMemo(() => {
    const random = makeRandom(404);
    return Array.from({ length: 9 }, () => ({
      x: (random() - 0.5) * 320,
      y: 70 + random() * 45,
      z: (random() - 0.5) * 320,
      scale: 45 + random() * 55,
      speed: 0.25 + random() * 0.45,
    }));
  }, []);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    group.children.forEach((child, i) => {
      child.position.x += clouds[i].speed * delta;
      if (child.position.x > 190) child.position.x = -190;
    });
  });

  return (
    <group ref={groupRef}>
      {clouds.map((cloud, i) => (
        <sprite
          key={i}
          material={material}
          position={[cloud.x, cloud.y, cloud.z]}
          scale={[cloud.scale, cloud.scale * 0.5, 1]}
        />
      ))}
    </group>
  );
}

/** Пологие холмы на горизонте, чтобы край мира не был плоским. */
function Horizon() {
  const hills = useMemo(() => {
    const random = makeRandom(808);
    return Array.from({ length: 16 }, () => {
      const angle = random() * Math.PI * 2;
      const dist = 145 + random() * 70;
      return {
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        rx: 40 + random() * 60,
        ry: 8 + random() * 18,
        tone: random() > 0.5 ? '#5c934a' : '#4d8342',
      };
    });
  }, []);

  return (
    <group>
      {hills.map((hill, i) => (
        <mesh
          key={i}
          position={[hill.x, -2, hill.z]}
          scale={[hill.rx, hill.ry, hill.rx * 0.8]}
          material={mat(hill.tone, { flat: false, roughness: 1 })}
        >
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
      ))}
    </group>
  );
}

/** Грунтовая площадка/дорога произвольной формы со слегка неровными краями. */
function DirtArea({
  width,
  length,
  position,
  rotation = 0,
}: {
  width: number;
  length: number;
  position: [number, number, number];
  rotation?: number;
}) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const hw = width / 2;
    const hl = length / 2;
    const wobble = Math.min(1.1, Math.min(width, length) * 0.08);

    shape.moveTo(-hw, -hl);
    shape.bezierCurveTo(-hw - wobble, -hl / 3, -hw + wobble, hl / 3, -hw, hl);
    shape.bezierCurveTo(-hw / 3, hl + wobble, hw / 3, hl - wobble, hw, hl);
    shape.bezierCurveTo(hw + wobble, hl / 3, hw - wobble, -hl / 3, hw, -hl);
    shape.bezierCurveTo(hw / 3, -hl - wobble, -hw / 3, -hl + wobble, -hw, -hl);
    shape.closePath();

    return new THREE.ShapeGeometry(shape, 14);
  }, [width, length]);

  const material = useMemo(() => {
    const texture = dirtTexture().clone();
    texture.needsUpdate = true;
    texture.repeat.set(0.18, 0.18);
    return mat('#e6d4b8', { key: `path-${width}-${length}`, map: texture, flat: false, roughness: 1 });
  }, [width, length]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={position}
      rotation={[-Math.PI / 2, 0, rotation]}
      receiveShadow
    />
  );
}

/** Пучки травы: объём земле там, где камера подходит близко. */
function GrassTufts() {
  const ref = useRef<THREE.InstancedMesh>(null);

  const spots = useMemo(() => {
    const random = makeRandom(4242);
    const list: { x: number; z: number; s: number; r: number }[] = [];
    const half = FARM.half;

    // внутри фермы — реже, чтобы не мешать грядкам и загонам
    for (let i = 0; i < 130; i += 1) {
      const x = (random() - 0.5) * (half * 2 - 3);
      const z = (random() - 0.5) * (half * 2 - 3);
      if (Math.abs(x) < 2.4 && z > -16) continue;
      if (z < -1 && Math.abs(z) < 17) continue;
      list.push({ x, z, s: 0.5 + random() * 0.5, r: random() * Math.PI });
    }

    // снаружи — гуще
    for (let i = 0; i < 320; i += 1) {
      const a = random() * Math.PI * 2;
      const r = half + 3 + random() * 55;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r + 6;
      const onMarket = Math.abs(x) < MARKET.halfX + 3 && Math.abs(z - MARKET.centerZ) < MARKET.halfZ + 3;
      const onRoad = Math.abs(x) < 5 && z > half && z < MARKET.centerZ;
      if (onMarket || onRoad) continue;
      list.push({ x, z, s: 0.6 + random() * 0.7, r: random() * Math.PI });
    }

    return list;
  }, []);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    spots.forEach((spot, i) => {
      dummy.position.set(spot.x, 0.16 * spot.s, spot.z);
      dummy.rotation.set(0, spot.r, 0);
      dummy.scale.set(spot.s, spot.s * (0.8 + (i % 5) * 0.1), spot.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [spots]);

  return (
    <instancedMesh
      ref={ref}
      args={[undefined as unknown as THREE.BufferGeometry, mat('#5f9c42', { roughness: 1 }), spots.length]}
      castShadow
      frustumCulled={false}
    >
      <coneGeometry args={[0.3, 0.5, 4]} />
    </instancedMesh>
  );
}

export function FarmEnvironment() {
  const half = FARM.half;
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  // Тени и мягкая дымка включаются на лету — файлы ядра не трогаем
  useEffect(() => {
    const prevShadow = gl.shadowMap.enabled;
    const prevType = gl.shadowMap.type;
    const prevExposure = gl.toneMappingExposure;
    const prevFog = scene.fog;

    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.toneMappingExposure = 1.15;
    scene.fog = new THREE.Fog('#cfe4dd', 150, 380);
    refreshMaterials();

    return () => {
      gl.shadowMap.enabled = prevShadow;
      gl.shadowMap.type = prevType;
      gl.toneMappingExposure = prevExposure;
      scene.fog = prevFog;
    };
  }, [gl, scene]);

  const shadowSize = useMemo(() => shadowMapSize(), []);

  const meadow = useMemo(
    () => mat('#ffffff', { key: 'meadow', map: grassTexture(), flat: false, roughness: 1 }),
    []
  );

  const lawn = useMemo(
    () => mat('#ffffff', { key: 'lawn', map: lawnTexture(), flat: false, roughness: 1 }),
    []
  );

  return (
    <group>
      <SkyDome />
      <Clouds />
      <Horizon />

      {/* Солнечный свет с тенями */}
      <ambientLight intensity={0.55} color="#fff3dd" />
      <hemisphereLight args={['#cfe9ff', '#6d9a4d', 0.7]} />
      <directionalLight
        position={SUN_POSITION}
        intensity={2.1}
        color="#fff2d0"
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={200}
        shadow-camera-left={-52}
        shadow-camera-right={52}
        shadow-camera-top={64}
        shadow-camera-bottom={-46}
        shadow-bias={-0.0006}
        shadow-normalBias={0.035}
      />
      <directionalLight position={[-40, 24, -30]} intensity={0.35} color="#bcd9ff" />

      {/* Луг */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={meadow} receiveShadow>
        <planeGeometry args={[420, 420]} />
      </mesh>

      {/* Подстриженный газон внутри забора */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={lawn} receiveShadow>
        <planeGeometry args={[half * 2, half * 2]} />
      </mesh>

      {/* Хозяйственный двор у ворот и дорожка к огороду */}
      <DirtArea width={16} length={9} position={[0, 0.03, 14]} />
      <DirtArea width={3.6} length={26} position={[0, 0.028, -2]} />
      {/* подъезд к амбару */}
      <DirtArea width={7} length={9} position={[-11, 0.026, 11]} rotation={0.35} />

      {/* Дорога от ворот к рынку и сама площадь */}
      <DirtArea width={7} length={12} position={[0, 0.03, half + 4]} />
      <DirtArea
        width={MARKET.halfX * 2}
        length={MARKET.halfZ * 2}
        position={[0, 0.026, MARKET.centerZ]}
      />

      <GrassTufts />
    </group>
  );
}
