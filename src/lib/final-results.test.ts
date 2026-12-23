import assert from "node:assert/strict";
import test from "node:test";
import { draftPlacements, matchesReview, orderedPlacements, presentationVenue, type FinalPlacement } from "./final-results";

const ranks: FinalPlacement[] = ["champion", "runner-up", "third-place", "fourth-place", "fourth-place"];
const finalists = ranks.map((finalOutcome, index) => ({
  id: String(index), name: "Team " + index, tag: "T" + index, finalOutcome, finalScore: 100 - index,
}));

test("scores, incomplete fields, Emerging awards and duplicate IDs or ranks cannot produce a podium", () => {
  assert.equal(draftPlacements([]), null);
  assert.equal(draftPlacements(finalists.slice(0, 4)), null);
  assert.equal(draftPlacements([...finalists, finalists[0]]), null);
  assert.equal(draftPlacements(finalists.map(team => ({ ...team, finalOutcome: undefined }))), null);
  assert.equal(draftPlacements([...finalists.slice(0, 4), { ...finalists[4], finalOutcome: "emerging-team" }]), null);
  assert.equal(draftPlacements([...finalists.slice(0, 4), { ...finalists[4], finalOutcome: "champion" }]), null);
  assert.equal(draftPlacements([...finalists.slice(0, 4), finalists[3]]), null);
});

test("an admin must review the current five placements, regardless of order or score", () => {
  const draft = draftPlacements([...finalists].reverse());
  assert.ok(draft);
  assert.deepEqual(draft.map(row => row.outcome), ranks);
  assert.ok(matchesReview(draft, [...draft].reverse()));
  const stale = draft.map((p, i) => ({ ...p, id: String(i === 0 ? 1 : i === 1 ? 0 : i) }));
  assert.ok(orderedPlacements(stale));
  assert.equal(matchesReview(draft, stale), false);
  assert.equal(matchesReview(draft, draft.slice(1)), false);
});

test("the presentation venue handles the old English and Vietnamese format fields", () => {
  assert.equal(presentationVenue("Offline ", "Ho Chi Minh City "), "Ho Chi Minh City");
  assert.equal(presentationVenue("Trực tiếp", "Thành phố Hồ Chí Minh "), "Thành phố Hồ Chí Minh");
  assert.equal(presentationVenue("UEL", "Live presentation"), "UEL");
});
