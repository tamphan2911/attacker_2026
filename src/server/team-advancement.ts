import { readRound2FinalistResults, type Round2AdvancementBracket } from "@/server/round2-finalists";
import { readPublishedPlacements } from "@/server/final-results";
import type { TeamProfile } from "@/types/site";

export async function attachRound2AdvancementToTeams(
  teams: TeamProfile[],
  now = new Date(),
) {
  if (teams.length === 0) {
    return teams;
  }

  const [results, placements] = await Promise.all([readRound2FinalistResults(now), readPublishedPlacements()]);
  const official = new Map(placements.map(({ id, outcome }) => [id, outcome]));

  const bracketByTeamId = new Map<string, Round2AdvancementBracket>();
  for (const team of results.finalists) {
    bracketByTeamId.set(team.id, "finalist");
  }
  for (const team of results.emergingTeams) {
    bracketByTeamId.set(team.id, "emerging");
  }

  return teams.map((team) => ({
    ...team,
    round2Advancement: official.has(team.id) ? "finalist" as const : bracketByTeamId.get(team.id),
    finalOutcome: official.get(team.id) ??
      (bracketByTeamId.get(team.id) === "emerging" && team.finalOutcome === "emerging-team" ? "emerging-team" as const : undefined),
  }));
}
