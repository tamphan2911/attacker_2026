import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { resource, serve } from "./serve-prelaunch.mjs";

test("no database, authentication, submission or arbitrary filesystem paths are served", async () => {
  for (const url of [
    "/api/site-data", "/api/auth/session", "/admin", "/news", "/api/notifications", "/forum", "/api/workspace",
    "/data/sqlite/attacker.db", "/api/hero-slide-images/test", "/api/team-submissions",
    "/_next/static/chunks/../server/app/index.html", "/.env", "/_next/static/chunks/%2e%2e%2fdata",
    "/organizer/seasons/2025", "/_next/static/media/file.js.map", "/competition/final-results",
  ]) assert.equal(resource(url), undefined, url);
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    await serve({ method, url: "/" }, { setHeader(){}, writeHead(status) {
      assert.equal(status, 405); return { end() {} };
    } });
  }
});

test("both published HTML pages and their local assets are present after build", async () => {
  for (const path of ["/", "/organizer/seasons/2026"]) {
    const page = await readFile(resource(path), "utf8");
    assert.match(page, path === "/" ? /ATTACKER/ : /CocoMelon/);
    assert.doesNotMatch(page, /\/api\/workspace|\/dashboard"|href="\/auth"|SAO MIND WARRIOR|\/api\/team-submissions/);
    const urls = Array.from(page.matchAll(/(?:href|src)="(\/[^"]*)"/g), m => m[1].split("#")[0]);
    assert.ok(urls.length > 5);
    for (const url of urls) {
      assert.ok(resource(url), url);
      assert.ok((await stat(resource(url))).isFile(), url);
    }
  }
});
