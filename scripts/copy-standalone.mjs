// Cross-platform helper: copies static assets into the standalone build output.
// Replaces the Unix-only `cp -r` commands (works on Windows, macOS, Linux).
import fs from "fs";
import path from "path";

const root = process.cwd();
const pairs = [
  [path.join(root, ".next", "static"), path.join(root, ".next", "standalone", ".next", "static")],
  [path.join(root, "public"), path.join(root, ".next", "standalone", "public")],
];

for (const [src, dest] of pairs) {
  if (fs.existsSync(src)) {
    fs.cpSync(src, dest, { recursive: true });
    console.log(`Copied ${path.relative(root, src)} -> ${path.relative(root, dest)}`);
  } else {
    console.warn(`Skipped (not found): ${path.relative(root, src)}`);
  }
}
console.log("Standalone assets ready.");
