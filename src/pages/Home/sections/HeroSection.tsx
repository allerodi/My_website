import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import SlidingText from './SlidingText';
import StarrySky from '../../../components/StarrySky/StarrySky';
import { NowPlayingWidget } from '../../../components/MusicPlayer';
import DancingAvatar from '../../../components/DancingAvatar';

interface HeroSectionProps {
  onScrollDown: () => void;
  onMusicReady: (ready: boolean) => void;
  statusBadge?: ReactNode;
}

const HeroSection = ({ onScrollDown, onMusicReady, statusBadge }: HeroSectionProps) => (
  <>
    <div className="hero-section">
      <StarrySky look="halftone" className="hero-starfield" />
      <div className="hero-split">
        <div className="hero-left">
          <div className="floating-name">
            <h1 className="hero-title">AlleRoDi</h1>
            <div className="game-buttons">
              <Link to="/creations" className="pixel-btn">
                <i className="fas fa-gamepad"></i>
                <span>Jugar</span>
              </Link>
              <Link to="/creations" className="pixel-btn">
                <i className="fas fa-folder-open"></i>
                <span>Projects</span>
              </Link>
              <Link to="/social" className="pixel-btn">
                <i className="fas fa-share-alt"></i>
                <span>Social</span>
              </Link>
            </div>
          </div>
        </div>
        <div className="hero-right">
          <DancingAvatar />
          <div className="hero-glass-panel">
            <NowPlayingWidget onReady={onMusicReady} />
          </div>
        </div>
      </div>
      <div className="scroll-arrow" onClick={onScrollDown}>
        <i className="fas fa-chevron-down"></i>
      </div>
      <SlidingText />
    </div>

    {statusBadge}

  </>
);

export default HeroSection;
