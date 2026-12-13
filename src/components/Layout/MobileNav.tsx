import { NavLink } from 'react-router-dom';

const destinations = [
  { path: '/', label: 'Inicio', icon: 'fa-home' },
  { path: '/creations', label: 'Proyectos', icon: 'fa-folder-open' },
  { path: '/music', label: 'Música', icon: 'fa-headphones' },
  { path: '/social', label: 'Redes', icon: 'fa-users' },
];

export default function MobileNav() {
  return (
    <nav className="site-mobile-tabs" aria-label="Navegación móvil">
      <div className="site-mobile-tabs__items">
        {destinations.map(({ path, icon, label }) => (
          <NavLink key={path} to={path} end className="site-mobile-tabs__item" aria-label={label}>
            <i className={`fas ${icon}`} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
