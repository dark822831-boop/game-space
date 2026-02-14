import React from 'react';
import { useFrame } from '@react-three/fiber';
import { animationManager } from './AnimationManager';

export function AnimationHost() {
  useFrame((state, delta) => {
    animationManager.run(state, delta);
  });

  return null;
}
