import { useEffect, useState } from 'react';
import './VideosSection.css';

interface Video { id: string; title: string }
interface Latest { videos: Video[]; shorts: Video[] }

const CHANNEL_URL = 'https://www.youtube.com/@Allerodi1';

/** Shown until the channel answers, or if it does not. */
const fallback: Latest = {
  videos: [{ id: 'MAsJM1NemQM', title: '1 MIN vs 1 HORA haciendo ARTE en Geometry Dash 2.2' }],
  shorts: [
    { id: 'EaZXrPuoq8s', title: 'De idea a juego en 5 pasos' },
    { id: 'OXBVuAvm51s', title: 'Mi cara en 1 hora' },
    { id: 'wdqB1_VGNMc', title: 'Mi cara en 10 minutos' },
  ],
};

const isList = (value: unknown): value is Video[] => Array.isArray(value)
  && value.every(item => typeof item?.id === 'string' && /^[\w-]{11}$/.test(item.id) && typeof item.title === 'string');

function useLatest(): Latest {
  const [latest, setLatest] = useState(fallback);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/youtube', { signal: controller.signal })
      .then(response => (response.ok ? response.json() : null))
      .then((data: Partial<Latest> | null) => {
        if (!data || !isList(data.videos) || !isList(data.shorts)) return;
        setLatest({
          videos: data.videos.length ? data.videos : fallback.videos,
          shorts: data.shorts.length === 3 ? data.shorts : fallback.shorts,
        });
      })
      .catch(() => { /* The fallback stays. */ });
    return () => controller.abort();
  }, []);

  return latest;
}

/** Tries the best picture first. YouTube answers a missing one with a 120 px grey image. */
function Thumb({ id, sizes }: { id: string; sizes: readonly string[] }) {
  const [step, setStep] = useState(0);
  const next = () => setStep(value => Math.min(value + 1, sizes.length - 1));
  return (
    <img
      src={`https://i.ytimg.com/vi/${id}/${sizes[step]}.jpg`}
      alt=""
      loading="lazy"
      decoding="async"
      onError={next}
      onLoad={event => { if (event.currentTarget.naturalWidth <= 120) next(); }}
    />
  );
}

const PlayIcon = () => (
  <svg className="yt-play" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M2 0h2v1h1v1h1v1h1v1h1v1H7v1H6v1H5v1H4v1H2z" fill="currentColor" />
  </svg>
);

const VideosSection = () => {
  const { videos: [video], shorts } = useLatest();
  const [playing, setPlaying] = useState<string>();

  return (
    <section className="videos-section" aria-labelledby="videos-heading">
      <div className="yt-container">
        <div className="yt-head">
          <h2 id="videos-heading">Lo nuevo en YouTube</h2>
          <a className="pixel-btn yt-channel" href={CHANNEL_URL} target="_blank" rel="noopener noreferrer">
            <i className="fab fa-youtube" aria-hidden="true"></i>
            <span>Ver canal</span>
          </a>
        </div>
        <div className="yt-grid">
          <div className="yt-main">
            {playing === video.id ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1`}
                title={video.title}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <button type="button" onClick={() => setPlaying(video.id)} aria-label={`Reproducir ${video.title}`}>
                <Thumb key={video.id} id={video.id} sizes={['maxresdefault', 'hqdefault']} />
                <PlayIcon />
                <b>{video.title}</b>
              </button>
            )}
          </div>
          <ul className="yt-shorts">
            {shorts.map(short => (
              <li key={short.id}>
                <a href={`https://www.youtube.com/shorts/${short.id}`} target="_blank" rel="noopener noreferrer">
                  <Thumb key={short.id} id={short.id} sizes={['oar2', 'hqdefault']} />
                  <b>{short.title}</b>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default VideosSection;
