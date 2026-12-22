import { useEffect, useMemo, useState } from 'react';
import { FiArrowUpRight } from 'react-icons/fi';
import StarrySky from '../../components/StarrySky/StarrySky';
import {
  fetchRecent,
  fetchTop,
  forgetCover,
  mergeRepeated,
  PROFILE_URL,
  sameArtist,
  savedRecent,
  savedTop,
  topFromListens,
  useCover,
  withSpotify,
  type CoverSource,
  type Listen,
  type MusicPeriod,
  type Ranked,
} from '../../config/listenbrainz';
import { songs } from '../../releases';
import './MusicPage.css';

type Status = 'loading' | 'error' | 'ready';
type Feed<T> = { status: Status; items: T[] };
type Tops = { tracks: Ranked[] | null; albums: Ranked[] | null };

const RECENT_COUNT = 100;
/** Asked for: some repeat under another spelling and are joined afterwards. */
const TOP_ASKED = 20;
/** Nine albums with the first one 2×2 fill the mosaic exactly. */
const ALBUMS_SHOWN = 9;
const ALBUMS_FLAT = 6;
/** The two lists sit side by side, so both have the same number of rows. */
const ROWS_SHOWN = 8;

const dateFormat = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short' });
const numberFormat = new Intl.NumberFormat('es-MX');
const periods: { value: MusicPeriod; label: string }[] = [
  { value: 'this_week', label: 'Esta semana' },
  { value: 'this_month', label: 'Este mes' },
  { value: 'this_year', label: 'Este año' },
];

function useRecent(refresh: number): Feed<Listen> {
  const saved = useMemo(() => savedRecent(RECENT_COUNT), []);
  const [result, setResult] = useState<{ refresh: number; feed: Feed<Listen> }>();

  useEffect(() => {
    const controller = new AbortController();
    fetchRecent(RECENT_COUNT, controller.signal).then(
      items => { if (!controller.signal.aborted) setResult({ refresh, feed: { status: 'ready', items } }); },
      () => { if (!controller.signal.aborted) setResult({ refresh, feed: { status: 'error', items: [] } }); },
    );
    return () => controller.abort();
  }, [refresh]);

  if (result?.refresh === refresh) return result.feed;
  // Last visit's listens stay up until the new ones arrive.
  return saved?.length ? { status: 'ready', items: saved } : { status: 'loading', items: [] };
}

function useTops(period: MusicPeriod, refresh: number): { status: Status; tops: Tops } {
  const key = `${period}:${refresh}`;
  const saved = useMemo<Tops>(() => ({
    tracks: savedTop('recordings', period, TOP_ASKED),
    albums: savedTop('releases', period, TOP_ASKED),
  }), [period]);
  const [result, setResult] = useState<{ key: string; status: Status; tops: Tops }>();

  useEffect(() => {
    const controller = new AbortController();
    const requestKey = `${period}:${refresh}`;
    Promise.all([
      fetchTop('recordings', period, TOP_ASKED, controller.signal),
      fetchTop('releases', period, TOP_ASKED, controller.signal),
    ]).then(
      ([tracks, albums]) => { if (!controller.signal.aborted) setResult({ key: requestKey, status: 'ready', tops: { tracks, albums } }); },
      () => { if (!controller.signal.aborted) setResult({ key: requestKey, status: 'error', tops: { tracks: null, albums: null } }); },
    );
    return () => controller.abort();
  }, [period, refresh]);

  if (result?.key === key) return result;
  return { status: saved.tracks && saved.albums ? 'ready' : 'loading', tops: saved };
}

/** Usa las estadísticas de ListenBrainz y, si aún no existen, las calcula con las escuchas recientes. */
function rankedFeed(stats: Ranked[] | null, statsStatus: Status, recent: Feed<Listen>, period: MusicPeriod,
  kind: 'recordings' | 'releases', count: number): Feed<Ranked> {
  if (statsStatus === 'loading') return { status: 'loading', items: [] };
  if (stats) {
    const items = recent.status === 'ready' ? withSpotify(stats, recent.items, kind) : stats;
    return { status: 'ready', items: mergeRepeated(items, count) };
  }
  if (recent.status !== 'ready') return { status: recent.status, items: [] };
  return { status: 'ready', items: mergeRepeated(topFromListens(recent.items, period, kind, TOP_ASKED), count) };
}

type Played = { listen: Listen; times: number };

/** The same song played several times in a row takes one row. */
function groupRepeats(listens: Listen[]): Played[] {
  const groups: Played[] = [];
  for (const listen of listens) {
    const last = groups[groups.length - 1];
    if (last && last.listen.track.toLowerCase() === listen.track.toLowerCase() && sameArtist(last.listen.artist, listen.artist)) last.times += 1;
    else groups.push({ listen, times: 1 });
  }
  return groups;
}

const plays = (count: number) => `${numberFormat.format(count)} ${count === 1 ? 'escucha' : 'escuchas'}`;

/** The cover, or `undefined` once we know there is none. */
function useArt(item: CoverSource, large = false) {
  const { src, pending } = useCover(item, large);
  const [failed, setFailed] = useState<string>();
  const usable = src && src !== failed ? src : undefined;
  return { src: usable, missing: !pending && !usable, onError: () => { setFailed(src); forgetCover(item); } };
}

function Thumb({ item, name }: { item: CoverSource; name: string }) {
  const art = useArt(item);
  return (
    <span className="rotation-thumb" aria-hidden="true">
      {art.src ? <img src={art.src} alt="" loading="lazy" onError={art.onError} /> : art.missing && name.slice(0, 1)}
    </span>
  );
}

function When({ listen }: { listen: Listen }) {
  if (listen.nowPlaying) return <span className="rotation-live">Ahora</span>;
  const date = new Date((listen.listenedAt ?? NaN) * 1000);
  if (!Number.isFinite(date.getTime())) return null;
  return <time dateTime={date.toISOString()} title={timeFormat.format(date)}>{dateFormat.format(date)}</time>;
}

function Latest({ listen }: { listen: Listen }) {
  return (
    <a className="rotation-latest" href={listen.url} target="_blank" rel="noreferrer">
      <Thumb item={listen} name={listen.track} />
      <span className="rotation-text">
        <small className={listen.nowPlaying ? 'rotation-live' : undefined}>
          {listen.nowPlaying ? 'Escuchando ahora' : 'Última escucha'}
        </small>
        <strong>{listen.track}</strong>
        <small>{listen.artist}</small>
      </span>
    </a>
  );
}

function AlbumTile({ album, index, detail = plays(album.count) }: { album: Ranked; index: number; detail?: string }) {
  const art = useArt(album, true);
  return (
    <li>
      <a className={art.missing ? `is-lettered tone-${index % 4}` : undefined} href={album.url} target="_blank" rel="noreferrer">
        {art.src && <img src={art.src} alt="" loading={index ? 'lazy' : 'eager'} onError={art.onError} />}
        <span className="rotation-album__label">
          <strong>{album.name}</strong>
          <small>{detail}</small>
        </span>
      </a>
    </li>
  );
}

/** ListenBrainz is down: my own releases take the place of what I listen to. */
function MyMusic({ onRetry }: { onRetry: () => void }) {
  return (
    <section aria-labelledby="rotation-mine">
      <div className="rotation-section-head">
        <h2 id="rotation-mine">Mientras, escucha lo mío</h2>
        <button type="button" onClick={onRetry}>Volver a cargar mis escuchas</button>
      </div>
      <p className="rotation-message" role="status">No se pudo cargar lo que he escuchado: ListenBrainz no está respondiendo.</p>
      <ol className="rotation-albums is-mosaic">
        {songs.map(({ release }, index) => (
          <AlbumTile key={release.id} index={index} detail={`${release.type}, ${release.year}`} album={{
            name: release.shortTitle ?? release.title,
            artist: 'AlleRoDi',
            url: release.spotify ?? release.apple,
            count: 0,
            own: release.cover,
          }} />
        ))}
      </ol>
    </section>
  );
}

function Placeholders({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => <li key={index} className="rotation-placeholder" aria-hidden="true"><span /></li>);
}

export default function MusicPage() {
  const [period, setPeriod] = useState<MusicPeriod>('this_month');
  const [refresh, setRefresh] = useState(0);
  const recent = useRecent(refresh);
  const stats = useTops(period, refresh);
  const tracks = rankedFeed(stats.tops.tracks, stats.status, recent, period, 'recordings', ROWS_SHOWN);
  const albums = rankedFeed(stats.tops.albums, stats.status, recent, period, 'releases', ALBUMS_SHOWN);
  const mosaic = albums.status !== 'ready' || albums.items.length === ALBUMS_SHOWN;
  const shownAlbums = mosaic ? albums.items : albums.items.slice(0, ALBUMS_FLAT);
  // The first one is already next to the title.
  const history = groupRepeats(recent.items).slice(1, ROWS_SHOWN + 1);
  const failed = recent.status === 'error' && albums.status === 'error';

  return (
    <main className="rotation-page">
      <StarrySky look="halftone" className="page-sky" />
      <div className="rotation-shell">
        <header className="rotation-head">
          <div>
            <h1>En rotación</h1>
            <p>La música a la que siempre vuelvo.</p>
          </div>
          {recent.items[0] && <Latest listen={recent.items[0]} />}
        </header>

        {failed ? (
          <MyMusic onRetry={() => setRefresh(value => value + 1)} />
        ) : (
          <>
            <section aria-labelledby="rotation-top">
              <div className="rotation-section-head">
                <h2 id="rotation-top">Lo más escuchado</h2>
                <div className="rotation-periods" role="group" aria-label="Período de álbumes y canciones">
                  {periods.map(({ value, label }) => (
                    <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>
                  ))}
                </div>
              </div>
              {albums.status === 'ready' && !shownAlbums.length
                ? <p className="rotation-message" role="status">Todavía no hay álbumes en este período.</p>
                : (
                  <ol className={`rotation-albums ${mosaic ? 'is-mosaic' : shownAlbums.length === 5 ? 'is-five' : ''}`} aria-busy={albums.status === 'loading'}>
                    {shownAlbums.length
                      ? shownAlbums.map((album, index) => <AlbumTile key={`${album.artist}-${album.name}`} album={album} index={index} />)
                      : <Placeholders count={ALBUMS_SHOWN} />}
                  </ol>
                )}
            </section>

            <div className="rotation-columns">
              <section aria-labelledby="rotation-songs">
                <h2 id="rotation-songs">Canciones</h2>
                {tracks.status === 'ready' && !tracks.items.length
                  ? <p className="rotation-message" role="status">Todavía no hay canciones en este período.</p>
                  : (
                    <ol className="rotation-rows is-ranked" aria-busy={tracks.status === 'loading'}>
                      {tracks.items.length ? tracks.items.map((track, index) => (
                        <li key={`${track.artist}-${track.name}`}>
                          <a href={track.url} target="_blank" rel="noreferrer">
                            <b aria-hidden="true">{index + 1}</b>
                            <Thumb item={track} name={track.name} />
                            <span className="rotation-text"><strong>{track.name}</strong><small>{track.artist}</small></span>
                            <small>{plays(track.count)}</small>
                          </a>
                        </li>
                      )) : <Placeholders count={ROWS_SHOWN} />}
                    </ol>
                  )}
              </section>

              <section aria-labelledby="rotation-recent">
                <div className="rotation-section-head">
                  <h2 id="rotation-recent">Escuchas recientes</h2>
                  <a className="rotation-more" href={PROFILE_URL} target="_blank" rel="noreferrer">
                    Ver todo <FiArrowUpRight aria-hidden="true" />
                  </a>
                </div>
                {recent.status === 'ready' && !history.length
                  ? <p className="rotation-message" role="status">Todavía no hay escuchas.</p>
                  : (
                    <ol className="rotation-rows" aria-busy={recent.status === 'loading'}>
                      {history.length ? history.map(({ listen, times }, index) => (
                        <li key={`${listen.listenedAt ?? 'live'}-${index}`}>
                          <a href={listen.url} target="_blank" rel="noreferrer">
                            <Thumb item={listen} name={listen.track} />
                            <span className="rotation-text">
                              <strong>{listen.track}</strong>
                              <small>{listen.artist}{times > 1 && `, ${times} veces seguidas`}</small>
                            </span>
                            <When listen={listen} />
                          </a>
                        </li>
                      )) : <Placeholders count={ROWS_SHOWN} />}
                    </ol>
                  )}
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
