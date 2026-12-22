import { execSync, spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

import { PrismaClient } from "@prisma/client";

process.env.TZ ??= "Asia/Ho_Chi_Minh";

function resolveAppStorageRoot() {
  const configuredRoot = process.env.APP_STORAGE_ROOT?.trim();

  if (!configuredRoot) {
    return path.resolve(process.cwd(), "storage");
  }

  return path.isAbsolute(configuredRoot)
    ? configuredRoot
    : path.resolve(process.cwd(), configuredRoot);
}

async function preparePersistentDirectories() {
  const appStorageRoot = resolveAppStorageRoot();
  const directories = [
    appStorageRoot,
    path.join(appStorageRoot, "sqlite"),
    path.join(appStorageRoot, "team-submissions"),
  ];

  await Promise.all(
    directories.map((directoryPath) =>
      mkdir(directoryPath, { recursive: true }),
    ),
  );

  process.stdout.write(
    `[deploy] persistent storage prepared at ${appStorageRoot}\n`,
  );
}

function runCommand(command) {
  execSync(command, {
    stdio: "inherit",
    env: process.env,
  });
}

function assertPostgresDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

  if (
    databaseUrl.startsWith("postgresql://") ||
    databaseUrl.startsWith("postgres://")
  ) {
    return;
  }

  throw new Error(
    "DATABASE_URL must point to Railway Postgres for this build. Keep the old SQLite URL in SQLITE_DATABASE_URL during migration.",
  );
}

function runPrismaMigrations() {
  assertPostgresDatabaseUrl();
  runCommand("npx prisma migrate deploy");
}

async function maybeMigrateSqliteToPostgres() {
  if (process.env.MIGRATE_SQLITE_TO_POSTGRES !== "true") {
    return;
  }

  process.stdout.write("[deploy] migrating old SQLite data into Postgres\n");
  runCommand("npx tsx scripts/migrate-sqlite-to-postgres.ts");
}

async function maybeSeedDatabase() {
  if (process.env.BOOTSTRAP_DEMO_DATA !== "true") {
    return;
  }

  const prisma = new PrismaClient();

  try {
    const userCount = await prisma.user.count();

    if (userCount > 0) {
      process.stdout.write("[deploy] database already has data, skipping seed\n");
      return;
    }
  } finally {
    await prisma.$disconnect();
  }

  process.stdout.write("[deploy] database is empty, running seed\n");
  runCommand("npx prisma db seed");
}

async function maybeEnsurePreparationTestData() {
  if (process.env.ENSURE_PREPARATION_TEST_DATA !== "true") {
    return;
  }

  process.stdout.write("[deploy] ensuring preparation test accounts\n");
  runCommand("npx tsx scripts/ensure-preparation-test-data.ts");
}

function startNextServer() {
  const port = process.env.PORT?.trim() || "3000";
  const child = spawn(
    "npx",
    ["next", "start", "--hostname", "0.0.0.0", "--port", port],
    {
      stdio: "inherit",
      env: process.env,
    },
  );

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }

    process.exit(code ?? 0);
  });

  child.on("error", (error) => {
    process.stderr.write(`[deploy] failed to start Next.js: ${error.message}\n`);
    process.exit(1);
  });
}

async function main() {
  // The 2026 database uses this same schema. Do not serve it as the 2027 season
  // or run migrations against it while the private backup is still in progress.
  if (process.env.RAILWAY_ENVIRONMENT_NAME === "production") {
    assertPostgresDatabaseUrl();
    const prisma = new PrismaClient();
    try {
      const receipt = await prisma.cmsEntry.findUnique({
        where: { scope: "season-rollover-2027" },
      });
      if (!receipt || !JSON.parse(receipt.payload).volumeCheckedAt) {
        throw new Error("Finish the 2026 archive, reset and storage checks before opening the 2027 application.");
      }
    } finally {
      await prisma.$disconnect();
    }
  }
  await preparePersistentDirectories();
  runPrismaMigrations();
  // Old Railway variables can survive an archived deployment. Never repopulate production.
  if (process.env.RAILWAY_ENVIRONMENT_NAME !== "production" && process.env.ALLOW_DEMO_BOOTSTRAP === "true") {
    await maybeMigrateSqliteToPostgres();
    await maybeSeedDatabase();
    await maybeEnsurePreparationTestData();
  }
  startNextServer();
}

main().catch((error) => {
  process.stderr.write(`[deploy] startup failed: ${error.message}\n`);
  process.exit(1);
});
