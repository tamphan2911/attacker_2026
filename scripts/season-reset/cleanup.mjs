import { createHash } from "node:crypto";
import { lstat, realpath, rmdir, unlink } from "node:fs/promises";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { PrismaClient } from "@prisma/client";
import { inventory } from "../season-archive/inventory.mjs";
import { catalogSql, fingerprintSql, quoteIdentifier, settingsSql } from "../season-archive/fingerprint.mjs";

export const markerScope = "season-rollover-2027";
export const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
// Database drivers can return object keys in different orders across versions.
export const cmsDigest = entries => digest(entries.map(row => [row.id, row.scope, row.payload, row.updatedAt]));

// Known challenge data only. Other volume contents, including uploaded rubrics,
// templates, logos, and photos for past years, remain on the host.
function eligible(name) {
  if (name.split("/").some(part => !part || part === "." || part === ".." || /[\\:\x00-\x1f]/.test(part))) return false;
  return /^(?:team-submissions\/.+|(?:avatar|news)-images\/[^/]+|sqlite\/attacker\.db(?:-wal|-shm|-journal)?)$/.test(name);
}

export function removalList(files, retainedContent) {
  const references = JSON.stringify(retainedContent);
  return files.map(file => file.path).filter(name => eligible(name) && !references.includes(name));
}

export async function lockAndCheckCatalog(tx, tables, lock) {
  await tx.$executeRawUnsafe("SET LOCAL lock_timeout = '5s'");
  for (const setting of settingsSql) await tx.$executeRawUnsafe(setting);
  const names = tables.map(({ schema, table }) => ({ schema, table }));
  if (lock) {
    const sql = names.map(t => quoteIdentifier(t.schema) + "." + quoteIdentifier(t.table)).join(", ");
    await tx.$executeRawUnsafe("LOCK TABLE " + sql + " IN SHARE ROW EXCLUSIVE MODE");
  }
  if (!isDeepStrictEqual(await tx.$queryRawUnsafe(catalogSql), names)) {
    throw new Error("Table list changed since archive");
  }
}

export async function fingerprint(tx, tables) {
  return tx.$queryRawUnsafe(fingerprintSql(tables));
}

export async function verifyInventory(storageRoot, plan) {
  if (!path.isAbsolute(storageRoot) || path.resolve(storageRoot) === path.parse(storageRoot).root ||
      await realpath(storageRoot) !== path.resolve(storageRoot)) {
    throw new Error("Require an absolute, dedicated, non-symlink storage directory");
  }
  if (plan.version !== 1 || !plan.files?.length || !Array.isArray(plan.remove) ||
      plan.remove.some(name => !eligible(name))) throw new Error("Invalid cleanup plan");
  const live = await inventory(storageRoot);
  const existing = new Set(live.map(file => file.path));
  const targets = new Set(plan.remove);
  // A prior run may have been interrupted. Allow missing *target* files only.
  const expected = plan.files.filter(file => existing.has(file.path) || !targets.has(file.path));
  if (!isDeepStrictEqual(live, expected)) throw new Error("Volume differs from archived files");
  return live.filter(file => targets.has(file.path));
}

// Run only inside the stopped application's maintenance service with exclusive
// access to APP_STORAGE_ROOT. The database transaction commits first. A failed
// cleanup can resume under the same marker without running the database reset again.
export async function cleanupVolume(storageRoot, plan, apply = false) {
  const targets = await verifyInventory(storageRoot, plan);
  const summary = { files: targets.length, bytes: targets.reduce((n, f) => n + f.bytes, 0) };
  if (apply !== true) return { ...summary, removed: 0 };
  const prisma = new PrismaClient();
  try {
    await prisma.$transaction(async tx => {
      const marker = await tx.cmsEntry.findUnique({ where: { scope: markerScope } });
      if (!marker) throw new Error("Season rollover has not committed");
      const receipt = JSON.parse(marker.payload);
      if (receipt.planHash !== digest(plan)) throw new Error("Plan does not match committed rollover");
      await lockAndCheckCatalog(tx, receipt.tables, true);
      // Include the CMS in the check while excluding the receipt's own hash.
      const current = await fingerprint(tx, receipt.tables.filter(t => t.table !== "CmsEntry"));
      const cms = await tx.cmsEntry.findMany({ orderBy: { scope: "asc" } });
      if (!isDeepStrictEqual(current, receipt.tables.filter(t => t.table !== "CmsEntry")) ||
          cmsDigest(cms.filter(entry => entry.scope !== markerScope)) !== receipt.cmsHash ||
          !cms.some(entry => entry.id === marker.id && entry.payload === marker.payload)) {
        throw new Error("Database changed after rollover, review references before cleaning the volume");
      }
      for (const file of targets) {
        const target = path.resolve(storageRoot, file.path);
        const stat = await lstat(target);
        if (!target.startsWith(path.resolve(storageRoot) + path.sep) || !stat.isFile() ||
            stat.size !== file.bytes || await realpath(target) !== target) {
          throw new Error("Unexpected target path or type");
        }
        await unlink(target);
      }
      // Team reports are grouped by user ID. Remove only now-empty folders
      // identified in the verified plan, never a directory tree.
      const owners = new Set(plan.remove.filter(name => /^team-submissions\/[^/]+\/[^/]+$/.test(name))
        .map(name => path.resolve(storageRoot, path.dirname(name))));
      for (const directory of owners) {
        try {
          if (await realpath(directory) !== directory) throw new Error("Unexpected submission directory");
          await rmdir(directory);
        } catch (error) {
          if (!["ENOENT", "ENOTEMPTY", "EEXIST"].includes(error.code)) throw error;
        }
      }
      if ((await verifyInventory(storageRoot, plan)).length) throw new Error("Unremoved 2026 files");
      await tx.cmsEntry.update({
        where: { id: marker.id },
        data: { payload: JSON.stringify({ ...receipt, volumeCheckedAt: new Date().toISOString() }) },
      });
    }, { timeout: 180_000 });
  } finally {
    await prisma.$disconnect();
  }
  return { ...summary, removed: targets.length };
}
