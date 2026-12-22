import assert from "node:assert/strict";
import test from "node:test";

import { isWebsiteAnnouncementReleased } from "@/lib/competition";
import { defaultPageContent, mergePageContentWithDefaults, timelineItems } from "./site-content";
import { rolloverEmailTemplates, rolloverPageContent, rolloverTimeline } from "./season-rollover";

test("the public preview has no sample testimonials, personal rosters or promised sponsor benefits", () => {
  for (const page of [defaultPageContent, mergePageContentWithDefaults(null), rolloverPageContent(null)]) {
    assert.deepEqual(page.home.testimonials, []);
    assert.equal(page.home.heroSlides[0].primaryCta.href, "#challenge-format");
    assert.equal(page.home.heroSlides[1].primaryCta.href, "#prizes");
    assert.equal(page.home.heroSlides[1].secondaryCta.href, "/organizer/seasons/2026");
    assert.equal(page.home.heroSlides[1].secondaryCta.label.en, "2026 winners");
    assert.doesNotMatch(JSON.stringify(page.home.heroSlides.slice(0, 2)), /sponsor|scholarship|tài trợ/i);
    assert.match(page.home.heroSlides[1].eyebrow.vi, /dự kiến/);
    assert.match(page.home.emergingReward.note.en, /6th to 25th/);
    assert.match(page.home.emergingReward.note.vi, /6 đến 25/);
    assert.match(page.organizer.seasonStories.find((story) => story.year === "2026")!.body.vi, /29\/09\/2026/);
    const recap = page.organizer.seasonArchives.find((archive) => archive.year === "2026")!;
    assert.ok(recap.topTeams.every((team) => !team.members.length));
  }
});

test("a missing 2026 archive is created once and kept separate from earlier seasons", () => {
  const content = structuredClone(defaultPageContent);
  const organizer = content.organizer;
  organizer.seasonStories = organizer.seasonStories.filter((story) => story.year !== "2026").reverse();
  organizer.seasonArchives = organizer.seasonArchives.filter((archive) => archive.year !== "2026").reverse();
  organizer.gallerySlides = organizer.gallerySlides.filter((slide) => slide.year !== "2026");
  organizer.seasonStories[0].featuredImage = "/api/hero-slide-images/archive";
  const before = structuredClone(content);
  const next = rolloverPageContent(content);
  assert.deepEqual(content, before);
  assert.deepEqual(next.organizer.seasonArchives.slice(0, -1), organizer.seasonArchives);
  assert.deepEqual(next.organizer.seasonStories.slice(0, -1), organizer.seasonStories);
  assert.equal(next.organizer.seasonStories.at(-1)?.year, "2026");
  assert.equal(next.organizer.gallerySlides.at(-1)?.year, "2026");
  assert.deepEqual(next.organizer.seasonArchives.at(-1)?.topTeams.map((team) => team.name.en),
    ["CocoMelon", "MegaMind", "FinWings", "FixBug", "Robo Trái cây"]);
  assert.ok(!next.organizer.seasonArchives.some((archive) => archive.year === "2027"));
  assert.deepEqual(rolloverPageContent(next), next);
  assert.deepEqual(mergePageContentWithDefaults(next).organizer, next.organizer);
});

test("2026 placeholders are replaced and personal records stay offline", () => {
  const content = structuredClone(defaultPageContent);
  const story = content.organizer.seasonStories.find((entry) => entry.year === "2026")!;
  const archive = content.organizer.seasonArchives.find((entry) => entry.year === "2026")!;
  story.title.en = "Custom Attacker 2026 recap";
  story.featuredImage = "/api/hero-slide-images/featured";
  archive.overviewTitle.en = "The new season page is ready to become the live archive";
  archive.topTeams[0].name.en = "Champion profile";
  archive.topTeams[1].projectDescription.vi = "Bài viết của Ban tổ chức";
  archive.topTeams[1].members = [{ name: "Private participant", university: "", major: "" }];
  archive.photoSlides = [];
  const next = rolloverPageContent(content);
  const published = next.organizer.seasonArchives.find((entry) => entry.year === "2026")!;
  assert.deepEqual(next.organizer.seasonStories.find((entry) => entry.year === "2026"), story);
  assert.ok(!published.overviewTitle.en.includes("ready"));
  assert.equal(published.topTeams[0].name.en, "CocoMelon");
  assert.equal(published.topTeams[1].projectDescription.vi, "Bài viết của Ban tổ chức");
  assert.ok(published.topTeams.every((team) => team.members.length === 0));
  assert.ok(published.photoSlides.length > 0);
  assert.equal(archive.topTeams[1].members.length, 1);
});

test("active copy and artwork change without rewriting links, testimonials or history", () => {
  const content = structuredClone(defaultPageContent);
  content.home.heroSlides[0].image = "/api/hero-slide-images/2026-cover";
  const slide = content.home.heroSlides[1];
  slide.id = "custom-slide";
  slide.title = { en: "Attacker 2026 programme", vi: "Chương trình năm 2026" };
  slide.image = "/api/hero-slide-images/2026-photo";
  slide.primaryCta.href = "/organizer/seasons/2026";
  slide.primaryCta.label = { en: "2026 season", vi: "Mùa giải 2026" };
  content.home.testimonials = [{
    id: "cms-quote",
    quote: { en: "I joined in 2026.", vi: "Tôi tham gia năm 2026." },
    competitionRole: { en: "Participant", vi: "Thí sinh" },
    avatarImageSrc: "/api/avatar-images/example",
    name: "Test",
    university: "UEL",
  }];
  content.finalResults.presentationDateValue.en = "Sep 29, 2026";
  const next = rolloverPageContent(content);
  const [cover, secondary] = next.home.heroSlides;
  assert.equal(cover.image, "/attacker-flight.png");
  assert.equal(cover.title.en, "National student fintech challenge");
  assert.ok(cover.description.vi.length <= 120 && cover.description.en.length <= 120);
  assert.equal(secondary.id, slide.id);
  assert.equal(secondary.title.en, "Attacker 2027 programme");
  assert.equal(secondary.title.vi, "Chương trình năm 2027");
  assert.deepEqual(secondary.primaryCta, slide.primaryCta);
  assert.ok(!secondary.image.includes("2026"));
  assert.deepEqual(next.home.testimonials, content.home.testimonials);
  assert.equal(next.finalResults.presentationDateValue.en, "");
  assert.equal(next.finalResults.presentationDateValue.vi, "");
});

test("the site is open for preview while 2027 dates follow the previous event or staff edits", () => {
  const old = structuredClone(timelineItems);
  const presentation = old.find((item) => item.id === "round-3-final-presentation")!;
  presentation.startDate = presentation.endDate = "2026-07-04";
  const first = old.find((item) => item.id === "round-1-individual-qualifier")!;
  first.startDate = "2026-05-16";
  first.endDate = "2026-05-17";
  const custom = old.find((item) => item.id === "registration-opens")!;
  custom.startDate = "2026-06-14";
  custom.startTime = "09:30";
  const next = rolloverTimeline(old);
  assert.equal(isWebsiteAnnouncementReleased(next, new Date("2026-12-23T00:00:00+07:00")), true);
  assert.equal(next.find((item) => item.id === presentation.id)?.startDate, "2027-09-29");
  assert.equal(next.find((item) => item.id === first.id)?.startDate, "2027-07-01");
  assert.equal(next.find((item) => item.id === custom.id)?.startDate, "2027-06-14");
  assert.equal(next.find((item) => item.id === custom.id)?.startTime, "09:30");
  assert.ok(next.filter((item) => item.id !== "website-announcement").every((item) =>
    item.startDate.startsWith("2027-") && item.endDate.startsWith("2027-")));
  assert.deepEqual(rolloverTimeline(next), next);
  assert.equal(presentation.startDate, "2026-07-04");
});

test("bilingual mail templates retain destinations and merge fields", () => {
  const link = "https://attacker2026.uel.edu.vn/organizer/seasons/2026";
  const templates = { subject: { en: "Attacker 2026 {{name}} " + link, vi: "Mùa 2026 contact-2026@uel.edu.vn" } };
  assert.deepEqual(rolloverEmailTemplates(templates), {
    subject: { en: "Attacker 2027 {{name}} " + link, vi: "Mùa 2027 contact-2026@uel.edu.vn" },
  });
});
