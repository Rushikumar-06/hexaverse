'use client';
import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect, useRef } from 'react';
import type { PodiumSlot } from '@/lib/podium';
import type { SceneName } from './LazyScene';
import Backdrop from './scenes/Backdrop';
import Badge from './scenes/Badge';
import Crest from './scenes/Crest';
import Podium, { PodiumLabels } from './scenes/Podium';

// Scenes register here as they're built; an unknown name renders nothing.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SCENES: Partial<Record<SceneName, React.ComponentType<any>>> = { backdrop: Backdrop, badge: Badge, crest: Crest };

/** Mounts once the scene's assets have loaded, so the fallback stays until there's something to show. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

export default function Scene({ scene, props, active, onReady }: { scene: SceneName; props?: object; active: boolean; onReady: () => void }) {
  const labelsRef = useRef<HTMLDivElement>(null);
  const podium = scene === 'podium' ? props as { slots: PodiumSlot[] } : null;
  const S = SCENES[scene];
  if (!podium && !S) return null;
  return (
    <>
      {podium && <PodiumLabels slots={podium.slots} labelsRef={labelsRef} />}
      <Canvas
        dpr={[1, 1.5]}
        frameloop={active ? 'always' : 'never'}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        camera={{ position: [0, 0, 6], fov: 40 }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <Suspense fallback={null}>
          {podium ? <Podium slots={podium.slots} labelsRef={labelsRef} /> : S && <S {...props} />}
          <Ready onReady={onReady} />
        </Suspense>
      </Canvas>
    </>
  );
}
