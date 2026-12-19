import { useEffect, useRef, useState } from 'react';
import PortfolioPage from './PortfolioPage';
import cyberCat from './assets/CyberCat.webp';
import './Creations.css';

/**
 * Proyectos, estilo "App Store": un mosaico con todos los proyectos y, al
 * elegir uno, una ficha con su imagen, datos y botones. En teléfono la ficha
 * sube desde abajo; en computadora se abre en medio de la pantalla.
 */

type Kind = 'games' | 'music' | 'software';

interface Action {
  label: string;
  href?: string;
  icon: string;
  primary?: boolean;
  /** Fly Out: plays the game inside the sheet instead of following a link. */
  play?: boolean;
}

interface Project {
  id: string;
  title: string;
  kind: Kind;
  category: string;
  status?: string;
  size: 'big' | 'square' | 'long';
  tile: { src?: string; alt: string; fit?: 'logo' };
  /** position: which part of the picture stays in view when the frame crops it. */
  shot: { src?: string; position?: string };
  description: string;
  facts: string[];
  actions: Action[];
}

const projects: Project[] = [
  {
    id: 'fly-out', title: 'Fly Out', kind: 'games', category: 'Videojuego', status: 'En desarrollo', size: 'big',
    tile: { src: '/assets/fly-out-title.webp', alt: 'Logo amarillo de Fly Out sobre un cielo azul de pixel art', fit: 'logo' },
    shot: { src: '/assets/fly-out-cover.webp' },
    description: 'Elige una isla y despega en esta aventura de vuelo en pixel art, con música original mía. Se juega directo en el navegador.',
    facts: ['Pixel art', 'Navegador', 'Música original'],
    actions: [
      { label: 'Jugar aquí', icon: 'fas fa-play', primary: true, play: true },
      { label: 'itch.io', href: 'https://allerodi.itch.io/fly-out', icon: 'fas fa-arrow-up-right-from-square' },
      { label: 'Pantalla completa', href: '/fly-out/index.html', icon: 'fas fa-expand' },
    ],
  },
  {
    id: 'cyber-cat', title: 'Cyber Cat', kind: 'music', category: 'Música electrónica', size: 'square',
    tile: { src: cyberCat, alt: '' },
    shot: { src: cyberCat },
    description: 'Dos versiones de una misma pista: nightcore y slowed & reverb. Explora también las seis canciones del EP Missing Tracks.',
    facts: ['Nightcore', 'Slowed & reverb', 'EP Missing Tracks'],
    actions: [
      { label: 'Escuchar en Spotify', href: 'https://open.spotify.com/artist/2zU4sGIwSViMGRnwMSlD1j', icon: 'fab fa-spotify', primary: true },
      { label: 'Discografía', href: 'https://music.apple.com/us/artist/allerodi/1556014355', icon: 'fab fa-apple' },
    ],
  },
  {
    id: 'soundtracks', title: 'Bandas sonoras', kind: 'music', category: 'Música para videojuegos', size: 'square',
    tile: { src: '/assets/soundtracks-star.webp', alt: '' },
    shot: { src: '/assets/soundtracks-star.webp', position: '50% 22%' },
    description: 'Escucha las tres piezas que compuse para Fly Out y el sencillo Hardstrike Arena.',
    facts: ['3 piezas de Fly Out', 'Hardstrike Arena'],
    actions: [
      { label: 'Fly Out OST', href: 'https://music.apple.com/us/album/flyout-original-game-soundtrack-single/1784439097', icon: 'fas fa-headphones', primary: true },
      { label: 'Hardstrike Arena', href: 'https://music.apple.com/us/album/hardstrike-arena-single/1787554979', icon: 'fas fa-music' },
      { label: 'Spotify', href: 'https://open.spotify.com/artist/2zU4sGIwSViMGRnwMSlD1j', icon: 'fab fa-spotify' },
    ],
  },
  {
    id: 'mechmake', title: 'MechMake', kind: 'software', category: 'Software', size: 'long',
    tile: { alt: '' },
    shot: {},
    description: 'Una aplicación multiplataforma en Flutter para crear y personalizar máquinas virtuales, con su versión web.',
    facts: ['Flutter', 'Multiplataforma', 'Web'],
    actions: [
      { label: 'App en Flutter', href: 'https://github.com/Al3Dev/mechmake_app', icon: 'fab fa-github', primary: true },
      { label: 'Proyecto web', href: 'https://github.com/Al3Dev/MechMake', icon: 'fab fa-github' },
    ],
  },
];

const filters: { id: Kind | 'all'; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'games', label: 'Videojuegos' },
  { id: 'music', label: 'Música' },
  { id: 'software', label: 'Software' },
];

/** MechMake has no picture: its circuit "M" logo on a blue glow. */
function MechArt() {
  return <span className="project-mech"><img src="/assets/mech.png" alt="" /></span>;
}

function ProjectSheet({ project, onClose }: { project: Project | undefined; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    setPlaying(false);
    if (project && !element.open) {
      element.showModal();
      document.documentElement.classList.add('project-sheet-open');
    }
    if (!project && element.open) element.close();
  }, [project]);

  useEffect(() => () => document.documentElement.classList.remove('project-sheet-open'), []);

  // Closing is handled here as well as in onClose, so it never waits on the dialog's close event.
  const closeSheet = () => {
    dialog.current?.close();
    document.documentElement.classList.remove('project-sheet-open');
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      className="project-sheet"
      aria-labelledby="project-sheet-title"
      onClose={() => {
        document.documentElement.classList.remove('project-sheet-open');
        onClose();
      }}
      onClick={event => {
        // A click on the dimmed area around the sheet closes it.
        if (event.target === event.currentTarget) closeSheet();
      }}
    >
      {project && (
        <div className={`project-sheet__inner${playing ? ' is-playing' : ''}`}>
          <span className="project-sheet__grab" aria-hidden="true" />
          <button type="button" className="project-sheet__close" aria-label="Cerrar" onClick={closeSheet}>
            <i className="fas fa-xmark" aria-hidden="true" />
          </button>

          <div className="project-sheet__shot">
            {playing ? (
              <iframe src="/fly-out/index.html" title="Jugar Fly Out" allow="fullscreen; autoplay" />
            ) : project.shot.src ? (
              <img src={project.shot.src} alt="" style={{ objectPosition: project.shot.position }} />
            ) : (
              <MechArt />
            )}
            {!playing && project.actions.some(action => action.play) && (
              <button type="button" className="project-sheet__play" aria-label="Jugar Fly Out aquí" onClick={() => setPlaying(true)}>
                <i className="fas fa-play" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="project-sheet__body">
            <p className="project-eyebrow">{project.category}{project.status && ` · ${project.status}`}</p>
            <h2 id="project-sheet-title">{project.title}</h2>
            <p className="project-sheet__text">{project.description}</p>
            <ul className="project-sheet__facts" aria-label="Datos">
              {project.facts.map(fact => <li key={fact}>{fact}</li>)}
            </ul>
            <div className="project-sheet__actions">
              {project.actions.map(action => action.play ? (
                <button key={action.label} type="button" className="project-pill project-pill--primary" onClick={() => setPlaying(value => !value)}>
                  <i className={playing ? 'fas fa-stop' : action.icon} aria-hidden="true" />
                  {playing ? 'Cerrar juego' : action.label}
                </button>
              ) : (
                <a
                  key={action.label}
                  className={`project-pill${action.primary ? ' project-pill--primary' : ''}`}
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className={action.icon} aria-hidden="true" />
                  {action.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

export default function Creations() {
  const [filter, setFilter] = useState<Kind | 'all'>('all');
  // A link like /creations#fly-out opens that project's sheet.
  const [openId, setOpenId] = useState<string | undefined>(() =>
    projects.find(project => `#${project.id}` === window.location.hash)?.id);
  const shown = projects.filter(project => filter === 'all' || project.kind === filter);
  const open = projects.find(project => project.id === openId);

  // Following a #project link while already on the page opens that project too.
  useEffect(() => {
    const onHash = () => {
      const id = projects.find(project => `#${project.id}` === window.location.hash)?.id;
      if (id) setOpenId(id);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const url = `${window.location.pathname}${window.location.search}${openId ? `#${openId}` : ''}`;
    window.history.replaceState(window.history.state, '', url);
  }, [openId]);

  return (
    <PortfolioPage>
      <header className="projects-head">
        <div>
          <p className="project-eyebrow">Proyectos</p>
          <h1>Lo que he creado</h1>
          <p className="projects-count">{projects.length} proyectos · elige uno para verlo</p>
        </div>
        <div className="projects-filters" role="group" aria-label="Filtrar proyectos">
          {filters.map(item => (
            <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <ul className="projects-grid" aria-label="Proyectos">
        {shown.map(project => (
          <li key={project.id} className={`project-tile project-tile--${project.size}`}>
            <button type="button" aria-haspopup="dialog" onClick={() => setOpenId(project.id)}>
              {project.tile.src ? (
                <img
                  className={project.tile.fit === 'logo' ? 'project-tile__logo' : undefined}
                  src={project.tile.src}
                  alt={project.tile.alt}
                />
              ) : (
                <MechArt />
              )}
              {project.size === 'big' ? (
                <>
                  <span className="project-tag"><i aria-hidden="true" />{project.category}</span>
                  <span className="visually-hidden">{project.title}</span>
                </>
              ) : (
                <span className="project-tile__label">
                  <small>{project.category}</small>
                  <b>{project.title}</b>
                </span>
              )}
              <span className="project-tile__go" aria-hidden="true"><i className="fas fa-arrow-right" /></span>
            </button>
          </li>
        ))}
      </ul>

      <ProjectSheet project={open} onClose={() => setOpenId(undefined)} />
    </PortfolioPage>
  );
}
