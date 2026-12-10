'use client';
import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect } from 'react';
import type { SceneName } from './LazyScene';
import Backdrop from './scenes/Backdrop';
import Badge from './scenes/Badge';
import Crest from './scenes/Crest';
import Podium from './scenes/Podium';

// Scenes register here as they're built; an unknown name renders nothing.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SCENES: Partial<Record<SceneName, React.ComponentType<any>>> = { backdrop: Backdrop, badge: Badge, crest: Crest, podium: Podium };

/** Mounts once the scene's assets have loaded, so the fallback stays until there's something to show. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

export default function Scene({ scene, props, active, onReady }: { scene: SceneName; props?: object; active: boolean; onReady: () => void }) {
  const S = SCENES[scene];
  if (!S) return null;
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      camera={{ position: [0, 0, 6], fov: 40 }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Suspense fallback={null}><S {...props} /><Ready onReady={onReady} /></Suspense>
    </Canvas>
  );
}
