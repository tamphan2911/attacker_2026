# Attacker season backup

These commands only read production. They never clear its data. Use Node 22+
and PostgreSQL command-line tools matching the server major version. Set
`PG_BIN` to the directory containing `psql`, `pg_dump` and `pg_restore` if
they are not on PATH. The scripts read environment variables directly.

Keep the site in maintenance mode and stop all writers throughout backup,
verification and rollover. Confirm the production environment and application
volume before starting. Use an encrypted, access-restricted local directory
outside Git and cloud sync. The dump contains password hashes, OAuth/session
credentials, contact information, submissions and private communications.
Do not publish these files with the public season recap.

1. Set `DATABASE_URL` in the process environment to the production PostgreSQL
   connection. Use a trusted encrypted tunnel for loopback connections. Keep
   credentials out of command arguments, shell history and logs. Run
   `node scripts/season-archive/archive.mjs dump ABSOLUTE_DIRECTORY`.
   Choose a new directory for each capture. The tool checks every user table's
   count and SHA-256 digest before and after the custom-format dump.
2. Create a fresh, isolated local PostgreSQL database named
   `attacker_restore_2026` on `127.0.0.1`. Set `RESTORE_DATABASE_URL` to its
   local connection. Run `node scripts/season-archive/archive.mjs restore ABSOLUTE_DIRECTORY`.
   This step compares restored content to the source. It also exports one
   JSON object per line under `records/` for convenience. `User.jsonl`
   contains each user under `profile` without their password hash. Credentials
   and token tables remain only in the full dump.
3. Download the entire web service's `APP_STORAGE_ROOT` to
   `ABSOLUTE_DIRECTORY/volume/` with its relative paths intact. Include all
   directories, even unreferenced files and legacy SQLite data. Save the JSON
   output of `node scripts/season-archive/inventory.mjs /data` **on the source**
   (replace `/data` as necessary) as `ABSOLUTE_DIRECTORY/source-files.json`.
   Use an authenticated private transport and compare the inventory again
   before any cleanup. The CLI does not download files by itself.
4. Run `node scripts/season-archive/archive.mjs verify ABSOLUTE_DIRECTORY`.
   Review `submissions.json` for local document paths, original file names,
   external links, placeholders, and superseded versions whose files the app
   previously removed. External URLs are retained as data, never fetched.
   Missing referenced uploads, differing file sizes and changed content stop
   verification. No archive can restore a file deleted before the backup.
5. Recheck the local copy with `node scripts/season-archive/archive.mjs check ABSOLUTE_DIRECTORY`.
   Preserve the complete folder together with the corresponding app revision.
   Protect an independent copy of `verified.json`; the local hash comparisons
   detect corruption but cannot authenticate a replaced archive.

For a recovery drill, restore the trusted `database.dump` into an isolated
empty database with `pg_restore --single-transaction --no-owner --no-privileges --dbname LOCAL_DB database.dump`.
Use a **copy** of `volume/` as `APP_STORAGE_ROOT` and the corresponding app
revision. Keep outbound mail, background work, public access, demo seeding and
legacy migration disabled. PostgreSQL cluster roles, service secrets and
Railway configuration are separate from this application-data backup.
