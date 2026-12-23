import assert from "node:assert/strict";
import test from "node:test";
import { TeamFinalOutcome } from "@prisma/client";
import type { prisma } from "@/lib/db";
import { changeFinalPublication as change, parsePublication, readPublicFinalResults, readPublishedPlacements } from "./final-results";
import { serializeAdminTeam, serializeTeam } from "./site-serializers";
import type { FinalPlacement } from "@/lib/final-results";

const outcomes: FinalPlacement[] = ["champion", "runner-up", "third-place", "fourth-place", "fourth-place"];
const placements = outcomes.map((outcome, i) => ({ id: String(i), outcome }));

test("malformed, incomplete and duplicate announcements fail closed", () => {
  const publishedAt = new Date().toISOString();
  assert.equal(parsePublication("not json"), null);
  for (const invalid of [[], placements.slice(1), [...placements.slice(0, 4), placements[3]]]) {
    assert.equal(parsePublication(JSON.stringify({ publishedAt, placements: invalid })), null);
  }
});

test("participant and search data exclude private results. Staff can edit drafts", () => {
  const team = {
    id: "a", members: [], finalOutcome: TeamFinalOutcome.CHAMPION, finalScore: 50,
    finalScoreUpdatedAt: new Date(), createdAt: new Date(),
  } as unknown as Parameters<typeof serializeTeam>[0];
  const participant = serializeTeam(team);
  assert.equal(participant.finalOutcome, undefined);
  assert.equal(participant.draftFinalOutcome, undefined);
  assert.equal(participant.finalScore, undefined);
  assert.equal(participant.finalScoreUpdatedAt, undefined);
  assert.equal(serializeAdminTeam(team).draftFinalOutcome, "champion");
  assert.equal(serializeAdminTeam(team).finalOutcome, undefined);
});

test("the organizer publishes a complete reviewed list. Edits stay private until re-publication", async () => {
  let stored: { id: string; payload: string } | null = null;
  let eligible = false;
  let removed = false;
  const scores = [1, 5, 3, 4, 2, 0];
  const entries = scores.map((score, i) => ({
    id: String(i), name: "Team " + i, tag: "T" + i, track: "", bio: "", avatarTone: "",
    leader: { name: "Leader" }, finalScore: score, leaderId: "private",
    finalOutcome: [TeamFinalOutcome.CHAMPION, TeamFinalOutcome.RUNNER_UP,
      TeamFinalOutcome.THIRD_PLACE, TeamFinalOutcome.FOURTH_PLACE,
      TeamFinalOutcome.FOURTH_PLACE, TeamFinalOutcome.CHAMPION][i],
    members: [{ user: { name: "Member", university: "University", avatarTone: "", email: "private@example.org" } }],
  }));
  const db = {
    cmsEntry: {
      findUnique: async ({ where }: { where: { scope: string } }) => {
        if (where.scope === "final-results:2027") return stored;
        return { payload: JSON.stringify([{ id: "round-2-top-5-announcement",
          startDate: eligible ? "2020-01-01" : "2099-01-01", startTime: "00:00" }]) };
      },
      create: async ({ data }: { data: { payload: string } }) => { stored = { id: "1", payload: data.payload }; },
      deleteMany: async () => { stored = null; return { count: 1 }; },
    },
    teamSubmission: {
      findMany: async () => entries.map((team, i) => ({
        teamId: team.id, team, version: 1, submittedAt: new Date(),
        judgeReviews: [1, 2].map(() => ({ judgeUser: { role: "JUDGE" }, score: 95 - i, scoredAt: new Date() })),
      })),
    },
    team: {
      count: async () => removed ? 4 : 5,
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        entries.filter(team => where.id.in.includes(team.id) && !(removed && team.id === "4")).reverse(),
    },
  };
  const client = { $transaction: (run: (tx: typeof db) => Promise<boolean>) => run(db) };
  const changeFinalPublication = (action: Parameters<typeof change>[0]) =>
    change(action, client as unknown as typeof prisma);
  const read = () => readPublicFinalResults(db as unknown as typeof prisma);
  const publish = () => changeFinalPublication({ action: "publish", placements });
  assert.equal(await read(), null);
  assert.equal(await publish(), false, "Round 2 finalists are not released");
  eligible = true;
  assert.equal(await changeFinalPublication({ action: "publish",
    placements: [{ id: "5", outcome: "champion" }, ...placements.slice(1)] }), false, "Emerging team");
  assert.equal(await read(), null, "even complete drafts are not published");
  assert.equal(await publish(), true);
  const published = await read();
  assert.ok(published);
  assert.deepEqual(await readPublishedPlacements(db as unknown as typeof prisma), placements);
  assert.deepEqual(published.teams.map(({ id, outcome }) => ({ id, outcome })), placements);
  assert.doesNotMatch(JSON.stringify(published), /private|finalScore|email|leaderId|Team 5/);
  assert.equal(await publish(), false);
  entries[0].finalOutcome = TeamFinalOutcome.RUNNER_UP;
  assert.deepEqual(await read(), published);
  removed = true;
  assert.equal(await read(), null, "never show a partial podium");
  assert.deepEqual(await readPublishedPlacements(db as unknown as typeof prisma), []);
  removed = false;
  assert.equal(await changeFinalPublication({ action: "unpublish", publishedAt: "2025-01-01T00:00:00.000Z" }), false);
  assert.equal(await changeFinalPublication({ action: "unpublish", publishedAt: published.publishedAt }), true);
  assert.equal(await read(), null);
  assert.equal(await publish(), false, "duplicate runner-up");
});
