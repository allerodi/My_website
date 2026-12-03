import { useEffect, useRef } from 'react';
import './SunsetSky.css';

/**
 * Cielo de atardecer para Social: degradado de noche a rosa, nubes pintadas
 * en el horizonte (CSS) y dos ríos de estrellas de colores que suben por los
 * lados (canvas).
 *
 * Para que no se trabe en ningún dispositivo:
 * - cada estrella se dibuja una sola vez en una imagen pequeña y luego solo se mueve;
 * - 30 cuadros por segundo y resolución máxima de 1.5x;
 * - menos estrellas en pantallas chicas;
 * - se pausa cuando no está en pantalla y queda quieta con "reducir movimiento".
 */

const COLORS = ['#ff6fae', '#ff8fc4', '#a77bf3', '#7b6cf0', '#5fd8c8', '#ffd45e', '#ffe07a', '#6aa6ff', '#ff8a6a', '#ffffff'];
const SPRITE = 64;
const FRAME_TIME = 1 / 30;

interface Star {
  side: -1 | 1;
  t: number;
  speed: number;
  offset: number;
  size: number;
  sprite: number;
  spin: number;
  angle: number;
  phase: number;
  dot: boolean;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function starSprite(color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SPRITE;
  const ctx = canvas.getContext('2d')!;
  const outer = SPRITE * 0.36;
  const inner = outer * 0.48;
  ctx.translate(SPRITE / 2, SPRITE / 2);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  // Puntas redondeadas y un brillo suave, como estrellas pintadas a mano.
  ctx.shadowColor = color;
  ctx.shadowBlur = SPRITE * 0.12;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineWidth = SPRITE * 0.06;
  ctx.fill();
  ctx.stroke();
  return canvas;
}

/** Centro del río de estrellas (fracción del ancho) según qué tan arriba va (0 abajo, 1 arriba). */
function streamCenter(t: number) {
  return 0.13 - 0.08 * Math.sin(Math.PI * Math.min(t * 1.1, 1)) + 0.2 * t ** 3;
}

export default function SunsetSky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const sprites = COLORS.map(starSprite);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let scale = 1;
    let stars: Star[] = [];
    let frame = 0;
    let last = 0;
    let running = false;

    function newStar(t = rand(0, 1)): Star {
      const dot = Math.random() < 0.4;
      const big = !dot && Math.random() < 0.16;
      return {
        side: Math.random() < 0.5 ? -1 : 1,
        t,
        speed: rand(0.022, 0.05),
        offset: rand(-1, 1),
        size: dot ? rand(1.5, 3.5) : big ? rand(28, 46) : rand(9, 20),
        sprite: Math.floor(Math.random() * sprites.length),
        spin: rand(-0.4, 0.4),
        angle: rand(0, Math.PI * 2),
        phase: rand(0, Math.PI * 2),
        dot,
      };
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      // En celular las estrellas son más chicas y hay menos.
      scale = Math.max(0.55, Math.min(1, width / 1400));
      const count = Math.round(Math.max(80, Math.min(300, (width * height) / 4800)));
      stars = Array.from({ length: count }, () => newStar());
    }

    function draw(now: number, dt: number) {
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      for (const star of stars) {
        star.t += star.speed * dt;
        star.angle += star.spin * dt;
        if (star.t > 1.05) Object.assign(star, newStar(-0.05));

        const t = Math.max(0, star.t);
        const spread = 0.05 + 0.09 * t;
        const fromEdge = (streamCenter(t) + star.offset * spread + 0.012 * Math.sin(now * 0.8 + star.phase)) * width;
        const x = star.side < 0 ? fromEdge : width - fromEdge;
        const y = height * (1.02 - t * 1.06);
        const fade = Math.min(1, t / 0.1, (1.05 - star.t) / 0.15);
        const twinkle = 0.75 + 0.25 * Math.sin(now * 2.2 + star.phase);
        ctx!.globalAlpha = Math.max(0, fade * twinkle);

        const size = star.size * scale * dpr;
        if (star.dot) {
          ctx!.fillStyle = COLORS[star.sprite];
          ctx!.fillRect(x * dpr, y * dpr, size, size);
          continue;
        }
        const cos = Math.cos(star.angle);
        const sin = Math.sin(star.angle);
        ctx!.setTransform(cos, sin, -sin, cos, x * dpr, y * dpr);
        ctx!.drawImage(sprites[star.sprite], -size / 2, -size / 2, size, size);
        ctx!.setTransform(1, 0, 0, 1, 0, 0);
      }
      ctx!.globalAlpha = 1;
    }

    function tick(time: number) {
      frame = requestAnimationFrame(tick);
      const now = time / 1000;
      if (now - last < FRAME_TIME) return;
      const dt = Math.min(now - last, 0.1);
      last = now;
      draw(now, dt);
    }

    function start() {
      if (running || reducedMotion) return;
      running = true;
      last = performance.now() / 1000;
      frame = requestAnimationFrame(tick);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(frame);
    }

    function setup() {
      resize();
      draw(performance.now() / 1000, 0);
    }

    setup();
    const resizeObserver = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      if (Math.abs(rect.width - width) > 1 || Math.abs(rect.height - height) > 1) setup();
    });
    resizeObserver.observe(canvas);
    const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    visibility.observe(canvas);

    return () => {
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
    };
  }, []);

  return (
    <div className="sunset-sky" aria-hidden="true">
      <div className="sunset-sky__clouds">
        <span className="sunset-cloud sunset-cloud--1" />
        <span className="sunset-cloud sunset-cloud--2" />
        <span className="sunset-cloud sunset-cloud--3" />
        <span className="sunset-cloud sunset-cloud--4" />
        <span className="sunset-cloud sunset-cloud--5" />
        <span className="sunset-cloud sunset-cloud--6" />
      </div>
      <canvas ref={canvasRef} className="sunset-sky__stars" />
    </div>
  );
}
