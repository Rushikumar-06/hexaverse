'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';

/** Native share sheet on phones; copies the link elsewhere. */
export function ShareButton({ title }: { title: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  async function share() {
    const url = location.href;
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => {}); // dismissing the sheet is not an error
      return;
    }
    try {
      if (!navigator.clipboard) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(url);
      setState('copied');
    } catch {
      setState('failed');
    } finally {
      setTimeout(() => setState('idle'), 2500);
    }
  }
  return (
    <button
      type="button"
      onClick={share}
      className="tap inline-flex h-11 items-center gap-2 rounded-full bg-raised px-5 text-base font-bold text-white hover:bg-[#203670] [&>svg]:text-gold"
    >
      {state === 'copied' ? <Check aria-hidden className="size-4" /> : <Share2 aria-hidden className="size-4" />}
      <span aria-live="polite">{state === 'copied' ? 'Link copied' : state === 'failed' ? 'Copy unavailable' : 'Share'}</span>
    </button>
  );
}
