/**
 * Deletes the local SQLite database and re-seeds it.
 * Destroys all local accounts and user data — development only.
 *
 *   npm run db:reset
 */

import { rmSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const file = process.env.DATABASE_FILE ?? path.join(process.cwd(), "db", "unrot.sqlite");

for (const suffix of ["", "-wal", "-shm"]) {
  const target = `${file}${suffix}`;
  if (existsSync(target)) {
    rmSync(target);
    console.log(`Removed ${path.relative(process.cwd(), target)}`);
  }
}

const result = spawnSync(process.execPath, ["scripts/seed.mjs"], { stdio: "inherit" });
process.exit(result.status ?? 1);
