import { Link } from 'react-router-dom';
import './Footer.css';

const pages = [
  { to: '/', label: 'Inicio' },
  { to: '/creations', label: 'Proyectos' },
  { to: '/music', label: 'Música' },
  { to: '/social', label: 'Redes' },
];

const platforms = [
  { name: 'Spotify', url: 'https://open.spotify.com/artist/2zU4sGIwSViMGRnwMSlD1j', icon: 'fab fa-spotify' },
  { name: 'SoundCloud', url: 'https://soundcloud.com/allerodi', icon: 'fab fa-soundcloud' },
  { name: 'Discord', url: 'https://discord.gg/puXfPCyZw7', icon: 'fab fa-discord' },
  { name: 'itch.io', url: 'https://allerodi.itch.io/', icon: 'fas fa-gamepad' },
  { name: 'GitHub', url: 'https://github.com/allerodi', icon: 'fab fa-github' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/allerodi', icon: 'fab fa-linkedin' },
  { name: 'Patreon', url: 'https://www.patreon.com/Allerodi', icon: 'fab fa-patreon' },
];

const Footer = () => (
  <footer className="site-footer">
    <div className="site-footer__inner">
      <div className="site-footer__top">
        <div className="site-footer__brand">
          <Link to="/" className="site-footer__name">AlleRoDi</Link>
          <p>Música, videojuegos, arte y desarrollo web.</p>
          <a className="site-footer__mail" href="mailto:allerodi.music@gmail.com">
            <i className="fas fa-envelope" aria-hidden="true" /> allerodi.music@gmail.com
          </a>
        </div>

        <nav className="site-footer__links" aria-label="Páginas">
          <h2>Explorar</h2>
          {pages.map(page => <Link key={page.to} to={page.to}>{page.label}</Link>)}
          <a href="/galeria/">Galería 3D</a>
        </nav>

        <div className="site-footer__links">
          <h2>Colabora</h2>
          <Link to="/social">Acepto colaboraciones</Link>
          <a href="https://discord.gg/puXfPCyZw7" target="_blank" rel="noopener noreferrer">Únete a Discord</a>
          <a href="https://allerodi.itch.io/fly-out" target="_blank" rel="noopener noreferrer">Juega Fly Out</a>
        </div>
      </div>

      <ul className="site-footer__platforms" aria-label="Mis plataformas">
        {platforms.map(platform => (
          <li key={platform.name}>
            <a href={platform.url} target="_blank" rel="noopener noreferrer" aria-label={platform.name} title={platform.name}>
              <i className={platform.icon} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>

      <div className="site-footer__bottom">
        <span>© {new Date().getFullYear()} AlleRoDi. Todos los derechos reservados.</span>
        <Link to="/admin" className="site-footer__admin">Admin</Link>
      </div>
    </div>
  </footer>
);

export default Footer;
