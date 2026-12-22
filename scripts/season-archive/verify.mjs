import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fileInfo, inventory } from "./inventory.mjs";

export async function readJson(root, filename) {
  return JSON.parse((await readFile(path.join(root, filename), "utf8")).replace(/^\uFEFF/, ""));
}

export function saveJson(root, filename, value) {
  return writeFile(path.join(root, filename), JSON.stringify(value, null, 2) + "\n", {
    flag: "wx", mode: 0o600,
  });
}

function match(left, right, label) {
  if (!isDeepStrictEqual(left, right)) throw new Error(`${label} mismatch`);
}

export async function checkDump(root) {
  const backup = await readJson(root, "database.json");
  match(backup.dump, await fileInfo(root, "database.dump"), "Database dump");
  return backup;
}

async function checks(root) {
  const backup = await checkDump(root);
  const restored = await readJson(root, "restored.json");
  match(restored.database, backup, "Restore check");
  match(await inventory(path.join(root, "records")), restored.records, "Offline records");
  const files = await inventory(path.join(root, "volume"));
  match(files, await readJson(root, "source-files.json"), "Storage volume");
  if (!files.length) throw new Error("Volume is empty");
  return { ...backup, files, records: restored.records };
}

async function records(root, table, tables) {
  const data = await readFile(path.join(root, "records", table + ".jsonl"), "utf8");
  const rows = data.trim() ? data.trim().split(/\r?\n/).map(line => JSON.parse(line)) : [];
  match(rows.length, tables.find(t => t.schema === "public" && t.table === table)?.rows, table + " row count");
  return rows;
}

// The application removes superseded report bytes and clears their key after
// a newer submission succeeds. Keep the earlier metadata and flag the gap.
export function indexSubmissions(submissions, teams, files) {
  const byId = new Map(teams.map(team => [team.id, team]));
  const byPath = new Map(files.map(file => [file.path, file]));
  const latest = new Map();
  const group = s => JSON.stringify([s.teamId, s.round]);
  for (const s of submissions) {
    if (!s.isPlaceholder) latest.set(group(s), Math.max(latest.get(group(s)) ?? 0, s.version));
  }
  return submissions.map(s => {
    const team = byId.get(s.teamId);
    if (!team) throw new Error("Submission references a missing team");
    const row = { id: s.id, team: team.name, tag: team.tag, round: s.round, version: s.version,
      submittedAt: s.submittedAt, originalName: s.resourceLabel };
    if (s.resourceStorageKey) {
      const file = byPath.get("team-submissions/" + s.resourceStorageKey);
      if (!file || !file.bytes || (s.resourceSizeBytes != null && file.bytes !== s.resourceSizeBytes)) {
        throw new Error("A submission file is missing or its size differs from the database");
      }
      return { ...row, status: "downloaded", ...file, path: "volume/" + file.path };
    }
    if (s.isPlaceholder) return { ...row, status: "placeholder" };
    if (s.resourceSource === "EXTERNAL") return { ...row, status: "external", url: s.resourceUrl };
    if (s.resourceSource === "UPLOAD" && s.version < latest.get(group(s))) {
      return { ...row, status: "superseded-no-key" };
    }
    throw new Error("A current submission has no storage key");
  });
}

export async function verify(root) {
  const data = await checks(root);
  const rows = await indexSubmissions(
    await records(root, "TeamSubmission", data.tables),
    await records(root, "Team", data.tables),
    data.files,
  );
  const counts = {};
  for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
  await saveJson(root, "submissions.json", rows);
  const index = await fileInfo(root, "submissions.json");
  const manifest = { version: 1, checkedAt: new Date().toISOString(), ...data, index, counts };
  await saveJson(root, "verified.json", manifest);
  return manifest;
}

export async function assertVerified(root) {
  const manifest = await readJson(root, "verified.json");
  if (manifest.version !== 1 || !manifest.checkedAt) throw new Error("Invalid archive manifest");
  const data = await checks(root);
  for (const [key, value] of Object.entries(data)) match(manifest[key], value, key);
  match(manifest.index, await fileInfo(root, "submissions.json"), "Submission index");
  return manifest;
}
