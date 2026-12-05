import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  HardHat,
  LogIn,
  Package,
  Pause,
  Play,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import bgVideo from '../../bgvideo.mp4';

const HIGHLIGHTS = [
  {
    icon: Package,
    title: 'Material & Inventory Control',
    description: 'Track stock levels, procurement orders, and site consumption in real time.',
  },
  {
    icon: Users,
    title: 'Workforce & Shift Tracking',
    description: 'Coordinate crews, daily attendance, and site allocation across every active zone.',
  },
  {
    icon: ShieldCheck,
    title: 'AI Risk & Delay Radar',
    description: 'Spot supply bottlenecks and schedule slippages before they impact delivery.',
  },
];

/**
 * Public Landing Page featuring full-bleed background video and navigation to login.
 */
export const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const videoRef = useRef(null);

  const [isPaused, setIsPaused] = useState(false);
  const [isMusicOn, setIsMusicOn] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (mediaQuery.matches && videoRef.current) {
      videoRef.current.pause();
      setIsPaused(true);
    }
  }, []);

  const handleTogglePlayback = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (videoEl.paused) {
      videoEl.play().catch(() => {});
      setIsPaused(false);
    } else {
      videoEl.pause();
      setIsPaused(true);
    }
  };

  // Toggle background music
  const handleToggleMusic = async () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    try {
      if (isMusicOn) {
        videoEl.muted = true;
        setIsMusicOn(false);
      } else {
        videoEl.muted = false;
        await videoEl.play();
        setIsMusicOn(true);
      }
    } catch (error) {
      console.error('Unable to play video audio:', error);
    }
  };

  const handleLoginClick = () => {
    navigate('/login');
  };

  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-slate-950 text-slate-100 flex flex-col">

      {/* Full-bleed Background Video */}
      <video
        autoPlay
        ref={videoRef}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 h-full w-full object-cover"
      >
        <source src={bgVideo} type="video/mp4" />
      </video>

      {/* Dark Contrast Overlay & Subtle Grid */}
      {/* <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/55 to-slate-950/90"
      /> */}

      {/* <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_45%)] pointer-events-none"
      /> */}

      {/* Top Navigation */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between gap-4">

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold shadow-lg shadow-amber-500/20">
            <HardHat className="w-6 h-6 stroke-[2.5]" />
          </div>

          <div className="flex flex-col">
            <span className="font-extrabold text-xl tracking-tight text-white leading-none">
              BuildOps
            </span>

            <span className="text-[11px] text-amber-400 font-semibold uppercase tracking-wider mt-1">
              Site Intelligence
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">

          {/* Music Toggle Button */}
          <button
            type="button"
            onClick={handleToggleMusic}
            aria-label={isMusicOn ? 'Turn music off' : 'Turn music on'}
            title={isMusicOn ? 'Turn music off' : 'Turn music on'}
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-slate-900/70 hover:bg-slate-800/80 border border-white/15 text-white backdrop-blur-md transition-colors"
          >
            {isMusicOn ? '🔊' : '🔇'}
          </button>

          {/* Video Playback Toggle (kept commented as before) */}
          {/* <button
            type="button"
            onClick={handleTogglePlayback}
            aria-label={isPaused ? 'Play background video' : 'Pause background video'}
            title={isPaused ? 'Play background video' : 'Pause background video'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-900/70 hover:bg-slate-800/80 border border-white/15 text-slate-200 backdrop-blur-md transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button> */}

          {isAuthenticated && (
            <Button
              variant="ghost"
              size="md"
              onClick={() => navigate('/dashboard')}
              className="text-slate-200 hover:text-white hover:bg-white/10 border border-white/15 backdrop-blur-md"
            >
              Dashboard
            </Button>
          )}

          {!isAuthenticated && (
            <Button
              variant="ghost"
              size="md"
              onClick={() => navigate('/signup')}
              className="text-slate-200 hover:text-white hover:bg-white/10 border border-white/15 backdrop-blur-md font-semibold"
            >
              Sign Up
            </Button>
          )}

          <Button
            variant="secondary"
            size="md"
            leftIcon={LogIn}
            onClick={handleLoginClick}
            className="font-bold shadow-lg shadow-amber-500/20"
          >
            Login
          </Button>

        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col justify-center">

        <div className="max-w-3xl">

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-semibold tracking-wide uppercase backdrop-blur-md mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Smart Construction &amp; Resource Intelligence
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Command Every Construction Site with{' '}
            <span className="text-amber-400">Real-Time Intelligence</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
            Unify project timelines, material forecasting, labour allocation, procurement workflows,
            and predictive risk radar inside one operational command center.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">

            <Button
              variant="secondary"
              size="lg"
              rightIcon={ArrowRight}
              onClick={handleLoginClick}
              className="px-6 py-3 font-bold shadow-xl shadow-amber-500/25"
            >
              Login to BuildOps
            </Button>

            {!isAuthenticated && (
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/signup')}
                className="bg-slate-900/70 text-white border-white/25 hover:bg-slate-800/80 hover:text-amber-300 backdrop-blur-md px-6 py-3 font-bold"
              >
                Create Manager Account
              </Button>
            )}

            {isAuthenticated && (
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/dashboard')}
                className="bg-slate-900/70 text-white border-white/20 hover:bg-slate-800/80 hover:text-white backdrop-blur-md"
              >
                Open Workspace
              </Button>
            )}

          </div>
        </div>

        {/* Bottom Feature Cards */}
        {/* <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-4">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-md p-5 transition-colors hover:border-amber-400/40"
              >
                <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/25 text-amber-400 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-white tracking-tight">{item.title}</h2>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div> */}

      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
        <span>BuildOps Enterprise Construction Platform</span>
        <span>Site Operations • Materials • Workforce • Predictive Intelligence</span>
      </footer>

    </div>
  );
};

export default LandingPage;