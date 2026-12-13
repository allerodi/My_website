import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MissingTracksCover from '../../assets/missing-tracks.jpg';
import { fetchRecent, ListenBrainzError, useCover, type Listen } from '../../config/listenbrainz';

const POLL_MS = 30000;

function NowPlayingWidget({ onReady }: { onReady?: (ready: boolean) => void }) {
  const navigate = useNavigate();
  const [state, setState] = useState<{ loaded: boolean; listen: Listen | null }>({ loaded: false, listen: null });
  const [failedArt, setFailedArt] = useState<string>();
  const albumArt = useRef<HTMLImageElement>(null);

  useEffect(() => {
    let stopped = false;
    let first = true;
    let timer: number | undefined;
    let controller: AbortController | undefined;

    const tick = async () => {
      if (first || !document.hidden) {
        first = false;
        controller = new AbortController();
        try {
          const [latest] = await fetchRecent(1, controller.signal);
          if (stopped) return;
          setState({ loaded: true, listen: latest ?? null });
        } catch (err) {
          if (stopped) return;
          setState(prev => ({ loaded: true, listen: prev.listen }));
          // El usuario no existe: no tiene caso seguir preguntando.
          if (err instanceof ListenBrainzError && err.status === 404) return;
        }
      }
      if (!stopped) timer = window.setTimeout(tick, POLL_MS);
    };

    void tick();
    return () => {
      stopped = true;
      controller?.abort();
      window.clearTimeout(timer);
    };
  }, []);

  const { listen, loaded } = state;
  const cover = useCover(listen ?? undefined, true);
  const candidateArt = !loaded ? undefined : listen ? cover.src : MissingTracksCover;
  const albumArtUrl = candidateArt && candidateArt !== failedArt ? candidateArt : '';
  const pending = !loaded || (listen !== null && cover.pending);

  const isNowPlaying = listen?.nowPlaying ?? false;
  const statusLabel = !loaded ? '' : isNowPlaying ? 'Escuchando ahora' : listen ? 'Última escucha' : 'Nuevo EP';
  const songName = !loaded ? '—' : listen?.track ?? 'Missing Tracks';
  const artistName = !loaded ? '—' : listen?.artist ?? 'allerodi';
  const albumName = !loaded ? '' : listen ? listen.album ?? '' : 'Missing Tracks';
  const titleLong = songName.length > 20;

  useEffect(() => {
    if (pending || !onReady) return;
    let active = true;
    const decoded = albumArt.current?.decode() ?? Promise.resolve();
    void decoded.catch(() => undefined).then(() => {
      if (active) onReady(true);
    });
    return () => { active = false; };
  }, [albumArtUrl, pending, onReady]);

  return (
    <div
      className="lastfm-widget"
      onClick={() => navigate('/music')}
      role="button"
      tabIndex={0}
      aria-label={loaded ? `${statusLabel}: ${songName} de ${artistName}. Ver mi música` : 'Ver mi música'}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate('/music');
        }
      }}
    >
      <div
        className="lastfm-bg"
        style={albumArtUrl ? { backgroundImage: `url(${albumArtUrl})` } : undefined}
        aria-hidden
      />
      <div className="lastfm-overlay" aria-hidden />
      <div className="lastfm-scanlines" aria-hidden />
      <div className="lastfm-content">
        <div className="lastfm-art-center">
          {albumArtUrl ? (
            <img
              ref={albumArt}
              src={albumArtUrl}
              alt=""
              className="lastfm-art-center-img"
              onError={() => setFailedArt(albumArtUrl)}
            />
          ) : (
            <div className="lastfm-art-center-placeholder">
              <i className="fas fa-music" aria-hidden />
            </div>
          )}
        </div>
        <div className={`lastfm-status ${isNowPlaying ? 'lastfm-status--live' : ''}`}>
          {statusLabel}
        </div>
        <div className="lastfm-track-wrap">
          <div className={`lastfm-title-marquee ${titleLong ? 'lastfm-title-marquee--scroll' : ''}`}>
            <span className="lastfm-title-text">{songName}</span>
            {titleLong && (
              <>
                <span className="lastfm-title-sep"> — </span>
                <span className="lastfm-title-text lastfm-title-dupe" aria-hidden>
                  {songName}
                </span>
              </>
            )}
          </div>
        </div>
        <div className="lastfm-artist">
          <span>{artistName}</span>
          {albumName && <span className="lastfm-album">{albumName}</span>}
          <span className="lastfm-eq" aria-hidden><i /><i /><i /></span>
        </div>
      </div>
      {pending && <div className="lastfm-loading">...</div>}
    </div>
  );
}

export default NowPlayingWidget;
