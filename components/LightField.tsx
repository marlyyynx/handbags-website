'use client';

import { useEffect, useRef } from 'react';

type RGB = [number, number, number];
type Palette = [string, string, string];

const hex = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rgba = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a))})`;

/**
 * A living backdrop drawn on canvas: drifting light, soft silk ribbons that sit
 * behind the model, a breathing spotlight and slow bokeh. Colours ease between
 * collections instead of snapping.
 */
export default function LightField({ palette }: { palette: Palette }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef<RGB[]>(palette.map(hex));
  const current = useRef<RGB[]>(palette.map(hex));

  useEffect(() => {
    target.current = palette.map(hex);
  }, [palette]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let raf = 0;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      current.current = current.current.map((c, i) => mix(c, target.current[i], 0.018));
      const [c0, c1, c2] = current.current;

      // Base: deep tone of the collection's darkest colour.
      const base = ctx.createLinearGradient(0, 0, 0, h);
      base.addColorStop(0, rgba(mix(c0, [0, 0, 0], 0.15), 1));
      base.addColorStop(1, rgba(mix(c0, [0, 0, 0], 0.55), 1));
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'screen';

      // Drifting glows.
      for (let i = 0; i < 4; i++) {
        const x = w * (0.5 + 0.4 * Math.sin(t * (0.6 + i * 0.13) + i * 1.7));
        const y = h * (0.5 + 0.34 * Math.cos(t * (0.5 + i * 0.11) + i * 2.3));
        const r = Math.max(w, h) * (0.36 + 0.07 * Math.sin(t + i));
        const col = i % 2 ? c1 : c2;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(col, 0.2));
        g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // Silk ribbons: the wave behind the model, never over it.
      for (let j = 0; j < 3; j++) {
        const yBase = h * (0.4 + j * 0.14);
        const amp = h * (0.08 + 0.02 * j);
        const ph = t * (0.8 + j * 0.2) + j * 1.4;
        ctx.beginPath();
        ctx.moveTo(-w * 0.1, yBase);
        ctx.bezierCurveTo(w * 0.25, yBase + amp * Math.sin(ph), w * 0.55, yBase - amp * Math.cos(ph * 0.9), w * 1.1, yBase + amp * Math.sin(ph * 1.1 + 1));
        for (let s = 0; s < 6; s++) {
          ctx.lineWidth = h * (0.2 - s * 0.024);
          ctx.strokeStyle = rgba(j % 2 ? c1 : c2, 0.035);
          ctx.stroke();
        }
      }

      // Spotlight from above-right, breathing slowly.
      const sx = w * (0.64 + 0.02 * Math.sin(t * 1.3));
      const sy = -h * 0.12;
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, h * 1.2);
      const breath = 0.2 + 0.03 * Math.sin(t * 2.1);
      sg.addColorStop(0, rgba(c2, breath));
      sg.addColorStop(0.45, rgba(c2, breath * 0.3));
      sg.addColorStop(1, rgba(c2, 0));
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, w, h);

      // Pool of light on the floor under the model.
      const px = w * 0.5;
      const py = h * 0.88;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, 0.18);
      const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.26);
      pool.addColorStop(0, rgba(c2, 0.2 + 0.03 * Math.sin(t * 2)));
      pool.addColorStop(1, rgba(c2, 0));
      ctx.fillStyle = pool;
      ctx.fillRect(-w * 0.3, -w * 0.3, w * 0.6, w * 0.6);
      ctx.restore();

      // Slow bokeh rising through the light.
      for (let i = 0; i < 14; i++) {
        const seed = i * 97.13;
        const x = w * (0.1 + 0.8 * ((Math.sin(seed) + 1) / 2));
        const y = h * (1.05 - ((t * (0.025 + (i % 4) * 0.008) + i * 0.13) % 1.1));
        const r = 3 + (i % 5) * 2.4;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(c2, 0.32));
        g.addColorStop(1, rgba(c2, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
    };

    const loop = () => {
      t += 0.0035;
      draw();
      raf = requestAnimationFrame(loop);
    };

    if (reduce) {
      // Keep colours in sync with the palette but skip the motion.
      current.current = target.current.slice();
      draw();
    } else {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
