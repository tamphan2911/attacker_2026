import {
  CompetitionStage,
  TeamFinalOutcome,
  TeamRound1LockStatus,
  UserRole,
} from "@prisma/client";
import { hash } from "bcryptjs";

import { DEMO_ADMIN_LOGIN_ID, defaultPageContent, mergePageContentWithDefaults, round1TestBanks } from "@/data/site-content";
import { normalizeStudentClassYear } from "@/lib/class-year";
import { prisma } from "@/lib/db";
import {
  getRound1PairingValidationIssue,
  getRound1PairingValidationMessage,
  normalizeRound1QuestionDifficultyValue,
  normalizeRound1QuestionsForApp,
  normalizeRound1QuestionTypeValue,
} from "@/lib/round1";
import { normalizeLocalizedText, pickText } from "@/lib/site";
import {
  deriveRound1TopicsFromBanks,
  isRound1ManagedTopic,
  normalizeRound1TopicName,
  normalizeRound1Topics,
  ROUND1_TOPIC_LIMIT,
  ROUND1_TOPICS_SCOPE,
} from "@/lib/round1-topics";
import { deleteJudgeImageFile, getJudgeImageStorageKeyFromUrl } from "@/server/judge-image-storage";
import { getJudgeLoginIdFromProfileId } from "@/server/judge-account-utils";
import { deleteNewsImageFile, getNewsImageStorageKeyFromUrl } from "@/server/news-image-storage";
import { ensureRound1SubmissionArchive } from "@/server/round1-submission-archive";
import { invalidateSiteDataCache } from "@/server/site-data-cache";
import { restoreTestimonialAvatars } from "@/server/testimonial-avatars";
import type {
  AdminTeamUpdate,
  EditableOrganizerSeasonArchive,
  EditableOrganizerSeasonStory,
  JudgeProfile,
  LocalizedText,
  NewsPost,
  Round1Question,
  SitePageContent,
  SponsorProfile,
  TeamProfile,
  UserProfile,
} from "@/types/site";

import type { ServiceResult } from "@/server/team-service";

type ServiceSuccess<T> = {
  ok: true;
  status: number;
  data: T;
};

type ServiceFailure = {
  ok: false;
  status: number;
  error: string;
};

function ok<T>(data: T, status = 200): ServiceSuccess<T> {
  return { ok: true, status, data };
}

function fail(status: number, error: string): ServiceFailure {
  return { ok: false, status, error };
}

function mapUserRole(role: UserProfile["role"]) {
  switch (role) {
    case "admin":
      return UserRole.ADMIN;
    case "moderator":
      return UserRole.MODERATOR;
    case "supporter":
      return UserRole.SUPPORTER;
    case "judge":
      return UserRole.JUDGE;
    case "student":
    default:
      return UserRole.STUDENT;
  }
}

function createSupporterReferralCode() {
  return `SUP${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

async function createUniqueSupporterReferralCode() {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = createSupporterReferralCode();
    const existing = await prisma.user.findUnique({
      where: { supporterReferralCode: code },
      select: { id: true },
    });

    if (!existing) {
      return code;
    }
  }

  throw new Error("Unable to create a unique supporter referal code.");
}

function mapStage(stage: TeamProfile["stage"]) {
  switch (stage) {
    case "round-2":
      return CompetitionStage.ROUND_2;
    case "round-3":
      return CompetitionStage.ROUND_3;
    case "round-1":
    default:
      return CompetitionStage.ROUND_1;
  }
}

function mapTeamFinalOutcome(outcome?: TeamProfile["finalOutcome"] | null) {
  switch (outcome) {
    case "champion":
      return TeamFinalOutcome.CHAMPION;
    case "runner-up":
      return TeamFinalOutcome.RUNNER_UP;
    case "third-place":
      return TeamFinalOutcome.THIRD_PLACE;
    case "fourth-place":
      return TeamFinalOutcome.FOURTH_PLACE;
    case "emerging-team":
      return TeamFinalOutcome.EMERGING_TEAM;
    default:
      return null;
  }
}

function normalizeOrganizerLoginId(value: string) {
  return value.trim().toLowerCase();
}

function buildOrganizerEmail(loginId: string) {
  return `organizer+${loginId}@internal.attacker.local`;
}

export function buildJudgeEmail(loginId: string) {
  return `judge+${loginId}@internal.attacker.local`;
}

export async function savePageContentByAdmin(
  payload: SitePageContent,
  scope?: string,
): Promise<ServiceResult<{ saved: true }>> {
  const existing = await readPageContent();
  const incomingContent = mergePageContentWithDefaults(payload);
  const nextContent = scope
    ? mergeScopedPageContent(existing, incomingContent, scope)
    : incomingContent;

  if (!nextContent) {
    return fail(400, "Unknown content save scope.");
  }

  if (!scope || scope === "type:home-testimonials") {
    const testimonials = Array.isArray(payload.home?.testimonials)
      ? restoreTestimonialAvatars(nextContent.home.testimonials, existing.home.testimonials)
      : existing.home.testimonials;
    if (!testimonials) {
      return fail(409, "A testimonial photo has changed. Reload the editor and try again.");
    }
    nextContent.home.testimonials = testimonials;
  }

  nextContent.organizer.seasonBadgeLabel = existing.organizer.seasonBadgeLabel;
  nextContent.organizer.seasonStories = existing.organizer.seasonStories;
  nextContent.organizer.seasonArchives = existing.organizer.seasonArchives;

  await prisma.cmsEntry.upsert({
    where: { scope: "site-page-content" },
    update: { payload: JSON.stringify(nextContent) },
    create: {
      scope: "site-page-content",
      payload: JSON.stringify(nextContent),
    },
  });

  invalidateSiteDataCache();
  return ok({ saved: true });
}

function mergeScopedPageContent(
  existing: SitePageContent,
  incoming: SitePageContent,
  scope: string,
): SitePageContent | null {
  const nextContent = mergePageContentWithDefaults(existing);

  switch (scope) {
    case "site-header":
      nextContent.siteHeader = incoming.siteHeader;
      return nextContent;
    case "page:home":
      nextContent.home = incoming.home;
      nextContent.home.heroSlides = existing.home.heroSlides;
      nextContent.home.testimonials = existing.home.testimonials;
      return nextContent;
    case "page:construction":
      nextContent.construction = incoming.construction;
      return nextContent;
    case "page:competition":
      nextContent.competition = incoming.competition;
      nextContent.organizer.header = incoming.organizer.header;
      nextContent.organizer.heroBadges = incoming.organizer.heroBadges;
      nextContent.organizer.heroCard = incoming.organizer.heroCard;
      nextContent.organizer.metrics = incoming.organizer.metrics;
      nextContent.organizer.contentModules = incoming.organizer.contentModules;
      nextContent.organizer.competitionLinkLabel = incoming.organizer.competitionLinkLabel;
      return nextContent;
    case "page:faq":
      nextContent.rules.faq = incoming.rules.faq;
      nextContent.rules.faqQuickAnswersLabel = incoming.rules.faqQuickAnswersLabel;
      nextContent.rules.faqQuickAnswers = incoming.rules.faqQuickAnswers;
      nextContent.rules.faqTopics = incoming.rules.faqTopics;
      nextContent.rules.faqItems = incoming.rules.faqItems;
      return nextContent;
    case "page:rules":
      nextContent.rules = incoming.rules;
      nextContent.rules.faq = existing.rules.faq;
      nextContent.rules.faqQuickAnswersLabel = existing.rules.faqQuickAnswersLabel;
      nextContent.rules.faqQuickAnswers = existing.rules.faqQuickAnswers;
      nextContent.rules.faqTopics = existing.rules.faqTopics;
      nextContent.rules.faqItems = existing.rules.faqItems;
      return nextContent;
    case "page:timeline":
      nextContent.timelinePage = incoming.timelinePage;
      return nextContent;
    case "page:round-1-results":
      nextContent.round1Results = incoming.round1Results;
      return nextContent;
    case "page:finalists":
      nextContent.finalists = incoming.finalists;
      return nextContent;
    case "page:emerging-results":
      nextContent.emergingResults = incoming.emergingResults;
      return nextContent;
    case "page:final-results":
      nextContent.finalResults = incoming.finalResults;
      return nextContent;
    case "page:news":
      nextContent.news = incoming.news;
      return nextContent;
    case "page:forum":
      nextContent.forum = incoming.forum;
      return nextContent;
    case "page:sponsors":
      nextContent.sponsors = incoming.sponsors;
      return nextContent;
    case "page:judges":
      nextContent.judges = incoming.judges;
      return nextContent;
    case "page:auth":
      nextContent.auth = incoming.auth;
      nextContent.auth.registerNote = existing.auth.registerNote;
      nextContent.auth.signinNote = existing.auth.signinNote;
      return nextContent;
    case "page:workspace":
      nextContent.workspace = incoming.workspace;
      nextContent.workspace.noTeamTitle = existing.workspace.noTeamTitle;
      nextContent.workspace.noTeamDescription = existing.workspace.noTeamDescription;
      nextContent.workspace.teamDescription = existing.workspace.teamDescription;
      return nextContent;
    case "page:organizer":
      nextContent.organizer = incoming.organizer;
      return nextContent;
    case "page:contact":
      nextContent.contact = incoming.contact;
      return nextContent;
    case "page:footer":
      nextContent.footer = incoming.footer;
      return nextContent;
    case "type:hero-slides":
      nextContent.home.heroSlides = incoming.home.heroSlides;
      return nextContent;
    case "type:home-testimonials":
      nextContent.home.testimonials = incoming.home.testimonials;
      return nextContent;
    case "type:auth-notes":
      nextContent.auth.registerNote = incoming.auth.registerNote;
      nextContent.auth.signinNote = incoming.auth.signinNote;
      return nextContent;
    case "type:workspace-states":
      nextContent.workspace.noTeamTitle = incoming.workspace.noTeamTitle;
      nextContent.workspace.noTeamDescription = incoming.workspace.noTeamDescription;
      nextContent.workspace.teamDescription = incoming.workspace.teamDescription;
      return nextContent;
    default:
      return null;
  }
}

export async function saveSeasonContentByAdmin(payload: {
  seasonBadgeLabel: LocalizedText;
  seasonStories: EditableOrganizerSeasonStory[];
  seasonArchives: EditableOrganizerSeasonArchive[];
}): Promise<ServiceResult<{ saved: true }>> {
  const currentContent = await readPageContent();
  const nextContent = mergePageContentWithDefaults(currentContent);
  nextContent.organizer.seasonBadgeLabel = normalizeLocalizedText(payload.seasonBadgeLabel);
  nextContent.organizer.seasonStories = payload.seasonStories;
  nextContent.organizer.seasonArchives = payload.seasonArchives;

  await prisma.cmsEntry.upsert({
    where: { scope: "site-page-content" },
    update: { payload: JSON.stringify(nextContent) },
    create: {
      scope: "site-page-content",
      payload: JSON.stringify(nextContent),
    },
  });

  invalidateSiteDataCache();
  return ok({ saved: true });
}

export async function readPageContent() {
  const cmsEntry = await prisma.cmsEntry.findUnique({
    where: { scope: "site-page-content" },
    select: { payload: true },
  });

  return mergePageContentWithDefaults(cmsEntry ? JSON.parse(cmsEntry.payload) : defaultPageContent);
}

const JUDGES_SCOPE = "site-judges";
const SPONSORS_SCOPE = "site-sponsors";

export function getDefaultJudges(): JudgeProfile[] {
  return [];
}

function normalizeJudgeProfile(judge: JudgeProfile): JudgeProfile {
  return {
    ...judge,
    organization: normalizeLocalizedText(judge.organization),
  };
}

export function getJudgeAccountOrganization(judge: JudgeProfile) {
  const organization = normalizeLocalizedText(judge.organization);
  return pickText("en", organization) || pickText("vi", organization);
}

async function ensureJudgeUserForProfile(
  judge: JudgeProfile,
  previousJudgeId?: string,
  options?: { password?: string },
): Promise<ServiceResult<{ userId: string }>> {
  const judgeId = judge.id.trim();
  const loginId = getJudgeLoginIdFromProfileId(judgeId);
  const email = buildJudgeEmail(loginId);
  const nextPassword = options?.password?.trim();

  const conflictingNonJudge = await prisma.user.findFirst({
    where: {
      OR: [{ loginId }, { email }, { judgeProfileId: judgeId }],
      role: { not: UserRole.JUDGE },
    },
    select: { id: true },
  });

  if (conflictingNonJudge) {
    return fail(409, "Another account already uses that judge ID.");
  }

  const existingJudgeUser = await prisma.user.findFirst({
    where: {
      role: UserRole.JUDGE,
      OR: [{ judgeProfileId: previousJudgeId ?? judgeId }, { judgeProfileId: judgeId }],
    },
    select: {
      id: true,
      passwordHash: true,
    },
  });

  const conflictingJudgeUser = await prisma.user.findFirst({
    where: {
      role: UserRole.JUDGE,
      ...(existingJudgeUser ? { id: { not: existingJudgeUser.id } } : {}),
      OR: [{ loginId }, { email }, { judgeProfileId: judgeId }],
    },
    select: { id: true },
  });

  if (conflictingJudgeUser) {
    return fail(409, "Another judge account already uses that judge ID.");
  }

  const baseData = {
    loginId,
    email,
    emailVerifiedAt: new Date(),
    name: judge.name,
    role: UserRole.JUDGE,
    judgeProfileId: judgeId,
    phoneNumber: null,
    studentId: null,
    university: getJudgeAccountOrganization(judge),
    major: judge.role.en || judge.role.vi,
    classYear: "",
    bio: judge.bio.en || judge.bio.vi,
    avatarTone: judge.avatarTone,
    avatarImageSrc: judge.imageSrc || null,
  };

  if (existingJudgeUser) {
    await prisma.user.update({
      where: { id: existingJudgeUser.id },
      data: {
        ...baseData,
        passwordHash: nextPassword
          ? await hash(nextPassword, 12)
          : existingJudgeUser.passwordHash,
      },
    });

    return ok({ userId: existingJudgeUser.id });
  }

  const createdJudgeUser = await prisma.user.create({
    data: {
      ...baseData,
      passwordHash: nextPassword ? await hash(nextPassword, 12) : null,
    },
    select: { id: true },
  });

  return ok({ userId: createdJudgeUser.id });
}

export function getDefaultSponsors(): SponsorProfile[] {
  return [];
}

export function getDefaultRound1Topics() {
  return deriveRound1TopicsFromBanks(round1TestBanks);
}

async function deriveRound1TopicsFromStoredBanks() {
  const banks = await prisma.round1TestBank.findMany({
    select: { questions: true },
    orderBy: { createdAt: "asc" },
  });

  const parsedBanks = banks.map((bank) => {
    try {
      return { questions: normalizeRound1QuestionsForApp(JSON.parse(bank.questions) as Round1Question[]) };
    } catch {
      return { questions: [] };
    }
  });

  return deriveRound1TopicsFromBanks(parsedBanks);
}

export async function readRound1Topics() {
  const cmsEntry = await prisma.cmsEntry.findUnique({
    where: { scope: ROUND1_TOPICS_SCOPE },
    select: { payload: true },
  });

  if (cmsEntry) {
    try {
      return normalizeRound1Topics(JSON.parse(cmsEntry.payload) as string[]).slice(0, ROUND1_TOPIC_LIMIT);
    } catch {
      return getDefaultRound1Topics();
    }
  }

  const storedTopics = await deriveRound1TopicsFromStoredBanks();
  return storedTopics.length ? storedTopics : getDefaultRound1Topics();
}

export async function saveRound1TopicsByAdmin(
  payload: string[],
  options?: { rename?: { from: string; to: string } },
): Promise<ServiceResult<{ saved: true; topics: string[] }>> {
  const topics = normalizeRound1Topics(payload);

  if (topics.length > ROUND1_TOPIC_LIMIT) {
    return fail(400, `Round 1 can have at most ${ROUND1_TOPIC_LIMIT} topics.`);
  }

  await prisma.$transaction(async (tx) => {
    const fromTopic = normalizeRound1TopicName(options?.rename?.from ?? "");
    const toTopic = normalizeRound1TopicName(options?.rename?.to ?? "");

    if (fromTopic && toTopic && fromTopic.toLowerCase() !== toTopic.toLowerCase()) {
      const banks = await tx.round1TestBank.findMany({
        select: { id: true, questions: true },
      });

      for (const bank of banks) {
        let questions: Round1Question[];
        try {
          questions = JSON.parse(bank.questions) as Round1Question[];
        } catch {
          continue;
        }

        const nextQuestions = questions.map((question) =>
          normalizeRound1TopicName(question.topic).toLowerCase() === fromTopic.toLowerCase()
            ? { ...question, topic: toTopic }
            : question,
        );

        if (JSON.stringify(nextQuestions) === JSON.stringify(questions)) {
          continue;
        }

        await tx.round1TestBank.update({
          where: { id: bank.id },
          data: { questions: JSON.stringify(nextQuestions) },
        });
      }
    }

    await tx.cmsEntry.upsert({
      where: { scope: ROUND1_TOPICS_SCOPE },
      update: { payload: JSON.stringify(topics) },
      create: {
        scope: ROUND1_TOPICS_SCOPE,
        payload: JSON.stringify(topics),
      },
    });
  });

  invalidateSiteDataCache();
  return ok({ saved: true, topics });
}

export async function readStoredSponsors() {
  const cmsEntry = await prisma.cmsEntry.findUnique({
    where: { scope: SPONSORS_SCOPE },
    select: { payload: true },
  });

  return cmsEntry ? (JSON.parse(cmsEntry.payload) as SponsorProfile[]) : getDefaultSponsors();
}

export async function saveSponsorsByAdmin(
  payload: SponsorProfile[],
): Promise<ServiceResult<{ saved: true }>> {
  await prisma.cmsEntry.upsert({
    where: { scope: SPONSORS_SCOPE },
    update: { payload: JSON.stringify(payload) },
    create: {
      scope: SPONSORS_SCOPE,
      payload: JSON.stringify(payload),
    },
  });

  invalidateSiteDataCache();
  return ok({ saved: true });
}

export async function readStoredJudges() {
  const cmsEntry = await prisma.cmsEntry.findUnique({
    where: { scope: JUDGES_SCOPE },
    select: { payload: true },
  });

  const judges = cmsEntry ? (JSON.parse(cmsEntry.payload) as JudgeProfile[]) : getDefaultJudges();
  return judges.map(normalizeJudgeProfile);
}

async function saveJudges(judges: JudgeProfile[]) {
  const normalizedJudges = judges.map(normalizeJudgeProfile);

  await prisma.cmsEntry.upsert({
    where: { scope: JUDGES_SCOPE },
    update: { payload: JSON.stringify(normalizedJudges) },
    create: {
      scope: JUDGES_SCOPE,
      payload: JSON.stringify(normalizedJudges),
    },
  });

  invalidateSiteDataCache();
}

export async function createJudgeByAdmin(
  payload: JudgeProfile,
): Promise<ServiceResult<{ judgeId: string }>> {
  const judges = await readStoredJudges();
  const judgeId = payload.id.trim();

  if (!judgeId) {
    return fail(400, "Judge ID is required.");
  }

  if (judges.some((judge) => judge.id === judgeId)) {
    return fail(409, "That judge ID already exists.");
  }

  const normalizedPayload = normalizeJudgeProfile({ ...payload, id: judgeId });
  const accountResult = await ensureJudgeUserForProfile(normalizedPayload);
  if (!accountResult.ok) {
    return accountResult;
  }

  await saveJudges([...judges, normalizedPayload]);
  return ok({ judgeId }, 201);
}

export async function updateJudgeByAdmin(
  actorRole: UserRole,
  judgeId: string,
  payload: JudgeProfile & { accountPassword?: string },
): Promise<ServiceResult<{ judgeId: string }>> {
  const { accountPassword, ...judgeProfilePayload } = payload;
  const judges = await readStoredJudges();
  const existingJudge = judges.find((judge) => judge.id === judgeId);

  if (!existingJudge) {
    return fail(404, "Judge not found.");
  }

  const nextJudgeId = judgeProfilePayload.id.trim();
  if (!nextJudgeId) {
    return fail(400, "Judge ID is required.");
  }

  if (judges.some((judge) => judge.id === nextJudgeId && judge.id !== judgeId)) {
    return fail(409, "That judge ID already exists.");
  }

  if (judgeId !== nextJudgeId && actorRole !== UserRole.ADMIN) {
    return fail(403, "Only admin can change a judge account ID.");
  }

  const nextPassword = accountPassword?.trim();
  if (nextPassword && actorRole !== UserRole.ADMIN) {
    return fail(403, "Only admin can reset a judge account password.");
  }

  if (nextPassword && nextPassword.length < 8) {
    return fail(400, "Judge account password must be at least 8 characters.");
  }

  const normalizedPayload = normalizeJudgeProfile({ ...judgeProfilePayload, id: nextJudgeId });
  const accountResult = await ensureJudgeUserForProfile(
    normalizedPayload,
    judgeId,
    nextPassword ? { password: nextPassword } : undefined,
  );
  if (!accountResult.ok) {
    return accountResult;
  }

  await saveJudges(
    judges.map((judge) => (judge.id === judgeId ? normalizedPayload : judge)),
  );

  if (existingJudge.imageSrc !== payload.imageSrc) {
    const previousStorageKey = getJudgeImageStorageKeyFromUrl(existingJudge.imageSrc);
    if (previousStorageKey) {
      await deleteJudgeImageFile(previousStorageKey).catch(() => {});
    }
  }

  return ok({ judgeId: nextJudgeId });
}

export async function reorderJudgesByAdmin(
  judgeIds: string[],
): Promise<ServiceResult<{ saved: true }>> {
  const judges = await readStoredJudges();
  const existingIds = new Set(judges.map((judge) => judge.id));
  const nextIds = judgeIds.map((judgeId) => judgeId.trim()).filter(Boolean);

  if (nextIds.length !== judges.length || new Set(nextIds).size !== judges.length) {
    return fail(400, "The judge order payload must include every judge exactly once.");
  }

  if (nextIds.some((judgeId) => !existingIds.has(judgeId))) {
    return fail(400, "The judge order payload contains an unknown judge.");
  }

  const judgeById = new Map(judges.map((judge) => [judge.id, judge]));
  await saveJudges(nextIds.map((judgeId) => judgeById.get(judgeId)!));

  return ok({ saved: true });
}

export async function deleteJudgeByAdmin(
  judgeId: string,
): Promise<ServiceResult<{ judgeId: string }>> {
  const judges = await readStoredJudges();
  const existingJudge = judges.find((judge) => judge.id === judgeId);

  if (!existingJudge) {
    return fail(404, "Judge not found.");
  }

  await saveJudges(judges.filter((judge) => judge.id !== judgeId));
  await prisma.user.deleteMany({
    where: {
      judgeProfileId: judgeId,
      role: UserRole.JUDGE,
    },
  });
  const storageKey = getJudgeImageStorageKeyFromUrl(existingJudge.imageSrc);
  if (storageKey) {
    await deleteJudgeImageFile(storageKey).catch(() => {});
  }
  return ok({ judgeId });
}

export async function createNewsPostByAdmin(
  payload: NewsPost,
): Promise<ServiceResult<{ slug: string }>> {
  const existing = await prisma.newsPost.findUnique({
    where: { slug: payload.slug },
    select: { slug: true },
  });

  if (existing) {
    return fail(409, "That article slug already exists.");
  }

  await prisma.newsPost.create({
    data: {
      slug: payload.slug,
      categoryEn: payload.category.en,
      categoryVi: payload.category.vi,
      titleEn: payload.title.en,
      titleVi: payload.title.vi,
      excerptEn: payload.excerpt.en,
      excerptVi: payload.excerpt.vi,
      author: payload.author,
      publishedAt: new Date(`${payload.publishedAt}T00:00:00+07:00`),
      readTime: payload.readTime,
      coverLabelEn: payload.coverLabel.en,
      coverLabelVi: payload.coverLabel.vi,
      coverImageSrc: payload.coverImageSrc,
      coverImageAltEn: payload.coverImageAlt.en,
      coverImageAltVi: payload.coverImageAlt.vi,
      featuredImageSrc: payload.featuredImageSrc || payload.coverImageSrc,
      featuredImageAltEn: payload.featuredImageAlt?.en || payload.coverImageAlt.en,
      featuredImageAltVi: payload.featuredImageAlt?.vi || payload.coverImageAlt.vi,
      highlights: JSON.stringify(payload.highlights),
      content: JSON.stringify(payload.content),
      tags: JSON.stringify(payload.tags),
    },
  });

  invalidateSiteDataCache();
  return ok({ slug: payload.slug }, 201);
}

export async function updateNewsPostByAdmin(
  slug: string,
  payload: NewsPost,
): Promise<ServiceResult<{ slug: string }>> {
  const existing = await prisma.newsPost.findUnique({
    where: { slug },
    select: { slug: true, coverImageSrc: true, featuredImageSrc: true },
  });

  if (!existing) {
    return fail(404, "Article not found.");
  }

  const duplicate = await prisma.newsPost.findFirst({
    where: {
      slug: payload.slug,
      NOT: { slug },
    },
    select: { slug: true },
  });

  if (duplicate) {
    return fail(409, "That article slug already exists.");
  }

  await prisma.newsPost.update({
    where: { slug },
    data: {
      slug: payload.slug,
      categoryEn: payload.category.en,
      categoryVi: payload.category.vi,
      titleEn: payload.title.en,
      titleVi: payload.title.vi,
      excerptEn: payload.excerpt.en,
      excerptVi: payload.excerpt.vi,
      author: payload.author,
      publishedAt: new Date(`${payload.publishedAt}T00:00:00+07:00`),
      readTime: payload.readTime,
      coverLabelEn: payload.coverLabel.en,
      coverLabelVi: payload.coverLabel.vi,
      coverImageSrc: payload.coverImageSrc,
      coverImageAltEn: payload.coverImageAlt.en,
      coverImageAltVi: payload.coverImageAlt.vi,
      featuredImageSrc: payload.featuredImageSrc || payload.coverImageSrc,
      featuredImageAltEn: payload.featuredImageAlt?.en || payload.coverImageAlt.en,
      featuredImageAltVi: payload.featuredImageAlt?.vi || payload.coverImageAlt.vi,
      highlights: JSON.stringify(payload.highlights),
      content: JSON.stringify(payload.content),
      tags: JSON.stringify(payload.tags),
    },
  });

  const nextImageUrls = new Set([payload.coverImageSrc, payload.featuredImageSrc || payload.coverImageSrc]);
  const previousImageUrls = new Set([existing.coverImageSrc, existing.featuredImageSrc].filter(Boolean) as string[]);

  await Promise.all(
    [...previousImageUrls].map(async (imageUrl) => {
      if (nextImageUrls.has(imageUrl)) {
        return;
      }

      const previousStorageKey = getNewsImageStorageKeyFromUrl(imageUrl);
      if (previousStorageKey) {
        await deleteNewsImageFile(previousStorageKey).catch(() => {});
      }
    }),
  );

  invalidateSiteDataCache();
  return ok({ slug: payload.slug });
}

export async function deleteNewsPostByAdmin(slug: string): Promise<ServiceResult<{ slug: string }>> {
  const existing = await prisma.newsPost.findUnique({
    where: { slug },
    select: { slug: true, coverImageSrc: true, featuredImageSrc: true },
  });

  if (!existing) {
    return fail(404, "Article not found.");
  }

  await prisma.newsPost.delete({ where: { slug } });

  const imageUrls = new Set([existing.coverImageSrc, existing.featuredImageSrc].filter(Boolean) as string[]);
  await Promise.all(
    [...imageUrls].map(async (imageUrl) => {
      const storageKey = getNewsImageStorageKeyFromUrl(imageUrl);
      if (storageKey) {
        await deleteNewsImageFile(storageKey).catch(() => {});
      }
    }),
  );

  invalidateSiteDataCache();
  return ok({ slug });
}

export async function updateUserByAdmin(
  actorRole: UserRole,
  userId: string,
  payload: Partial<UserProfile>,
): Promise<ServiceResult<{ userId: string }>> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      studentId: true,
      loginId: true,
      email: true,
      emailVerifiedAt: true,
      supporterReferralCode: true,
    },
  });

  if (!user) {
    return fail(404, "User not found.");
  }

  if (user.loginId === DEMO_ADMIN_LOGIN_ID) {
    return fail(403, "The fixed admin account cannot be edited.");
  }

  if (user.role !== UserRole.STUDENT && user.role !== UserRole.SUPPORTER) {
    if (actorRole !== UserRole.ADMIN) {
      return fail(403, "Only admin can manage organizer accounts.");
    }

    return fail(403, "Organizer accounts are managed from Organizer team.");
  }

  if (payload.role && payload.role !== "student" && payload.role !== "supporter") {
    return fail(403, "Participant records can only change between participant and supporter from this screen.");
  }

  if (payload.role === "supporter" && actorRole !== UserRole.ADMIN) {
    return fail(403, "Only admin can change a participant into a supporter.");
  }

  if (payload.role === "supporter" && user.role !== UserRole.SUPPORTER) {
    const existingMembership = await prisma.teamMember.findUnique({
      where: { userId },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            leaderId: true,
          },
        },
      },
    });

    if (existingMembership?.team.leaderId === userId) {
      return fail(
        409,
        `This user is currently the team leader of ${existingMembership.team.name}. Transfer leadership or remove the team membership before changing this user to supporter.`,
      );
    }

    if (existingMembership) {
      return fail(
        409,
        `This user is currently a member of ${existingMembership.team.name}. Remove the team membership before changing this user to supporter.`,
      );
    }
  }

  const nextEmail = payload.email?.trim().toLowerCase();
  const nextStudentId = payload.studentId?.trim().toLowerCase();
  const nextPhoneNumber = payload.phoneNumber?.trim();

  if (nextEmail && nextEmail !== user.email.toLowerCase()) {
    return fail(403, "Email is fixed after account creation and cannot be changed here.");
  }

  if (nextStudentId) {
    const duplicate = await prisma.user.findFirst({
      where: {
        id: { not: userId },
        OR: [{ studentId: nextStudentId }, { loginId: nextStudentId }],
      },
      select: { id: true },
    });

    if (duplicate) {
      return fail(409, "Another account already uses that student ID.");
    }
  }

  const nextRole = payload.role ? mapUserRole(payload.role) : undefined;
  const nextSupporterReferralCode =
    nextRole === UserRole.SUPPORTER
      ? user.supporterReferralCode ?? await createUniqueSupporterReferralCode()
      : nextRole === UserRole.STUDENT
        ? null
        : undefined;

  await prisma.user.update({
    where: { id: userId },
    data: {
      name: payload.name?.trim(),
      role: nextRole,
      supporterReferralCode: nextSupporterReferralCode,
      studentId: nextStudentId === undefined ? undefined : nextStudentId || null,
      loginId: nextStudentId || undefined,
      phoneNumber: nextPhoneNumber === undefined ? undefined : nextPhoneNumber || null,
      university: payload.university?.trim(),
      major: payload.major?.trim(),
      classYear: payload.classYear === undefined ? undefined : normalizeStudentClassYear(payload.classYear),
      bio: payload.bio?.trim(),
      avatarTone: payload.avatarTone?.trim(),
      avatarImageSrc:
        payload.avatarImageSrc === undefined ? undefined : payload.avatarImageSrc || null,
      emailVerifiedAt:
        payload.emailVerified === undefined
          ? undefined
          : payload.emailVerified
            ? user.emailVerifiedAt ?? new Date()
            : null,
    },
  });

  return ok({ userId });
}

export async function deleteUserByAdmin(
  actorRole: UserRole,
  userId: string,
): Promise<ServiceResult<{ userId: string }>> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, loginId: true },
    });

    if (!user) {
      return fail(404, "User not found.");
    }

    if (user.loginId === DEMO_ADMIN_LOGIN_ID) {
      return fail(403, "The fixed admin account cannot be deleted.");
    }

    if (user.role !== UserRole.STUDENT) {
      if (actorRole !== UserRole.ADMIN) {
        return fail(403, "Only admin can manage organizer accounts.");
      }

      return fail(403, "Organizer accounts are managed from Organizer team.");
    }

    const membership = await tx.teamMember.findUnique({
      where: { userId },
      include: { team: true },
    });

    if (membership?.team.leaderId === userId) {
      await tx.team.delete({
        where: { id: membership.teamId },
      });
    } else if (membership) {
      await tx.teamMember.delete({
        where: { id: membership.id },
      });

      await tx.leadershipTransferRequest.updateMany({
        where: {
          OR: [{ fromUserId: userId }, { toUserId: userId }],
        },
        data: {
          status: "CANCELLED",
          respondedAt: new Date(),
        },
      });
    }

    await tx.user.delete({
      where: { id: userId },
    });

    return ok({ userId });
  });
}

export async function createOrganizerAccountByAdmin(payload: {
  loginId: string;
  name: string;
  password: string;
  role: "admin" | "moderator";
  avatarImageSrc?: string;
}): Promise<ServiceResult<{ userId: string }>> {
  const loginId = normalizeOrganizerLoginId(payload.loginId);
  const name = payload.name.trim();
  const password = payload.password.trim();
  const role = payload.role === "admin" ? UserRole.ADMIN : UserRole.MODERATOR;

  if (!loginId || !name || !password) {
    return fail(400, "Login ID, full name, role, and password are required.");
  }

  const generatedEmail = buildOrganizerEmail(loginId);
  const duplicate = await prisma.user.findFirst({
    where: {
      OR: [{ loginId }, { email: generatedEmail }, { studentId: loginId }],
    },
    select: { id: true },
  });

  if (duplicate) {
    return fail(409, "Another account already uses that login ID.");
  }

  const passwordHash = await hash(password, 12);
  const created = await prisma.user.create({
    data: {
      loginId,
      email: generatedEmail,
      emailVerifiedAt: new Date(),
      passwordHash,
      name,
      role,
      studentId: null,
      phoneNumber: null,
      university: "",
      major: "",
      classYear: "",
      bio: "",
      avatarTone: "from-emerald-500 via-cyan-400 to-blue-400",
      avatarImageSrc: payload.avatarImageSrc?.trim() || null,
    },
    select: { id: true },
  });

  return ok({ userId: created.id }, 201);
}

export async function updateOrganizerAccountByAdmin(
  userId: string,
  payload: {
    loginId: string;
    name: string;
    password?: string;
    avatarImageSrc?: string | null;
  },
): Promise<ServiceResult<{ userId: string }>> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, loginId: true },
  });

  if (!existing) {
    return fail(404, "Organizer account not found.");
  }

  if (existing.role !== UserRole.MODERATOR && existing.role !== UserRole.ADMIN) {
    return fail(403, "Only organizer accounts can be edited here.");
  }

  if (existing.loginId === DEMO_ADMIN_LOGIN_ID) {
    return fail(403, "The fixed admin account cannot be edited here.");
  }

  const loginId = normalizeOrganizerLoginId(payload.loginId);
  const name = payload.name.trim();

  if (!loginId || !name) {
    return fail(400, "Login ID and full name are required.");
  }

  const generatedEmail = buildOrganizerEmail(loginId);
  const duplicate = await prisma.user.findFirst({
    where: {
      id: { not: userId },
      OR: [{ loginId }, { email: generatedEmail }, { studentId: loginId }],
    },
    select: { id: true },
  });

  if (duplicate) {
    return fail(409, "Another account already uses that login ID.");
  }

  const nextPassword = payload.password?.trim();
  await prisma.user.update({
    where: { id: userId },
    data: {
      loginId,
      email: generatedEmail,
      name,
      passwordHash: nextPassword ? await hash(nextPassword, 12) : undefined,
      avatarImageSrc:
        payload.avatarImageSrc === undefined ? undefined : payload.avatarImageSrc || null,
    },
  });

  return ok({ userId });
}

export async function deleteOrganizerAccountByAdmin(
  userId: string,
): Promise<ServiceResult<{ userId: string }>> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, loginId: true },
  });

  if (!existing) {
    return fail(404, "Organizer account not found.");
  }

  if (existing.role !== UserRole.MODERATOR && existing.role !== UserRole.ADMIN) {
    return fail(403, "Only organizer accounts can be deleted here.");
  }

  if (existing.loginId === DEMO_ADMIN_LOGIN_ID) {
    return fail(403, "The fixed admin account cannot be deleted.");
  }

  if (existing.role === UserRole.ADMIN) {
    const adminCount = await prisma.user.count({
      where: { role: UserRole.ADMIN },
    });

    if (adminCount <= 1) {
      return fail(409, "At least one admin account must remain on the system.");
    }
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  return ok({ userId });
}

export async function updateTeamByAdmin(
  teamId: string,
  payload: AdminTeamUpdate,
): Promise<ServiceResult<{ teamId: string }>> {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: {
      members: {
        select: { userId: true },
      },
    },
  });

  if (!team) {
    return fail(404, "Team not found.");
  }

  if (payload.leaderId && !team.members.some((member) => member.userId === payload.leaderId)) {
    return fail(400, "The selected leader must already be a member of the team.");
  }

  if (payload.leaderId) {
    const leader = await prisma.user.findUnique({
      where: { id: payload.leaderId },
      select: { role: true },
    });

    if (!leader || leader.role !== UserRole.STUDENT) {
      return fail(409, "Organizing team members cannot be assigned as team leader.");
    }
  }

  const nextTag = payload.tag?.trim().toUpperCase();
  if (nextTag) {
    const duplicate = await prisma.team.findFirst({
      where: {
        tag: nextTag,
        id: { not: teamId },
      },
      select: { id: true },
    });

    if (duplicate) {
      return fail(409, "That team tag already exists.");
    }
  }

  const nextStage = payload.stage ? mapStage(payload.stage) : team.stage;
  const shouldForceLock = nextStage !== CompetitionStage.ROUND_1;

  await prisma.team.update({
    where: { id: teamId },
    data: {
      name: payload.name?.trim(),
      tag: nextTag,
      avatarTone: payload.avatarTone?.trim(),
      avatarImageSrc:
        payload.avatarImageSrc === undefined ? undefined : payload.avatarImageSrc || null,
      track: payload.track?.trim(),
      bio: payload.bio?.trim(),
      leaderId: payload.leaderId,
      stage: nextStage,
      finalOutcome: payload.finalOutcome === undefined ? undefined : mapTeamFinalOutcome(payload.finalOutcome),
      round1LockStatus: shouldForceLock ? TeamRound1LockStatus.LOCKED : undefined,
      round1LockedAt: shouldForceLock ? team.round1LockedAt ?? new Date() : undefined,
      round1LockDeclinedAt: shouldForceLock ? null : undefined,
      round1LockDeclinedByUserId: shouldForceLock ? null : undefined,
    },
  });

  return ok({ teamId });
}

export async function deleteTeamByAdmin(teamId: string): Promise<ServiceResult<{ teamId: string }>> {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true },
  });

  if (!team) {
    return fail(404, "Team not found.");
  }

  await prisma.team.delete({
    where: { id: teamId },
  });

  return ok({ teamId });
}

export function getDefaultPageContent() {
  return defaultPageContent;
}

function normalizeQuestionForStorage(question: Round1Question) {
  const questionWithoutName = { ...question };
  delete questionWithoutName.name;

  return {
    ...questionWithoutName,
    id: question.id.trim(),
    difficulty: normalizeRound1QuestionDifficultyValue(question.difficulty),
    type: normalizeRound1QuestionTypeValue(question.type),
  };
}

function normalizeRound1QuestionId(value: string | undefined) {
  return value?.trim() ?? "";
}

async function validateRound1QuestionTopic(topic: string) {
  const managedTopics = await readRound1Topics();

  if (managedTopics.length > 0 && !isRound1ManagedTopic(topic, managedTopics)) {
    return fail(400, "Choose a topic from the managed Round 1 topic list.");
  }

  return null;
}

function validateRound1QuestionStructure(question: Round1Question) {
  const pairingIssue = getRound1PairingValidationIssue(question);
  if (pairingIssue) {
    return fail(400, getRound1PairingValidationMessage(pairingIssue).en);
  }

  return null;
}

function isValidRound1QuestionId(value: string) {
  return /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(value);
}

function questionIdEquals(left: string, right: string) {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

function createNextRound1QuestionId(
  bankType: "objective" | "essay",
  questions: Round1Question[],
) {
  const prefix = bankType === "essay" ? "r1e-" : "r1q-";
  const nextIndex =
    questions.reduce((highest, question) => {
      const match = question.id.match(new RegExp(`^${prefix}(\\d+)$`, "i"));
      if (!match) {
        return highest;
      }

      const value = Number.parseInt(match[1] ?? "0", 10);
      return Number.isFinite(value) ? Math.max(highest, value) : highest;
    }, 0) + 1;

  return `${prefix}${String(nextIndex).padStart(2, "0")}`;
}

export async function createRound1QuestionByAdmin(
  bankId: string,
  payload: Round1Question,
): Promise<ServiceResult<{ bankId: string; questionId: string }>> {
  const bank = await prisma.round1TestBank.findUnique({
    where: { id: bankId },
    select: { id: true, bankType: true, questions: true },
  });

  if (!bank) {
    return fail(404, "Round 1 bank not found.");
  }

  const topicError = await validateRound1QuestionTopic(payload.topic);
  if (topicError) {
    return topicError;
  }

  const structureError = validateRound1QuestionStructure(payload);
  if (structureError) {
    return structureError;
  }

  const questions = JSON.parse(bank.questions) as Round1Question[];
  const questionId =
    normalizeRound1QuestionId(payload.id) ||
    createNextRound1QuestionId(
      bank.bankType === "ESSAY" ? "essay" : "objective",
      questions,
    );

  if (!isValidRound1QuestionId(questionId)) {
    return fail(400, "Question ID can only contain letters, numbers, dots, underscores, and hyphens.");
  }

  if (questions.some((question) => questionIdEquals(question.id, questionId))) {
    return fail(409, "Another question in this bank already uses that Question ID.");
  }

  const nextQuestions = [
    ...questions,
    normalizeQuestionForStorage({ ...payload, id: questionId }),
  ];

  await prisma.round1TestBank.update({
    where: { id: bankId },
    data: {
      questionPoolSize: nextQuestions.length,
      questions: JSON.stringify(nextQuestions),
    },
  });

  invalidateSiteDataCache();
  return ok({ bankId, questionId }, 201);
}

export async function updateRound1QuestionByAdmin(
  bankId: string,
  questionId: string,
  payload: Round1Question,
): Promise<ServiceResult<{ bankId: string; questionId: string }>> {
  const bank = await prisma.round1TestBank.findUnique({
    where: { id: bankId },
    select: { id: true, questions: true },
  });

  if (!bank) {
    return fail(404, "Round 1 bank not found.");
  }

  const topicError = await validateRound1QuestionTopic(payload.topic);
  if (topicError) {
    return topicError;
  }

  const structureError = validateRound1QuestionStructure(payload);
  if (structureError) {
    return structureError;
  }

  const questions = JSON.parse(bank.questions) as Round1Question[];
  const questionIndex = questions.findIndex((question) => question.id === questionId);
  if (questionIndex === -1) {
    return fail(404, "Round 1 question not found.");
  }

  const nextQuestionId = normalizeRound1QuestionId(payload.id) || questionId;

  if (!isValidRound1QuestionId(nextQuestionId)) {
    return fail(400, "Question ID can only contain letters, numbers, dots, underscores, and hyphens.");
  }

  if (questions.some((question, index) => index !== questionIndex && questionIdEquals(question.id, nextQuestionId))) {
    return fail(409, "Another question in this bank already uses that Question ID.");
  }

  const nextQuestions = questions.map((question, index) =>
    index === questionIndex
      ? normalizeQuestionForStorage({ ...payload, id: nextQuestionId })
      : question,
  );

  await prisma.round1TestBank.update({
    where: { id: bankId },
    data: {
      questionPoolSize: nextQuestions.length,
      questions: JSON.stringify(nextQuestions),
    },
  });

  invalidateSiteDataCache();
  return ok({ bankId, questionId: nextQuestionId });
}

export async function deleteRound1QuestionByAdmin(
  bankId: string,
  questionId: string,
): Promise<ServiceResult<{ bankId: string; questionId: string }>> {
  const bank = await prisma.round1TestBank.findUnique({
    where: { id: bankId },
    select: { id: true, questions: true },
  });

  if (!bank) {
    return fail(404, "Round 1 bank not found.");
  }

  const questions = JSON.parse(bank.questions) as Round1Question[];
  const questionExists = questions.some((question) => question.id === questionId);
  if (!questionExists) {
    return fail(404, "Round 1 question not found.");
  }

  const nextQuestions = questions.filter((question) => question.id !== questionId);

  await prisma.round1TestBank.update({
    where: { id: bankId },
    data: {
      questionPoolSize: nextQuestions.length,
      questions: JSON.stringify(nextQuestions),
    },
  });

  invalidateSiteDataCache();
  return ok({ bankId, questionId });
}

export async function updateRound1FixedEssayPromptByAdmin(
  bankId: string,
  payload: LocalizedText,
): Promise<ServiceResult<{ bankId: string }>> {
  const promptEn = payload.en.trim();
  const promptVi = payload.vi.trim();

  const bank = await prisma.round1TestBank.findUnique({
    where: { id: bankId },
    select: { id: true, bankType: true },
  });

  if (!bank) {
    return fail(404, "Round 1 bank not found.");
  }

  if (bank.bankType !== "ESSAY") {
    return fail(400, "The fixed Round 1 essay question can only be configured on the essay bank.");
  }

  await prisma.round1TestBank.update({
    where: { id: bankId },
    data: {
      fixedEssayPromptEn: promptEn,
      fixedEssayPromptVi: promptVi,
    },
  });

  invalidateSiteDataCache();
  return ok({ bankId });
}

export async function updateRound1EssayScoreByAdmin(
  submissionId: string,
  payload: {
    essayScore?: number;
    questionScores?: Record<string, number>;
  },
): Promise<
  ServiceResult<{
    submissionId: string;
    essayScore: number | null;
    totalScore: number | null;
    essayQuestionScores: Record<string, number>;
  }>
> {
  const submission = await prisma.round1Submission.findUnique({
    where: { id: submissionId },
    select: { id: true, bankId: true, rightCount: true, objectiveScore: true, essayScore: true, answers: true, isForfeited: true },
  });

  if (!submission) {
    return fail(404, "Round 1 submission not found.");
  }

  if (submission.isForfeited) {
    return fail(409, "This Round 1 attempt was forfeited at the deadline and must remain at zero.");
  }

  const archive = await ensureRound1SubmissionArchive({
    id: submission.id,
    bankId: submission.bankId,
    answers: submission.answers,
    rightCount: submission.rightCount,
    essayScore: submission.essayScore,
  });

  const essayQuestionIds = archive.questions
    .filter((question) => String(question.type ?? "").toLowerCase() === "essay" && question.id)
    .map((question) => String(question.id));

  if (essayQuestionIds.length === 0) {
    return fail(409, "No archived essay questions were found for this Round 1 submission.");
  }

  let nextEssayQuestionScores: Record<string, number> = {};
  let nextEssayScore: number | null = null;
  let nextTotalScore: number | null = null;

  if (typeof payload.essayScore === "number") {
    nextEssayScore = payload.essayScore;
    nextTotalScore = submission.objectiveScore + payload.essayScore;
  } else {
    const submittedQuestionScores = payload.questionScores ?? {};
    const invalidQuestionId = Object.keys(submittedQuestionScores).find(
      (questionId) => !essayQuestionIds.includes(questionId),
    );

    if (invalidQuestionId) {
      return fail(400, "One or more essay scores do not belong to this submission.");
    }

    nextEssayQuestionScores = Object.fromEntries(
      essayQuestionIds.flatMap((questionId) => {
        const value = submittedQuestionScores[questionId];
        return typeof value === "number" && Number.isFinite(value) ? [[questionId, value]] : [];
      }),
    );

    if (Object.keys(nextEssayQuestionScores).length === essayQuestionIds.length) {
      nextEssayScore = Object.values(nextEssayQuestionScores).reduce((total, value) => total + value, 0);
      nextTotalScore = submission.objectiveScore + nextEssayScore;
    }
  }

  await prisma.round1Submission.update({
    where: { id: submissionId },
    data: {
      essayScore: nextEssayScore,
      totalScore: nextTotalScore,
      answers: JSON.stringify({
        questions: archive.questions,
        answers: archive.answers,
        essayQuestionScores: nextEssayQuestionScores,
      }),
    },
  });

  return ok({
    submissionId,
    essayScore: nextEssayScore,
    totalScore: nextTotalScore,
    essayQuestionScores: nextEssayQuestionScores,
  });
}
