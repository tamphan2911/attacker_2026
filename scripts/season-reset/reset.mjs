// Manual, one-off operation. Never import this entry point at application startup.
import { realpath, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { PrismaClient } from "@prisma/client";
import { connection } from "../season-archive/database.mjs";
import { assertVerified, readJson, saveJson } from "../season-archive/verify.mjs";
import { rolloverEmailTemplates, rolloverPageContent, rolloverTimeline } from "../../src/data/season-rollover.ts";
import { cmsDigest, digest, fingerprint, lockAndCheckCatalog, markerScope, removalList } from "./cleanup.mjs";

// Explicit child-first allowlist. No TRUNCATE CASCADE or deletion of arbitrary
// tables discovered at runtime. A changed schema calls for another review.
const clear = [
  "Round1AiEssayScoringJob", "Round2AiReportScoringJob", "EmergingAiReportScoringJob",
  "Round1AiEssayReview", "Round1JudgeReview", "Round2AiReportReview", "TeamSubmissionJudgeReview",
  "Round2TeamJudgeAssignment", "Round1ExamAttempt", "Round1Submission", "TeamSubmission",
  "Round1TeamLockRequest", "LeadershipTransferRequest", "TeamInvitation", "TeamMember", "Team",
  "ForumReply", "ForumThread", "DirectMessage", "MessageParticipant", "MessageConversation",
  "UserActionToken", "VerificationToken", "Session",
];
const known = [...clear, "Account", "User", "Round1TestBank", "CmsEntry", "NewsPost", "_prisma_migrations"];
const participant = { role: { in: ["STUDENT", "SUPPORTER"] } };
const organizer = { role: { in: ["ADMIN", "MODERATOR"] } };
const start = new Date("2026-01-01T00:00:00+07:00");
const end = new Date("2027-01-01T00:00:00+07:00");
const oldNews = { publishedAt: { gte: start, lt: end } };
const rollback = new Error("Local rehearsal completed");

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

export async function prepare(tx, archive) {
  const cms = await tx.cmsEntry.findMany();
  const entries = new Map(cms.map(entry => [entry.scope, JSON.parse(entry.payload)]));
  requireCondition(!entries.has(markerScope), "2027 rollover already recorded");
  const roles = await tx.user.groupBy({ by: ["role"], _count: true });
  const counts = Object.fromEntries(roles.map(group => [group.role, group._count]).sort());
  requireCondition(counts.ADMIN && counts.STUDENT, "Expected both administrator and participant accounts");
  requireCondition(!await tx.user.count({ where: { ...participant, createdAt: { gte: end } } }) &&
    !await tx.team.count({ where: { createdAt: { gte: end } } }) &&
    !await tx.teamSubmission.count({ where: { submittedAt: { gte: end } } }) &&
    !await tx.round1Submission.count({ where: { submittedAt: { gte: end } } }),
  "Found activity from a new season. This script only resets the closed 2026 season.");

  const page = rolloverPageContent(entries.get("site-page-content") ?? null);
  const timeline = rolloverTimeline(entries.get("site-timeline-items") ?? []);
  requireCondition(page.organizer.seasonArchives.some(item => item.year === "2026") &&
    timeline.some(item => item.id === "registration-opens" && item.startDate.startsWith("2027-")),
  "Expected the 2026 season archive and a 2027 registration date");
  const updates = new Map([["site-page-content", page], ["site-timeline-items", timeline]]);
  if (entries.has("system-email-templates")) {
    updates.set("system-email-templates", rolloverEmailTemplates(entries.get("system-email-templates")));
  }
  const retainedNews = await tx.newsPost.findMany({ where: { NOT: oldNews } });
  const staff = await tx.user.findMany({ where: { NOT: participant }, select: { avatarImageSrc: true } });
  const retained = [staff, retainedNews, ...new Map([...entries, ...updates]).values()];
  const remove = removalList(archive.files, retained);
  const plan = {
    version: 1, archive: archive.dump.sha256, cms: digest([...updates]), counts,
    newsToRemove: await tx.newsPost.count({ where: oldNews }),
    files: archive.files, remove,
  };
  return { updates, plan, retainedNews };
}

async function staffFingerprint(tx) {
  const users = await tx.user.findMany({
    where: organizer, select: { id: true, email: true, loginId: true, passwordHash: true, role: true },
    orderBy: { id: "asc" },
  });
  const accounts = await tx.account.findMany({
    where: { user: organizer }, orderBy: [{ provider: "asc" }, { providerAccountId: "asc" }],
  });
  return digest([users, accounts]);
}

export async function reset(tx, archive, { plan, updates, retainedNews }) {
  const staff = await staffFingerprint(tx);
  for (const name of clear) {
    await tx.$executeRawUnsafe('DELETE FROM public."' + name + '"');
  }
  await tx.account.deleteMany({ where: { user: { NOT: organizer } } });
  await tx.user.deleteMany({ where: participant });
  await tx.user.updateMany({
    where: { role: "JUDGE" }, data: { passwordHash: null },
  });
  await tx.user.updateMany({
    where: { OR: [{ referredByCode: { not: null } }, { referredBySupporterId: { not: null } }] },
    data: { referredByCode: null, referredBySupporterId: null },
  });
  await tx.newsPost.deleteMany({ where: oldNews });
  await tx.round1TestBank.updateMany({
    where: { status: "ACTIVE" }, data: { status: "DRAFT", publishedAt: null },
  });
  for (const [scope, value] of updates) {
    const payload = JSON.stringify(value);
    await tx.cmsEntry.upsert({ where: { scope }, create: { scope, payload }, update: { payload } });
  }

  const tables = await fingerprint(tx, archive.tables);
  requireCondition(tables.every(t => !clear.includes(t.table) || t.rows === 0),
    "Season data remains after cleanup");
  requireCondition(staff === await staffFingerprint(tx), "Organizer access changed unexpectedly");
  requireCondition(!await tx.user.count({ where: participant }) &&
    !await tx.user.count({ where: { role: "JUDGE", passwordHash: { not: null } } }) &&
    !await tx.account.count({ where: { user: { NOT: organizer } } }) &&
    !await tx.round1TestBank.count({ where: { status: "ACTIVE" } }) &&
    await tx.newsPost.count() === retainedNews.length, "Unexpected post-reset state");

  const cms = await tx.cmsEntry.findMany({ orderBy: { scope: "asc" } });
  for (const [scope, value] of updates) {
    requireCondition(cms.find(item => item.scope === scope)?.payload === JSON.stringify(value),
      "Expected CMS changes were not saved");
  }
  await tx.cmsEntry.create({
    data: { scope: markerScope, payload: JSON.stringify({ planHash: digest(plan), tables, cmsHash: cmsDigest(cms) }) },
  });
}

async function main([directory, mode = "--dry-run", ...extra]) {
  requireCondition(directory && path.isAbsolute(directory) && extra.length === 0 &&
    ["--dry-run", "--rehearse-local", "--apply"].includes(mode),
  "Usage: node --import tsx scripts/season-reset/reset.mjs ABSOLUTE_ARCHIVE_DIR [--rehearse-local|--apply]");
  const root = await realpath(directory);
  const repo = await realpath(fileURLToPath(new URL("../../", import.meta.url)));
  requireCondition(root !== repo && !root.startsWith(repo + path.sep) && root !== path.parse(root).root,
    "Use a private archive outside the repository");
  const local = mode === "--rehearse-local";
  const apply = mode === "--apply";
  const archive = await assertVerified(root);
  requireCondition(archive.tables.every(t => t.schema === "public" && known.includes(t.table)) &&
    known.every(name => archive.tables.some(t => t.table === name)) &&
    ["Team", "TeamSubmission"].every(name => archive.tables.some(t => t.table === name && t.rows > 0)),
  "Unexpected 2026 schema or no team submissions");

  connection(local); // Enforce the same transport and local-restore restrictions as the archive command.
  const url = new URL(local ? process.env.RESTORE_DATABASE_URL : process.env.DATABASE_URL);
  const destination = {
    host: url.hostname, port: Number(url.port || 5432), database: decodeURIComponent(url.pathname.slice(1)),
  };
  requireCondition(isDeepStrictEqual(destination, archive.source) !== local, "Database/backup target mismatch");
  requireCondition(![...url.searchParams.keys()].some(k => !["schema", "sslmode"].includes(k)) &&
    (url.searchParams.get("schema") ?? "public") === "public", "Unexpected PostgreSQL URL parameters");
  if (!url.searchParams.has("sslmode")) {
    url.searchParams.set("sslmode", destination.host === "127.0.0.1" ? "disable" : "require");
  }
  let preview;
  if (apply) {
    preview = await readJson(root, "cleanup-preview.json");
    const rehearsal = await readJson(root, "rehearsal.json");
    const preflight = await stat(path.join(root, "volume-preflight.json"));
    requireCondition(rehearsal.planHash === digest(preview), "Rehearsal and dry run differ");
    requireCondition(preflight.mtimeMs >= (await stat(path.join(root, "cleanup-preview.json"))).mtimeMs &&
      isDeepStrictEqual(await readJson(root, "volume-preflight.json"), archive.files),
    "A fresh volume inventory matching the backup is required after the dry run");
  }

  const prisma = new PrismaClient({ datasourceUrl: url.toString() });
  let plan;
  try {
    await prisma.$transaction(async tx => {
      if (!local && !apply) await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
      await lockAndCheckCatalog(tx, archive.tables, apply || local);
      requireCondition(isDeepStrictEqual(await fingerprint(tx, archive.tables), archive.tables),
        "Database changed since backup. Capture and verify a new archive.");
      const prepared = await prepare(tx, archive);
      plan = prepared.plan;
      if (apply) requireCondition(isDeepStrictEqual(plan, preview), "Dry run no longer matches");
      if (local || apply) await reset(tx, archive, prepared);
      if (local) throw rollback;
    }, { timeout: 180_000 });
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    await prisma.$disconnect();
  }
  if (local) await saveJson(root, "rehearsal.json", { planHash: digest(plan) });
  if (!local && !apply) await saveJson(root, "cleanup-preview.json", plan);
  console.log(JSON.stringify({
    mode, committed: apply, planHash: digest(plan), rolesBefore: plan.counts,
    rowsToClear: Object.fromEntries(archive.tables.filter(t => clear.includes(t.table)).map(t => [t.table, t.rows])),
    newsToRemove: plan.newsToRemove, filesForSeparateCleanup: plan.remove.length,
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2)).catch(error => {
  // Prisma errors can include database connection strings or user records.
  console.error(error.name?.startsWith("Prisma") ? "PostgreSQL operation failed " + (error.code ?? "") :
    error instanceof SyntaxError ? "Malformed JSON in archive or CMS" : error.message);
  process.exitCode = 1;
});
