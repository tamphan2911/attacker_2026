import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { decodeTestimonialAvatar, indexTestimonialAvatars } from "@/server/testimonial-avatars";

export const runtime = "nodejs";

const where = { scope: "site-page-content" };

async function loadIndex() {
  const entry = await prisma.cmsEntry.findUnique({
    where,
    select: { updatedAt: true, payload: true },
  });
  const items = entry && JSON.parse(entry.payload)?.home?.testimonials;
  return {
    revision: entry?.updatedAt.getTime(),
    images: indexTestimonialAvatars(Array.isArray(items) ? items : []),
  };
}

// Keep one CMS revision per process and coalesce parallel image requests. A
// lightweight revision check avoids transferring the entire CMS for each image.
let current: Awaited<ReturnType<typeof loadIndex>> | undefined;
let loading: ReturnType<typeof loadIndex> | undefined;

async function readIndex() {
  if (current) {
    const revision = await prisma.cmsEntry.findUnique({ where, select: { updatedAt: true } });
    if (current.revision === revision?.updatedAt.getTime()) return current;
  }
  loading ??= loadIndex().then((index) => (current = index)).finally(() => {
    loading = undefined;
  });
  return loading;
}

function notFound() {
  return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ imageKey: string }> },
) {
  const { imageKey } = await params;
  if (!/^[a-f0-9]{64}$/.test(imageKey)) return notFound();

  const src = (await readIndex()).images.get(imageKey);
  const image = src && decodeTestimonialAvatar(src);
  if (!image) return notFound();

  return new NextResponse(image.bytes, {
    headers: {
      "Content-Type": image.mimeType,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
