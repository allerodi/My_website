import { Link } from 'react-router-dom';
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
}

const socialLinks: SocialLink[] = [
  {
    name: 'GitHub',
    url: 'https://github.com/allerodi',
    icon: 'fab fa-github',
    description: 'Código y proyectos'
  },
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/in/allerodi',
    icon: 'fab fa-linkedin',
    description: 'Perfil profesional'
  },
  {
    name: 'Twitter / X',
    url: 'https://twitter.com/allerodi',
    icon: 'fab fa-twitter',
    description: 'Tweets y actualizaciones'
  },
  {
    name: 'Spotify',
    url: 'https://open.spotify.com/artist/2zU4sGIwSViMGRnwMSlD1j',
    icon: 'fab fa-spotify',
    description: 'Música y artistas'
  },
  {
    name: 'Discord',
    url: 'https://discord.gg/puXfPCyZw7',
    icon: 'fab fa-discord',
    description: 'Únete al servidor'
  },
  {
    name: 'itch.io',
    url: 'https://allerodi.itch.io/',
    icon: 'fas fa-gamepad',
    description: 'Juegos y demos'
  },
  {
    name: 'Newgrounds',
    url: 'https://superdrawer.newgrounds.com/',
    badge: 'NG',
    description: 'Arte, juegos y animación'
  },
  {
    name: 'SoundCloud',
    url: 'https://soundcloud.com/allerodi',
    icon: 'fab fa-soundcloud',
    description: 'Música y adelantos'
  },
  {
    name: 'Patreon',
    url: 'https://www.patreon.com/Allerodi',
    icon: 'fab fa-patreon',
    description: 'Apoya mi trabajo'
  }
];

const SocialPage = () => {
  return (
    <div className="social-page">
      <SunsetSky />
      <div
        className="social-container section-container"
        style={{
          minHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center'
        }}
      >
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
              {item.icon
                ? <i className={`${item.icon} social-card-icon`} aria-hidden="true" />
                : <span className="social-card-icon social-card-badge" aria-hidden="true">{item.badge}</span>}
              <span className="social-card-name">{item.name}</span>
              {item.description && (
                <span className="social-card-desc">{item.description}</span>
              )}
            </a>
          ))}
        </div>

        <Link to="/" className="social-back">
          <i className="fas fa-arrow-left" /> Volver al inicio
        </Link>
      </div>
    </div>
  );
};

export default SocialPage;
