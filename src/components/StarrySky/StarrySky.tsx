import { useEffect, useRef } from 'react';

/**
 * Cielo animado en blanco y negro, dibujado en un canvas.
 *
 * - `halftone` (inicio): las estrellas son puntos de semitono, como los rayos
 *   del fondo original: destellos en cruz que nacen y se apagan.
 * - `soft` (Creations): destellos finos de rayos largos y brillo suave, como
 *   las estrellas de la imagen espacial que tenía esa página.
 *
 * En las dos hay polvo de estrellas que titila y una estrella fugaz de vez en
 * cuando que deja un destello donde termina.
 */

export type SkyLook = 'halftone' | 'soft';

interface Dust { x: number; y: number; size: number; depth: number; phase: number; speed: number }
interface Glint { x: number; y: number; reach: number; born: number; life: number; tilt: number }
interface Meteor { x: number; y: number; born: number; life: number; distance: number; length: number }

interface LookSettings {
  dustArea: number;
  glintArea: number;
  glintRange: [number, number];
  glintEvery: [number, number];
  meteorEvery: [number, number];
}

const LOOKS: Record<SkyLook, LookSettings> = {
  halftone: { dustArea: 4200, glintArea: 110000, glintRange: [5, 14], glintEvery: [0.45, 1.2], meteorEvery: [7, 14] },
  soft: { dustArea: 6500, glintArea: 260000, glintRange: [3, 7], glintEvery: [1.2, 2.6], meteorEvery: [11, 20] },
};

const DOT_PITCH = 5;
// Las estrellas se mueven lento: 30 cuadros por segundo bastan y gastan la mitad.
const FRAME_TIME = 1 / 30;
// Todo se desplaza despacio hacia abajo a la izquierda, en diagonal.
const DIRECTION = { x: -0.82, y: 0.57 };

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

export default function StarrySky({ look, className }: { look: SkyLook; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const settings = LOOKS[look];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dust: Dust[] = [];
    let glints: Glint[] = [];
    let meteor: Meteor | null = null;
    let nextGlint = 0;
    let nextMeteor = 0;
    let frame = 0;
    let last = 0;
    let running = false;

    const maxGlints = () => {
      const [min, max] = settings.glintRange;
      return Math.max(min, Math.min(max, Math.round((width * height) / settings.glintArea)));
    };

    function newGlint(x: number, y: number, now: number, small = false): Glint {
      const big = !small && Math.random() < (look === 'soft' ? 0.25 : 0.12);
      if (look === 'soft') {
        return {
          x, y, born: now,
          reach: small ? rand(10, 18) : big ? rand(55, 90) : rand(14, 34),
          life: big ? rand(6, 9) : rand(4, 7),
          tilt: rand(-0.45, 0.15),
        };
      }
      return {
        x, y, born: now,
        reach: small ? rand(12, 20) : big ? rand(60, 95) : rand(20, 52),
        life: big ? rand(4.5, 6.5) : rand(2.6, 5),
        tilt: Math.random() < 0.5 ? 0 : Math.PI / 4,
      };
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      dust = Array.from({ length: Math.round((width * height) / settings.dustArea) }, () => ({
        x: rand(0, width),
        y: rand(0, height),
        size: Math.random() < 0.86 ? 1 : 2,
        depth: rand(0.25, 1),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.5, 2.4),
      }));
    }

    function seed(now: number) {
      glints = Array.from({ length: Math.ceil(maxGlints() / 2) }, () => {
        const glint = newGlint(rand(0, width), rand(0, height), now);
        glint.born = now - glint.life * rand(0.2, 0.55);
        return glint;
      });
      nextGlint = now + rand(...settings.glintEvery);
      nextMeteor = now + rand(3, 6);
    }

    function dot(x: number, y: number, r: number) {
      ctx!.moveTo(x + r, y);
      ctx!.arc(x, y, r, 0, Math.PI * 2);
    }

    function drawDust(now: number, dt: number) {
      ctx!.fillStyle = '#fff';
      for (const star of dust) {
        star.x += DIRECTION.x * star.depth * 5 * dt;
        star.y += DIRECTION.y * star.depth * 5 * dt;
        if (star.x < -2) star.x += width + 4;
        if (star.y > height + 2) star.y -= height + 4;
        const twinkle = 0.5 + 0.5 * Math.sin(now * star.speed + star.phase);
        ctx!.globalAlpha = (0.22 + 0.78 * twinkle * twinkle) * star.depth;
        ctx!.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
      }
    }

    function glintLight(glint: Glint, now: number) {
      const age = (now - glint.born) / glint.life;
      if (age < 0 || age >= 1) return null;
      const grow = easeOut(Math.min(age / 0.3, 1));
      const fade = age < 0.65 ? 1 : 1 - (age - 0.65) / 0.35;
      return { grow, alpha: fade * (0.82 + 0.18 * Math.sin(now * 7 + glint.x)) };
    }

    /** Semitono: destello en cruz hecho de puntos que se achican hacia las puntas. */
    function drawHalftoneGlint(glint: Glint, now: number) {
      const light = glintLight(glint, now);
      if (!light) return;
      ctx!.globalAlpha = light.alpha;
      ctx!.beginPath();
      dot(glint.x, glint.y, 1.2 + 1.6 * light.grow);
      const reach = glint.reach * light.grow;
      for (let arm = 0; arm < 4; arm++) {
        const angle = glint.tilt + (arm * Math.PI) / 2;
        for (let d = DOT_PITCH; d <= reach; d += DOT_PITCH) {
          const r = 2.6 * (1 - d / glint.reach) ** 1.3;
          if (r < 0.35) break;
          dot(glint.x + Math.cos(angle) * d, glint.y + Math.sin(angle) * d, r);
        }
        if (glint.reach > 40) {
          const short = angle + Math.PI / 4;
          for (let d = DOT_PITCH; d <= reach * 0.3; d += DOT_PITCH) {
            dot(glint.x + Math.cos(short) * d, glint.y + Math.sin(short) * d, 1.3 * (1 - d / (glint.reach * 0.3)));
          }
        }
      }
      ctx!.fill();
    }

    function ray(x: number, y: number, angle: number, length: number, lineWidth: number) {
      const tipX = x + Math.cos(angle) * length;
      const tipY = y + Math.sin(angle) * length;
      const gradient = ctx!.createLinearGradient(x, y, tipX, tipY);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.35, 'rgba(255,255,255,0.45)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx!.strokeStyle = gradient;
      ctx!.lineWidth = lineWidth;
      ctx!.beginPath();
      ctx!.moveTo(x, y);
      ctx!.lineTo(tipX, tipY);
      ctx!.stroke();
    }

    /** Suave: rayos largos y finos que se desvanecen, con un brillo redondo al centro. */
    function drawSoftGlint(glint: Glint, now: number) {
      const light = glintLight(glint, now);
      if (!light) return;
      const reach = glint.reach * light.grow;
      ctx!.globalAlpha = light.alpha;
      const glow = ctx!.createRadialGradient(glint.x, glint.y, 0, glint.x, glint.y, 4 + reach * 0.18);
      glow.addColorStop(0, 'rgba(255,255,255,0.9)');
      glow.addColorStop(0.3, 'rgba(255,255,255,0.25)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx!.fillStyle = glow;
      ctx!.beginPath();
      ctx!.arc(glint.x, glint.y, 4 + reach * 0.18, 0, Math.PI * 2);
      ctx!.fill();
      for (let arm = 0; arm < 4; arm++) {
        const angle = glint.tilt + (arm * Math.PI) / 2;
        // Los rayos horizontales son más largos, como un destello de lente.
        ray(glint.x, glint.y, angle, reach * (arm % 2 === 0 ? 1 : 0.7), 1.1);
        ray(glint.x, glint.y, angle + Math.PI / 4, reach * 0.28, 0.8);
      }
    }

    function drawMeteor(now: number) {
      if (!meteor) return;
      const age = (now - meteor.born) / meteor.life;
      const travelled = meteor.distance * easeOut(Math.min(age, 1));
      const headX = meteor.x + DIRECTION.x * travelled;
      const headY = meteor.y + DIRECTION.y * travelled;
      if (age >= 1) {
        glints.push(newGlint(headX, headY, now, true));
        meteor = null;
        return;
      }
      const trail = meteor.length * Math.min(1, age * 3);
      ctx!.globalAlpha = age < 0.7 ? 1 : 1 - (age - 0.7) / 0.3;
      if (look === 'soft') {
        ray(headX, headY, Math.atan2(-DIRECTION.y, -DIRECTION.x), trail, 1.4);
        return;
      }
      ctx!.beginPath();
      for (let d = 0; d <= trail; d += DOT_PITCH + 1) {
        const r = 2.4 * (1 - d / meteor.length) ** 1.2;
        if (r < 0.3) break;
        dot(headX - DIRECTION.x * d, headY - DIRECTION.y * d, r);
      }
      ctx!.fill();
    }

    function draw(now: number, dt: number) {
      ctx!.clearRect(0, 0, width, height);
      drawDust(now, dt);
      ctx!.fillStyle = '#fff';
      glints = glints.filter(glint => now - glint.born < glint.life);
      for (const glint of glints) {
        if (look === 'soft') drawSoftGlint(glint, now);
        else drawHalftoneGlint(glint, now);
      }
      ctx!.fillStyle = '#fff';
      drawMeteor(now);
      ctx!.globalAlpha = 1;
    }

    function tick(time: number) {
      frame = requestAnimationFrame(tick);
      const now = time / 1000;
      if (now - last < FRAME_TIME) return;
      const dt = Math.min(now - last, 0.1);
      last = now;
      if (now >= nextGlint && glints.length < maxGlints()) {
        glints.push(newGlint(rand(0, width), rand(0, height), now));
        nextGlint = now + rand(...settings.glintEvery);
      }
      if (!meteor && now >= nextMeteor) {
        meteor = {
          x: rand(width * 0.4, width * 1.05),
          y: rand(-height * 0.1, height * 0.35),
          born: now,
          life: rand(0.9, 1.3),
          distance: rand(0.3, 0.5) * width,
          length: rand(130, 220),
        };
        nextMeteor = now + rand(...settings.meteorEvery);
      }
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
      const now = performance.now() / 1000;
      seed(now);
      draw(now, 0);
    }

    setup();
    const resizeObserver = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      if (Math.abs(rect.width - width) > 1 || Math.abs(rect.height - height) > 1) setup();
    });
    resizeObserver.observe(canvas);
    // Solo anima mientras el cielo está a la vista.
    const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    visibility.observe(canvas);

    return () => {
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
    };
  }, [look]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
