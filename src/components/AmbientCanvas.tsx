import { useEffect, useRef } from 'react';

interface Particle {
  active: boolean;
  kind: 'petal' | 'ember' | 'burst';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  life: number;
  maxLife: number;
  hue: string;
}

export function triggerAmbientBurst(color = '#f2b25c', count = 20) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('crimson:burst', { detail: { color, count } }));
  }
}

function createEmberSprite(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(12, 12, 1, 12, 12, 12);
    grad.addColorStop(0, '#fff7de');
    grad.addColorStop(0.4, color);
    grad.addColorStop(1, 'rgba(242,178,92,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 24, 24);
  }
  return c;
}

export function AmbientCanvas({ intensity = 'normal' }: { intensity?: 'calm' | 'normal' | 'festive' }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intensityRef = useRef(intensity);
  intensityRef.current = intensity;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const goldSprite = createEmberSprite('#f2b25c');
    const roseSprite = createEmberSprite('#ff8c78');

    const MAX_PARTICLES = 64;
    const BASE_COUNT = 26;
    const pool: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      kind: 'petal',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 6,
      rot: 0,
      vrot: 0,
      alpha: 0.7,
      life: 0,
      maxLife: 1,
      hue: '#f6b3c8'
    }));

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    resize();

    const spawnAmbient = (p: Particle, randomY: boolean) => {
      const isEmber = Math.random() < 0.44;
      p.active = true;
      p.kind = isEmber ? 'ember' : 'petal';
      p.x = Math.random() * width;
      p.y = randomY ? Math.random() * height : isEmber ? height + 16 : -20;
      p.vx = isEmber ? (Math.random() - 0.5) * 16 : 12 + Math.random() * 20;
      p.vy = isEmber ? -(16 + Math.random() * 22) : 20 + Math.random() * 26;
      p.size = isEmber ? 7 + Math.random() * 7 : 5 + Math.random() * 5;
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 1.6;
      p.alpha = isEmber ? 0.5 + Math.random() * 0.35 : 0.45 + Math.random() * 0.35;
      p.life = 0;
      p.maxLife = 12;
      p.hue = isEmber ? (Math.random() < 0.65 ? '#f2b25c' : '#ff8c78') : '#f6b3c8';
    };

    for (let i = 0; i < BASE_COUNT; i++) {
      spawnAmbient(pool[i], true);
    }

    const onBurst = (evt: Event) => {
      const detail = (evt as CustomEvent<{ color?: string; count?: number }>).detail || {};
      const color = detail.color || '#f2b25c';
      let needed = Math.min(detail.count || 18, 28);
      const originX = width * (0.35 + Math.random() * 0.3);
      const originY = height * (0.38 + Math.random() * 0.24);
      for (let i = BASE_COUNT; i < MAX_PARTICLES && needed > 0; i++) {
        const p = pool[i];
        if (!p.active) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 55 + Math.random() * 130;
          p.active = true;
          p.kind = 'burst';
          p.x = originX;
          p.y = originY;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed - 38;
          p.size = 3 + Math.random() * 4;
          p.rot = Math.random() * Math.PI * 2;
          p.vrot = (Math.random() - 0.5) * 3.5;
          p.alpha = 0.95;
          p.life = 0;
          p.maxLife = 0.85 + Math.random() * 0.6;
          p.hue = Math.random() < 0.5 ? color : '#ffd9a0';
          needed--;
        }
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('crimson:burst', onBurst);

    let rafId = 0;
    let timerId = 0;
    let stopped = false;
    let lastDraw = performance.now();

    const step = (now: number) => {
      if (stopped) return;
      const dt = Math.min((now - lastDraw) / 1000, 0.05);
      lastDraw = now;

      ctx.clearRect(0, 0, width, height);

      const targetAmbient =
        intensityRef.current === 'calm' ? 14 : intensityRef.current === 'festive' ? BASE_COUNT : 20;

      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = pool[i];
        if (i < BASE_COUNT && i >= targetAmbient) continue;
        if (!p.active) continue;

        if (p.kind === 'burst') {
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 88 * dt;
          const fade = 1 - p.life / p.maxLife;
          ctx.globalAlpha = p.alpha * fade;
          ctx.fillStyle = p.hue;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'ember') {
          p.x += (p.vx + Math.sin(now * 0.0012 + i) * 12) * dt;
          p.y += p.vy * dt;
          if (p.y < -20 || p.x < -30 || p.x > width + 30) {
            spawnAmbient(p, false);
          }
          ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(now * 0.004 + i));
          const sprite = p.hue === '#f2b25c' ? goldSprite : roseSprite;
          ctx.drawImage(sprite, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
        } else {
          p.x += (p.vx + Math.sin(now * 0.001 + i) * 14) * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          if (p.y > height + 24 || p.x > width + 30) {
            spawnAmbient(p, false);
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.hue;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.54, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;

      timerId = window.setTimeout(() => {
        if (!stopped) rafId = requestAnimationFrame(step);
      }, 36);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('crimson:burst', onBurst);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[3] pointer-events-none w-full h-full"
    />
  );
}
