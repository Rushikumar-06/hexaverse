'use client';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { PodiumSlot } from '@/lib/podium';

const STEP_W = 1.35;
const GAP = 0.12;
const MAX_H = 1.9;

function Step({ slot, x, delay }: { slot: PodiumSlot; x: number; delay: number }) {
  const ref = useRef<THREE.Group>(null);
  const v = useRef({ s: 0, vel: 0 });
  const h = slot.height * MAX_H;
  useFrame(({ clock }, dt) => {
    if (clock.elapsedTime < delay) return;
    // Under-damped spring towards full height.
    const k = 90, c = 11, st = v.current;
    st.vel += (k * (1 - st.s) - c * st.vel) * Math.min(dt, 1 / 30);
    st.s += st.vel * Math.min(dt, 1 / 30);
    ref.current!.scale.y = Math.max(0.001, st.s);
  });
  return (
    <group position={[x, 0, 0]}>
      <group ref={ref} scale={[1, 0.001, 1]}>
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[STEP_W, h, 1.1]} />
          <meshStandardMaterial color={slot.colour} roughness={0.45} metalness={0.15} />
        </mesh>
        <mesh position={[0, h + 0.015, 0]}>
          <boxGeometry args={[STEP_W + 0.02, 0.03, 1.12]} />
          <meshStandardMaterial color="#FFC531" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
      <Html position={[0, h + 0.18, 0]} center distanceFactor={7} zIndexRange={[10, 0]}>
        <div className="pointer-events-none flex w-40 flex-col items-center text-center leading-tight text-white" style={{ animation: `podium-label 600ms ${delay + 0.4}s both` }}>
          <span className="font-display text-4xl text-gold">{slot.place}</span>
          <span className="mt-1 text-base font-extrabold break-words">{slot.name}</span>
          <span className="text-sm text-muted">{slot.points.toLocaleString('en-IN')} pts</span>
        </div>
      </Html>
    </group>
  );
}

/** The top three houses on a podium of their colours, rising in. */
export default function Podium({ slots }: { slots: PodiumSlot[] }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.position.set(0, 2.4, 7);
    camera.lookAt(0, 1.1, 0);
  }, [camera]);
  const xs = slots.map((_, i) => (i - (slots.length - 1) / 2) * (STEP_W + GAP));
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 5, 4]} intensity={2} />
      <pointLight position={[0, 3, 3]} intensity={8} color="#FFC531" />
      {slots.map((s, i) => <Step key={s.place} slot={s} x={xs[i]} delay={s.place === 1 ? 0.35 : s.place === 2 ? 0.15 : 0} />)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[3.2, 48]} />
        <meshStandardMaterial color="#0F1F42" roughness={0.9} />
      </mesh>
    </>
  );
}
