import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  draftPlacements,
  matchesReview,
  orderedPlacements,
  type FinalPublication,
  type FinalPublicationStatus,
  type PublicFinalResults,
} from "@/lib/final-results";
import { readRound2FinalistResults } from "@/server/round2-finalists";
import { mapTeamFinalOutcome } from "@/server/site-serializers";

// Independent of the editable CMS copy and the previous season's archive.
const scope = "final-results:2027";
const placements = z.array(z.object({
  id: z.string().min(1),
  outcome: z.enum(["champion", "runner-up", "third-place", "fourth-place"]),
})).length(5);
const publication = z.object({ publishedAt: z.iso.datetime(), placements });
export const publicationChange = z.discriminatedUnion("action", [
  z.object({ action: z.literal("publish"), placements }),
  z.object({ action: z.literal("unpublish"), publishedAt: z.iso.datetime() }),
]);

type Reader = Pick<Prisma.TransactionClient, "team" | "teamSubmission" | "cmsEntry">;

export function parsePublication(payload: string): FinalPublication | null {
  try {
    const parsed = publication.safeParse(JSON.parse(payload));
    if (!parsed.success) return null;
    const sorted = orderedPlacements(parsed.data.placements);
    return sorted && { publishedAt: parsed.data.publishedAt, placements: sorted };
  } catch {
    return null;
  }
}

async function readFinalPublication(db: Reader = prisma) {
  const entry = await db.cmsEntry.findUnique({ where: { scope }, select: { payload: true } });
  return entry ? parsePublication(entry.payload) : null;
}

// Workspace/search must suppress incomplete standings just like the public page.
export async function readPublishedPlacements(db: Reader = prisma) {
  const published = await readFinalPublication(db);
  if (!published) return [];
  const ids = published.placements.map(p => p.id);
  const count = await db.team.count({ where: { id: { in: ids } } });
  return count === ids.length ? published.placements : [];
}

async function readDraft(db: Reader, now: Date) {
  const results = await readRound2FinalistResults(now, db);
  if (!results.released || !results.finalists.length) return [];
  const rows = await db.team.findMany({
    where: { id: { in: results.finalists.map(team => team.id) } },
    select: { id: true, name: true, tag: true, finalOutcome: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  return rows.map(team => ({ ...team, finalOutcome: mapTeamFinalOutcome(team.finalOutcome) }));
}

export async function readFinalPublicationStatus(): Promise<FinalPublicationStatus> {
  const [finalists, published] = await Promise.all([readDraft(prisma, new Date()), readFinalPublication()]);
  return { finalists, published, ready: !!draftPlacements(finalists) };
}

export async function changeFinalPublication(
  change: z.infer<typeof publicationChange>,
  client: Pick<typeof prisma, "$transaction"> = prisma,
) {
  try {
    return await client.$transaction(async db => {
      const existing = await db.cmsEntry.findUnique({ where: { scope }, select: { id: true, payload: true } });
      if (change.action === "unpublish") {
        if (!existing || parsePublication(existing.payload)?.publishedAt !== change.publishedAt) return false;
        const deleted = await db.cmsEntry.deleteMany({ where: { id: existing.id, scope } });
        return deleted.count === 1;
      }
      if (existing) return false;
      const now = new Date();
      const draft = draftPlacements(await readDraft(db, now));
      if (!draft || !matchesReview(draft, change.placements)) return false;
      const snapshot: FinalPublication = { publishedAt: now.toISOString(), placements: draft };
      await db.cmsEntry.create({ data: { scope, payload: JSON.stringify(snapshot) } });
      return true;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    // Concurrent publishes/withdrawals must be reviewed again, never overwrite an award.
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code)) return false;
    throw error;
  }
}

// Only the official placement IDs can reach this query. Do not serialize workspace
// users, raw team records, unpublished outcomes, scores or contact details here.
export async function readPublicFinalResults(db: Reader = prisma): Promise<PublicFinalResults | null> {
  const published = await readFinalPublication(db);
  if (!published) return null;
  const teams = await db.team.findMany({
    where: { id: { in: published.placements.map(p => p.id) } },
    select: {
      id: true, name: true, tag: true, track: true, bio: true, avatarTone: true, avatarImageSrc: true,
      leader: { select: { name: true } },
      members: {
        orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
        take: 5,
        select: { user: { select: { name: true, university: true, avatarTone: true, avatarImageSrc: true } } },
      },
    },
  });
  const standings: PublicFinalResults = { publishedAt: published.publishedAt, teams: [] };
  for (const { id, outcome } of published.placements) {
    const team = teams.find(row => row.id === id);
    if (!team) return null;
    standings.teams.push({
      id, outcome, name: team.name, tag: team.tag, track: team.track, bio: team.bio,
      avatarTone: team.avatarTone, avatarImageSrc: team.avatarImageSrc || undefined,
      leaderName: team.leader.name,
      members: team.members.map(({ user }) => ({
        name: user.name, university: user.university, avatarTone: user.avatarTone,
        avatarImageSrc: user.avatarImageSrc || undefined,
      })),
    });
  }
  return standings;
}
