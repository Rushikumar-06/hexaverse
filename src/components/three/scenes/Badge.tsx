'use client';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const GOLD = '#FFC531';

/** A shield outline, about 2 units tall, centred on the origin. */
function shield() {
  const s = new THREE.Shape();
  s.moveTo(-1, 1);
  s.lineTo(1, 1);
  s.lineTo(1, 0.1);
  s.bezierCurveTo(1, -0.55, 0.45, -0.95, 0, -1.15);
  s.bezierCurveTo(-0.45, -0.95, -1, -0.55, -1, 0.1);
  s.closePath();
  return s;
}

/** The house initial, white on a dark disc so it reads on any house colour. */
function initialTexture(letter: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(10,22,48,0.75)';
  g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#FFFFFF';
  g.font = '160px Anton, Impact, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(letter, 128, 140);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The house badge: a bevelled shield in the house colour with the logo (or initial) on its face, slowly turning. */
export default function Badge({ colour, logoUrl, name }: { colour: string; logoUrl: string | null; name: string }) {
  const group = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shield(), { depth: 0.24, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 4 });
    g.center();
    return g;
  }, []);
  const face = useMemo(() => {
    if (!logoUrl) return initialTexture((name.trim().charAt(0) || '?').toUpperCase());
    const t = new THREE.TextureLoader().load(logoUrl);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [logoUrl, name]);
  useEffect(() => () => { geo.dispose(); face.dispose(); }, [geo, face]);

  useFrame(({ clock }) => {
    group.current!.rotation.y = Math.sin(clock.elapsedTime * 0.5) * 0.6;
    group.current!.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.05;
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <pointLight position={[-3, -2, 3]} intensity={10} color={GOLD} />
      <group ref={group} scale={1.05}>
        <mesh geometry={geo}>
          <meshStandardMaterial color={colour} metalness={0.35} roughness={0.4} />
        </mesh>
        {/* Gold rim plate behind the face, so a navy or gold house still has an edge. */}
        <mesh position={[0, 0.05, 0.2]}>
          <circleGeometry args={[0.72, 48]} />
          <meshStandardMaterial color={GOLD} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.05, 0.21]}>
          <circleGeometry args={[0.66, 48]} />
          <meshStandardMaterial map={face} color="#FFFFFF" roughness={0.6} />
        </mesh>
      </group>
    </>
  );
}
