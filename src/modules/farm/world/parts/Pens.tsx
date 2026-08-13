/** Круглые загоны для животных + предпросмотр места установки. */

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PEN } from '../../shared/farmConfig';
import { farmCamera } from '../../shared/farmCameraState';
import { canPlacePen, useFarmStore, type PenState } from '../../shared/farmStore';
import { mat } from '../lib';
import { AnimalActor } from './Animals';

const POSTS = 18;

function PenRing({ radius }: { radius: number }) {
  const postsRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = postsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < POSTS; i += 1) {
      const a = (i / POSTS) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * radius, 0.6, Math.sin(a) * radius);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [radius]);

  return (
    <group>
      <instancedMesh
        ref={postsRef}
        args={[undefined as unknown as THREE.BufferGeometry, mat('#b07d4c'), POSTS]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.16, 1.2, 0.16]} />
      </instancedMesh>

      {[0.5, 0.95].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat('#8a5f36')}>
          <torusGeometry args={[radius, 0.055, 5, 44]} />
        </mesh>
      ))}
    </group>
  );
}

function Pen({ pen }: { pen: PenState }) {
  const animals = useFarmStore((s) => s.animals);
  const inside = useMemo(() => animals.filter((a) => a.penId === pen.id), [animals, pen.id]);

  return (
    <group position={[pen.x, 0, pen.z]}>
      {/* Утоптанная земля */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} material={mat('#a98a5f', { flat: false })}>
        <circleGeometry args={[pen.radius, 28]} />
      </mesh>

      <PenRing radius={pen.radius} />

      {/* Поилка */}
      <group position={[pen.radius * 0.55, 0, -pen.radius * 0.5]}>
        <mesh position={[0, 0.18, 0]} material={mat('#8a5f36')}>
          <boxGeometry args={[1.1, 0.36, 0.6]} />
        </mesh>
        <mesh position={[0, 0.3, 0]} material={mat('#4f9ad1', { flat: false, roughness: 0.3 })}>
          <boxGeometry args={[0.95, 0.16, 0.46]} />
        </mesh>
      </group>

      {/* Стог сена */}
      <mesh position={[-pen.radius * 0.55, 0.3, pen.radius * 0.45]} material={mat('#dbb355')}>
        <cylinderGeometry args={[0.42, 0.52, 0.6, 7]} />
      </mesh>

      {inside.map((animal, i) => (
        <AnimalActor key={animal.id} animal={animal} pen={pen} index={i} total={inside.length} />
      ))}
    </group>
  );
}

/** Полупрозрачный круг там, куда смотрит камера — подсказка при покупке загона. */
function PlacementGhost() {
  const groupRef = useRef<THREE.Group>(null);
  const okRef = useRef(true);
  const pens = useFarmStore((s) => s.pens);

  const okMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#48d16a', transparent: true, opacity: 0.35, depthWrite: false }),
    []
  );
  const badMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#e8503f', transparent: true, opacity: 0.35, depthWrite: false }),
    []
  );

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) return;
    group.position.set(farmCamera.curX, 0.08, farmCamera.curZ);
    okRef.current = canPlacePen(farmCamera.curX, farmCamera.curZ, pens).ok;
    const pulse = 1 + Math.sin(clock.elapsedTime * 3) * 0.03;
    group.scale.setScalar(pulse);
    group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) mesh.material = okRef.current ? okMat : badMat;
    });
  });

  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={okMat}>
        <circleGeometry args={[PEN.radius, 32]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={okMat}>
        <ringGeometry args={[PEN.radius, PEN.radius + 0.35, 32]} />
      </mesh>
    </group>
  );
}

export function Pens() {
  const pens = useFarmStore((s) => s.pens);
  const placing = useFarmStore((s) => s.placement);

  return (
    <group>
      {pens.map((pen) => (
        <Pen key={pen.id} pen={pen} />
      ))}
      {placing?.kind === 'pen' && <PlacementGhost />}
    </group>
  );
}
