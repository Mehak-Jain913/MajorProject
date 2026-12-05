import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, HardHat, LogIn, UserPlus, Volume2, VolumeX } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import bgVideo from '../../bgvideo.mp4';

/**
 * Public Landing Page for BuildOps Construction Site Material and Labour Management System.
 */
export const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const videoRef = useRef(null);
  const [isMusicOn, setIsMusicOn] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches && videoRef.current) {
      videoRef.current.pause();
    }
  }, []);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = !isMusicOn;
    }
  }, [isMusicOn]);

  const handleToggleAudio = async () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const nextMusicOn = !isMusicOn;
    videoEl.muted = !nextMusicOn;
    setIsMusicOn(nextMusicOn);

    if (nextMusicOn && videoEl.paused) {
      try {
        await videoEl.play();
      } catch (error) {
        console.warn('Video playback start deferred:', error?.message || error);
      }
    }
  };

  const handleOpenWorkspace = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login', { state: { from: { pathname: '/dashboard' } } });
    }
  };

  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-slate-950 text-white flex flex-col">
      {/* Full-bleed Background Video */}
      <video
        autoPlay
        ref={videoRef}
        muted={!isMusicOn}
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 h-full w-full object-cover"
      >
        <source src={bgVideo} type="video/mp4" />
      </video>

      {/* Dark Contrast Overlay for Readable Typography */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-950/70 to-slate-950/95"
      />

      {/* Top Navigation */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold shadow-lg shadow-amber-500/20">
            <HardHat className="w-6 h-6 stroke-[2.5]" />
          </div>

          <div className="flex flex-col">
            <span className="font-extrabold text-xl tracking-tight text-white leading-none">
              BuildOps
            </span>
            <span className="text-[11px] text-amber-300 font-semibold uppercase tracking-wider mt-1">
              Material &amp; Labour Management
            </span>
          </div>
        </div>

        <nav aria-label="Landing Navigation" className="flex flex-wrap items-center gap-2.5">
          {/* Background Video Audio Mute/Unmute Control */}
          <button
            type="button"
            onClick={handleToggleAudio}
            aria-label={isMusicOn ? 'Mute background video audio' : 'Unmute background video audio'}
            aria-pressed={isMusicOn}
            title={isMusicOn ? 'Mute audio' : 'Unmute audio'}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-900/90 hover:bg-slate-800 border border-white/25 text-white backdrop-blur-md transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
          >
            {isMusicOn ? (
              <>
                <Volume2 className="w-4 h-4 text-amber-400" />
                <span>Mute</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-slate-200" />
                <span>Unmute</span>
              </>
            )}
          </button>

          {!isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="inline-flex items-center justify-center gap-2 text-sm px-4 py-2 rounded-lg bg-slate-900/90 text-white hover:bg-slate-800 hover:text-white border border-white/30 shadow-xs font-bold transition-all focus:outline-none focus:ring-2 focus:ring-slate-400 cursor-pointer"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>Sign Up</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center justify-center gap-2 text-sm px-4 py-2 rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 border border-amber-500 font-bold shadow-lg shadow-amber-500/20 transition-all focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Login</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[#000000] text-[#FFFFFF] hover:bg-neutral-900 hover:text-[#FFFFFF] border border-white/30 transition-colors cursor-pointer"
            >
              Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </nav>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col justify-center">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/85 border border-amber-400/40 text-amber-300 text-xs font-semibold tracking-wide uppercase backdrop-blur-md mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Construction Site Management Platform
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Manage Every Construction Site with{' '}
            <span className="text-amber-400">Clear Operational Control</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
            Organize projects, sites, materials, workforce attendance, labour costs, suppliers,
            procurement, and daily site operations inside your dedicated Project Manager workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleOpenWorkspace}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg text-base font-bold bg-[#000000] text-[#FFFFFF] hover:bg-neutral-900 hover:text-[#FFFFFF] border border-white/30 shadow-xl transition-colors focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            {!isAuthenticated && (
              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate('/signup')}
                className="px-6 py-3 font-bold shadow-xl shadow-amber-500/20"
              >
                Create Manager Account
              </Button>
            )}
          </div>
        </div>
      </main>

      {/* High-Contrast Footer */}
      <footer className="relative z-10 w-full bg-slate-950/90 backdrop-blur-md border-t border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div>
            <p className="text-sm font-bold text-white">
              BuildOps &ndash; Smart Construction Site Material &amp; Labour Management
            </p>
            <p className="text-slate-200 mt-1">
              &copy; {new Date().getFullYear()} BuildOps. All rights reserved.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-slate-100">
            <Link
              to="/login"
              className="font-bold text-slate-100 hover:text-amber-400 underline-offset-4 hover:underline transition-colors"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="font-bold text-slate-100 hover:text-amber-400 underline-offset-4 hover:underline transition-colors"
            >
              Sign Up
            </Link>
            <span className="text-slate-300 font-medium">
              Projects &bull; Materials &bull; Labour &bull; Procurement
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
