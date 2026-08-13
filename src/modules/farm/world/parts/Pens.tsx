/** Круглые загоны: столбы с шапками, двойные жерди, ворота, поилка и сено. */

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PEN } from '../../shared/farmConfig';
import { farmCamera } from '../../shared/farmCameraState';
import { canPlacePen, useFarmStore, type PenState } from '../../shared/farmStore';
import { mat, penGroundTexture } from '../lib';
import { AnimalActor } from './Animals';

const POSTS = 20;
/** Сектор ворот загона (без жердей). */
const GATE_INDEX = 5;

function PenFence({ radius }: { radius: number }) {
  const postsRef = useRef<THREE.InstancedMesh>(null);
  const capsRef = useRef<THREE.InstancedMesh>(null);
  const railsRef = useRef<THREE.InstancedMesh>(null);

  const rails = useMemo(() => {
    const list: { x: number; z: number; angle: number; len: number }[] = [];
    for (let i = 0; i < POSTS; i += 1) {
      if (i === GATE_INDEX) continue;
      const a1 = (i / POSTS) * Math.PI * 2;
      const a2 = ((i + 1) / POSTS) * Math.PI * 2;
      const x1 = Math.cos(a1) * radius;
      const z1 = Math.sin(a1) * radius;
      const x2 = Math.cos(a2) * radius;
      const z2 = Math.sin(a2) * radius;
      list.push({
        x: (x1 + x2) / 2,
        z: (z1 + z2) / 2,
        angle: Math.atan2(z2 - z1, x2 - x1),
        len: Math.hypot(x2 - x1, z2 - z1) + 0.1,
      });
    }
    return list;
  }, [radius]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const apply = (mesh: THREE.InstancedMesh | null, y: number, scale: number) => {
      if (!mesh) return;
      for (let i = 0; i < POSTS; i += 1) {
        const a = (i / POSTS) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
        dummy.rotation.set(0, -a, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    apply(postsRef.current, 0.65, 1);
    apply(capsRef.current, 1.34, 1);
  }, [radius]);

  useLayoutEffect(() => {
    const mesh = railsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    rails.forEach((rail, i) => {
      [0.55, 1.0].forEach((y, row) => {
        dummy.position.set(rail.x, y, rail.z);
        dummy.rotation.set(0, -rail.angle, 0);
        dummy.scale.set(rail.len, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i + row * rails.length, dummy.matrix);
      });
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [rails]);


  return (
    <group>
      <instancedMesh
        ref={postsRef}
        args={[undefined as unknown as THREE.BufferGeometry, mat('#a97b48', { roughness: 0.95 }), POSTS]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[0.18, 1.3, 0.18]} />
      </instancedMesh>

      <instancedMesh
        ref={capsRef}
        args={[undefined as unknown as THREE.BufferGeometry, mat('#7d5530', { roughness: 0.95 }), POSTS]}
        castShadow
        frustumCulled={false}
      >
        <coneGeometry args={[0.16, 0.18, 4]} />
      </instancedMesh>

      <instancedMesh
        ref={railsRef}
        args={[undefined as unknown as THREE.BufferGeometry, mat('#c08f56', { roughness: 0.9 }), rails.length * 2]}
        castShadow
        frustumCulled={false}
      >
        <boxGeometry args={[1, 0.13, 0.09]} />
      </instancedMesh>
    </group>
  );
}

function Pen({ pen }: { pen: PenState }) {
  const animals = useFarmStore((s) => s.animals);
  const inside = useMemo(() => animals.filter((a) => a.penId === pen.id), [animals, pen.id]);

  const groundMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: penGroundTexture(),
        transparent: true,
        depthWrite: false,
        roughness: 1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    []
  );

  return (
    <group position={[pen.x, 0, pen.z]}>
      {/* Утоптанная земля с мягким переходом в траву */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow material={groundMat}>
        <circleGeometry args={[pen.radius + 1.1, 40]} />
      </mesh>

      <PenFence radius={pen.radius} />

      {/* Поилка */}
      <group position={[pen.radius * 0.5, 0, -pen.radius * 0.52]} rotation={[0, 0.4, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow material={mat('#96683b', { roughness: 0.95 })}>
          <boxGeometry args={[1.3, 0.4, 0.7]} />
        </mesh>
        <mesh position={[0, 0.34, 0]} material={mat('#5fb0da', { flat: false, roughness: 0.15, metalness: 0.15 })}>
          <boxGeometry args={[1.12, 0.14, 0.54]} />
        </mesh>
      </group>

      {/* Кормушка с сеном */}
      <group position={[-pen.radius * 0.5, 0, pen.radius * 0.5]}>
        <mesh position={[0, 0.3, 0]} rotation={[0, 0.6, 0]} castShadow receiveShadow material={mat('#dcb85e', { roughness: 1 })}>
          <cylinderGeometry args={[0.5, 0.62, 0.6, 9]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.42, 0.62, Math.sin(a) * 0.42]}
              rotation={[Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6]}
              material={mat('#e8cf82', { roughness: 1 })}
            >
              <coneGeometry args={[0.12, 0.36, 4]} />
            </mesh>
          );
        })}
      </group>

      {inside.map((animal, i) => (
        <AnimalActor key={animal.id} animal={animal} pen={pen} index={i} total={inside.length} />
      ))}
    </group>
  );
}

/** Полупрозрачный круг там, куда смотрит камера — подсказка при покупке загона. */
function PlacementGhost() {
  const groupRef = useRef<THREE.Group>(null);
  const pens = useFarmStore((s) => s.pens);

  const okMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#4ade7b', transparent: true, opacity: 0.34, depthWrite: false }),
    []
  );
  const badMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#e8503f', transparent: true, opacity: 0.34, depthWrite: false }),
    []
  );

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) return;
    group.position.set(farmCamera.curX, 0.09, farmCamera.curZ);
    const ok = canPlacePen(farmCamera.curX, farmCamera.curZ, pens).ok;
    const pulse = 1 + Math.sin(clock.elapsedTime * 3) * 0.03;
    group.scale.setScalar(pulse);
    group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) mesh.material = ok ? okMat : badMat;
    });
  });

  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={okMat}>
        <circleGeometry args={[PEN.radius, 32]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={okMat}>
        <ringGeometry args={[PEN.radius, PEN.radius + 0.4, 32]} />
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
