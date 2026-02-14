import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { SlotRenderer } from './core/SlotRenderer';
import { AnimationHost } from './core/animation/AnimationHost';

function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <SlotRenderer slot="ui" />
      <Canvas camera={{ position: [0, 8, 48], fov: 45, far: 10000 }}>
        <Suspense fallback={null}>
          <AnimationHost />
          <SlotRenderer slot="background" />

          <hemisphereLight args={['#5aa6ff', '#05060a', 0.18]} />
          <directionalLight position={[10, 12, 8]} intensity={1.35} color="#8bbcff" />
          <directionalLight position={[-14, 6, -10]} intensity={0.85} color="#ffb27a" />

          <SlotRenderer slot="galaxy" />

          <SlotRenderer slot="planet" />

          <OrbitControls 
            enableZoom={true} 
            enablePan={true}
            enableRotate={true}
            autoRotate={false}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default App;