import { useEffect, useRef, useState } from 'react';
import { FaDiscord, FaWhatsapp } from 'react-icons/fa';
import './CollabCard.css';

/**
 * "Acepto colaboraciones": who to write to and where.
 *
 * WhatsApp is shown only after the Cloudflare Turnstile check: the browser
 * gets a token from Turnstile, /api/whatsapp checks it and only then returns
 * the link. Without VITE_TURNSTILE_SITE_KEY the WhatsApp row is not shown.
 */

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() ?? '';
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const EMAIL = 'allerodi.music@gmail.com';
const DISCORD = 'https://discord.gg/puXfPCyZw7';
const AREAS = ['Música', 'Videojuegos', 'Arte e ilustración', 'Desarrollo web'];

interface Turnstile {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let scriptPromise: Promise<Turnstile> | undefined;

/** Loads Turnstile once, only when someone asks for the WhatsApp. */
function loadTurnstile() {
  scriptPromise ??= new Promise<Turnstile>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile')));
    script.onerror = () => {
      scriptPromise = undefined;
      reject(new Error('turnstile'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

type Step = 'idle' | 'checking' | 'loading' | 'done' | 'error';

function WhatsAppReveal() {
  const [step, setStep] = useState<Step>('idle');
  const [contact, setContact] = useState<{ url: string; display: string }>();
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  // The check stays on screen while the server confirms it.
  const open = step === 'checking' || step === 'loading';

  useEffect(() => {
    if (!open) return;
    let active = true;

    loadTurnstile()
      .then(turnstile => {
        if (!active || !box.current) return;
        widget.current = turnstile.render(box.current, {
          sitekey: SITE_KEY,
          theme: 'dark',
          language: 'es',
          action: 'whatsapp',
          callback: async (token: string) => {
            if (!active) return;
            setStep('loading');
            try {
              const response = await fetch('/api/whatsapp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token }),
              });
              if (!response.ok) throw new Error(String(response.status));
              const data = await response.json();
              if (active) {
                setContact(data);
                setStep('done');
              }
            } catch {
              if (active) setStep('error');
            }
          },
          'error-callback': () => {
            if (active) setStep('error');
          },
        });
      })
      .catch(() => active && setStep('error'));

    return () => {
      active = false;
      if (widget.current) window.turnstile?.remove(widget.current);
      widget.current = undefined;
    };
  }, [open]);

  if (step === 'done' && contact) {
    return (
      <a className="collab-row collab-row--whatsapp" href={contact.url} target="_blank" rel="noopener noreferrer">
        <span className="collab-row__icon"><FaWhatsapp aria-hidden="true" /></span>
        <span className="collab-row__text">
          <b>WhatsApp</b>
          <span>{contact.display}</span>
        </span>
        <span className="collab-row__go">Abrir chat</span>
      </a>
    );
  }

  return (
    <div className="collab-whatsapp">
      <button
        type="button"
        className="collab-row collab-row--whatsapp"
        onClick={() => setStep('checking')}
        disabled={open}
        aria-expanded={step !== 'idle'}
      >
        <span className="collab-row__icon"><FaWhatsapp aria-hidden="true" /></span>
        <span className="collab-row__text">
          <b>WhatsApp</b>
          <span>
            {step === 'loading' ? 'Verificando…' : step === 'error' ? 'No se pudo verificar' : 'Verifica que no eres un robot para verlo'}
          </span>
        </span>
        <span className="collab-row__go">{step === 'error' ? 'Reintentar' : step === 'idle' ? 'Mostrar' : ''}</span>
      </button>
      {open && <div className="collab-turnstile" ref={box} />}
    </div>
  );
}

export default function CollabCard({ headingId = 'colabora-heading' }: { headingId?: string }) {
  return (
    <div className="collab-card">
      <div className="collab-card__intro">
        <div className="collab-eyebrow">
          <i className="collab-dot" aria-hidden="true" />
          Acepto colaboraciones
        </div>
        <h2 id={headingId} className="collab-title">¿Hacemos algo juntos?</h2>
        <p className="collab-text">
          Si tienes una idea, un proyecto o quieres hacer una canción, un juego o arte conmigo,
          mándame DM por donde te quede mejor. Te contesto lo antes posible.
        </p>
        <ul className="collab-areas" aria-label="Con qué puedo colaborar">
          {AREAS.map(area => <li key={area}>{area}</li>)}
        </ul>
      </div>

      <div className="collab-card__contact">
        {SITE_KEY && <WhatsAppReveal />}
        <a className="collab-row" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Colaboración')}`}>
          <span className="collab-row__icon"><i className="fas fa-envelope" aria-hidden="true" /></span>
          <span className="collab-row__text">
            <b>Correo</b>
            <span>{EMAIL}</span>
          </span>
          <i className="fas fa-arrow-right collab-row__arrow" aria-hidden="true" />
        </a>
        <a className="collab-row" href={DISCORD} target="_blank" rel="noopener noreferrer">
          <span className="collab-row__icon collab-row__icon--discord"><FaDiscord aria-hidden="true" /></span>
          <span className="collab-row__text">
            <b>Discord</b>
            <span>Mándame DM en mi servidor</span>
          </span>
          <i className="fas fa-arrow-right collab-row__arrow" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
