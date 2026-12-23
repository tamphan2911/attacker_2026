import type { TeamFinalOutcome, TeamProfile } from "@/types/site";

export type FinalPlacement = Exclude<TeamFinalOutcome, "emerging-team">;
export type Placement = { id: string; outcome: FinalPlacement };

export interface FinalPublication {
  publishedAt: string;
  placements: Placement[];
}

export interface FinalPublicationStatus {
  finalists: Pick<TeamProfile, "id" | "name" | "tag" | "finalOutcome">[];
  published: FinalPublication | null;
  ready: boolean;
}

export interface PublishedTeam {
  id: string;
  name: string;
  tag: string;
  outcome: FinalPlacement;
  track: string;
  bio: string;
  avatarTone: string;
  avatarImageSrc?: string;
  leaderName: string;
  members: {
    name: string;
    university: string;
    avatarTone: string;
    avatarImageSrc?: string;
  }[];
}

export interface PublicFinalResults {
  publishedAt: string;
  teams: PublishedTeam[];
}

const order: FinalPlacement[] = ["champion", "runner-up", "third-place", "fourth-place", "fourth-place"];

// A complete, explicit set of awards is required. Scores never determine a placement.
export function orderedPlacements(placements: Placement[]): Placement[] | null {
  if (placements.length !== order.length || new Set(placements.map(p => p.id)).size !== order.length) {
    return null;
  }
  const sorted = [...placements].sort((a, b) =>
    order.indexOf(a.outcome) - order.indexOf(b.outcome) || a.id.localeCompare(b.id),
  );
  return sorted.every((p, index) => p.id && p.outcome === order[index]) ? sorted : null;
}

export function draftPlacements(finalists: FinalPublicationStatus["finalists"]) {
  if (finalists.length !== order.length) return null;
  return orderedPlacements(finalists.flatMap(({ id, finalOutcome }) =>
    finalOutcome && finalOutcome !== "emerging-team" ? [{ id, outcome: finalOutcome }] : [],
  ));
}

export function matchesReview(draft: Placement[] | null, reviewed: Placement[]) {
  const ordered = orderedPlacements(reviewed);
  return !!draft && !!ordered && draft.every(({ id, outcome }, index) =>
    ordered[index].id === id && ordered[index].outcome === outcome,
  );
}

export function presentationVenue(location: string, method: string) {
  // In the previous season's timeline the venue and format were transposed.
  if (/^(offline|trực tiếp)$/iu.test(location.trim()) && method.trim()) {
    return method.trim();
  }
  return location.trim();
}
