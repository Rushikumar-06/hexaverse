'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { can3D, readEnv } from '@/lib/can3d';

export type SceneName = 'crest' | 'podium' | 'badge' | 'backdrop';

const Scene = dynamic(() => import('./Scene'), { ssr: false });

// Server and incapable devices get `fallback`. Otherwise the scene mounts once the box is within 200px of
// the viewport, sits over the fallback (no layout shift), and stops rendering when off-screen or hidden.
// An empty `label` marks the scene decorative (aria-hidden).
export function LazyScene({ scene, fallback, label, props, className }: {
  scene: SceneName; fallback: ReactNode; label: string; props?: object; className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mount, setMount] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !can3D(readEnv())) return;
    const io = new IntersectionObserver(([e]) => {
      setOnScreen(e.isIntersecting);
      if (e.isIntersecting) setMount(true);
    }, { rootMargin: '200px' });
    io.observe(el);
    const vis = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, []);

  return (
    <div ref={ref} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} className={`relative ${className ?? ''}`}>
      <div aria-hidden={ready} className={`h-full w-full transition-opacity duration-500 ${ready ? 'opacity-0' : ''}`}>{fallback}</div>
      {mount && <Scene scene={scene} props={props} active={onScreen && visible} onReady={() => setReady(true)} />}
    </div>
  );
}
