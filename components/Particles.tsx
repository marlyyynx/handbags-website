'use client';

import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

type Props = {
  seed: string;
  palette: [string, string, string];
};

// Small deterministic PRNG so each collection gets its own arrangement.
function rng(seedStr: string) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR = 'M50 0 C54 42 58 46 100 50 C58 54 54 58 50 100 C46 58 42 54 0 50 C42 46 46 42 50 0 Z';

/** Sparkles that twinkle in place and a few small petals. Kept to the outer lanes. */
export default function Particles({ seed, palette }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const r = rng(seed);
  const side = () => (r() < 0.5 ? r() * 0.26 : 0.76 + r() * 0.22);

  const items = Array.from({ length: 16 }, (_, i) => ({
    i,
    kind: i % 4 === 3 ? 'petal' : 'spark',
    left: `${side() * 100}%`,
    top: `${6 + r() * 86}%`,
    size: i % 4 === 3 ? 7 + r() * 6 : 6 + r() * 12,
    opacity: 0.45 + r() * 0.5,
    dur: 2.6 + r() * 2.8,
    delay: r() * 5,
  }));

  useLayoutEffect(() => {
    if (!root.current) return;
    const ctx = gsap.context(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.utils.toArray<HTMLElement>('[data-spark]').forEach((el, i) => {
        const d = items.filter((x) => x.kind === 'spark')[i];
        if (!d) return;
        gsap.fromTo(el, { scale: 0.2, opacity: 0 }, { scale: 1, opacity: d.opacity, duration: d.dur / 2, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: d.delay });
        gsap.to(el, { rotation: 90, duration: d.dur * 2.5, repeat: -1, ease: 'none', delay: d.delay });
      });
      gsap.utils.toArray<HTMLElement>('[data-petal]').forEach((el, i) => {
        gsap.fromTo(el, { y: 0, rotation: i * 40 }, { y: 80 + i * 12, x: i % 2 ? 14 : -14, rotation: i * 40 + 120, duration: 14 + i * 1.5, repeat: -1, ease: 'sine.inOut', delay: i * 1.3 });
      });
    }, root);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  let sparkIndex = 0;
  return (
    <div ref={root} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {items.map((p) =>
        p.kind === 'petal' ? (
          <span
            key={p.i}
            data-petal
            className="absolute rounded-[80%_0_80%_0]"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size * 0.45}px`,
              height: `${p.size * 0.7}px`,
              opacity: p.opacity * 0.55,
              background: `linear-gradient(135deg, ${palette[1]}, ${palette[2]})`,
            }}
          />
        ) : (
          <svg
            key={p.i}
            data-spark={sparkIndex++}
            viewBox="0 0 100 100"
            className="absolute"
            style={{ left: p.left, top: p.top, width: p.size, height: p.size, opacity: 0, transform: 'translate(-50%,-50%)' }}
          >
            <path d={STAR} fill={palette[2]} />
          </svg>
        ),
      )}
    </div>
  );
}
