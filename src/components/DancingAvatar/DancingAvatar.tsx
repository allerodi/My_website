import { useEffect, useRef, useState } from 'react';
import modelUrl from '../../assets/allerodi-baile.glb?url';
import poster from '../../assets/allerodi-baile.webp';
import type { Stage } from './stage';
import './DancingAvatar.css';

/** Runs the task once the page has loaded and the browser has nothing better to do. */
function whenIdle(task: () => void) {
  let idle = 0;
  let timer = 0;
  const wait = () => {
    if ('requestIdleCallback' in window) idle = window.requestIdleCallback(task, { timeout: 2000 });
    else timer = globalThis.setTimeout(task, 300) as unknown as number;
  };
  if (document.readyState === 'complete') wait();
  else window.addEventListener('load', wait, { once: true });
  return () => {
    window.removeEventListener('load', wait);
    if (idle) window.cancelIdleCallback(idle);
    clearTimeout(timer);
  };
}

/** People who ask for less motion or less data keep the still picture. */
function prefersStill() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || connection?.saveData === true;
}

/**
 * My 3D character dancing. A light picture shows at once and the 3D version
 * takes its place when it is ready. Tapping it changes the dance.
 */
export default function DancingAvatar() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersStill()) return;
    const controller = new AbortController();
    const { signal } = controller;

    const start = async () => {
      try {
        const [{ createStage }, model] = await Promise.all([
          import('./stage'),
          fetch(modelUrl, { signal }).then(response => {
            if (!response.ok) throw new Error(`Model: ${response.status}`);
            return response.arrayBuffer();
          }),
        ]);
        signal.throwIfAborted();
        const stage = await createStage(canvas, model, signal);
        if (signal.aborted) {
          stage.dispose();
          return;
        }
        stageRef.current = stage;
        setReady(true);
      } catch {
        // Without WebGL or without the file, the still picture stays.
      }
    };
    const cancel = whenIdle(() => void start());

    return () => {
      cancel();
      controller.abort();
      stageRef.current?.dispose();
      stageRef.current = null;
    };
  }, []);

  return (
    <div className={`dancing-avatar${ready ? ' is-ready' : ''}`}>
      <img className="dancing-avatar__poster" src={poster} alt="" width={480} height={560} decoding="async" />
      <canvas ref={canvasRef} aria-hidden="true" />
      {ready && (
        <button
          type="button"
          className="dancing-avatar__tap"
          aria-label="Cambiar el baile de mi personaje"
          title="Tócame para cambiar de baile"
          onClick={() => void stageRef.current?.nextDance()}
        />
      )}
    </div>
  );
}
