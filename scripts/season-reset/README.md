# Attacker 2026 to 2027

This is a one-time operation for the single-season schema. Run from the
repository root with Node 22+, the generated Prisma client and installed
development dependencies. Keep the site and all other writers offline.
Use the same checkout throughout. Do not run a demo seed or the legacy
SQLite import.

1. Complete [the archive and restore checks](../season-archive/README.md).
   Keep the verified directory, database credentials and maintenance
   transport private. This script does not read .env files.
2. With `RESTORE_DATABASE_URL` pointing to the restored, isolated loopback
   database, run `node --import tsx scripts/season-reset/reset.mjs ABSOLUTE_DIRECTORY --rehearse-local`.
   This executes the changes, checks invariants and rolls the transaction back.
3. With `DATABASE_URL` pointing to the same production connection used for
   the dump, run `node --import tsx scripts/season-reset/reset.mjs ABSOLUTE_DIRECTORY`.
   The default uses a read-only transaction. Review the counts, plan digest,
   and private `cleanup-preview.json` file list. Inspect unexpected paths
   before proceeding. If either run needs to be repeated, move the old
   rehearsal and preview files aside. They are never overwritten.
4. Capture a new inventory from the mounted production volume using the
   same authenticated method as the backup. Save the JSON array as
   `volume-preflight.json` in the archive after the preview.
5. Only after review, run
   `node --import tsx scripts/season-reset/reset.mjs ABSOLUTE_DIRECTORY --apply`.
   This commits the database changes. It rechecks the local archive, matches
   the rehearsal and volume preflight, blocks competing writes and checks
   every table against the verified backup. If the source changed, stop and
   take a fresh backup. A successful commit creates a `season-rollover-2027`
   CMS receipt. Check for that receipt if the connection was interrupted.
6. Before starting the app, use a private maintenance process on the service
   with the actual production volume mounted and `DATABASE_URL` set. Import
   `cleanupVolume` from `./scripts/season-reset/cleanup.mjs`. Pass the absolute
   storage root and parsed preview JSON. The default third argument previews
   file counts. Pass `true` to remove the verified files after the database
   commit. The helper verifies the receipt, database state, and file hashes.
   It can resume interrupted volume cleanup with exactly the same plan.
   Database and filesystem changes are separate. If cleanup fails, keep
   writers stopped and investigate before relaunching.
7. Check that the receipt has a `volumeCheckedAt` timestamp. The production
   application will not open without it. Verify the backed-up folder again,
   then deploy 2027 with demo data,
   preparation data, and SQLite migration disabled. Check earlier archives,
   admin access, empty team/results views and the provisional calendar.
   Republish reviewed question banks and provision judge credentials when ready.

## Scope

The transaction removes participants and supporters, teams, invitations,
attempts, submissions, marks, judge assignments, scoring jobs, forum activity,
messages, expired or pending account actions, sessions and 2026 news. Admin
and moderator accounts retain authentication. Judge profiles remain, while
passwords and third-party sign-ins for judges are cleared. Active question
banks return to draft. The public 2026 recap, 2027 page copy, email templates
and timeline are prepared using the existing editorial settings.

File cleanup targets team submissions, unused avatars and news images, and
the retired SQLite attacker.db and its sidecars. References in retained
content and staff profiles are protected. Other directories, including
earlier season photos, rubrics, and templates, stay in place.

If recovery is necessary, use the complete pre-change dump and matching
volume in a separate private recovery environment first. Never publish the
archive, cleanup plan, or production credentials.
