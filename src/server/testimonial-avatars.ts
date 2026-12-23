import { createHash } from "node:crypto";

import type { TestimonialItem } from "@/types/site";

const avatarPath = "/api/testimonial-avatars/";
const rasterData = /^data:(image\/(?:jpeg|jpg|png|webp|gif|avif));base64,/i;

function avatarKey({ id, avatarImageSrc }: TestimonialItem) {
  if (typeof id !== "string" || !id || !rasterData.test(avatarImageSrc)) return null;
  // Stable across reorderings. Replacing a photo must change its immutable URL.
  return createHash("sha256").update(id).update("\0").update(avatarImageSrc).digest("hex");
}

export function projectTestimonialAvatars(items: TestimonialItem[]) {
  return items.map((item) => {
    const key = avatarKey(item);
    return key ? { ...item, avatarImageSrc: avatarPath + key } : item;
  });
}

export function restoreTestimonialAvatars(items: TestimonialItem[], existing: TestimonialItem[]) {
  const originals = new Map(existing.map((item) => [item.id, item]));
  const restored: TestimonialItem[] = [];
  for (const item of items) {
    const original = originals.get(item.id);
    const src = item.avatarImageSrc;
    if (src == null) {
      restored.push({ ...item, avatarImageSrc: original?.avatarImageSrc ?? "" });
    } else if (typeof src !== "string") {
      return null;
    } else if (src.includes(avatarPath)) {
      // Never persist a reference to the route in place of its own source.
      const key = original && avatarKey(original);
      if (!original || !key || src !== avatarPath + key) return null;
      restored.push({ ...item, avatarImageSrc: original.avatarImageSrc });
    } else {
      // Includes explicit clears ("") and fresh uploads.
      restored.push(item);
    }
  }
  return restored;
}

export function indexTestimonialAvatars(items: TestimonialItem[]) {
  const index = new Map<string, string>();
  for (const item of items) {
    const key = avatarKey(item);
    if (key) index.set(key, item.avatarImageSrc);
  }
  return index;
}

export function decodeTestimonialAvatar(src: string) {
  const match = rasterData.exec(src);
  if (!match) return null;
  const bytes = Buffer.from(src.slice(match[0].length), "base64");
  const mimeType = match[1].toLowerCase().replace("image/jpg", "image/jpeg");
  const ascii = (start: number, end: number) => bytes.toString("ascii", start, end);
  const valid =
    (mimeType === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
    (mimeType === "image/png" && bytes.toString("hex", 0, 8) === "89504e470d0a1a0a") ||
    (mimeType === "image/webp" && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") ||
    (mimeType === "image/gif" && /^GIF8[79]a$/.test(ascii(0, 6))) ||
    (mimeType === "image/avif" && /^ftypavi[fs]$/.test(ascii(4, 12)));
  return valid ? { bytes, mimeType } : null;
}
