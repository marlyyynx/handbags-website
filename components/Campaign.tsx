'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { COLLECTIONS } from '@/lib/collections';
import LightField from './LightField';
import Particles from './Particles';

const TOTAL = COLLECTIONS.length;
const pad = (n: number) => String(n).padStart(2, '0');
const wrap = (n: number) => (n + TOTAL) % TOTAL;

// Points on the bag (percent of the square frame). `side` decides where the
// label sits; `ly` is the label's height in the same frame.
const HOTSPOTS = [
  { key: 'handle', label: 'Handle', x: 50, y: 17, side: 'r', ly: 10 },
  { key: 'clasp', label: 'Clasp', x: 50, y: 52, side: 'r', ly: 40 },
  { key: 'leather', label: 'Leather', x: 74, y: 62, side: 'r', ly: 80 },
  { key: 'stitching', label: 'Stitching', x: 28, y: 74, side: 'l', ly: 74 },
] as const;

type Dir = 1 | -1;

export default function Campaign() {
  const [index, setIndex] = useState(0);
  const [spot, setSpot] = useState(false);
  const [intro, setIntro] = useState(true);

  const indexRef = useRef(0);
  const busy = useRef(false);
  const reduce = useRef(false);
  const dragX = useRef<number | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const bagRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const spotBagRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const c = COLLECTIONS[index];

  useEffect(() => {
    reduce.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Wordmark intro: soft, under three seconds.
  useLayoutEffect(() => {
    const el = introRef.current;
    if (!el) return;
    if (reduce.current) {
      setIntro(false);
      return;
    }
    const tl = gsap.timeline({ onComplete: () => setIntro(false) });
    tl.fromTo('[data-intro-word]', { opacity: 0, letterSpacing: '0.5em', filter: 'blur(8px)' }, { opacity: 1, letterSpacing: '0.32em', filter: 'blur(0px)', duration: 1.6, ease: 'power3.out' })
      .to(el, { opacity: 0, duration: 0.9, ease: 'power2.inOut' }, 2.1);
    return () => {
      tl.kill();
    };
  }, []);

  // Bag floats gently up and down, never spins.
  useEffect(() => {
    const bag = bagRef.current;
    if (!bag || reduce.current || spot) return;
    const tw = gsap.to(bag, { y: -12, duration: 3.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    return () => {
      tw.kill();
    };
  }, [index, spot]);

  useEffect(() => {
    if (progressRef.current) gsap.to(progressRef.current, { scaleX: (index + 1) / TOTAL, duration: 1.2, ease: 'power2.out' });
  }, [index]);

  // Transition: the model drifts out and softens, the next one settles in from the other side.
  // No sweep or wave here; the silk lives in the background.
  const goTo = useCallback(
    (target: number, dir: Dir) => {
      if (busy.current || spot) return;
      const next = wrap(target);
      if (next === indexRef.current) return;
      const stage = stageRef.current;
      const swap = () => {
        indexRef.current = next;
        setIndex(next);
      };
      if (reduce.current || !stage) {
        swap();
        return;
      }
      busy.current = true;
      const tl = gsap.timeline({ onComplete: () => { busy.current = false; } });
      tl.to(stage, { opacity: 0, xPercent: -dir * 5, filter: 'blur(10px)', scale: 0.985, duration: 0.7, ease: 'power2.inOut' }, 0)
        .add(swap, 0.7)
        .fromTo(
          stage,
          { opacity: 0, xPercent: dir * 5, filter: 'blur(10px)', scale: 1.012 },
          { opacity: 1, xPercent: 0, filter: 'blur(0px)', scale: 1, duration: 1.1, ease: 'power3.out' },
          0.7,
        );
    },
    [spot],
  );

  const next = useCallback(() => goTo(indexRef.current + 1, 1), [goTo]);
  const prev = useCallback(() => goTo(indexRef.current - 1, -1), [goTo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'Escape' && spot) setSpot(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, spot]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce.current || spot || dragX.current !== null) return;
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    if (bagRef.current) gsap.to(bagRef.current, { x: nx * -14, duration: 1.6, ease: 'power2.out', overwrite: 'auto' });
    if (modelRef.current) gsap.to(modelRef.current, { x: nx * 5, y: ny * 3, duration: 1.8, ease: 'power2.out', overwrite: 'auto' });
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (spot) return;
    dragX.current = e.clientX;
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragX.current === null) return;
    const dx = e.clientX - dragX.current;
    dragX.current = null;
    if (Math.abs(dx) > 60) (dx < 0 ? next : prev)();
  };

  // Spotlight: the bag is centred, the model recedes, leader lines draw in.
  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;
    if (spot) {
      gsap.to(model, { opacity: 0.12, scale: 0.92, filter: 'blur(4px)', duration: 0.9, ease: 'power2.out' });
      if (spotRef.current) gsap.fromTo(spotRef.current, { opacity: 0 }, { opacity: 1, duration: 0.7, ease: 'power2.out' });
      if (spotBagRef.current) gsap.fromTo(spotBagRef.current, { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 1, ease: 'power3.out', delay: 0.05 });
      if (!reduce.current) {
        gsap.fromTo('[data-leader]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, stagger: 0.14, delay: 0.5, ease: 'power2.out' });
        gsap.fromTo('[data-hotspot]', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.6, stagger: 0.14, delay: 0.4, ease: 'back.out(2)' });
        gsap.fromTo('[data-material]', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.14, delay: 0.9, ease: 'power2.out' });
        gsap.fromTo('[data-sheen]', { xPercent: -160 }, { xPercent: 260, duration: 3.6, repeat: -1, repeatDelay: 2.4, ease: 'sine.inOut' });
      }
    } else {
      gsap.to(model, { opacity: 1, scale: 1, x: 0, y: 0, filter: 'blur(0px)', duration: 0.9, ease: 'power2.out' });
    }
  }, [spot]);

  return (
    <main
      className="relative h-[100svh] w-full select-none overflow-hidden text-[#f7efe6]"
      style={{ backgroundColor: c.palette[0] }}
      onPointerMove={onMove}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={() => (dragX.current = null)}
    >
      {/* Living backdrop: drifting light, silk behind the model, spotlight, bokeh */}
      <LightField palette={c.palette} />
      <div className="grain absolute inset-0" />

      {/* Giant, faint collection name */}
      <div className="pointer-events-none absolute inset-x-0 top-[9svh] flex justify-center overflow-hidden md:top-[11svh]">
        <span className="stage-type font-serif text-[28vw] font-normal leading-none md:text-[17vw]">{c.name.split(' ')[0]}</span>
      </div>

      {/* Stage: one model, one bag, one collection */}
      <div ref={stageRef} className="absolute inset-0 z-10">
        <div className="absolute left-6 right-6 top-[15svh] z-10 max-w-[30rem] md:left-[6vw] md:right-auto md:top-[24svh] md:w-[28vw]">
          <p className="font-sans text-[11px] uppercase tracking-[0.35em] text-[#f7efe6]/70">No. {c.number}</p>
          <h1 className="mt-3 font-serif text-[clamp(2.6rem,5.6vw,5.4rem)] font-normal leading-[0.98]">{c.name}</h1>
          <p className="mt-4 font-serif text-[clamp(1.15rem,1.7vw,1.5rem)] italic" style={{ color: c.palette[2] }}>
            {c.headline}
          </p>
          <p className="mt-4 hidden max-w-sm font-sans text-[15px] leading-relaxed text-[#f7efe6]/75 md:block">{c.description}</p>
          <button
            type="button"
            onClick={() => setSpot(true)}
            className="mt-7 border-b border-[#f7efe6]/50 pb-1 font-sans text-[11px] uppercase tracking-[0.32em] transition hover:border-[#f7efe6]"
          >
            Explore collection
          </button>
        </div>

        {/* Centred wrapper: the parallax tween moves only the inner element, so the centring never breaks */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[13svh] z-[5] flex justify-center">
        <div ref={modelRef} className="pointer-events-auto relative h-[58svh] md:h-[77svh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={c.model}
            src={c.model}
            alt={`Model wearing the ${c.name} collection`}
            className="h-full w-auto object-contain drop-shadow-[0_20px_34px_rgba(0,0,0,0.45)]"
            draggable={false}
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
          <div className="absolute -bottom-2 left-1/2 h-5 w-[70%] -translate-x-1/2 rounded-[50%] bg-black/60 blur-md" />
        </div>
        </div>

        <div ref={bagRef} className="absolute bottom-[24svh] right-[5vw] z-[6] w-[30vw] max-w-[440px] md:bottom-[24svh] md:w-[23vw]">
          <button type="button" onClick={() => setSpot(true)} className="block w-full" aria-label={`Inspect the ${c.name} handbag`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={c.bag} src={c.bag} alt={`${c.name} handbag`} className="w-full object-contain drop-shadow-[0_22px_26px_rgba(0,0,0,0.45)]" draggable={false} />
          </button>
        </div>

        <Particles key={c.slug} seed={c.slug} palette={c.palette} />
      </div>

      {/* Product spotlight: large bag, leader lines to four materials, light sheen */}
      {spot && (
        <div
          ref={spotRef}
          className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0a0607]/70 px-6 backdrop-blur-md"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
        >
          <button type="button" onClick={() => setSpot(false)} className="absolute right-6 top-6 font-sans text-[11px] uppercase tracking-[0.3em] text-[#f7efe6]/80 hover:text-white">
            Close
          </button>
          <p className="absolute left-6 top-6 font-sans text-[11px] uppercase tracking-[0.3em]" style={{ color: c.palette[2] }}>
            {c.name} · {c.number}
          </p>

          <div ref={spotBagRef} className="relative aspect-square h-[min(64svh,560px)] w-[min(64svh,560px)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.bag} alt={`${c.name} handbag, enlarged`} className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_30px_44px_rgba(0,0,0,0.6)]" draggable={false} />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div data-sheen className="absolute -inset-y-8 left-0 w-1/3 rotate-[14deg] bg-gradient-to-r from-transparent via-white/25 to-transparent mix-blend-soft-light" />
            </div>

            {/* Leader lines (desktop) */}
            <svg className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible md:block" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              {HOTSPOTS.map((h) => (
                <line
                  key={h.key}
                  data-leader
                  pathLength={1}
                  x1={h.x}
                  y1={h.y}
                  x2={h.side === 'r' ? 116 : -16}
                  y2={h.ly}
                  stroke={c.palette[2]}
                  strokeWidth={0.6}
                  strokeOpacity={0.8}
                  strokeDasharray="1"
                  strokeDashoffset="1"
                  vectorEffect="non-scaling-stroke"
                  style={{ strokeWidth: 1 }}
                />
              ))}
            </svg>

            {HOTSPOTS.map((h, i) => (
              <div key={h.key} data-hotspot className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center" style={{ left: `${h.x}%`, top: `${h.y}%` }}>
                <span className="absolute inset-0 animate-ping rounded-full opacity-30" style={{ background: c.palette[2] }} />
                <span className="relative h-2 w-2 rounded-full" style={{ background: c.palette[2], boxShadow: `0 0 0 3px ${c.palette[2]}33` }} />
                <span className="sr-only">{i + 1}</span>
              </div>
            ))}

            {HOTSPOTS.map((h) => (
              <div
                key={`label-${h.key}`}
                data-material
                className="absolute hidden w-[220px] -translate-y-1/2 md:block"
                style={{ top: `${h.ly}%`, ...(h.side === 'r' ? { left: '119%' } : { right: '119%', textAlign: 'right' as const }) }}
              >
                <p className="font-sans text-[10px] uppercase tracking-[0.32em]" style={{ color: c.palette[2] }}>
                  {h.label}
                </p>
                <p className="mt-1.5 font-serif text-[17px] leading-snug text-[#f7efe6]/90">{c.materials[h.key]}</p>
              </div>
            ))}
          </div>

          {/* Mobile list */}
          <ol className="mt-6 grid w-full max-w-md gap-3 md:hidden">
            {HOTSPOTS.map((h) => (
              <li key={h.key} data-material className="font-sans text-[13px] leading-snug text-[#f7efe6]/85">
                <span className="font-sans text-[10px] uppercase tracking-[0.3em]" style={{ color: c.palette[2] }}>
                  {h.label} ·{' '}
                </span>
                {c.materials[h.key]}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Bottom controls */}
      <div className="absolute inset-x-0 bottom-0 z-40 px-6 pb-6 md:px-10">
        <div className="mb-5 h-px w-full bg-[#f7efe6]/15">
          <div ref={progressRef} className="h-px w-full origin-left bg-[#f7efe6]/80" style={{ transform: `scaleX(${(index + 1) / TOTAL})` }} />
        </div>
        <div className="flex items-end justify-between gap-6">
          <nav aria-label="Collections" className="flex flex-wrap items-end gap-x-6 gap-y-2">
            {COLLECTIONS.map((k, i) => (
              <button
                key={k.slug}
                type="button"
                aria-current={i === index ? 'true' : undefined}
                onClick={() => goTo(i, i > indexRef.current ? 1 : -1)}
                className={`font-sans text-[11px] tracking-[0.3em] transition ${i === index ? 'text-[#f7efe6]' : 'text-[#f7efe6]/45 hover:text-[#f7efe6]/80'}`}
              >
                {pad(i + 1)}
                <span className="ml-2 hidden font-serif text-base italic tracking-normal md:inline" style={{ color: i === index ? c.palette[2] : undefined }}>
                  {i === index ? k.name : ''}
                </span>
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-7 font-sans text-[11px] uppercase tracking-[0.3em] text-[#f7efe6]/75">
            <button type="button" onClick={prev} aria-label="Previous collection" className="hover:text-[#f7efe6]">
              ← Prev
            </button>
            <button type="button" onClick={next} aria-label="Next collection" className="hover:text-[#f7efe6]">
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* Wordmark intro */}
      {intro && (
        <div ref={introRef} className="absolute inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#0b0709]">
          <p data-intro-word className="font-serif text-[clamp(2.2rem,7vw,5.5rem)] font-normal tracking-[0.32em] opacity-0">
            BAGVERSE
          </p>
        </div>
      )}
    </main>
  );
}
