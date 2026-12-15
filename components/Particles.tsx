'use client';

import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

type Props = {
  /** stable key so pieces re-seed per collection */
  seed: string;
  palette: [string, string, string];
  /** generated particle PNGs; when empty, soft CSS petals are used */
  images: string[];
  count?: number;
  /** 'front' floats above the model (kept to the edges), 'back' sits behind */
  layer: 'front' | 'back';
};

// Small deterministic PRNG so server and client markup agree and each collection differs.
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

export default function Particles({ seed, palette, images, count = 9, layer }: Props) {
  const root = useRef<HTMLDivElement>(null);

  const r = rng(`${seed}-${layer}`);
  const pieces = Array.from({ length: count }, (_, i) => {
    // keep foreground pieces off the face and product: they live in the outer lanes
    const lane = layer === 'front' ? (r() < 0.5 ? r() * 0.22 : 0.8 + r() * 0.2) : r();
    return {
      key: i,
      left: `${lane * 100}%`,
      top: `${r() * 100}%`,
      size: layer === 'front' ? 10 + r() * 16 : 18 + r() * 30,
      rot: r() * 360,
      dur: 7 + r() * 8,
      delay: r() * 4,
      drift: 20 + r() * 40,
      opacity: layer === 'front' ? 0.5 + r() * 0.4 : 0.18 + r() * 0.25,
      image: images.length ? images[i % images.length] : null,
      color: [palette[1], palette[2], palette[0]][i % 3],
    };
  });

  useLayoutEffect(() => {
    if (!root.current) return;
    const ctx = gsap.context(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.utils.toArray<HTMLElement>('[data-piece]').forEach((el, i) => {
        const p = pieces[i];
        gsap.to(el, {
          y: `+=${p.drift * 0.6}`,
          x: `+=${(i % 2 ? 1 : -1) * p.drift * 0.35}`,
          rotation: `+=${60 + (i % 4) * 25}`,
          duration: p.dur,
          delay: p.delay,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });
    }, root);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, layer]);

  return (
    <div ref={root} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((p) =>
        p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={p.key}
            data-piece
            src={p.image}
            alt=""
            className="absolute"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}vmin`,
              opacity: p.opacity,
              transform: `rotate(${p.rot}deg)`,
            }}
          />
        ) : (
          <span
            key={p.key}
            data-piece
            className="petal"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size * 0.7}vmin`,
              height: `${p.size}vmin`,
              opacity: p.opacity,
              background: `linear-gradient(135deg, ${p.color}, ${palette[2]})`,
              transform: `rotate(${p.rot}deg)`,
            }}
          />
        ),
      )}
    </div>
  );
}
