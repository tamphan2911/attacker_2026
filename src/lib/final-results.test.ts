import assert from "node:assert/strict";
import test from "node:test";
import type { TeamProfile } from "@/types/site";
import { getTeamsForFinalOutcome, isOwnPlacement, presentationVenue } from "./final-results";

const team: TeamProfile = {
  id: "A", name: "Alpha", tag: "A", leaderId: "1", memberIds: ["1"],
  stage: "round-3", round1LockStatus: "locked", avatarTone: "", track: "", bio: "",
  createdAt: "2027-06-07", finalScore: 100,
};

test("no automatic winners from scores, Emerging entries or varying account visibility", () => {
  const emerging: TeamProfile = { ...team, id: "B", round2Advancement: "emerging", finalOutcome: "emerging-team" };
  for (const entries of [[], [team], [emerging], [team, emerging], [{ ...emerging, finalOutcome: "champion" as const }]]) {
    for (const rank of ["champion", "runner-up", "third-place", "fourth-place"] as const) {
      assert.deepEqual(getTeamsForFinalOutcome(entries, rank, 2), []);
    }
  }
});

test("awards require explicit results and only the matching team sees its own badge", () => {
  const winner: TeamProfile = { ...team, finalOutcome: "champion", round2Advancement: "finalist" };
  assert.deepEqual(getTeamsForFinalOutcome([winner], "champion", 1), [winner]);
  assert.equal(isOwnPlacement(null, undefined), false);
  assert.equal(isOwnPlacement(null, "A"), false);
  assert.equal(isOwnPlacement(winner, undefined), false);
  assert.equal(isOwnPlacement(winner, "B"), false);
  assert.equal(isOwnPlacement(winner, "A"), true);
});

test("the presentation venue handles the old English and Vietnamese format fields", () => {
  assert.equal(presentationVenue("Offline ", "Ho Chi Minh City "), "Ho Chi Minh City");
  assert.equal(presentationVenue("Trực tiếp", "Thành phố Hồ Chí Minh "), "Thành phố Hồ Chí Minh");
  assert.equal(presentationVenue("UEL", "Live presentation"), "UEL");
});
