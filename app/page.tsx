export default function HomePage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-[#FFFFFF] p-4 sm:p-6">
      <div className="flex w-full max-w-[960px] flex-col items-center gap-4">
        <video
          src="/assets/made_by_mia_todo_long_16x9.mp4?v=1"
          controls
          playsInline
          preload="auto"
          className="aspect-video max-h-[80vh] w-full rounded-xl border border-[#E5E7EB] bg-[#111315] object-contain"
        />

        <a
          href="/api/download?file=todo&v=1"
          download="made-by-mia-why-your-todolist-grows-1920x1080.mp4"
          className="inline-flex w-full max-w-[420px] items-center justify-center rounded-lg bg-[#0D6EFD] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0B5AD1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6EFD]"
        >
          Download 16:9 MP4 (67.9 MB · 7m 45s)
        </a>
      </div>
    </main>
  );
}
