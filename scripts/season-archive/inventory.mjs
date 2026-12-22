import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, readdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Never follow a symlink out of APP_STORAGE_ROOT. Recursion uses actual names
// from readdir, never user-supplied path segments or database storage keys.
export async function fileInfo(root, relativePath) {
  if (relativePath.split("/").some(part => !part || part === "." || part === ".." || /[\\:\x00-\x1f]/.test(part))) {
    throw new Error("Invalid relative archive path");
  }
  const file = path.join(root, relativePath);
  const before = await lstat(file);
  if (!before.isFile()) throw new Error(`Expected a regular file: ${relativePath}`);
  const hash = createHash("sha256");
  let bytes = 0;
  for await (const chunk of createReadStream(file)) {
    bytes += chunk.length;
    hash.update(chunk);
  }
  const after = await lstat(file);
  if (bytes !== before.size || bytes !== after.size || before.mtimeMs !== after.mtimeMs || before.ino !== after.ino) {
    throw new Error(`Changed during read: ${relativePath}`);
  }
  return { path: relativePath, bytes, sha256: hash.digest("hex") };
}

export async function inventory(root) {
  if (!(await lstat(root)).isDirectory()) throw new Error("Expected a storage directory");
  const files = [];
  async function visit(dir) {
    for (const entry of await readdir(path.join(root, dir), { withFileTypes: true })) {
      const name = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await visit(name);
      else files.push(await fileInfo(root, name));
    }
  }
  await visit("");
  return files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.argv[2] || process.env.APP_STORAGE_ROOT;
  if (!root) throw new Error("Provide a volume path or APP_STORAGE_ROOT");
  process.stdout.write(JSON.stringify(await inventory(root)) + "\n");
}
