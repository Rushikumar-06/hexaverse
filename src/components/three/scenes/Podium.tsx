'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { PodiumSlot } from '@/lib/podium';

const STEP_W = 1.35;
const GAP = 0.12;
const MAX_H = 1.9;

type PodiumProps = { slots: PodiumSlot[]; labelsRef: RefObject<HTMLDivElement | null> };

function stepDelay(place: number) {
  return place === 1 ? 0.35 : place === 2 ? 0.15 : 0;
}

function stepX(index: number, count: number) {
  return (index - (count - 1) / 2) * (STEP_W + GAP);
}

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
    </group>
  );
}

// Keep the labels in the page's React root and position them above the canvas.
export function PodiumLabels({ slots, labelsRef }: PodiumProps) {
  return (
    <div ref={labelsRef} aria-hidden className="pointer-events-none invisible absolute inset-0 z-10">
      {slots.map((slot) => (
        <div key={slot.place} className="absolute -translate-x-1/2 -translate-y-full">
          <div className="flex w-36 flex-col items-center pb-1 text-center leading-tight text-white md:w-44" style={{ animation: `podium-label 600ms ${stepDelay(slot.place) + 0.5}s both` }}>
            <span className="font-display text-4xl text-gold md:text-5xl">{slot.place}</span>
            <span className="mt-0.5 text-sm font-extrabold break-words md:text-base">{slot.name}</span>
            <span className="text-xs font-bold text-muted md:text-sm">{slot.points.toLocaleString('en-IN')} pts</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** The top three houses on a podium of their colours, rising in. */
export default function Podium({ slots, labelsRef }: PodiumProps) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useLayoutEffect(() => {
    camera.position.set(0, 1.9, 5.6);
    camera.lookAt(0, 1.25, 0);
    camera.updateMatrixWorld();

    const labels = labelsRef.current;
    if (!labels) return;
    const point = new THREE.Vector3();
    slots.forEach((slot, index) => {
      const label = labels.children[index];
      if (!(label instanceof HTMLElement)) return;
      point.set(stepX(index, slots.length), slot.height * MAX_H + 0.08, 0).project(camera);
      label.style.left = `${(point.x + 1) * size.width / 2}px`;
      label.style.top = `${(1 - point.y) * size.height / 2}px`;
    });
    labels.style.visibility = 'visible';
  }, [camera, labelsRef, size, slots]);
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 5, 4]} intensity={2} />
      <pointLight position={[0, 3, 3]} intensity={8} color="#FFC531" />
      {slots.map((slot, index) => <Step key={slot.place} slot={slot} x={stepX(index, slots.length)} delay={stepDelay(slot.place)} />)}
    </>
  );
}
