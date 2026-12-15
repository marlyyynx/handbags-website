'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { COLLECTIONS } from '@/lib/collections';
import Particles from './Particles';

type Dir = 1 | -1;
const TOTAL = COLLECTIONS.length;
const pad = (n: number) => String(n).padStart(2, '0');
const wrap = (n: number) => (n + TOTAL) % TOTAL;

// Where each material callout points on the bag image (percent of its box).
const CALLOUTS = [
  { key: 'clasp', label: 'Clasp', x: 50, y: 52, lx: 14, ly: 40 },
  { key: 'stitching', label: 'Stitching', x: 30, y: 70, lx: 14, ly: 74 },
  { key: 'handle', label: 'Handle', x: 52, y: 14, lx: 66, ly: 12 },
  { key: 'leather', label: 'Leather', x: 74, y: 60, lx: 70, ly: 78 },
] as const;

export default function Campaign() {
  const [index, setIndex] = useState(0);
  const [spot, setSpot] = useState(false);
  const [intro, setIntro] = useState(true);

  const indexRef = useRef(0);
  const busy = useRef(false);
  const reduce = useRef(false);
  const dragX = useRef<number | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const silkRef = useRef<HTMLDivElement>(null);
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

  // Wordmark + silk intro, under three seconds.
  useLayoutEffect(() => {
    const el = introRef.current;
    if (!el) return;
    if (reduce.current) {
      setIntro(false);
      return;
    }
    const tl = gsap.timeline({ onComplete: () => setIntro(false) });
    tl.fromTo('[data-intro-word]', { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.32em', duration: 1.1, ease: 'power3.out' })
      .to('[data-intro-silk]', { xPercent: 110, duration: 1.1, ease: 'power2.inOut' }, 0.5)
      .to(el, { opacity: 0, duration: 0.6, ease: 'power1.out' }, 1.9);
    return () => {
      tl.kill();
    };
  }, []);

  // Floating bag: gentle vertical drift only, never spinning.
  useEffect(() => {
    const bag = bagRef.current;
    if (!bag || reduce.current || spot) return;
    const tw = gsap.to(bag, { y: -12, duration: 3.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    return () => {
      tw.kill();
    };
  }, [index, spot]);

  // Collection progress line.
  useEffect(() => {
    if (progressRef.current) gsap.to(progressRef.current, { scaleX: (index + 1) / TOTAL, duration: 0.9, ease: 'power2.out' });
  }, [index]);

  const goTo = useCallback((target: number, dir: Dir) => {
    if (busy.current || spot) return;
    const next = wrap(target);
    if (next === indexRef.current) return;
    const stage = stageRef.current;
    const silk = silkRef.current;
    const swap = () => {
      indexRef.current = next;
      setIndex(next);
    };
    if (reduce.current || !stage || !silk) {
      swap();
      return;
    }
    busy.current = true;
    const tl = gsap.timeline({ onComplete: () => { busy.current = false; } });
    // Outgoing model and bag slide away, silk sweeps across to hide the change.
    tl.to(stage, { xPercent: -dir * 9, opacity: 0, duration: 0.45, ease: 'power2.in' }, 0)
      .fromTo(silk, { xPercent: -dir * 100 }, { xPercent: dir * 100, duration: 1.1, ease: 'power2.inOut' }, 0)
      .add(swap, 0.55)
      // Incoming model enters from the opposite side with her matching bag.
      .fromTo(stage, { xPercent: dir * 9, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.75, ease: 'power3.out' }, 0.6);
  }, [spot]);

  const next = useCallback(() => goTo(indexRef.current + 1, 1), [goTo]);
  const prev = useCallback(() => goTo(indexRef.current - 1, -1), [goTo]);

  // Keyboard: arrows move between collections, Escape closes the spotlight.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'Escape' && spot) setSpot(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, spot]);

  // Cursor parallax: subtle, so the bag and model feel a little deeper than the type.
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce.current || spot || dragX.current !== null) return;
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    if (bagRef.current) gsap.to(bagRef.current, { x: nx * -18, rotation: nx * 1.2, duration: 1.2, ease: 'power2.out', overwrite: 'auto' });
    if (modelRef.current) gsap.to(modelRef.current, { x: nx * 6, y: ny * 4, duration: 1.4, ease: 'power2.out', overwrite: 'auto' });
  };

  // Swipe: a horizontal drag of more than 60px changes collection.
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

  // Spotlight: the bag moves to the centre, the model recedes; reversed on exit.
  useEffect(() => {
    const model = modelRef.current;
    const stage = stageRef.current;
    const spotEl = spotRef.current;
    if (!model || !stage) return;
    if (spot) {
      if (reduce.current || !spotEl) {
        gsap.set(model, { opacity: 0.18, scale: 0.94 });
        return;
      }
      gsap.to(model, { opacity: 0.16, scale: 0.92, duration: 0.8, ease: 'power2.out' });
      gsap.fromTo(spotEl, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' });
      gsap.fromTo(spotBagRef.current, { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, ease: 'power3.out', delay: 0.1 });
      gsap.fromTo('[data-callout]', { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.12, delay: 0.5 });
      gsap.fromTo('[data-callout-line]', { strokeDashoffset: 200 }, { strokeDashoffset: 0, duration: 0.9, stagger: 0.12, delay: 0.5, ease: 'power2.out' });
    } else {
      gsap.to(model, { opacity: 1, scale: 1, x: 0, y: 0, duration: 0.8, ease: 'power2.out' });
    }
  }, [spot]);

  const bagDim = spot;

  return (
    <main
      className="relative h-[100svh] w-full select-none overflow-hidden text-[#f7efe6] transition-colors duration-[1100ms]"
      style={{ backgroundColor: c.palette[0] }}
      onPointerMove={onMove}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={() => (dragX.current = null)}
    >
      {/* Wall and floor depth */}
      <div
        className="absolute inset-0 transition-[background] duration-[1100ms]"
        style={{
          background: `radial-gradient(ellipse 70% 60% at 62% 38%, ${c.palette[1]}cc 0%, transparent 62%), radial-gradient(ellipse 120% 40% at 50% 110%, #000000aa 0%, transparent 70%), linear-gradient(180deg, ${c.palette[0]} 0%, #050305 100%)`,
        }}
      />
      <div className="grain absolute inset-0" />

      {/* Giant collection typography */}
      <div className="pointer-events-none absolute inset-x-0 top-[10svh] flex justify-center overflow-hidden md:top-[12svh]">
        <span className="stage-outline font-serif text-[30vw] leading-none opacity-80 md:text-[18vw]">
          {c.name.split(' ')[0]}
        </span>
      </div>

      {/* Silk ribbon used to conceal transitions */}
      <div ref={silkRef} className="pointer-events-none absolute inset-0 z-20 translate-x-[-100%] opacity-90">
        <svg className="h-full w-full" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="silk" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor={c.palette[1]} stopOpacity="0" />
              <stop offset="0.45" stopColor={c.palette[2]} stopOpacity="0.85" />
              <stop offset="0.7" stopColor={c.palette[1]} stopOpacity="0.6" />
              <stop offset="1" stopColor={c.palette[0]} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M-200 80 C 150 -40, 380 260, 620 150 S 980 360, 1200 240 L 1200 620 L -200 620 Z" fill="url(#silk)" />
          <path d="M-200 300 C 180 180, 420 460, 680 330 S 1000 180, 1200 300 L 1200 620 L -200 620 Z" fill={c.palette[1]} opacity="0.35" />
        </svg>
      </div>

      {/* Stage: one model, one bag, one collection */}
      <div ref={stageRef} className="absolute inset-0 z-10">
        {/* Back particles: behind the model */}
        <Particles key={`back-${c.slug}`} seed={c.slug} palette={c.palette} images={c.particles} layer="back" count={8} />

        {/* Left copy */}
        <div className="absolute left-6 right-6 top-[14svh] z-10 max-w-[30rem] md:left-[6vw] md:right-auto md:top-[24svh] md:w-[28vw]">
          <p className="font-sans text-[11px] uppercase tracking-[0.35em] text-[#f7efe6]/70">
            No. {c.number} · Collection
          </p>
          <h1 className="mt-3 font-serif text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.95] tracking-tight">{c.name}</h1>
          <p className="mt-4 font-serif text-[clamp(1.1rem,1.8vw,1.5rem)] italic" style={{ color: c.palette[2] }}>
            {c.headline}
          </p>
          <p className="mt-4 hidden max-w-sm font-sans text-sm leading-relaxed text-[#f7efe6]/75 md:block">{c.description}</p>
          <button
            type="button"
            onClick={() => setSpot(true)}
            className="mt-6 inline-flex items-center gap-3 rounded-full border border-[#f7efe6]/40 px-6 py-3 font-sans text-[11px] uppercase tracking-[0.3em] transition hover:bg-[#f7efe6] hover:text-[#120a0c]"
          >
            Explore Collection
          </button>
        </div>

        {/* Centre: model, grounded with a soft contact shadow */}
        <div ref={modelRef} className="absolute bottom-[14svh] left-1/2 z-[5] h-[58svh] -translate-x-1/2 md:h-[76svh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={c.model}
            src={c.model}
            alt={`Model wearing the ${c.name} collection`}
            className="h-full w-auto object-contain drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]"
            draggable={false}
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
          <div className="absolute -bottom-2 left-1/2 h-5 w-[70%] -translate-x-1/2 rounded-[50%] bg-black/70 blur-md" />
        </div>

        {/* Right: oversized matching handbag, never covering the model */}
        <div
          ref={bagRef}
          className="absolute bottom-[26svh] right-[4vw] z-[6] w-[34vw] max-w-[460px] md:bottom-[24svh] md:w-[24vw]"
          style={{ opacity: bagDim ? 0.3 : 1 }}
        >
          <button type="button" onClick={() => setSpot(true)} className="block w-full" aria-label={`Inspect the ${c.name} handbag`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={c.bag}
              src={c.bag}
              alt={`${c.name} handbag`}
              className="w-full object-contain drop-shadow-[0_22px_26px_rgba(0,0,0,0.5)]"
              draggable={false}
            />
          </button>
        </div>

        {/* Front particles: kept to the outer lanes */}
        <Particles key={`front-${c.slug}`} seed={c.slug} palette={c.palette} images={c.particles} layer="front" count={9} />
      </div>

      {/* Product spotlight */}
      {spot && (
        <div ref={spotRef} className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-[2px]" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => setSpot(false)} className="absolute right-6 top-6 font-sans text-[11px] uppercase tracking-[0.3em] text-[#f7efe6]/80 hover:text-white">
            Close ×
          </button>
          <div ref={spotBagRef} className="relative aspect-square w-[min(72vw,62vh,600px)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.bag} alt={`${c.name} handbag, enlarged`} className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]" draggable={false} />
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              {CALLOUTS.map((k) => (
                <line
                  key={k.key}
                  data-callout-line
                  x1={k.x}
                  y1={k.y}
                  x2={k.lx + (k.lx < 50 ? 14 : -4)}
                  y2={k.ly}
                  stroke={c.palette[2]}
                  strokeWidth="0.25"
                  strokeDasharray="200"
                  strokeDashoffset="0"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            {CALLOUTS.map((k) => (
              <div
                key={k.key}
                data-callout
                className="absolute -translate-y-1/2 font-sans"
                style={{ left: `${k.lx}%`, top: `${k.ly}%`, maxWidth: '30%' }}
              >
                <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: c.palette[2] }}>{k.label}</p>
                <p className="mt-1 text-[11px] leading-snug text-[#f7efe6]/85">{c.materials[k.key]}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom controls */}
      <div className="absolute inset-x-0 bottom-0 z-40 px-6 pb-6 md:px-10">
        <div className="mb-4 h-px w-full overflow-hidden bg-[#f7efe6]/20">
          <div ref={progressRef} className="h-px w-full origin-left bg-[#f7efe6]" style={{ transform: `scaleX(${(index + 1) / TOTAL})` }} />
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 md:gap-3" role="tablist" aria-label="Collections">
            {COLLECTIONS.map((k, i) => (
              <button
                key={k.slug}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${k.name}`}
                onClick={() => goTo(i, i > indexRef.current ? 1 : -1)}
                className={`relative h-12 w-12 overflow-hidden rounded-md border transition md:h-14 md:w-14 ${i === index ? 'border-[#f7efe6]' : 'border-[#f7efe6]/25 opacity-60 hover:opacity-100'}`}
                style={{ background: `linear-gradient(135deg, ${k.palette[1]}, ${k.palette[0]})` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={k.bag} alt="" className="h-full w-full object-contain p-1" draggable={false} />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <button type="button" onClick={prev} aria-label="Previous collection" className="h-10 w-10 rounded-full border border-[#f7efe6]/35 font-sans text-lg hover:bg-[#f7efe6] hover:text-[#120a0c]">
              ‹
            </button>
            <p className="min-w-[4.5rem] text-center font-sans text-sm tracking-[0.2em]">
              {pad(index + 1)} <span className="text-[#f7efe6]/50">/ {pad(TOTAL)}</span>
            </p>
            <button type="button" onClick={next} aria-label="Next collection" className="h-10 w-10 rounded-full border border-[#f7efe6]/35 font-sans text-lg hover:bg-[#f7efe6] hover:text-[#120a0c]">
              ›
            </button>
          </div>
          <p className="hidden font-sans text-[10px] uppercase tracking-[0.3em] text-[#f7efe6]/60 lg:block">Drag to explore</p>
        </div>
      </div>

      {/* Wordmark intro */}
      {intro && (
        <div ref={introRef} className="absolute inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#0b0709]">
          <div data-intro-silk className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#8B2338]/70 to-transparent" />
          <p data-intro-word className="font-serif text-[clamp(2rem,7vw,5rem)] tracking-[0.32em] opacity-0">BAGVERSE</p>
        </div>
      )}
    </main>
  );
}
