'use client';
import { Canvas } from '@react-three/fiber';
import type { SceneName } from './LazyScene';

// Scenes register here as they're built; an unknown name renders nothing.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SCENES: Partial<Record<SceneName, React.ComponentType<any>>> = {};

export default function Scene({ scene, props, active, onReady }: { scene: SceneName; props?: object; active: boolean; onReady: () => void }) {
  const S = SCENES[scene];
  if (!S) return null;
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      camera={{ position: [0, 0, 6], fov: 40 }}
      onCreated={() => onReady()}
      style={{ position: 'absolute', inset: 0 }}
    >
      <S {...props} />
    </Canvas>
  );
}
