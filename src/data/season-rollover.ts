import { season2026Archive, season2026Gallery, season2026Story } from "./season-2026";
import { defaultPageContent, mergePageContentWithDefaults, timelineItems } from "./site-content";
import type { SitePageContent, TimelineItem } from "@/types/site";

// Run once against backed-up CMS entries. Do not rewrite the organizer's subsequent edits on read.
function updateCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, (key, entry) => {
    if ((key === "en" || key === "vi") && typeof entry === "string") {
      // Leave URLs, image keys and email addresses intact.
      return entry.replace(/https?:\/\/\S+|\/[a-z][^\s]*|\S+@\S+|\b2026\b/gi, (match) =>
        match === "2026" ? "2027" : match,
      );
    }
    return entry;
  })) as T;
}

export function rolloverEmailTemplates(templates: unknown) {
  return updateCopy(templates);
}

// The original demo calendar differed from the dates actually used in 2026.
// Only replace matching seed ranges. Keep staff edits and any specific times.
const demoDates: Record<string, [string, string]> = {
  "registration-opens": ["2026-04-06", "2026-05-10"],
  "info-session-team-clinic": ["2026-04-18", "2026-04-18"],
  "registration-deadline-team-lock": ["2026-05-10", "2026-05-10"],
  "round-1-individual-qualifier": ["2026-05-16", "2026-05-17"],
  "round-1-top-50-announcement": ["2026-05-24", "2026-05-24"],
  "round-2-report-submission": ["2026-05-25", "2026-06-08"],
  "round-2-top-5-announcement": ["2026-06-20", "2026-06-20"],
  "round-3-final-report-submission": ["2026-06-21", "2026-06-28"],
  "round-3-final-presentation": ["2026-07-04", "2026-07-04"],
  "round-3-emerging-awards-announcement": ["2026-09-10", "2026-09-10"],
};

export function rolloverTimeline(items: TimelineItem[]) {
  return timelineItems.map((fallback) => {
    const stored = items.find((item) => item.id === fallback.id);
    if (!stored || fallback.id === "website-announcement") {
      return structuredClone(fallback);
    }

    const next = updateCopy({ ...fallback, ...stored });
    const seed = demoDates[stored.id];
    if (seed && stored.startDate === seed[0] && stored.endDate === seed[1]) {
      next.startDate = fallback.startDate;
      next.endDate = fallback.endDate;
      if (stored.id === "round-3-final-presentation") {
        next.location = structuredClone(fallback.location);
      }
    } else {
      next.startDate = next.startDate.replace(/^2026-/, "2027-");
      next.endDate = next.endDate.replace(/^2026-/, "2027-");
    }
    return next;
  });
}

function ensureYear<T extends { year: string }>(items: T[], fallback: T): T {
  const existing = items.find((item) => item.year === fallback.year);
  if (existing) return existing;
  const result = structuredClone(fallback);
  items.push(result);
  return result;
}

function completeArchive(organizer: SitePageContent["organizer"]) {
  const story = ensureYear(organizer.seasonStories, season2026Story);
  if (!story.image || story.image === "/theme-feature-2.jpg") {
    story.image = season2026Story.image;
    story.featuredImage ||= season2026Story.featuredImage;
  }
  if (!story.title.en.trim() || story.title.en.startsWith("This season reframes Attacker")) {
    const { image, featuredImage } = story;
    Object.assign(story, structuredClone(season2026Story), { image, featuredImage });
  }

  const archive = ensureYear(organizer.seasonArchives, season2026Archive);
  if (!archive.overviewTitle.en.trim() || archive.overviewTitle.en.startsWith("The new season page is ready")) {
    archive.overviewTitle = structuredClone(season2026Archive.overviewTitle);
    archive.overview = structuredClone(season2026Archive.overview);
    archive.stats = structuredClone(season2026Archive.stats);
  }
  // The public recap includes teams and projects. Individual records stay in the offline archive.
  const teams = archive.topTeams ?? [];
  archive.topTeams = season2026Archive.topTeams.map((published) => {
    const team = teams.find((candidate) =>
      candidate.name.en.trim().toLowerCase() === published.name.en.toLowerCase(),
    );
    if (!team) return structuredClone(published);
    return { ...team, rank: structuredClone(published.rank), members: [] };
  });
  if (!archive.photoSlides?.some((slide) => slide.image && !slide.image.startsWith("/theme-"))) {
    archive.photoSlides = structuredClone(season2026Archive.photoSlides);
  }

  const gallery = ensureYear(organizer.gallerySlides, season2026Gallery);
  if (gallery.title.en.startsWith("The 2026 direction should feel cleaner")) {
    Object.assign(gallery, structuredClone(season2026Gallery));
  }
}

export function rolloverPageContent(content: Partial<SitePageContent> | null): SitePageContent {
  const previous = mergePageContentWithDefaults(content);
  // The archive is editorial content, independent from the active competition and its participants.
  const { organizer, home } = previous;
  const next = updateCopy(previous);
  next.home.testimonials = home.testimonials;
  next.organizer = organizer;
  completeArchive(organizer);

  const defaults = structuredClone(defaultPageContent);
  if (organizer.header.description.en.startsWith("This page now introduces the competition")) {
    organizer.header.description = defaults.organizer.header.description;
  }
  if (organizer.header.title.en.startsWith("Attacker is a student fintech competition")) {
    organizer.header.title = defaults.organizer.header.title;
  }
  if (organizer.contentModules.description.en.startsWith("Use this area to show")) {
    organizer.contentModules.description = defaults.organizer.contentModules.description;
  }
  if (organizer.contentModules.title.en.startsWith("Each season helped Attacker")) {
    organizer.contentModules.title = defaults.organizer.contentModules.title;
  }
  if (organizer.metrics[1]?.label.en === "student builders reached" && organizer.metrics[1].value === "1,200+") {
    organizer.metrics = defaults.organizer.metrics;
  }

  next.siteHeader.brandLogoImage = defaults.siteHeader.brandLogoImage;
  next.siteHeader.brandLogoLightImage = defaults.siteHeader.brandLogoLightImage;
  next.siteHeader.brandLogoDarkImage = defaults.siteHeader.brandLogoDarkImage;
  next.footer.brandLogoImage = defaults.footer.brandLogoImage;
  next.footer.snapshotItems = next.footer.snapshotItems.map((item) =>
    item.label.en === "Timeline" ? defaults.footer.snapshotItems[2] : item,
  );

  // Uploaded 2026 banners often contain dates baked into the image. Use neutral
  // artwork for each retained CMS slide, keeping the slide IDs and link targets.
  const [cover, rewards, schedule] = defaults.home.heroSlides;
  if (next.home.heroSlides.length === 0) next.home.heroSlides = defaults.home.heroSlides;
  next.home.heroSlides = next.home.heroSlides.map((slide, index) => {
    // Links to past seasons must keep their historical year in both languages.
    const previousSlide = home.heroSlides[index];
    for (const cta of ["primaryCta", "secondaryCta"] as const) {
      if (previousSlide?.[cta].href.startsWith("/organizer/seasons/")) {
        slide[cta] = previousSlide[cta];
      }
    }
    if (index === 0) {
      return {
        ...slide,
        image: cover.image,
        title: cover.title,
        eyebrow: cover.eyebrow,
        description: cover.description,
      };
    }
    if (slide.title.en === "From May registration to a July final-round defense") {
      return { ...schedule, id: slide.id, primaryCta: slide.primaryCta, secondaryCta: slide.secondaryCta };
    }
    return { ...slide, image: index % 2 === 1 ? rewards.image : schedule.image };
  });

  next.timelinePage.diagramEyebrow = defaults.timelinePage.diagramEyebrow;
  next.timelinePage.diagramHint = defaults.timelinePage.diagramHint;
  next.finalResults.presentationDayLabel = defaults.finalResults.presentationDayLabel;
  // An empty override uses the live admin timeline for date and venue.
  next.finalResults.presentationDateValue = defaults.finalResults.presentationDateValue;
  next.finalResults.presentationPlaceValue = defaults.finalResults.presentationPlaceValue;
  return next;
}
