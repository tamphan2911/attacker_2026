import type { TeamFinalOutcome, TeamProfile } from "@/types/site";

export type FinalPlacement = Exclude<TeamFinalOutcome, "emerging-team">;

export function isOwnPlacement(team: TeamProfile | null, currentTeamId?: string) {
  return Boolean(currentTeamId && team?.id === currentTeamId);
}

export function presentationVenue(location: string, method: string) {
  // In the previous season's timeline the venue and format were transposed.
  if (/^(offline|trực tiếp)$/iu.test(location.trim()) && method.trim()) {
    return method.trim();
  }
  return location.trim();
}

export function getTeamsForFinalOutcome(
  teams: TeamProfile[],
  outcome: FinalPlacement,
  slots: number,
) {
  return [...teams]
    .filter((team) => team.round2Advancement !== "emerging" && team.finalOutcome === outcome)
    .sort((left, right) => {
      const scoreDelta =
        (right.finalScore ?? Number.NEGATIVE_INFINITY) -
        (left.finalScore ?? Number.NEGATIVE_INFINITY);
      if (scoreDelta) {
        return scoreDelta;
      }

      if (left.createdAt !== right.createdAt) {
        return left.createdAt.localeCompare(right.createdAt);
      }

      return left.name.localeCompare(right.name);
    })
    .slice(0, slots);
}
