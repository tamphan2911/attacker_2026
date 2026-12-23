import assert from "node:assert/strict";
import test from "node:test";

import type { TestimonialItem } from "@/types/site";
import {
  decodeTestimonialAvatar,
  indexTestimonialAvatars,
  projectTestimonialAvatars,
  restoreTestimonialAvatars,
} from "./testimonial-avatars";

const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const gif = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

function testimonial(id: string, avatarImageSrc: string): TestimonialItem {
  return {
    id, avatarImageSrc, name: id, university: "",
    competitionRole: { en: "", vi: "" }, quote: { en: "", vi: "" },
  };
}

const originals = [testimonial("a", png), testimonial("b", gif)];

test("public avatars resolve to only the indexed images and preserve the original bytes", () => {
  const projected = projectTestimonialAvatars(originals);
  const index = indexTestimonialAvatars(originals);
  for (const [i, item] of projected.entries()) {
    assert.match(item.avatarImageSrc, /^\/api\/testimonial-avatars\/[a-f0-9]{64}$/);
    const key = item.avatarImageSrc.split("/").at(-1)!;
    const result = decodeTestimonialAvatar(index.get(key)!);
    assert.ok(result);
    assert.equal(`data:${result.mimeType};base64,${result.bytes.toString("base64")}`, originals[i].avatarImageSrc);
  }
  assert.equal(index.has("0".repeat(64)), false);
  assert.equal(originals[0].avatarImageSrc, png);
});

test("CMS edits preserve originals by ID after reordering and removing rows", () => {
  const [a, b] = projectTestimonialAvatars(originals);
  assert.deepEqual(restoreTestimonialAvatars([b, { ...a, name: "new" }], originals),
    [originals[1], { ...originals[0], name: "new" }]);
  assert.deepEqual(restoreTestimonialAvatars([b], originals), [originals[1]]);
  const replacements = [testimonial("a", gif), testimonial("b", "")];
  assert.deepEqual(restoreTestimonialAvatars(replacements, originals), replacements);
});

test("stale or mismatched CMS references never replace an uploaded photo", () => {
  const [a, b] = projectTestimonialAvatars(originals);
  assert.equal(restoreTestimonialAvatars([a], [testimonial("a", gif)]), null);
  assert.equal(restoreTestimonialAvatars([{ ...a, avatarImageSrc: b.avatarImageSrc }], originals), null);
  assert.equal(restoreTestimonialAvatars([a], []), null);
});

test("only raster data is indexed and mismatched file signatures cannot be served", () => {
  const other = ["", "/local.jpg", "https://example.org/test.jpg", "data:image/svg+xml;base64,PHN2Zy8+"]
    .map((src, i) => testimonial(String(i), src));
  assert.deepEqual(projectTestimonialAvatars(other), other);
  assert.equal(indexTestimonialAvatars(other).size, 0);
  assert.equal(decodeTestimonialAvatar(gif.replace("image/gif", "image/png")), null);
  assert.equal(decodeTestimonialAvatar("data:image/png;base64,PHN2Zy8+"), null);
});
