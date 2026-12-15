'use client';

import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

type Props = {
  seed: string;
  palette: [string, string, string];
  layer: 'back' | 'front';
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

export default function Particles({ seed, palette, layer }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const r = rng(`${seed}-${layer}`);

  // Keep moving pieces out of the centre column so the model and face stay clear.
  const side = () => (r() < 0.5 ? r() * 0.28 : 0.74 + r() * 0.26);

  const items =
    layer === 'back'
      ? Array.from({ length: 14 }, (_, i) => ({
          i,
          left: `${r() * 100}%`,
          top: `${r() * 100}%`,
          size: 4 + r() * 16,
          opacity: 0.12 + r() * 0.22,
          dur: 9 + r() * 9,
          delay: r() * 5,
        }))
      : Array.from({ length: 12 }, (_, i) => ({
          i,
          left: `${side() * 100}%`,
          top: `${8 + r() * 84}%`,
          size: 8 + r() * 14,
          opacity: 0.5 + r() * 0.5,
          dur: 2.4 + r() * 2.6,
          delay: r() * 4,
        }));

  useLayoutEffect(() => {
    if (!root.current) return;
    const ctx = gsap.context(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (layer === 'back') {
        gsap.utils.toArray<HTMLElement>('[data-bokeh]').forEach((el, i) => {
          gsap.fromTo(
            el,
            { y: 0, x: 0 },
            { y: -(40 + (i % 5) * 16), x: i % 2 ? 18 : -18, duration: 14 + (i % 6) * 2, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: i * 0.3 },
          );
        });
      } else {
        // Sparkles twinkle in place; they never travel across the model.
        gsap.utils.toArray<HTMLElement>('[data-sparkle]').forEach((el, i) => {
          const d = items[i];
          gsap.fromTo(
            el,
            { scale: 0.2, opacity: 0 },
            { scale: 1, opacity: d.opacity, duration: d.dur / 2, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: d.delay },
          );
          gsap.to(el, { rotation: 90, duration: d.dur * 2, repeat: -1, ease: 'none', delay: d.delay });
        });
        // A few small petals that drift down very slowly.
        gsap.utils.toArray<HTMLElement>('[data-petal]').forEach((el, i) => {
          gsap.fromTo(
            el,
            { y: 0, rotation: i * 40 },
            { y: 90 + i * 10, x: i % 2 ? 14 : -14, rotation: i * 40 + 120, duration: 12 + i * 1.5, repeat: -1, ease: 'sine.inOut', delay: i * 1.2 },
          );
        });
      }
    }, root);
    return () => ctx.revert();
  }, [seed, layer]); // eslint-disable-line react-hooks/exhaustive-deps

  if (layer === 'back') {
    return (
      <div ref={root} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {items.map((p) => (
          <span
            key={p.i}
            data-bokeh
            className="absolute rounded-full blur-[1.5px] transition-colors duration-[1100ms]"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              opacity: p.opacity,
              background: `radial-gradient(circle, ${palette[2]} 0%, ${palette[2]}00 70%)`,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div ref={root} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {items.map((p, i) =>
        i % 3 === 2 ? (
          <span
            key={p.i}
            data-petal
            className="absolute rounded-[80%_0_80%_0] transition-colors duration-[1100ms]"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size * 0.4}px`,
              height: `${p.size * 0.6}px`,
              opacity: p.opacity * 0.6,
              background: `linear-gradient(135deg, ${palette[1]}, ${palette[2]})`,
            }}
          />
        ) : (
          <svg
            key={p.i}
            data-sparkle
            viewBox="0 0 100 100"
            className="absolute transition-colors duration-[1100ms]"
            style={{ left: p.left, top: p.top, width: p.size, height: p.size, opacity: 0, transform: 'translate(-50%,-50%)' }}
          >
            <path d={STAR} fill={palette[2]} />
          </svg>
        ),
      )}
    </div>
  );
}
