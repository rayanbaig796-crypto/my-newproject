/**
 * Starts the app, waits for it to answer, runs the end-to-end suite, and
 * always shuts the server down again.
 *
 *   npm run test:e2e              # against a production build
 *   npm run test:e2e -- --dev     # against the dev server
 *   BASE_URL=http://localhost:3000 npm run test:e2e   # against a running app
 */

import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const useDev = process.argv.includes("--dev");
const external = process.env.BASE_URL;
const port = Number(process.env.PORT ?? 3000);
const base = external ?? `http://localhost:${port}`;

async function reachable(url) {
  try {
    const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

let server = null;

async function startServer() {
  if (await reachable(base)) {
    console.log(`Reusing the server already listening on ${base}\n`);
    return;
  }
  if (external) {
    throw new Error(`BASE_URL was set to ${external} but nothing is answering there.`);
  }

  // Pass the port explicitly: `next start` does not read PORT reliably across versions.
  const args = useDev ? ["run", "dev", "--", "-p", String(port)] : ["run", "start", "--", "-p", String(port)];
  console.log(`Starting ${useDev ? "dev" : "production"} server on port ${port}…`);

  server = spawn("npm", args, {
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  server.stdout.on("data", () => {});
  server.stderr.on("data", (d) => process.stderr.write(d));

  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Server exited early (code ${server.exitCode}).`);
    if (await reachable(base)) {
      console.log(`Server is up at ${base}\n`);
      return;
    }
    await sleep(1000);
  }
  throw new Error("Server did not become reachable within 120s.");
}

function stopServer() {
  if (!server || server.exitCode !== null) return;
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {
    server.kill("SIGTERM");
  }
}

let code = 1;
try {
  await startServer();

  code = await new Promise((resolve) => {
    const child = spawn(process.execPath, ["tests/e2e/critical-path.spec.mjs", base], {
      stdio: "inherit",
      env: {
        ...process.env,
        LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH ?? "/tmp/chrome/lib",
      },
    });
    child.on("exit", (c) => resolve(c ?? 1));
  });
} catch (err) {
  console.error(`\n${err.message}`);
  code = 1;
} finally {
  stopServer();
}

process.exit(code);
