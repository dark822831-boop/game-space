import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import colorMapUrl from './assets/sandstone_cracks_diff_1k.jpg?url';
import displacementMapUrl from './assets/sandstone_cracks_disp_1k.png?url';
import roughnessMapUrl from './assets/sandstone_cracks_rough_1k.jpg?url';
import normalMapUrl from './assets/sandstone_cracks_nor_gl_1k.exr?url';
import { withAssetErrorBoundary } from '../../core/withAssetErrorBoundary';
import { globalBus } from '../../core/eventBus/EventBus';
import { useGameStore } from '../../store/gameStore';

type Props = {
  instanceId?: string;
  size?: number;
  rotationSpeed?: number;
  ringColor?: string;
  ringVisible?: boolean;
};

const _SandPlanet = ({ 
  instanceId,
  size = 2.5, 
  rotationSpeed = 0.0006,
  ringColor = "#c2b280",
  ringVisible = true
}: Props) => {
  const planetRef = useRef<THREE.Mesh | null>(null);
  const ringSpinRef = useRef<THREE.Group | null>(null);

  const ringVertexShader = useMemo(() => {
    return `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
  }, []);

  const ringFragmentShader = useMemo(() => {
    return `
      precision highp float;
      varying vec2 vUv;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      void main() {
        float r = vUv.y;
        vec3 col = mix(uColorA, uColorB, r);
        float alpha = uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `;
  }, []);

  const [colorMap, displacementMap, roughnessMap] = useTexture([
    colorMapUrl,
    displacementMapUrl,
    roughnessMapUrl,
  ]);

  const normalMap = useLoader(EXRLoader, normalMapUrl);

  useEffect(() => {
    if (!colorMap || !displacementMap || !roughnessMap || !normalMap) return;

    const tiling = new THREE.Vector2(3, 2);

    colorMap.wrapS = THREE.RepeatWrapping;
    colorMap.wrapT = THREE.RepeatWrapping;
    colorMap.repeat.copy(tiling);
    colorMap.colorSpace = THREE.SRGBColorSpace;
    colorMap.anisotropy = 8;

    displacementMap.wrapS = THREE.RepeatWrapping;
    displacementMap.wrapT = THREE.RepeatWrapping;
    displacementMap.repeat.copy(tiling);
    displacementMap.colorSpace = THREE.NoColorSpace;
    displacementMap.anisotropy = 8;

    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.copy(tiling);
    roughnessMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.anisotropy = 8;

    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.copy(tiling);
    normalMap.colorSpace = THREE.NoColorSpace;
    normalMap.anisotropy = 8;

    colorMap.needsUpdate = true;
    displacementMap.needsUpdate = true;
    roughnessMap.needsUpdate = true;
    normalMap.needsUpdate = true;
  }, [colorMap, displacementMap, roughnessMap, normalMap]);

  const ringUniforms1 = useMemo(() => {
    const base = new THREE.Color(ringColor);
    return {
      uColorA: { value: base.clone().lerp(new THREE.Color('#ffffff'), 0.25) },
      uColorB: { value: base.clone().lerp(new THREE.Color('#000000'), 0.05) },
      uOpacity: { value: 0.55 },
    };
  }, [ringColor]);

  const ringUniforms2 = useMemo(() => {
    const base = new THREE.Color(ringColor);
    return {
      uColorA: { value: base.clone().lerp(new THREE.Color('#ffffff'), 0.32) },
      uColorB: { value: base.clone().lerp(new THREE.Color('#000000'), 0.02) },
      uOpacity: { value: 0.48 },
    };
  }, [ringColor]);

  const ringUniforms3 = useMemo(() => {
    const base = new THREE.Color(ringColor);
    return {
      uColorA: { value: base.clone().lerp(new THREE.Color('#ffffff'), 0.20) },
      uColorB: { value: base.clone().lerp(new THREE.Color('#000000'), 0.10) },
      uOpacity: { value: 0.40 },
    };
  }, [ringColor]);

  useFrame(() => {
    const planet = planetRef.current;
    const ringSpin = ringSpinRef.current;

    if (planet) {
      planet.rotation.y += rotationSpeed;
    }

    if (!ringSpin) return;

    ringSpin.rotation.y = planet ? planet.rotation.y : ringSpin.rotation.y + rotationSpeed;
  });

  // Планета относится к космическому виду: в других видах (например, на ферме) не показываем.
  const currentView = useGameStore((s) => s.currentView);

  return (
    <group visible={currentView === 'galaxy'}>
      <mesh
        ref={planetRef}
        onClick={() => {
          const planetId = instanceId || 'sandPlanet';
          globalBus.emit('planetClicked', { planetId });
          useGameStore.getState().collectResource('oil', 10, planetId);
        }}
      >
        <sphereGeometry args={[size, 64, 64]} />
        <meshStandardMaterial
          map={colorMap}
          normalMap={normalMap}
          roughnessMap={roughnessMap}
          displacementMap={displacementMap}
          displacementScale={size * 0.06}
          roughness={1.0}
          metalness={0.0}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[size * 1.02, 32, 32]} />
        <meshPhongMaterial
          color="#eebb88"
          emissive="#442211"
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {ringVisible && (
        <group ref={ringSpinRef}>
          <group rotation={[Math.PI / 2 + Math.PI / 4, 0, 0]}>
            <mesh>
              <ringGeometry args={[size * 1.60, size * 1.90, 256, 1]} />
              <shaderMaterial
                key={ringVertexShader + ringFragmentShader}
                vertexShader={ringVertexShader}
                fragmentShader={ringFragmentShader}
                uniforms={ringUniforms1}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh>
              <ringGeometry args={[size * 2.10, size * 2.55, 256, 1]} />
              <shaderMaterial
                key={ringVertexShader + ringFragmentShader + '2'}
                vertexShader={ringVertexShader}
                fragmentShader={ringFragmentShader}
                uniforms={ringUniforms2}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh>
              <ringGeometry args={[size * 2.75, size * 3.275, 256, 1]} />
              <shaderMaterial
                key={ringVertexShader + ringFragmentShader + '3'}
                vertexShader={ringVertexShader}
                fragmentShader={ringFragmentShader}
                uniforms={ringUniforms3}
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};

export const SandPlanet = withAssetErrorBoundary(_SandPlanet, 'SandPlanet');