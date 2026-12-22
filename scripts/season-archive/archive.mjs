import { existsSync } from "node:fs";
import { chmod, mkdir, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connection } from "./database.mjs";
import { fileInfo, inventory } from "./inventory.mjs";
import { assertVerified, checkDump, saveJson, verify } from "./verify.mjs";

async function archive(command, directory) {
  if (!directory || !path.isAbsolute(directory) || !["dump", "restore", "verify", "check"].includes(command)) {
    throw new Error("Usage: node scripts/season-archive/archive.mjs dump|restore|verify|check ABSOLUTE_DIRECTORY");
  }
  process.umask(0o077);
  if (command === "dump") await mkdir(directory, { mode: 0o700, recursive: true });
  const root = await realpath(directory);
  const repo = await realpath(fileURLToPath(new URL("../../", import.meta.url)));
  if (root === repo || root.startsWith(repo + path.sep) || root === path.parse(root).root) {
    throw new Error("Choose a dedicated private folder outside the repository");
  }
  const file = path.join(root, "database.dump");
  if (command === "dump") {
    if (existsSync(file) || existsSync(path.join(root, "database.json"))) {
      throw new Error("Refusing to overwrite a previous database backup");
    }
    const database = connection();
    const tables = database.dump(file);
    if (process.platform !== "win32") await chmod(file, 0o600);
    const dump = await fileInfo(root, "database.dump");
    await saveJson(root, "database.json", {
      capturedAt: new Date().toISOString(), source: database.source, tables, dump,
    });
    console.log(`Captured ${tables.length} tables in ${dump.bytes} bytes. A local restore is still required.`);
  } else if (command === "restore") {
    const database = await checkDump(root);
    const records = path.join(root, "records");
    if (existsSync(records)) throw new Error("Records directory already exists");
    const local = connection(true);
    const tables = local.restore(file, database);
    await mkdir(records, { mode: 0o700 });
    local.exportRecords(records, tables);
    await saveJson(root, "restored.json", {
      restoredAt: new Date().toISOString(), database, records: await inventory(records),
    });
    console.log(`Restored and matched all ${tables.length} table counts and SHA-256 digests.`);
  } else {
    const result = command === "verify" ? await verify(root) : await assertVerified(root);
    console.log(JSON.stringify({
      verified: true, tables: result.tables.length, files: result.files.length,
      bytes: result.files.reduce((sum, file) => sum + file.bytes, 0), submissions: result.counts,
    }));
  }
}

archive(...process.argv.slice(2)).catch(error => {
  console.error(error instanceof SyntaxError ? "Unexpected or malformed JSON data" : error.message);
  process.exitCode = 1;
});
