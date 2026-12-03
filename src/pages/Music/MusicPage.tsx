import { useEffect, useState } from 'react';
import { FiArrowUpRight, FiClock, FiDisc, FiHeadphones, FiMusic, FiRefreshCw } from 'react-icons/fi';
import MissingTracksCover from '../../assets/missing-tracks.jpg';
import StarrySky from '../../components/StarrySky/StarrySky';
import {
  fetchRecent,
  fetchTop,
  LISTENBRAINZ_USER,
  PROFILE_URL,
  topFromListens,
  useCover,
  withSpotify,
  type CoverSource,
  type Listen,
  type MusicPeriod,
  type Ranked,
} from '../../config/listenbrainz';
import './MusicPage.css';

type Status = 'loading' | 'error' | 'ready';
type Feed<T> = { status: Status; items: T[] };
type Tops = { tracks: Ranked[] | null; albums: Ranked[] | null };

const MISSING_TRACKS_URL = 'https://open.spotify.com/album/4an8iSUuVqzQM0mb698zRm';
const RECENT_COUNT = 100;
const HISTORY_MAX = 30;
const TOP_COUNT = 8;

const dateFormat = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short' });
const numberFormat = new Intl.NumberFormat('es-MX');
const periods: { value: MusicPeriod; label: string }[] = [
  { value: 'this_week', label: 'Esta semana' },
  { value: 'this_month', label: 'Este mes' },
  { value: 'this_year', label: 'Este año' },
];

function useRecent(refresh: number): Feed<Listen> {
  const [result, setResult] = useState<{ refresh: number; feed: Feed<Listen> }>();

  useEffect(() => {
    const controller = new AbortController();
    fetchRecent(RECENT_COUNT, controller.signal).then(
      items => { if (!controller.signal.aborted) setResult({ refresh, feed: { status: 'ready', items } }); },
      () => { if (!controller.signal.aborted) setResult({ refresh, feed: { status: 'error', items: [] } }); },
    );
    return () => controller.abort();
  }, [refresh]);

  return result?.refresh === refresh ? result.feed : { status: 'loading', items: [] };
}

function useTops(period: MusicPeriod, refresh: number): { status: Status; tops: Tops } {
  const key = `${period}:${refresh}`;
  const [result, setResult] = useState<{ key: string; status: Status; tops: Tops }>();

  useEffect(() => {
    const controller = new AbortController();
    const requestKey = `${period}:${refresh}`;
    Promise.all([
      fetchTop('recordings', period, TOP_COUNT, controller.signal),
      fetchTop('releases', period, TOP_COUNT, controller.signal),
    ]).then(
      ([tracks, albums]) => { if (!controller.signal.aborted) setResult({ key: requestKey, status: 'ready', tops: { tracks, albums } }); },
      () => { if (!controller.signal.aborted) setResult({ key: requestKey, status: 'error', tops: { tracks: null, albums: null } }); },
    );
    return () => controller.abort();
  }, [period, refresh]);

  return result?.key === key ? result : { status: 'loading', tops: { tracks: null, albums: null } };
}

/** Usa las estadísticas de ListenBrainz y, si aún no existen, las calcula con las escuchas recientes. */
function rankedFeed(stats: Ranked[] | null, statsStatus: Status, recent: Feed<Listen>, period: MusicPeriod,
  kind: 'recordings' | 'releases'): Feed<Ranked> {
  if (statsStatus === 'loading') return { status: 'loading', items: [] };
  if (stats) return { status: 'ready', items: recent.status === 'ready' ? withSpotify(stats, recent.items, kind) : stats };
  if (recent.status !== 'ready') return { status: recent.status, items: [] };
  return { status: 'ready', items: topFromListens(recent.items, period, kind, TOP_COUNT) };
}

function Cover({ item, src: fixedSrc, eager = false }: { item?: CoverSource; src?: string; eager?: boolean }) {
  const cover = useCover(item);
  const src = fixedSrc ?? cover.src;
  return (
    <span className="listening-cover" aria-hidden="true">
      <FiDisc />
      {src && <img key={src} src={src} alt="" loading={eager ? 'eager' : 'lazy'} onError={event => { event.currentTarget.hidden = true; }} />}
    </span>
  );
}

function TrackDate({ listen }: { listen: Listen }) {
  if (listen.nowPlaying) return <span className="listening-live">En escucha</span>;
  const date = new Date((listen.listenedAt ?? NaN) * 1000);
  if (!Number.isFinite(date.getTime())) return null;
  return <time dateTime={date.toISOString()} title={timeFormat.format(date)}>{dateFormat.format(date)}</time>;
}

function FeedMessage({ status, empty }: { status: Status; empty: string }) {
  return (
    <p className="listening-message" role="status">
      {status === 'loading' ? 'Cargando mis escuchas…' : status === 'error' ? 'No se pudieron cargar las escuchas.' : empty}
    </p>
  );
}

function Plays({ count }: { count: number }) {
  if (!count) return null;
  return <small>{numberFormat.format(count)} {count === 1 ? 'escucha' : 'escuchas'}</small>;
}

function Feature({ latest }: { latest?: Listen }) {
  const cover = useCover(latest, true);
  const background = latest ? cover.src : MissingTracksCover;

  return (
    <div className="listening-feature">
      {background && <img key={background} className="listening-feature-background" src={background} alt="" onError={event => { event.currentTarget.hidden = true; }} />}
      {latest ? (
        <a className="listening-feature-track" href={latest.url} target="_blank" rel="noreferrer">
          <Cover item={latest} eager />
          <span className={latest.nowPlaying ? 'listening-live' : 'listening-feature-label'}>
            {latest.nowPlaying ? 'Escuchando ahora' : 'Última escucha'}
          </span>
          <span className="listening-item-text">
            <strong>{latest.track}</strong>
            <small>{latest.artist}</small>
            {latest.album && <small>{latest.album}</small>}
            {!latest.nowPlaying && <TrackDate listen={latest} />}
          </span>
          <FiArrowUpRight className="listening-feature-arrow" aria-hidden="true" />
        </a>
      ) : (
        <a className="listening-feature-track" href={MISSING_TRACKS_URL} target="_blank" rel="noreferrer">
          <Cover src={MissingTracksCover} eager />
          <span className="listening-feature-label">Nuevo EP</span>
          <span className="listening-item-text">
            <strong>Missing Tracks</strong>
            <small>allerodi</small>
            <small>Escúchalo en Spotify</small>
          </span>
          <FiArrowUpRight className="listening-feature-arrow" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

export default function MusicPage() {
  const [period, setPeriod] = useState<MusicPeriod>('this_month');
  const [refresh, setRefresh] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const recent = useRecent(refresh);
  const stats = useTops(period, refresh);
  const tracks = rankedFeed(stats.tops.tracks, stats.status, recent, period, 'recordings');
  const albums = rankedFeed(stats.tops.albums, stats.status, recent, period, 'releases');
  const history = recent.items.slice(0, HISTORY_MAX);

  return (
    <main className="listening-page">
      <StarrySky look="halftone" className="page-sky" />
      <div className="listening-shell">
        <header className="listening-hero">
          <div className="listening-intro">
            <span className="listening-source"><FiHeadphones aria-hidden="true" /> {LISTENBRAINZ_USER} en ListenBrainz</span>
            <h1>En rotación</h1>
            <p>Mi historial de escucha y la música a la que siempre vuelvo.</p>
            <a className="listening-external" href={PROFILE_URL} target="_blank" rel="noreferrer">
              Ver en ListenBrainz <FiArrowUpRight aria-hidden="true" />
            </a>
          </div>
          {recent.status === 'loading'
            ? <div className="listening-feature"><FeedMessage status="loading" empty="" /></div>
            : <Feature latest={recent.items[0]} />}
        </header>

        <div className="listening-columns">
          <section className="listening-history" aria-labelledby="listening-history">
            <div className="listening-section-head">
              <h2 id="listening-history"><FiClock aria-hidden="true" /> Historial reciente</h2>
              <button className="listening-refresh" type="button" onClick={() => setRefresh(value => value + 1)}
                disabled={recent.status === 'loading' || stats.status === 'loading'}>
                <FiRefreshCw aria-hidden="true" /> Actualizar
              </button>
            </div>
            {history.length ? (
              <ol className="listening-rows">
                {history.slice(0, showAll ? undefined : 8).map((listen, index) => (
                  <li key={`${listen.listenedAt ?? 'live'}-${listen.track}-${index}`}>
                    <a className="listening-row" href={listen.url} target="_blank" rel="noreferrer">
                      <Cover item={listen} />
                      <span className="listening-item-text"><strong>{listen.track}</strong><small>{listen.artist}</small></span>
                      <TrackDate listen={listen} />
                      <FiArrowUpRight className="listening-row-arrow" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ol>
            ) : <FeedMessage status={recent.status} empty="Todavía no hay escuchas registradas." />}
            {history.length > 8 && (
              <button className="listening-more" type="button" aria-expanded={showAll} onClick={() => setShowAll(value => !value)}>
                {showAll ? 'Mostrar menos' : `Ver las ${history.length} escuchas`}
              </button>
            )}
          </section>

          <section className="listening-rankings" aria-labelledby="listening-rankings">
            <div className="listening-section-head">
              <h2 id="listening-rankings"><FiMusic aria-hidden="true" /> Lo más escuchado</h2>
            </div>
            <div className="listening-periods" role="group" aria-label="Período de canciones y álbumes">
              {periods.map(({ value, label }) => (
                <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>
              ))}
            </div>
            <h3>Canciones</h3>
            {tracks.items.length ? (
              <ol className="listening-ranked">
                {tracks.items.map((track, index) => (
                  <li key={`${track.artist}-${track.name}-${index}`}>
                    <a href={track.url} target="_blank" rel="noreferrer">
                      <span className="listening-rank" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                      <span className="listening-item-text"><strong>{track.name}</strong><small>{track.artist}</small></span>
                      <Plays count={track.count} />
                    </a>
                  </li>
                ))}
              </ol>
            ) : <FeedMessage status={tracks.status} empty="No hay canciones en este período." />}
            <h3>Álbumes</h3>
            {albums.items.length ? (
              <ol className="listening-albums">
                {albums.items.map((album, index) => (
                  <li key={`${album.artist}-${album.name}-${index}`}>
                    <a href={album.url} target="_blank" rel="noreferrer">
                      <Cover item={album} />
                      <span className="listening-item-text"><strong>{album.name}</strong><small>{album.artist}</small><Plays count={album.count} /></span>
                    </a>
                  </li>
                ))}
              </ol>
            ) : <FeedMessage status={albums.status} empty="No hay álbumes en este período." />}
          </section>
        </div>
      </div>
    </main>
  );
}
