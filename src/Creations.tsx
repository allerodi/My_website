import { useEffect, useRef, useState } from 'react';
import PortfolioPage from './PortfolioPage';
import DancingAvatar, { prefersStill } from './components/DancingAvatar';
import { releases, songs, versionsOf, type Release } from './releases';
import './Creations.css';

/**
 * Proyectos, estilo "App Store": un mosaico con todos los proyectos y, al
 * elegir uno, una ficha con su imagen, datos y botones. En teléfono la ficha
 * sube desde abajo; en computadora se abre en medio de la pantalla.
 */

type Kind = 'games' | 'music' | '3d' | 'software';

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
  size: 'wide' | 'big' | 'square' | 'long';
  /** phoneSrc: another picture for phones, where the tile is less wide. */
  tile: { src?: string; phoneSrc?: string; alt: string };
  /** position: which part of the picture stays in view when the frame crops it. */
  shot: { src?: string; position?: string };
  /** My 3D character, dancing live instead of a picture. */
  avatar?: boolean;
  /** An album cover: shown whole and square in the sheet. */
  cover?: boolean;
  /** A game cover with its name on it: the sheet shows it without cutting the sides. */
  poster?: boolean;
  /** Pixel drawing next to the title, which then uses the pixel font. */
  titleIcon?: string;
  /** The same song released more than once: ids of each release, to switch between them. */
  versions?: { id: string; label: string }[];
  description?: string;
  facts: string[];
  actions: Action[];
}

const projects: Project[] = [
  {
    id: 'brains-and-bananas', title: 'Brains and Bananas', kind: 'games', category: 'Videojuego', status: 'Versión 1.0', size: 'wide', poster: true,
    tile: {
      src: '/assets/brains-and-bananas-banner.webp',
      phoneSrc: '/assets/brains-and-bananas-cover.webp',
      alt: 'Un chango con lentes oscuros y una horda de zombis de bloques frente a un arcoíris',
    },
    shot: { src: '/assets/brains-and-bananas-cover.webp' },
    titleIcon: '/assets/banana.svg',
    description: 'Los zombis quieren cerebros. Tú tienes plátanos. Ponte los lentes, toma tu Banana Blaster y enfréntate a hordas de zombis con 80 armas, plantas, mascotas, superpoderes y un carro con picos.',
    facts: ['3D low-poly', 'Navegador', 'Gratis'],
    actions: [
      { label: 'Jugar en itch.io', href: 'https://allerodi.itch.io/brains-and-bananas', icon: 'fas fa-play', primary: true },
    ],
  },
  {
    id: 'fly-out', title: 'Fly Out', kind: 'games', category: 'Videojuego', status: 'En desarrollo', size: 'big',
    tile: { src: '/assets/fly-out-tile.webp', alt: 'Logo amarillo de Fly Out entre nubes, sobre el mar, en pixel art' },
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
    id: 'personaje-3d', title: 'Mi personaje', kind: '3d', category: 'Personaje 3D', size: 'square', avatar: true,
    tile: { alt: '' },
    shot: {},
    description: 'Este soy yo en 3D, bailando en vivo dentro de la página. Tócalo y cambia de baile.',
    facts: ['3D', 'Animado', 'En vivo'],
    actions: [],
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

/** A release opens in the same sheet as a project. */
const releaseProject = (release: Release): Project => ({
  id: release.id, title: release.title, kind: 'music', category: release.type, status: String(release.year), size: 'square', cover: true,
  tile: { src: release.cover, alt: '' },
  shot: { src: release.coverLarge },
  description: release.note,
  versions: versionsOf(release).map(item => ({ id: item.id, label: `${item.version?.label} · ${item.year}` })),
  facts: [],
  actions: [
    ...(release.spotify ? [{ label: 'Spotify', href: release.spotify, icon: 'fab fa-spotify', primary: true }] : []),
    { label: 'Apple Music', href: release.apple, icon: 'fab fa-apple', primary: !release.spotify },
  ],
});

const everything: Project[] = [...projects, ...releases.map(releaseProject)];
const fromHash = () => everything.find(project => `#${project.id}` === window.location.hash)?.id;

const filters: { id: Kind | 'all'; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'games', label: 'Videojuegos' },
  { id: 'music', label: 'Música' },
  { id: '3d', label: '3D' },
  { id: 'software', label: 'Software' },
];

/** MechMake has no picture: its circuit "M" logo on a blue glow. */
function MechArt() {
  return <span className="project-mech"><img src="/assets/mech.png" alt="" /></span>;
}

function ProjectSheet({ project, onClose, onOpen }: { project: Project | undefined; onClose: () => void; onOpen: (id: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);
  const [dance, setDance] = useState(0);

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
        <div className={`project-sheet__inner${playing ? ' is-playing' : ''}${project.cover || project.avatar ? ' is-square' : ''}${project.poster ? ' is-poster' : ''}`}>
          <span className="project-sheet__grab" aria-hidden="true" />
          <button type="button" className="project-sheet__close" aria-label="Cerrar" onClick={closeSheet}>
            <i className="fas fa-xmark" aria-hidden="true" />
          </button>

          <div className="project-sheet__shot">
            {playing ? (
              <iframe src="/fly-out/index.html" title="Jugar Fly Out" allow="fullscreen; autoplay" />
            ) : project.avatar ? (
              <span className="project-avatar"><DancingAvatar dance={dance} /></span>
            ) : project.shot.src ? (
              <img key={project.id} src={project.shot.src} alt="" style={{ objectPosition: project.shot.position }} />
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
            <h2 id="project-sheet-title" className={project.titleIcon && 'is-pixel'}>
              {project.titleIcon ? (
                <>
                  {project.title.slice(0, project.title.lastIndexOf(' ') + 1)}
                  <span>{project.title.slice(project.title.lastIndexOf(' ') + 1)}<img src={project.titleIcon} alt="" /></span>
                </>
              ) : project.title}
            </h2>
            {project.versions && project.versions.length > 1 && (
              <div className="project-sheet__versions" role="group" aria-label="Versión">
                {project.versions.map(item => (
                  <button key={item.id} type="button" aria-pressed={item.id === project.id} onClick={() => onOpen(item.id)}>
                    {item.label}
                  </button>
                ))}
              </div>
            )}
            {project.description && <p className="project-sheet__text">{project.description}</p>}
            {project.facts.length > 0 && (
              <ul className="project-sheet__facts" aria-label="Datos">
                {project.facts.map(fact => <li key={fact}>{fact}</li>)}
              </ul>
            )}
            <div className="project-sheet__actions">
              {project.avatar && !prefersStill() && (
                <button type="button" className="project-pill project-pill--primary" onClick={() => setDance(value => value + 1)}>
                  <i className="fas fa-music" aria-hidden="true" />
                  Cambiar baile
                </button>
              )}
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
  const [openId, setOpenId] = useState<string | undefined>(fromHash);
  // The soundtracks are also in the discography, so "Música" shows only the covers.
  const shown = projects.filter(project => filter === 'all' || (filter !== 'music' && project.kind === filter));
  const open = everything.find(project => project.id === openId);

  // Following a #project link while already on the page opens that project too.
  useEffect(() => {
    const onHash = () => {
      const id = fromHash();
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
        <div className="projects-head__title">
          <h1>Lo que he creado</h1>
          <p className="projects-count">{projects.length} proyectos y {songs.length} discos</p>
        </div>
        <div className="projects-filters" role="group" aria-label="Filtrar proyectos">
          {filters.map(item => (
            <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {shown.length > 0 && <ul className="projects-grid" aria-label="Proyectos">
        {shown.map(project => (
          <li key={project.id} className={`project-tile project-tile--${project.size}`}>
            <button type="button" aria-haspopup="dialog" onClick={() => setOpenId(project.id)}>
              {project.avatar ? (
                <span className="project-avatar"><DancingAvatar tappable={false} paused={open !== undefined} /></span>
              ) : project.tile.src ? (
                <picture>
                  {project.tile.phoneSrc && <source media="(max-width: 720px)" srcSet={project.tile.phoneSrc} />}
                  <img
                    src={project.tile.src}
                    alt={project.tile.alt}
                  />
                </picture>
              ) : (
                <MechArt />
              )}
              {project.size === 'big' || project.size === 'wide' ? (
                // The picture already carries the game's name.
                <span className="visually-hidden">{project.title}, {project.category}</span>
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
      </ul>}

      {(filter === 'all' || filter === 'music') && (
        <section className="discography" aria-labelledby="discography-title">
          <h2 id="discography-title">Discografía</h2>
          <ul>
            {songs.map(({ release, versions }, index) => (
              <li key={release.id}>
                <button type="button" aria-haspopup="dialog" onClick={() => setOpenId(release.id)}>
                  <img src={index ? release.cover : release.coverLarge} alt="" width={300} height={300} loading="lazy" decoding="async" />
                  <span className="project-tile__label">
                    <small>{!index ? `Lo más nuevo · ${release.type}` : versions.length ? `${versions.length} versiones` : release.year}</small>
                    <b>{release.shortTitle ?? release.title}</b>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ProjectSheet project={open} onClose={() => setOpenId(undefined)} onOpen={setOpenId} />
    </PortfolioPage>
  );
}
