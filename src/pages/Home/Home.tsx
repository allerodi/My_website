import About from '../../About';
import DiscordSection from './sections/DiscordSection';
import { useEffect, useRef, type ReactNode } from 'react';
import StarrySky from '../../components/StarrySky/StarrySky';
import CollabCard from '../../components/Collab/CollabCard';
import './HomeMobile.css';
import './HomeDesktop.css';
import VideosSection from './sections/VideosSection';
import {
  HeroSection,
  UpdatesSection,
  New3DModelSection,
  GallerySection,
  MusicSection,
  CharacterSection,
  GamePreviewSection,
  ServicesSection,
} from './sections';

interface HomeProps {
  statusBadge?: ReactNode;
  onMusicReady: (ready: boolean) => void;
}

/**
 * Enfoque al bajar: la sección que cruza el centro de la pantalla se queda a
 * color y las demás pasan a blanco y negro, para que la vista vaya a lo que
 * la persona está viendo.
 */
function useSectionFocus() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    // Solo las secciones; insignias u otros elementos sueltos no se tocan.
    const sections = [...container.children].filter(
      (child): child is HTMLElement => child instanceof HTMLElement && child.matches('section, .hero-section'));
    const inBand = new Set<Element>();
    let focused: Element | undefined = sections[0];

    const paint = () => {
      for (const section of sections) section.classList.toggle('is-unfocused', section !== focused);
    };

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) inBand.add(entry.target);
        else inBand.delete(entry.target);
      }
      const next = sections.find(section => inBand.has(section));
      if (next && next !== focused) {
        focused = next;
        paint();
      }
    }, { rootMargin: '-45% 0px -45% 0px' });

    // Los fondos de cada sección se descargan poco antes de llegar a ella.
    const loader = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-near');
        loader.unobserve(entry.target);
      }
    }, { rootMargin: '900px 0px' });

    paint();
    for (const section of sections) {
      observer.observe(section);
      loader.observe(section);
    }
    return () => {
      observer.disconnect();
      loader.disconnect();
      for (const section of sections) section.classList.remove('is-unfocused');
    };
  }, []);

  return ref;
}

const Home = ({ statusBadge, onMusicReady }: HomeProps) => {
  const focusRef = useSectionFocus();
  const handleScrollDown = () => {
    window.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
  };

  return (
    <>
    {/* Phones only: one starry sky fixed behind the whole page (hidden, and paused, on wider screens) */}
    <StarrySky look="halftone" className="page-sky home-phone-sky" />
    <div className="home-focus" ref={focusRef}>
      <HeroSection
        onScrollDown={handleScrollDown}
        onMusicReady={onMusicReady}
        statusBadge={statusBadge}
      />

      <UpdatesSection />
      <VideosSection />
      <New3DModelSection />
      <About />
      <GallerySection />
      <MusicSection />
      <DiscordSection />
      <CharacterSection />
      <GamePreviewSection />
      <ServicesSection />
      <section id="colabora" className="collab-section" aria-labelledby="colabora-heading">
        <CollabCard />
      </section>
    </div>
    </>
  );
};

export default Home;
