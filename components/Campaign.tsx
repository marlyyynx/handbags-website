'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { COLLECTIONS } from '@/lib/collections';
import Particles from './Particles';

const TOTAL = COLLECTIONS.length;
const pad = (n: number) => String(n).padStart(2, '0');
const wrap = (n: number) => (n + TOTAL) % TOTAL;

// Hotspots on the bag image (percent of the square frame) and the material they name.
const HOTSPOTS = [
  { key: 'handle', label: 'Handle', x: 50, y: 15 },
  { key: 'clasp', label: 'Clasp', x: 50, y: 52 },
  { key: 'stitching', label: 'Stitching', x: 30, y: 72 },
  { key: 'leather', label: 'Leather', x: 74, y: 60 },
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
  const silkRef = useRef<HTMLDivElement>(null);
  const bagRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const spotBagRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const blobsRef = useRef<HTMLDivElement>(null);

  const c = COLLECTIONS[index];

  useEffect(() => {
    reduce.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Silk stays fully hidden at rest; it only crosses the screen during a transition.
  useLayoutEffect(() => {
    if (silkRef.current) gsap.set(silkRef.current, { xPercent: -100, opacity: 0 });
  }, []);

  // Wordmark + soft silk intro, under three seconds.
  useLayoutEffect(() => {
    const el = introRef.current;
    if (!el) return;
    if (reduce.current) {
      setIntro(false);
      return;
    }
    const tl = gsap.timeline({ onComplete: () => setIntro(false) });
    tl.fromTo('[data-intro-word]', { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.34em', duration: 1.2, ease: 'power3.out' })
      .fromTo('[data-intro-silk]', { xPercent: -100, opacity: 0 }, { xPercent: 100, opacity: 1, duration: 1.4, ease: 'power2.inOut' }, 0.2)
      .to(el, { opacity: 0, duration: 0.6, ease: 'power1.out' }, 2.2);
    return () => {
      tl.kill();
    };
  }, []);

  // Slow drifting light blobs for the dreamy backdrop.
  useLayoutEffect(() => {
    if (!blobsRef.current || reduce.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-blob]').forEach((el, i) => {
        gsap.to(el, { x: (i % 2 ? -1 : 1) * 60, y: (i % 3 ? 40 : -30), duration: 16 + i * 3, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      });
    }, blobsRef);
    return () => ctx.revert();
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
    if (progressRef.current) gsap.to(progressRef.current, { scaleX: (index + 1) / TOTAL, duration: 1, ease: 'power2.out' });
  }, [index]);

  const goTo = useCallback(
    (target: number, dir: Dir) => {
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
      const tl = gsap.timeline({
        onComplete: () => {
          busy.current = false;
          gsap.set(silk, { xPercent: -100, opacity: 0 });
        },
      });
      tl.to(stage, { xPercent: -dir * 8, opacity: 0, duration: 0.5, ease: 'power2.in' }, 0)
        .fromTo(silk, { xPercent: -dir * 100, opacity: 0 }, { xPercent: dir * 100, opacity: 1, duration: 1.2, ease: 'power2.inOut' }, 0)
        .to(silk, { opacity: 0, duration: 0.3 }, 0.9)
        .add(swap, 0.6)
        .fromTo(stage, { xPercent: dir * 8, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }, 0.7);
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
    if (bagRef.current) gsap.to(bagRef.current, { x: nx * -14, duration: 1.4, ease: 'power2.out', overwrite: 'auto' });
    if (modelRef.current) gsap.to(modelRef.current, { x: nx * 5, y: ny * 3, duration: 1.6, ease: 'power2.out', overwrite: 'auto' });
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

  // Spotlight: bag moves to the centre, model recedes; reversed on exit.
  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;
    if (spot) {
      gsap.to(model, { opacity: 0.14, scale: 0.92, duration: 0.8, ease: 'power2.out' });
      if (spotRef.current) gsap.fromTo(spotRef.current, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' });
      if (spotBagRef.current && !reduce.current) gsap.fromTo(spotBagRef.current, { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, ease: 'power3.out', delay: 0.05 });
      if (!reduce.current) gsap.fromTo('[data-hotspot]', { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.1, delay: 0.5 });
      if (!reduce.current) gsap.fromTo('[data-material]', { opacity: 0, x: 12 }, { opacity: 1, x: 0, duration: 0.7, stagger: 0.1, delay: 0.5, ease: 'power2.out' });
    } else {
      gsap.to(model, { opacity: 1, scale: 1, x: 0, y: 0, duration: 0.8, ease: 'power2.out' });
    }
  }, [spot]);

  return (
    <main
      className="relative h-[100svh] w-full select-none overflow-hidden text-[#f7efe6] transition-colors duration-[1100ms]"
      style={{ backgroundColor: c.palette[0] }}
      onPointerMove={onMove}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={() => (dragX.current = null)}
    >
      {/* Dreamy backdrop: soft light, drifting blooms, gentle vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(70% 60% at 68% 36%, ${c.palette[2]}33 0%, transparent 70%), radial-gradient(60% 60% at 18% 85%, ${c.palette[1]}66 0%, transparent 72%), radial-gradient(130% 100% at 50% 0%, transparent 35%, #00000080 100%)`,
        }}
      />
      <div ref={blobsRef} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div data-blob className="absolute -left-[10%] top-[8%] h-[46vmax] w-[46vmax] rounded-full opacity-50 blur-[110px] transition-colors duration-[1100ms]" style={{ background: c.palette[1] }} />
        <div data-blob className="absolute right-[-8%] top-[30%] h-[40vmax] w-[40vmax] rounded-full opacity-40 blur-[120px] transition-colors duration-[1100ms]" style={{ background: c.palette[2] }} />
        <div data-blob className="absolute bottom-[-20%] left-[35%] h-[36vmax] w-[36vmax] rounded-full opacity-35 blur-[120px] transition-colors duration-[1100ms]" style={{ background: c.palette[1] }} />
      </div>
      <div className="grain absolute inset-0" />

      {/* Giant, faint collection name */}
      <div className="pointer-events-none absolute inset-x-0 top-[9svh] flex justify-center overflow-hidden md:top-[11svh]">
        <span className="stage-type font-serif text-[28vw] font-light leading-none md:text-[17vw]">{c.name.split(' ')[0]}</span>
      </div>

      {/* Silk: only visible while sweeping between collections */}
      <div ref={silkRef} className="pointer-events-none absolute inset-0 z-20" style={{ opacity: 0 }}>
        <svg className="h-full w-full" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="silk" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor={c.palette[1]} stopOpacity="0" />
              <stop offset="0.45" stopColor={c.palette[2]} stopOpacity="0.7" />
              <stop offset="0.7" stopColor={c.palette[1]} stopOpacity="0.5" />
              <stop offset="1" stopColor={c.palette[0]} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M-200 80 C 150 -40, 380 260, 620 150 S 980 360, 1200 240 L 1200 620 L -200 620 Z" fill="url(#silk)" />
        </svg>
      </div>

      {/* Stage: one model, one bag, one collection */}
      <div ref={stageRef} className="absolute inset-0 z-10">
        <Particles key={`back-${c.slug}`} seed={c.slug} palette={c.palette} layer="back" />

        <div className="absolute left-6 right-6 top-[15svh] z-10 max-w-[30rem] md:left-[6vw] md:right-auto md:top-[24svh] md:w-[28vw]">
          <p className="font-sans text-[11px] uppercase tracking-[0.35em] text-[#f7efe6]/70">No. {c.number}</p>
          <h1 className="mt-3 font-serif text-[clamp(2.8rem,6vw,5.6rem)] font-normal leading-[0.95]">{c.name}</h1>
          <p className="mt-4 font-serif text-[clamp(1.2rem,1.8vw,1.6rem)] italic" style={{ color: c.palette[2] }}>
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

        {/* Centre: model, grounded with a soft contact shadow */}
        <div ref={modelRef} className="absolute bottom-[13svh] left-1/2 z-[5] h-[56svh] -translate-x-1/2 md:h-[76svh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={c.model}
            src={c.model}
            alt={`Model wearing the ${c.name} collection`}
            className="h-full w-auto object-contain drop-shadow-[0_18px_30px_rgba(0,0,0,0.4)]"
            draggable={false}
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
          <div className="absolute -bottom-2 left-1/2 h-5 w-[70%] -translate-x-1/2 rounded-[50%] bg-black/60 blur-md" />
        </div>

        {/* Right: matching handbag */}
        <div ref={bagRef} className="absolute bottom-[24svh] right-[5vw] z-[6] w-[30vw] max-w-[440px] md:bottom-[24svh] md:w-[23vw]">
          <button type="button" onClick={() => setSpot(true)} className="block w-full" aria-label={`Inspect the ${c.name} handbag`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={c.bag} src={c.bag} alt={`${c.name} handbag`} className="w-full object-contain drop-shadow-[0_22px_26px_rgba(0,0,0,0.45)]" draggable={false} />
          </button>
        </div>

        <Particles key={`front-${c.slug}`} seed={c.slug} palette={c.palette} layer="front" />
      </div>

      {/* Product spotlight: bag centred, numbered points, material list alongside */}
      {spot && (
        <div
          ref={spotRef}
          className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0a0607]/75 px-6 backdrop-blur-sm"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
        >
          <button type="button" onClick={() => setSpot(false)} className="absolute right-6 top-6 font-sans text-[11px] uppercase tracking-[0.3em] text-[#f7efe6]/80 hover:text-white">
            Close
          </button>
          <div className="grid w-full max-w-5xl items-center gap-10 md:grid-cols-[1.1fr_0.9fr]">
            <div ref={spotBagRef} className="relative mx-auto aspect-square w-full max-w-[540px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.bag} alt={`${c.name} handbag, enlarged`} className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]" draggable={false} />
              {HOTSPOTS.map((h, i) => (
                <div
                  key={h.key}
                  data-hotspot
                  className="absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{ left: `${h.x}%`, top: `${h.y}%` }}
                >
                  <span className="absolute inset-0 animate-ping rounded-full opacity-40" style={{ background: c.palette[2] }} />
                  <span className="relative flex h-6 w-6 items-center justify-center rounded-full font-sans text-[10px] text-[#0a0607]" style={{ background: c.palette[2] }}>
                    {i + 1}
                  </span>
                </div>
              ))}
            </div>
            <ol className="space-y-7">
              {HOTSPOTS.map((h, i) => (
                <li key={h.key} data-material className="flex gap-5">
                  <span className="font-serif text-2xl leading-none" style={{ color: c.palette[2] }}>
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-sans text-[11px] uppercase tracking-[0.3em]" style={{ color: c.palette[2] }}>
                      {h.label}
                    </p>
                    <p className="mt-1 font-sans text-[15px] leading-relaxed text-[#f7efe6]/85">{c.materials[h.key]}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Bottom controls: text index, quiet prev/next, thin progress line */}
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
                <span className="ml-2 hidden font-serif text-base italic normal-case tracking-normal md:inline" style={{ color: i === index ? c.palette[2] : undefined }}>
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
          <div data-intro-silk className="absolute inset-0" style={{ background: `linear-gradient(90deg, transparent, ${c.palette[1]}aa, ${c.palette[2]}55, transparent)` }} />
          <p data-intro-word className="font-serif text-[clamp(2.2rem,7vw,5.5rem)] font-light tracking-[0.34em] opacity-0">BAGVERSE</p>
        </div>
      )}
    </main>
  );
}
