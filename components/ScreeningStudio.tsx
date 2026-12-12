'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Download, Loader2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface SceneBeat {
  id: string;
  index: string;
  start: number;
  end: number;
  range: string;
  title: string;
  type: string;
  narration: string;
  direction: string;
}

interface VideoProject {
  id: 'costco' | 'wifi';
  tabLabel: string;
  kicker: string;
  headlineStart: string;
  headlineItalic: string;
  summary: string;
  finalSrc: string;
  rawSrc: string;
  downloadName: string;
  durationSec: number;
  durationLabel: string;
  frameLabel: string;
  sizeLabel: string;
  accentHex: string;
  accentHoverHex: string;
  scenes: SceneBeat[];
}

const PROJECTS: VideoProject[] = [
  {
    id: 'costco',
    tabLabel: 'Costco $1.50 Deal · 50s',
    kicker: '5 Clips Combined · Social-Safe Text Zone · Inter Typography',
    headlineStart: "Costco's $1.50 deal, built for ",
    headlineItalic: 'social feeds.',
    summary:
      'All five uploaded clips rebuilt with an original retail-storytelling direction: swinging price tag, deep-cobalt mechanical decade flip-clock, live-printing thermal receipt, price-jump bento bars, split-screen cinema framing, scalloped promise seal, 3-step loyalty loop, and closing social poll. Styled in Inter typography and royal cobalt blue (zero orange) inside the social-safe chest zone.',
    finalSrc: '/assets/made_by_mia_costco_final.mp4?v=3',
    rawSrc: '/assets/costco_raw_50s.mp4',
    downloadName: 'made-by-mia-costco-hotdog-1080x1920.mp4',
    durationSec: 50,
    durationLabel: '50.0s',
    frameLabel: '30 fps · 1,500f',
    sizeLabel: '22.2 MB',
    accentHex: '#2563EB',
    accentHoverHex: '#1D4ED8',
    scenes: [
      {
        id: 'c1',
        index: '01',
        start: 0.0,
        end: 5.55,
        range: '00:00 – 00:06',
        title: 'Swinging Price Tag Hook',
        type: 'Presenter A-roll',
        narration:
          "A hot dog for just one dollar and fifty cents? In America, that's almost impossible today.",
        direction:
          'Damped hanging frosted-cobalt retail price tag ($1.50) beside Mia with safe-zone chest typography ("$1.50? / drink included.") shifting to "IMPOSSIBLE today."',
      },
      {
        id: 'c2',
        index: '02',
        start: 5.55,
        end: 10.05,
        range: '00:06 – 00:10',
        title: '40-Year Flip-Clock Odometer',
        type: 'Deep cobalt studio',
        narration:
          "But Costco has kept this deal alive for decades, and there's a clever reason why.",
        direction:
          'Rounded-card zoom into a deep cobalt canvas with a 4-digit mechanical split-flip year odometer (1985 → 2025) over a frozen $1.50 price slab.',
      },
      {
        id: 'c3',
        index: '03',
        start: 10.05,
        end: 14.55,
        range: '00:10 – 00:15',
        title: 'Live Thermal Receipt Printout',
        type: 'Dot-matrix studio',
        narration: 'This famous hot dog and soda deal started back in 1985.',
        direction:
          'Horizontal curtain split revealing a serrated Costco food-court receipt feeding out of a dark printer slot with frosted 3D icons and a stamped cobalt $1.50 total.',
      },
      {
        id: 'c4',
        index: '04',
        start: 14.55,
        end: 20.15,
        range: '00:15 – 00:20',
        title: 'Everyday Price-Jump Bento',
        type: 'Dot-matrix studio',
        narration:
          'Since then, prices have gone up almost everywhere. But this one stayed the same.',
        direction:
          'Cobalt ink-bar wipe into a padded bento card comparing Movie Tickets (+210%), Burgers (+195%), and Gas (+185%) against the locked +0% $1.50 combo.',
      },
      {
        id: 'c5',
        index: '05',
        start: 20.15,
        end: 25.05,
        range: '00:20 – 00:25',
        title: 'Split-Screen: Leadership Refused',
        type: 'Split-screen A-roll',
        narration:
          "When rising costs threatened the deal, Costco's leadership refused to let it go.",
        direction:
          'Horizontal slide placing Mia inside a rounded upper cinema window above a kinetic case-study deck that punches into a bold cobalt "REFUSED" slab with crossed-out $2.50 tag.',
      },
      {
        id: 'c6',
        index: '06',
        start: 25.05,
        end: 30.15,
        range: '00:25 – 00:30',
        title: 'Scalloped Promise Seal',
        type: 'Deep cobalt studio',
        narration:
          'The hot dog became more than just a cheap meal. It became a promise to customers.',
        direction:
          'Curtain split into deep cobalt: struck-through "cheap meal." flips into a stamped frosted-alabaster ribbon seal with compass ticks and animated checkmark.',
      },
      {
        id: 'c7',
        index: '07',
        start: 30.15,
        end: 34.1,
        range: '00:30 – 00:34',
        title: 'Why Keep It So Cheap?',
        type: 'Presenter A-roll',
        narration: 'Why keep it so cheap? Because people remember a great deal.',
        direction:
          'Rounded-card reveal back to Mia with tilted glossy cobalt "WHY" lockup and animated "REMEMBER" cobalt highlight bar.',
      },
      {
        id: 'c8',
        index: '08',
        start: 34.1,
        end: 39.95,
        range: '00:34 – 00:40',
        title: 'Loyalty Loop & Myth Split',
        type: 'Dot-matrix studio',
        narration:
          "It brings shoppers into Costco and helps build loyalty. The goal isn't just selling hot dogs.",
        direction:
          'Vertical film-strip push into a 3-step cascading card stack (Shoppers → Cart → Loyalty) sliding horizontally into a Myth vs. Real Goal dual slab.',
      },
      {
        id: 'c9',
        index: '09',
        start: 39.95,
        end: 50.0,
        range: '00:40 – 00:50',
        title: 'Real Value & Social Poll',
        type: 'Presenter A-roll',
        narration:
          "It's about making customers feel they're getting real value. And that's why this little hot dog became one of America's most famous food deals. Would you buy one?",
        direction:
          'Cobalt ink-bar wipe back to Mia closing with "REAL VALUE.", "AMERICA’S MOST FAMOUS", and an animated interactive-style YES $1.50 (94%) social poll card.',
      },
    ],
  },
  {
    id: 'wifi',
    tabLabel: 'Wi-Fi Sensing · 30s',
    kicker: 'Previous Edit · Sunlit Monograph · Crimson Accent',
    headlineStart: 'Wi-Fi Sensing, told with ',
    headlineItalic: 'human clarity.',
    summary:
      '30-second vertical explainer combining Mia’s original presenter footage and voice with frosted-duotone sculpted 3D icons, wave-scattering animations, fluted-glass transitions, and custom documentary sound design.',
    finalSrc: '/assets/made_by_mia_wifi_sensing_final.mp4?v=2',
    rawSrc: '/assets/aistudio/202612050953_6dd67a64.mp4',
    downloadName: 'made-by-mia-wifi-sensing-1080x1920.mp4',
    durationSec: 30,
    durationLabel: '30.0s',
    frameLabel: '30 fps · 900f',
    sizeLabel: '10.8 MB',
    accentHex: '#C81E1E',
    accentHoverHex: '#A81818',
    scenes: [
      {
        id: 'w1',
        index: '01',
        start: 0.0,
        end: 3.25,
        range: '00:00 – 00:03',
        title: 'Opening Hook',
        type: 'Presenter A-roll',
        narration: 'Your Wi-Fi does more than connect your phone.',
        direction:
          'Overlapping giant glossy crimson display typography ("Wi-Fi / does more") shifting into a tight stacked lockup ("than / Connect / your phone").',
      },
      {
        id: 'w2',
        index: '02',
        start: 3.25,
        end: 9.85,
        range: '00:03 – 00:10',
        title: 'Frosted Room Tile & Wave Scattering',
        type: 'Sunlit cutaway',
        narration:
          'When someone moves through a room, their body changes the wireless signals around them in real time.',
        direction:
          'Frosted alabaster room tile with sculpted router and gliding crimson presence avatar bending wavefronts.',
      },
      {
        id: 'w3',
        index: '03',
        start: 9.85,
        end: 14.4,
        range: '00:10 – 00:14',
        title: 'Tiny Signal Changes',
        type: 'Presenter A-roll',
        narration: 'Special Wi-Fi sensing equipment analyzes those tiny signal changes',
        direction:
          'Fluted-glass louver transition into Mia with stacked kinetic type and inline dual-wave comparison.',
      },
      {
        id: 'w4',
        index: '04',
        start: 14.4,
        end: 18.1,
        range: '00:14 – 00:18',
        title: 'Presence vs. Motion Icons',
        type: 'Sunlit cutaway',
        narration: 'to detect when someone is present in a room or moving around,',
        direction:
          'Frosted slate presence squircle above cascading translucent crimson motion-echo tiles.',
      },
      {
        id: 'w5',
        index: '05',
        start: 18.1,
        end: 20.2,
        range: '00:18 – 00:20',
        title: 'No Camera Statement',
        type: 'Sunlit cutaway',
        narration: 'without ever using a camera.',
        direction:
          'Sculpted frosted-duotone camera icon sliced by a glossy crimson diagonal stroke with damped micro-shake.',
      },
      {
        id: 'w6',
        index: '06',
        start: 20.2,
        end: 24.3,
        range: '00:20 – 00:24',
        title: 'Smart Homes & Assisted Living',
        type: 'Sculpted cutaways',
        narration: 'Researchers are exploring this for smart homes and assisted living.',
        direction:
          'Frosted home icon blooming warm light, gliding into a crimson care squircle with a heart-wave cutout.',
      },
      {
        id: 'w7',
        index: '07',
        start: 24.3,
        end: 30.0,
        range: '00:24 – 00:30',
        title: 'Invisible Signals Finale',
        type: 'Presenter A-roll',
        narration:
          "Here's the remarkable part: those invisible signals are already moving all around you.",
        direction:
          'Fluted-glass slice back to Mia with overlapping "Invisible / signals" and stacked "Moving / all around you." typography.',
      },
    ],
  },
];

const REFERENCES = [
  {
    title: 'Reference 01 — Editorial Grid',
    src: '/assets/aistudio/video6098056594778499009_4fa44b8e.mp4',
    duration: '0:12',
    adopted:
      'Dark-to-light luminance contrast, 4×4 drafting grid with crosshairs, sweeping neutral curve, glossy overlapping hero typography, and tactile floating icons.',
  },
  {
    title: 'Reference 02 — Sunlit Kinetic Type',
    src: '/assets/aistudio/video6098056594778499008_54cfda7d.mp4',
    duration: '0:34',
    adopted:
      'Diagonal sunlit window-shadow paper, solid highlight bar wipes, soft downward-right drop shadows, hand-drawn underlines, and diagonal light sweeps.',
  },
  {
    title: 'Reference 03 — Transitions & Safe Zone',
    src: '/assets/aistudio/video6098056594778499006_bb75f3b4.mp4',
    duration: '0:17',
    adopted:
      'Mid-chest social-safe text placement above bottom descriptions, vertical fluted-glass louver slices, diagonal slash impact, and tight stacked asymmetric lockups.',
  },
];

function formatTime(sec: number, maxSec: number) {
  const s = Math.max(0, Math.min(maxSec, sec));
  const whole = Math.floor(s);
  const tenths = Math.floor((s - whole) * 10);
  return `00:${String(whole).padStart(2, '0')}.${tenths}`;
}

export default function ScreeningStudio() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [projectId, setProjectId] = useState<'costco' | 'wifi'>('costco');
  const [cutMode, setCutMode] = useState<'final' | 'original'>('final');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(50);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const pendingSeekRef = useRef<{ time: number; play: boolean } | null>(null);

  const project = PROJECTS.find((p) => p.id === projectId) ?? PROJECTS[0];
  const activeScene =
    project.scenes.find((s) => currentTime >= s.start && currentTime < s.end) ??
    project.scenes[project.scenes.length - 1];

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const onTime = () => setCurrentTime(el.currentTime);
    const onMeta = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
      if (pendingSeekRef.current) {
        const { time, play } = pendingSeekRef.current;
        pendingSeekRef.current = null;
        el.currentTime = Math.min(time, el.duration || project.durationSec);
        if (play) el.play().catch(() => {});
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);

    el.addEventListener('timeupdate', onTime);
    el.addEventListener('loadedmetadata', onMeta);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('ended', onEnded);

    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('loadedmetadata', onMeta);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('ended', onEnded);
    };
  }, [projectId, cutMode, project.durationSec]);

  const handleSelectProject = (nextId: 'costco' | 'wifi') => {
    if (nextId === projectId) return;
    const nextProj = PROJECTS.find((p) => p.id === nextId) ?? PROJECTS[0];
    pendingSeekRef.current = { time: 0, play: false };
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(nextProj.durationSec);
    setCutMode('final');
    setProjectId(nextId);
  };

  const handleToggleCut = (next: 'final' | 'original') => {
    if (next === cutMode) return;
    const el = videoRef.current;
    pendingSeekRef.current = {
      time: el ? el.currentTime : 0,
      play: isPlaying,
    };
    setCutMode(next);
  };

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const restart = () => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    el.play().catch(() => {});
  };

  const seekTo = (sec: number, autoplay = true) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(sec, duration));
    setCurrentTime(el.currentTime);
    if (autoplay) el.play().catch(() => {});
  };

  const handleDownload = async () => {
    if (downloadProgress !== null) return;
    setDownloadError(null);
    setDownloadProgress(0);
    const url = `/api/download?file=${encodeURIComponent(project.id)}`;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Download failed (${res.status})`);
      }
      const total = Number(res.headers.get('content-length') || 0);
      let blob: Blob;
      if (res.body && total > 0) {
        const reader = res.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            setDownloadProgress(Math.min(99, Math.round((received / total) * 100)));
          }
        }
        blob = new Blob(chunks, { type: 'video/mp4' });
      } else {
        blob = await res.blob();
      }
      setDownloadProgress(100);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = project.downloadName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
    } catch {
      setDownloadError('Direct download failed. Retrying browser download...');
      const fallback = document.createElement('a');
      fallback.href = url;
      fallback.download = project.downloadName;
      document.body.appendChild(fallback);
      fallback.click();
      fallback.remove();
    } finally {
      window.setTimeout(() => setDownloadProgress(null), 600);
    }
  };

  const videoSrc = cutMode === 'final' ? project.finalSrc : project.rawSrc;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA] text-[#151923]">
      {/* Strict 3-zone single-row header */}
      <header className="border-b border-slate-200 bg-[#F4F6FA]/95 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#screening"
            className="text-base font-bold tracking-tight text-[#151923] whitespace-nowrap shrink-0"
          >
            Made by Mia
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#screening"
              className="hover:text-[#151923] transition-colors whitespace-nowrap shrink-0"
            >
              Screening
            </a>
            <a
              href="#scenes"
              className="hover:text-[#151923] transition-colors whitespace-nowrap shrink-0"
            >
              Scene Index
            </a>
            <a
              href="#references"
              className="hover:text-[#151923] transition-colors whitespace-nowrap shrink-0"
            >
              References
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloadProgress !== null}
              style={{ backgroundColor: project.accentHex }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-md hover:opacity-90 disabled:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#151923]"
            >
              {downloadProgress !== null ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Downloading {downloadProgress}%
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download MP4
                </>
              )}
            </button>
          </div>
        </div>
        {downloadError && (
          <div
            role="status"
            className="bg-slate-900 text-white text-xs text-center py-1.5 px-4"
          >
            {downloadError}
          </div>
        )}
      </header>

      <main className="flex-1">
        <section
          id="screening"
          className="max-w-6xl mx-auto px-6 pt-10 pb-16 lg:pt-12 lg:pb-20"
        >
          {/* Project Switcher Toolbar */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div
              role="tablist"
              aria-label="Select video project"
              className="inline-flex items-center p-1 bg-slate-200/80 rounded-md"
            >
              {PROJECTS.map((p) => {
                const selected = p.id === project.id;
                return (
                  <button
                    key={p.id}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    onClick={() => handleSelectProject(p.id)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#151923] ${
                      selected
                        ? 'bg-[#151923] text-white'
                        : 'text-slate-600 hover:text-[#151923]'
                    }`}
                  >
                    {p.tabLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500">
              Switch between final masters or compare against original raw footage
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left: Vertical 9:16 Player */}
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex flex-col items-center lg:items-start"
            >
              <div className="w-full max-w-[380px]">
                {/* A/B Cut Toggle */}
                <div className="flex items-center justify-between mb-3">
                  <div
                    role="group"
                    aria-label="Compare video version"
                    className="inline-flex items-center p-1 bg-slate-200/80 rounded-md"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleCut('final')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#151923] ${
                        cutMode === 'final'
                          ? 'bg-[#151923] text-white'
                          : 'text-slate-600 hover:text-[#151923]'
                      }`}
                    >
                      Final Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleCut('original')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#151923] ${
                        cutMode === 'original'
                          ? 'bg-[#151923] text-white'
                          : 'text-slate-600 hover:text-[#151923]'
                      }`}
                    >
                      Original Raw
                    </button>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {formatTime(currentTime, project.durationSec)} / 00:{project.durationSec}.0
                  </span>
                </div>

                {/* 9:16 Video Frame */}
                <div className="relative aspect-[9/16] w-full bg-[#0F131C] rounded-lg overflow-hidden border border-slate-300">
                  <video
                    key={`${project.id}-${cutMode}`}
                    ref={videoRef}
                    src={videoSrc}
                    playsInline
                    preload="metadata"
                    muted={isMuted}
                    onClick={togglePlay}
                    className="w-full h-full object-cover cursor-pointer"
                  />
                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label="Play video"
                      className="absolute inset-0 flex items-center justify-center bg-black/15 hover:bg-black/25 transition-colors focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <span className="w-14 h-14 rounded-full bg-[#F4F6FA] text-[#151923] flex items-center justify-center">
                        <Play className="w-6 h-6 ml-0.5" aria-hidden="true" />
                      </span>
                    </button>
                  )}
                </div>

                {/* Transport Controls */}
                <div className="mt-3 space-y-2.5">
                  <input
                    type="range"
                    aria-label="Seek video timeline"
                    min={0}
                    max={duration || project.durationSec}
                    step={0.05}
                    value={currentTime}
                    onChange={(e) => seekTo(Number(e.target.value), false)}
                    style={{ accentColor: project.accentHex }}
                    className="w-full h-1.5 cursor-pointer"
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={isPlaying ? 'Pause video' : 'Play video'}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-300 text-[#151923] hover:bg-slate-200/70 transition-colors focus-visible:outline-2 focus-visible:outline-[#151923]"
                      >
                        {isPlaying ? (
                          <Pause className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={restart}
                        aria-label="Restart video"
                        className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-300 text-[#151923] hover:bg-slate-200/70 transition-colors focus-visible:outline-2 focus-visible:outline-[#151923]"
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-slate-300 text-[#151923] hover:bg-slate-200/70 transition-colors focus-visible:outline-2 focus-visible:outline-[#151923]"
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <span className="text-xs text-slate-600 truncate max-w-[205px]">
                      {activeScene.index}. {activeScene.title}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right: Editorial Details & Interactive Scene Index */}
            <motion.div
              key={`${project.id}-details`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex flex-col"
            >
              <p className="text-xs font-medium text-slate-500 mb-3">
                {project.kicker}
              </p>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#151923] leading-[1.08] max-w-xl text-balance">
                {project.headlineStart}
                <span
                  style={{ color: project.accentHex }}
                  className="font-serif italic font-semibold"
                >
                  {project.headlineItalic}
                </span>
              </h1>

              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                {project.summary}
              </p>

              {/* Export Metadata Row */}
              <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-slate-500">Resolution</p>
                  <p className="text-sm font-semibold tabular-nums mt-0.5">1080 × 1920</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Frame Rate</p>
                  <p className="text-sm font-semibold tabular-nums mt-0.5">{project.frameLabel}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Codec & Audio</p>
                  <p className="text-sm font-semibold mt-0.5">H.264 · AAC 192k</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Duration & Size</p>
                  <p className="text-sm font-semibold tabular-nums mt-0.5">
                    {project.durationLabel} · {project.sizeLabel}
                  </p>
                </div>
              </div>

              {/* Interactive Click-to-Seek Scene Index */}
              <div id="scenes" className="mt-9">
                <div className="flex items-baseline justify-between mb-3">
                  <h2 className="text-sm font-semibold text-[#151923]">
                    Scene Breakdown
                  </h2>
                  <span className="text-xs text-slate-500">
                    Select any beat to jump in the player
                  </span>
                </div>

                <div className="divide-y divide-slate-200 border-y border-slate-200">
                  {project.scenes.map((scene) => {
                    const isActive = activeScene.id === scene.id;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        onClick={() => seekTo(scene.start, true)}
                        className={`w-full text-left py-3.5 px-3 -mx-3 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-[#151923] ${
                          isActive ? 'bg-slate-200/75' : 'hover:bg-slate-200/40'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-4">
                          <div className="flex items-baseline gap-3 min-w-0">
                            <span
                              style={isActive ? { color: project.accentHex } : undefined}
                              className={`text-xs font-semibold tabular-nums shrink-0 ${
                                isActive ? '' : 'text-slate-400'
                              }`}
                            >
                              {scene.index}
                            </span>
                            <span className="text-sm font-semibold text-[#151923] truncate">
                              {scene.title}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                            {scene.range} · {scene.type}
                          </span>
                        </div>
                        <p className="mt-1 pl-6 text-xs text-slate-700 font-serif italic">
                          &ldquo;{scene.narration}&rdquo;
                        </p>
                        <p className="mt-1 pl-6 text-xs text-slate-500 leading-relaxed">
                          {scene.direction}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Reference Direction Comparison */}
        <section id="references" className="border-t border-slate-200 bg-[#EAEFF6]">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <div className="max-w-xl mb-10">
              <h2 className="text-2xl font-bold tracking-tight text-[#151923]">
                Reference Direction Applied
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Design principles drawn from each Pinterest reference and adapted into clean
                editorial palettes with safe social-media text placement.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {REFERENCES.map((ref) => (
                <article key={ref.title} className="flex flex-col">
                  <div className="aspect-[9/16] w-full max-w-[260px] bg-[#0F131C] rounded-md overflow-hidden border border-slate-300">
                    <video
                      src={ref.src}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-2 max-w-[260px]">
                    <h3 className="text-sm font-semibold text-[#151923]">
                      {ref.title}
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums shrink-0">
                      {ref.duration}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed max-w-[260px]">
                    {ref.adopted}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Made by Mia · Editorial Video Exports</span>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloadProgress !== null}
            className="text-[#151923] font-medium hover:underline cursor-pointer disabled:opacity-60"
          >
            {downloadProgress !== null
              ? `Downloading MP4 (${downloadProgress}%)...`
              : `Download active MP4 (${project.durationLabel} · 1080 × 1920)`}
          </button>
        </div>
      </footer>
    </div>
  );
}
