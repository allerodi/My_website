import '../../App.css';
import './SocialPage.css';
import SunsetSky from '../../components/SunsetSky/SunsetSky';
import CollabCard from '../../components/Collab/CollabCard';
interface SocialLink {
  name: string;
  url: string;
  /** Clase de Font Awesome; si la red no tiene ícono ahí, se usa `badge`. */
  icon?: string;
  badge?: string;
  description?: string;
  /** Phones: a shorter description and the user name shown where a song's length would go. */
  short: string;
  handle: string;
  /** Phones: place in the track list (music first). */
  track: number;
  /** The platform's own color, behind its logo on phones; `ink` is the logo color on it. */
  color: string;
  ink?: string;
}

const socialLinks: SocialLink[] = [
  { name: 'GitHub', url: 'https://github.com/allerodi', icon: 'fab fa-github', description: 'Código y proyectos', short: 'Código', handle: 'allerodi', track: 7, color: '#2b3137' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/allerodi', icon: 'fab fa-linkedin', description: 'Perfil profesional', short: 'Profesional', handle: 'allerodi', track: 9, color: '#0a66c2' },
  { name: 'Twitter / X', url: 'https://twitter.com/allerodi', icon: 'fab fa-twitter', description: 'Tweets y actualizaciones', short: 'Novedades', handle: '@allerodi', track: 8, color: '#1d9bf0' },
  { name: 'Spotify', url: 'https://open.spotify.com/artist/2zU4sGIwSViMGRnwMSlD1j', icon: 'fab fa-spotify', description: 'Música y artistas', short: 'Mi música', handle: 'AlleRoDi', track: 1, color: '#1db954', ink: '#04210f' },
  { name: 'Discord', url: 'https://discord.gg/puXfPCyZw7', icon: 'fab fa-discord', description: 'Únete al servidor', short: 'Mi servidor', handle: 'Únete', track: 3, color: '#5865f2' },
  { name: 'itch.io', url: 'https://allerodi.itch.io/', icon: 'fas fa-gamepad', description: 'Juegos y demos', short: 'Juegos y demos', handle: 'allerodi', track: 4, color: '#fa5c5c' },
  { name: 'Newgrounds', url: 'https://superdrawer.newgrounds.com/', badge: 'NG', description: 'Arte, juegos y animación', short: 'Arte y animación', handle: 'superdrawer', track: 5, color: '#fda238', ink: '#2a1600' },
  { name: 'SoundCloud', url: 'https://soundcloud.com/allerodi', icon: 'fab fa-soundcloud', description: 'Música y adelantos', short: 'Adelantos', handle: 'allerodi', track: 2, color: '#ff5500' },
  { name: 'Patreon', url: 'https://www.patreon.com/Allerodi', icon: 'fab fa-patreon', description: 'Apoya mi trabajo', short: 'Apoya mi trabajo', handle: 'Allerodi', track: 6, color: '#ff424d' },
];

function PlatformIcon({ item, className }: { item: SocialLink; className: string }) {
  return item.icon
    ? <i className={`${item.icon} ${className}`} aria-hidden="true" />
    : <span className={`${className} social-card-badge`} aria-hidden="true">{item.badge}</span>;
}

/** Phones: the platforms as a track list over the starry sky, music first. */
function SocialTracklist() {
  const tracks = [...socialLinks].sort((a, b) => a.track - b.track);
  return (
    <div className="social-tracklist">
      <p className="social-tracklist__title" aria-hidden="true">Dónde encontrarme</p>
      <p className="social-tracklist__sub">{tracks.length} lugares donde subo música, juegos y arte</p>
      <ol className="social-tracks">
        {tracks.map(item => (
          <li key={item.name}>
            <a href={item.url} target="_blank" rel="noopener noreferrer">
              <span className="social-tracks__n" aria-hidden="true">{item.track}</span>
              <span className="social-tracks__tile" style={{ background: item.color, color: item.ink ?? '#fff' }}>
                <PlatformIcon item={item} className="social-tracks__icon" />
              </span>
              <span className="social-tracks__text">
                <b>
                  {item.name}
                  {item.name === 'Spotify' && <span className="social-eq" aria-hidden="true"><i /><i /><i /></span>}
                </b>
                <span>{item.short}</span>
              </span>
              <span className="social-tracks__handle">{item.handle}</span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

const SocialPage = () => {
  return (
    <div className="social-page">
      <SunsetSky />
      <div className="social-container section-container">
        <h1 className="social-title">AlleRoDi en redes</h1>
        <p className="social-subtitle">Encuéntrame en todas mis plataformas</p>

        <CollabCard headingId="social-colabora-heading" />

        <div className="social-grid">
          {socialLinks.map((item) => (
            <a
              key={item.name}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="social-card"
            >
              <PlatformIcon item={item} className="social-card-icon" />
              <span className="social-card-name">{item.name}</span>
              {item.description && (
                <span className="social-card-desc">{item.description}</span>
              )}
            </a>
          ))}
        </div>

        <SocialTracklist />
      </div>
    </div>
  );
};

export default SocialPage;
