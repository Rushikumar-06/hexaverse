'use client';

import { useState } from 'react';
import { cn } from 'cn';

/** Image that swaps to a flat zine placeholder instead of a broken-image icon. */
export function SafeImg({ src, srcSet, sizes, alt, width, height, className, eager, fallback }: {
  src: string; srcSet: string; sizes: string; alt: string; width: number; height: number; className?: string; eager?: boolean; fallback?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <span aria-hidden className={cn('block bg-paper-deep', className)} style={{ aspectRatio: `${width} / ${height}` }}>{fallback}</span>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={(img) => { if (img?.complete && !img.naturalWidth) setFailed(true); }}
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('bg-paper-deep object-cover', className)}
    />
  );
}
