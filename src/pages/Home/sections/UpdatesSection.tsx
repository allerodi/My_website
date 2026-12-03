import React from 'react';
import MissingTracksCover from '../../../assets/missing-tracks.jpg';

const SPOTIFY_URL = 'https://open.spotify.com/album/4an8iSUuVqzQM0mb698zRm';

const UpdatesSection = () => (
  <section
    className="inspiration-section"
    style={{
      background: `linear-gradient(to right, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.6) 100%), url(${MissingTracksCover})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center'
    }}
  >
    <div className="inspiration-container">
      <div className="update-content">
        <div className="update-image">
          <a href={SPOTIFY_URL} target="_blank" rel="noopener noreferrer">
            <img src={MissingTracksCover} alt="Portada de Missing Tracks, el EP de allerodi" />
          </a>
        </div>
        <div className="update-text">
          <h2 className="update-title">Actualización</h2>
          <p className="update-description">
            Ya salió <strong>Missing Tracks</strong>, mi nuevo EP con seis canciones, entre ellas{' '}
            <em>I Just Want to Dance</em>, <em>Scared of this life</em> y <em>No Word</em>. Ya
            puedes escucharlo completo en Spotify.
          </p>
          <div className="update-details">
            <div className="update-detail">
              <i className="fas fa-music"></i>
              <span>EP · 6 canciones</span>
            </div>
            <div className="update-detail">
              <i className="fas fa-calendar"></i>
              <span>Disponible ahora</span>
            </div>
          </div>
          <a className="update-link" href={SPOTIFY_URL} target="_blank" rel="noopener noreferrer">
            <i className="fab fa-spotify"></i> Escuchar en Spotify
          </a>
        </div>
      </div>
    </div>
  </section>
);

export default UpdatesSection;
