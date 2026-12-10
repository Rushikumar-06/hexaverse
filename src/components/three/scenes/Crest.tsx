'use client';
import { useFrame, useLoader } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const NAVY = '#17295A';
const GOLD = '#FFC531';

/** A canvas texture painted by `draw` on a 256×128 equirect sheet (sphere UVs). */
function paint(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  draw(c.getContext('2d')!, 256, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const BALLS = {
  basketball: () => paint((g, w, h) => {
    g.fillStyle = '#E8792B'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1b1208'; g.lineWidth = 4;
    for (const x of [0, w / 4, w / 2, (3 * w) / 4]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  }),
  football: () => paint((g, w, h) => {
    g.fillStyle = '#F4F4F4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#111';
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
      const cx = (i + (r % 2) * 0.5) * (w / 5), cy = 20 + r * 44;
      g.beginPath();
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; g.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11); }
      g.fill();
    }
  }),
  cricket: () => paint((g, w, h) => {
    g.fillStyle = '#B3202C'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#F6EBD9'; g.lineWidth = 3;
    for (const y of [h / 2 - 5, h / 2 + 5]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  }),
};

function Ball({ kind, radius, speed, phase, tilt }: { kind: keyof typeof BALLS; radius: number; speed: number; phase: number; tilt: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const map = useMemo(() => BALLS[kind](), [kind]);
  useFrame(({ clock }) => {
    const a = clock.elapsedTime * speed + phase;
    ref.current!.position.set(Math.cos(a) * radius, Math.sin(a) * radius * tilt, Math.sin(a) * radius * 0.6);
    ref.current!.rotation.y += 0.02;
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.2, 32, 16]} />
      <meshStandardMaterial map={map} roughness={0.6} />
    </mesh>
  );
}

function Shuttle({ radius, speed, phase, tilt }: { radius: number; speed: number; phase: number; tilt: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const a = clock.elapsedTime * speed + phase;
    ref.current!.position.set(Math.cos(a) * radius, Math.sin(a) * radius * tilt, Math.sin(a) * radius * 0.6);
    ref.current!.rotation.z = a;
  });
  return (
    <group ref={ref} scale={0.9}>
      <mesh position={[0, -0.12, 0]}><sphereGeometry args={[0.09, 24, 12]} /><meshStandardMaterial color="#F4F4F4" /></mesh>
      <mesh position={[0, 0.08, 0]}><coneGeometry args={[0.16, 0.32, 16, 1, true]} /><meshStandardMaterial color="#FFFFFF" side={THREE.DoubleSide} transparent opacity={0.92} /></mesh>
    </group>
  );
}

/** The crest on a bevelled hexagonal plate, slowly turning, with sport balls orbiting it. */
export default function Crest() {
  const group = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const crest = useLoader(THREE.TextureLoader, '/brand/hexaverse-mark.png');
  useEffect(() => { crest.colorSpace = THREE.SRGBColorSpace; crest.needsUpdate = true; }, [crest]);

  const plate = useMemo(() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 1.15, Math.sin(a) * 1.15); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
    g.center();
    return g;
  }, []);

  useEffect(() => {
    const move = (e: PointerEvent) => { pointer.current = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);

  useFrame(({ clock }) => {
    const g = group.current!;
    const tilt = (8 * Math.PI) / 180;
    g.rotation.y = Math.sin(clock.elapsedTime * 0.35) * 0.45 + pointer.current.x * tilt * 2;
    g.rotation.x = pointer.current.y * tilt * 2;
    g.position.y = Math.min(scrollY, 600) * 0.0015;
  });

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <pointLight position={[-3, -2, 3]} intensity={12} color={GOLD} />
      <group ref={group}>
        <mesh geometry={plate}>
          <meshStandardMaterial color={NAVY} metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.18]}>
          <planeGeometry args={[1.5, 1.5 * (483 / 512)]} />
          <meshStandardMaterial map={crest} transparent alphaTest={0.05} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, -0.18]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.5, 6]} />
          <meshStandardMaterial color={GOLD} metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
      <Ball kind="basketball" radius={1.75} speed={0.5} phase={0} tilt={0.35} />
      <Ball kind="football" radius={1.75} speed={0.5} phase={Math.PI / 2} tilt={0.35} />
      <Ball kind="cricket" radius={1.75} speed={0.5} phase={Math.PI} tilt={0.35} />
      <Shuttle radius={1.75} speed={0.5} phase={(3 * Math.PI) / 2} tilt={0.35} />
    </>
  );
}
