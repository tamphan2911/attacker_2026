// PostgreSQL built-ins only. Compute with a fixed output format in both the
// archive and the final locked source comparison. Include every user table,
// including Prisma migrations, tables without PKs and empty tables.
export const settingsSql = [
  "SET LOCAL TIME ZONE 'UTC'",
  "SET LOCAL DateStyle = 'ISO, YMD'",
  "SET LOCAL extra_float_digits = 3",
  "SET LOCAL bytea_output = 'hex'",
  "SET LOCAL search_path = pg_catalog",
];

export const catalogSql = `
  SELECT n.nspname::text AS schema, c.relname::text AS "table"
  FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
  WHERE c.relkind IN ('r', 'p') AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
  ORDER BY n.nspname::text COLLATE "C", c.relname::text COLLATE "C"`;

export function quoteIdentifier(name) {
  return '"' + name.replaceAll('"', '""') + '"';
}

function literal(name) {
  return "E'" + name.replaceAll("\\", "\\\\").replaceAll("'", "''") + "'";
}

// Fixed-size binary row digests make duplicate rows significant. Sorting those
// bytes avoids dependence on physical order, server locale or text collation.
export function fingerprintSql(tables) {
  if (!tables.length) throw new Error("No user tables to verify");
  const selects = tables.map(({ schema, table }) => `
    SELECT ${literal(schema)}::text AS schema, ${literal(table)}::text AS "table",
      count(*)::int AS rows,
      encode(sha256(coalesce(string_agg(d, ''::bytea ORDER BY d), ''::bytea)), 'hex') AS sha256
    FROM (SELECT sha256(convert_to(row_to_json(t)::text,'UTF8')) AS d
      FROM ONLY ${quoteIdentifier(schema)}.${quoteIdentifier(table)} AS t) s`);
  return `SELECT * FROM (${selects.join(" UNION ALL ")}) AS hashes
    ORDER BY schema COLLATE "C", "table" COLLATE "C"`;
}
