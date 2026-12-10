'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const COUNT = 28;

/** A dim, slowly turning crest with low-opacity hexagons drifting upward around it. Decorative only. */
export default function Backdrop() {
  const crest = useRef<THREE.Group>(null);
  const hexes = useRef<THREE.InstancedMesh>(null);
  const tex = useMemo(() => {
    const t = new THREE.TextureLoader().load('/brand/hexaverse-mark.png');
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  // Fixed pseudo-random layout (no Math.random, so it is the same every visit).
  const seeds = useMemo(() => Array.from({ length: COUNT }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
    return { x: (r(1) - 0.5) * 9, y: (r(2) - 0.5) * 6, z: -r(3) * 3, s: 0.08 + r(4) * 0.22, v: 0.05 + r(5) * 0.12, spin: (r(6) - 0.5) * 0.6 };
  }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  // Top-right on tall panels (login art), right-centre on wide header bands.
  const { width, height, aspect } = useThree((st) => st.viewport);
  const at: [number, number, number] = aspect > 1.5 ? [width / 2 - 1.3, 0.5, 0] : [width / 2 - 1.6, height / 2 - 1.5, 0];
  useEffect(() => () => tex.dispose(), [tex]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    crest.current!.rotation.y = t * 0.12;
    seeds.forEach((p, i) => {
      dummy.position.set(p.x, ((p.y + t * p.v + 3) % 6) - 3, p.z);
      dummy.rotation.set(0, 0, t * p.spin);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      hexes.current!.setMatrixAt(i, dummy.matrix);
    });
    hexes.current!.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 4, 5]} intensity={1.5} />
      <group ref={crest} position={at} scale={0.85}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.15, 1.15, 0.2, 6]} />
          <meshStandardMaterial color="#17295A" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.11]}>
          <planeGeometry args={[1.5, 1.5 * (483 / 512)]} />
          <meshStandardMaterial map={tex} transparent alphaTest={0.05} />
        </mesh>
      </group>
      <instancedMesh ref={hexes} args={[undefined, undefined, COUNT]}>
        <ringGeometry args={[0.8, 1, 6]} />
        <meshBasicMaterial color="#FFC531" transparent opacity={0.35} side={THREE.DoubleSide} />
      </instancedMesh>
    </>
  );
}
