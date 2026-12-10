export type Env3D = { reducedMotion: boolean; webgl: boolean; saveData?: boolean; cores?: number; memoryGB?: number };

// Low-power heuristic: fewer than 4 cores or under 4 GB reported memory. Unknown (Safari) counts as capable.
export function can3D(env: Env3D): boolean {
  return env.webgl && !env.reducedMotion && !env.saveData && (env.cores ?? 8) >= 4 && (env.memoryGB ?? 8) >= 4;
}

// Browser-only.
export function readEnv(): Env3D {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  let webgl = false;
  try {
    const c = document.createElement('canvas');
    webgl = !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {}
  return {
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    webgl,
    saveData: nav.connection?.saveData,
    cores: nav.hardwareConcurrency || undefined,
    memoryGB: nav.deviceMemory,
  };
}
