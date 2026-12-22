import assert from "node:assert/strict";
import test from "node:test";
import { connection } from "./database.mjs";
import { fileInfo } from "./inventory.mjs";
import { indexSubmissions } from "./verify.mjs";

const team = { id: "t1", name: "Đội Một", tag: "ONE" };
const upload = {
  teamId: team.id, round: "ROUND_2", version: 2, resourceSource: "UPLOAD",
  resourceLabel: "Original.pdf", resourceStorageKey: "t1/report.pdf", resourceSizeBytes: 13,
};
const file = { path: "team-submissions/t1/report.pdf", bytes: 13, sha256: "fake" };

test("maps a team report and distinguishes superseded files, placeholders and links", () => {
  const entries = indexSubmissions([
    { ...upload, version: 1, resourceStorageKey: null }, upload,
    { ...upload, round: "ROUND_3", resourceStorageKey: null, isPlaceholder: true },
    { ...upload, resourceSource: "EXTERNAL", resourceStorageKey: null, resourceUrl: "https://example.invalid" },
  ], [team], [file]);
  assert.deepEqual(entries.map(item => item.status), ["superseded-no-key", "downloaded", "placeholder", "external"]);
  assert.equal(entries[1].path, "volume/" + file.path);
  assert.equal(entries[1].team, team.name);
});

test("refuses missing or inconsistent attached uploads", () => {
  assert.throws(() => indexSubmissions([upload], [team], []), /missing/);
  assert.throws(() => indexSubmissions([upload], [team], [{ ...file, bytes: 1 }]), /size/);
  assert.throws(() => indexSubmissions([{ ...upload, resourceStorageKey: null }], [team], []), /key/);
  assert.throws(() => indexSubmissions([upload], [], [file]), /missing team/);
});

test("refuses access outside the volume", async () => {
  for (const name of ["../file", "/etc/passwd", "C:/file", "a/../../file", "a\\file"]) {
    await assert.rejects(fileInfo(".", name), /Invalid relative/);
  }
});

test("refuses restore to a remote server or a non-scratch database before any connection", () => {
  const old = process.env.RESTORE_DATABASE_URL;
  try {
    process.env.RESTORE_DATABASE_URL = "postgresql://tester@example.invalid/attacker_restore_2026";
    assert.throws(() => connection(true), /disposable/);
    process.env.RESTORE_DATABASE_URL = "postgresql://tester@127.0.0.1/production";
    assert.throws(() => connection(true), /disposable/);
  } finally {
    if (old === undefined) delete process.env.RESTORE_DATABASE_URL;
    else process.env.RESTORE_DATABASE_URL = old;
  }
});
