'use client';

import { useState } from 'react';

type VideoId = 'robot' | 'todo' | 'ads';

interface VideoEntry {
  id: VideoId;
  tabLabel: string;
  title: string;
  subtitle: string;
  src: string;
  downloadHref: string;
  downloadFilename: string;
  specs: string;
  ctaLabel: string;
  isVertical: boolean;
}

const VIDEOS: Record<VideoId, VideoEntry> = {
  robot: {
    id: 'robot',
    tabLabel: "9:16 I'm Not a Robot (1m 05s)",
    title: 'Why "I\'m Not a Robot" Watches Your Mouse',
    subtitle: 'Clean editorial 9:16 motion short exploring cursor telemetry, trust scores, and fallback CAPTCHAs.',
    src: '/assets/made_by_mia_robot_final.mp4?v=5',
    downloadHref: '/api/download?file=robot&v=5',
    downloadFilename: 'made-by-mia-im-not-a-robot-1080x1920.mp4',
    specs: '1080×1920 · 60 FPS · 1m 05s · 7.1 MB',
    ctaLabel: 'Download 9:16 MP4 (7.1 MB)',
    isVertical: true,
  },
  todo: {
    id: 'todo',
    tabLabel: '16:9 Documentary (7m 45s)',
    title: 'Why Your To-Do List Keeps Growing',
    subtitle: 'Full 11-chapter editorial motion documentary synchronized to voiceover.',
    src: '/assets/made_by_mia_todo_long_16x9.mp4?v=3',
    downloadHref: '/api/download?file=todo&v=3',
    downloadFilename: 'made-by-mia-why-your-todolist-grows-1920x1080.mp4',
    specs: '1920×1080 · 30 FPS · 7m 45s · 25.1 MB',
    ctaLabel: 'Download 16:9 MP4 (25.1 MB)',
    isVertical: false,
  },
  ads: {
    id: 'ads',
    tabLabel: '9:16 Phone Ads (1m 23s)',
    title: 'How Your Phone Tracks Ads Without Listening',
    subtitle: 'Clean editorial vertical explainer with synchronized narration.',
    src: '/assets/made_by_mia_ads_final.mp4?v=1',
    downloadHref: '/api/download?file=ads&v=1',
    downloadFilename: 'made-by-mia-phone-ad-tracking-1080x1920.mp4',
    specs: '1080×1920 · 24 FPS · 1m 23s · 10.1 MB',
    ctaLabel: 'Download 9:16 MP4 (10.1 MB)',
    isVertical: true,
  },
};

export default function HomePage() {
  const [activeId, setActiveId] = useState<VideoId>('robot');
  const active = VIDEOS[activeId];

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-[#FFFFFF] px-4 py-8 text-[#000000] sm:px-8">
      <div className="flex w-full max-w-[980px] flex-col items-center gap-6">
        <div
          role="tablist"
          aria-label="Select exported video"
          className="inline-flex flex-wrap items-center justify-center gap-1 rounded-xl bg-[#F4F5F7] p-1"
        >
          {(['robot', 'todo', 'ads'] as const).map((id) => {
            const item = VIDEOS[id];
            const isActive = activeId === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(id)}
                className={`min-h-[40px] cursor-pointer whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#000000] ${
                  isActive
                    ? 'bg-[#FFFFFF] text-[#000000]'
                    : 'text-[#3F434D] hover:text-[#000000]'
                }`}
              >
                {item.tabLabel}
              </button>
            );
          })}
        </div>

        <div className="flex w-full flex-col items-center gap-2 text-center">
          <h1 className="max-w-2xl text-balance text-2xl font-bold tracking-tight text-[#000000] sm:text-3xl">
            {active.title}
          </h1>
          <p className="max-w-xl text-sm text-[#3F434D]">{active.subtitle}</p>
          <p className="font-mono text-xs tabular-nums text-[#6E7482]">{active.specs}</p>
        </div>

        <div className="flex w-full justify-center">
          <video
            key={active.src}
            src={active.src}
            controls
            playsInline
            preload="metadata"
            aria-label={active.title}
            className={
              active.isVertical
                ? 'aspect-[9/16] max-h-[72vh] w-full max-w-[380px] rounded-2xl bg-[#14171F] object-contain'
                : 'aspect-video max-h-[72vh] w-full rounded-2xl bg-[#14171F] object-contain'
            }
          />
        </div>

        <a
          href={active.downloadHref}
          download={active.downloadFilename}
          className="inline-flex min-h-[44px] w-full max-w-[360px] items-center justify-center whitespace-nowrap rounded-xl bg-[#000000] px-6 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#222736] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#000000]"
        >
          {active.ctaLabel}
        </a>
      </div>
    </main>
  );
}
