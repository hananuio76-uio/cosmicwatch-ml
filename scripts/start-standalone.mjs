// Cross-platform launcher: bind standalone server to all interfaces instead of inheriting
// the machine's HOSTNAME environment variable (which often resolves to a non-loopback address).
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const child = spawn(process.execPath, [path.join(root, ".next", "standalone", "server.js")], {
  stdio: "inherit",
  env: { ...process.env, HOSTNAME: process.env.BIND_HOST ?? "0.0.0.0" },
});

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on("exit", (code) => process.exit(code ?? 0));
