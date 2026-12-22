import { strict as assert } from "node:assert";
import { test } from "node:test";
import { removalList } from "./cleanup.mjs";

test("only archived season data is eligible for cleanup", () => {
  const targets = [
    "team-submissions/id/report.pdf", "avatar-images/team-example.jpg",
    "news-images/2026.jpg", "sqlite/attacker.db", "sqlite/attacker.db-wal",
  ];
  const retained = [
    "content-images/season.jpg", "hero-slide-images/hero.jpg", "sqlite/other.db",
    "rubrics/rules.pdf", "report-templates/report.docx", "avatar-images/admin.png",
    "news-images/gallery.png", "avatar-images/testimonial.png",
    "team-submissions/../content-images/photo.jpg", "team-submissions/hidden\\file",
  ];
  assert.deepEqual(removalList([...targets, ...retained].map(path => ({ path })), [
    { avatarImageSrc: "/api/avatar-images/admin.png" },
    { seasonArchives: [{ photoSlides: [{ image: "/api/news-images/gallery.png" }] }] },
    { home: { testimonials: [{ avatarImageSrc: "/api/avatar-images/testimonial.png" }] } },
  ]), targets);
});
