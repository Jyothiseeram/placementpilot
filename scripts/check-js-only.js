import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();
const EXCLUDED_DIRS = new Set(["node_modules", "dist", ".expo", ".git"]);
const FORBIDDEN_EXTENSIONS = [".ts", ".tsx", ".mts", ".cts", ".d.ts"];
const TSCONFIG_REGEX = /^tsconfig.*\.json$/i;

/**
 * Recursively scans the workspace for forbidden TypeScript files.
 * @param {string} dirPath
 * @param {string[]} violations
 */
function scanDirectory(dirPath, violations) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) {
        scanDirectory(path.join(dirPath, entry.name), violations);
      }
      continue;
    }

    const fullPath = path.join(dirPath, entry.name);
    const relativePath = path.relative(ROOT_DIR, fullPath);
    const lowerName = entry.name.toLowerCase();

    if (
      FORBIDDEN_EXTENSIONS.some((ext) => lowerName.endsWith(ext)) ||
      TSCONFIG_REGEX.test(entry.name)
    ) {
      violations.push(relativePath);
    }
  }
}

const violations = [];
scanDirectory(ROOT_DIR, violations);

if (violations.length > 0) {
  console.error("JavaScript-only policy violation! TypeScript files found:");
  for (const file of violations) {
    console.error(` - ${file}`);
  }
  process.exit(1);
}

console.log("check:js-only passed (0 TypeScript files found).");
