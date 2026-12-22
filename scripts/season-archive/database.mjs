import { spawnSync } from "node:child_process";
import { closeSync, openSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { catalogSql, fingerprintSql, quoteIdentifier, settingsSql } from "./fingerprint.mjs";

// Do not pass URLs on the command line or inherit unrelated libpq settings.
export function connection(localRestore = false) {
  const key = localRestore ? "RESTORE_DATABASE_URL" : "DATABASE_URL";
  const raw = process.env[key];
  if (!raw || !URL.canParse(raw)) throw new Error(`Set ${key} to a PostgreSQL URL`);
  const url = new URL(raw);
  const host = url.hostname;
  const port = Number(url.port || 5432);
  const database = decodeURIComponent(url.pathname.slice(1));
  if (!["postgresql:", "postgres:"].includes(url.protocol) || !/^[a-z0-9.-]+$/i.test(host) ||
      !url.username || !/^[a-z0-9_.-]+$/i.test(database) || !port) {
    throw new Error(`Invalid ${key}`);
  }
  if (localRestore && (host !== "127.0.0.1" || !/^attacker_restore_[a-z0-9_]+$/.test(database))) {
    throw new Error("Restore requires a disposable attacker_restore_* database on 127.0.0.1");
  }
  const sslmode = url.searchParams.get("sslmode") ?? (host === "127.0.0.1" ? "disable" : "require");
  if (host !== "127.0.0.1" && !["require", "verify-ca", "verify-full"].includes(sslmode)) {
    throw new Error("Refusing a remote database connection without TLS");
  }
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) =>
    !/^(PG|DATABASE_URL$|RESTORE_DATABASE_URL$)/i.test(k)));
  Object.assign(env, {
    PGHOST: host, PGPORT: String(port), PGDATABASE: database,
    PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password),
    PGCLIENTENCODING: "UTF8", PGSSLMODE: sslmode, PGCONNECT_TIMEOUT: "20",
    PGOPTIONS: localRestore ? "" : "-c default_transaction_read_only=on",
  });

  function run(program, args, input, out = "pipe") {
    const executable = process.env.PG_BIN ? path.join(process.env.PG_BIN, program) : program;
    const result = spawnSync(executable, ["--no-password", ...args], {
      env, input, windowsHide: true, stdio: ["pipe", out, "pipe"],
      encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
    });
    if (result.error) throw new Error(`${program} could not run (${result.error.code})`);
    // Do not echo COPY diagnostics, URLs, passwords or application records.
    if (result.status !== 0) {
      const detail = result.stderr?.split(/\r?\n/).find(line => /error|fatal/i.test(line)) || "";
      const safeDetail = detail.match(/(password authentication failed|connection refused|timeout expired|server does not support SSL|server version mismatch|could not translate host name|permission denied|No space left on device|unsupported version|syntax error|does not exist|invalid byte sequence|could not connect)/i);
      throw new Error(`${program} failed (exit ${result.status})${safeDetail ? ": " + safeDetail[0] : ""}`);
    }
    return result.stdout;
  }

  function query(sql, out) {
    const input = `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
      ${settingsSql.join(";\n")};
      SELECT row_to_json(r) FROM (${sql}) r;
      COMMIT;`;
    const text = run("psql", ["-X", "-qAt", "--set=ON_ERROR_STOP=1"], input, out);
    if (out !== undefined) return;
    return text.trim() ? text.trim().split(/\r?\n/).map(line => JSON.parse(line)) : [];
  }

  function fingerprints() {
    const catalog = query(catalogSql);
    for (const name of ["User", "Team", "TeamSubmission", "CmsEntry", "Round1Submission"]) {
      if (!catalog.some(item => item.schema === "public" && item.table === name)) {
        throw new Error(`Missing expected application table ${name}`);
      }
    }
    return query(fingerprintSql(catalog));
  }

  const source = { host, port, database };
  if (!localRestore) {
    return {
      source,
      dump(file) {
        const before = fingerprints();
        // Use pg_dump's own binary output file on every platform.
        run("pg_dump", ["--format=custom", "--file", file]);
        run("pg_restore", ["--list", file]);
        if (!isDeepStrictEqual(before, fingerprints())) throw new Error("Source changed during dump");
        return before;
      },
    };
  }

  return {
    restore(file, expected) {
      if (isDeepStrictEqual(source, expected.source)) throw new Error("Cannot restore onto source");
      if (query(catalogSql).length) throw new Error("Restore target already contains tables");
      run("pg_restore", ["--exit-on-error", "--single-transaction", "--no-owner",
        "--no-privileges", "--dbname", database, file]);
      const tables = fingerprints();
      if (!isDeepStrictEqual(tables, expected.tables)) throw new Error("Restored table fingerprints differ");
      return tables;
    },
    exportRecords(directory, tables) {
      // Password hashes, tokens and OAuth credentials remain in the private
      // full database dump only. These are convenience copies for offline use.
      for (const { schema, table } of tables) {
        if (schema !== "public" || !/^[A-Za-z][A-Za-z0-9_]+$/.test(table) ||
            ["UserActionToken", "Account", "Session", "VerificationToken"].includes(table)) continue;
        const name = `public.${quoteIdentifier(table)}`;
        const select = table === "User"
          ? `SELECT (to_jsonb(t) - 'passwordHash') AS profile FROM ${name} t`
          : `SELECT * FROM ${name}`;
        const fd = openSync(path.join(directory, table + ".jsonl"), "wx", 0o600);
        try { query(select, fd); } finally { closeSync(fd); }
      }
    },
  };
}
