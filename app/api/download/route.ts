import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_FILES: Record<string, { relPaths: string[]; downloadName: string }> = {
  incognito: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_incognito_final.mp4',
      'public/assets/made_by_mia_incognito_final.mp4',
    ],
    downloadName: 'made-by-mia-incognito-fingerprinting-1080x1920.mp4',
  },
  iphone: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_iphone_location_final.mp4',
      'public/assets/made_by_mia_iphone_location_final.mp4',
    ],
    downloadName: 'made-by-mia-iphone-location-tracking-1080x1920.mp4',
  },
  smarttv: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_smarttv_final.mp4',
      'public/assets/made_by_mia_smarttv_final.mp4',
    ],
    downloadName: 'made-by-mia-smart-tv-spying-1080x1920.mp4',
  },
  diary: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/dinus_purple_diary_intro.mp4',
      'public/assets/dinus_purple_diary_intro.mp4',
    ],
    downloadName: 'dinus-purple-diary-youtube-intro-1920x1080.mp4',
  },
  usb: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_usb_final.mp4',
      'public/assets/made_by_mia_usb_final.mp4',
    ],
    downloadName: 'made-by-mia-airport-usb-security-1080x1920.mp4',
  },
  keystroke: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_keystroke_final.mp4',
      'public/assets/made_by_mia_keystroke_final.mp4',
    ],
    downloadName: 'made-by-mia-ai-keystroke-hacking-1080x1920.mp4',
  },
  costco: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_costco_final.mp4',
      'public/assets/made_by_mia_costco_final.mp4',
    ],
    downloadName: 'made-by-mia-costco-hotdog-1080x1920.mp4',
  },
  wifi: {
    relPaths: ['public/assets/made_by_mia_wifi_sensing_final.mp4'],
    downloadName: 'made-by-mia-wifi-sensing-1080x1920.mp4',
  },
  voice: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_voice_final.mp4',
      'public/assets/made_by_mia_voice_final.mp4',
    ],
    downloadName: 'made-by-mia-recorded-voice-1080x1920.mp4',
  },
  plane: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_plane_final.mp4',
      'public/assets/made_by_mia_plane_final.mp4',
    ],
    downloadName: 'made-by-mia-airplane-windows-1080x1920.mp4',
  },
  colors: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_colors_final.mp4',
      'public/assets/made_by_mia_colors_final.mp4',
    ],
    downloadName: 'made-by-mia-traffic-light-colors-1080x1920.mp4',
  },
  ads: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_ads_final.mp4',
      'public/assets/made_by_mia_ads_final.mp4',
    ],
    downloadName: 'made-by-mia-phone-ad-tracking-1080x1920.mp4',
  },
  todo: {
    relPaths: [
      '.aistudio/artifacts/brain/58fbb835-a120-4838-94fa-1d7459b2bce6/made_by_mia_todo_long_16x9.mp4',
      'public/assets/made_by_mia_todo_long_16x9.mp4',
    ],
    downloadName: 'made-by-mia-why-your-todolist-grows-1920x1080.mp4',
  },
  robot: {
    relPaths: [
      'public/assets/made_by_mia_robot_final.mp4',
      '.aistudio/artifacts/brain/5ad77e6f-c056-4f13-82ad-8d18d1b3d288/made_by_mia_robot_final.mp4',
    ],
    downloadName: 'made-by-mia-im-not-a-robot-1080x1920.mp4',
  },
};

function resolveAllowedFile(key: string) {
  const entry = ALLOWED_FILES[key];
  if (!entry) return null;
  const root = process.cwd();
  const absPath = entry.relPaths
    .map((rel) => path.resolve(root, rel))
    .find((candidate) => candidate.startsWith(root + path.sep) && fs.existsSync(candidate));
  if (!absPath) return null;
  return { absPath, downloadName: entry.downloadName };
}

export async function HEAD(req: NextRequest) {
  const resolved = resolveAllowedFile(req.nextUrl.searchParams.get('file') ?? '');
  if (!resolved) {
    return new NextResponse(null, { status: 404 });
  }
  const stat = fs.statSync(resolved.absPath);
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${resolved.downloadName}"`,
      'Content-Length': String(stat.size),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get('file') ?? '';
  if (!ALLOWED_FILES[key]) {
    return NextResponse.json({ error: 'Invalid file parameter.' }, { status: 400 });
  }

  const resolved = resolveAllowedFile(key);
  if (!resolved) {
    return NextResponse.json({ error: 'Video file not found.' }, { status: 404 });
  }

  const stat = fs.statSync(resolved.absPath);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const nodeStream = fs.createReadStream(resolved.absPath);
      nodeStream.on('data', (chunk) => {
        controller.enqueue(typeof chunk === 'string' ? Buffer.from(chunk) : new Uint8Array(chunk));
      });
      nodeStream.on('end', () => controller.close());
      nodeStream.on('error', (err) => controller.error(err));
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${resolved.downloadName}"`,
      'Content-Length': String(stat.size),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
