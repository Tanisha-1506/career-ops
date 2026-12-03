import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import Module from "node:module";

const rootDir = process.cwd();
const outDir = path.join(rootDir, ".cache", "test-dist");

// Clean previous test build
fs.rmSync(outDir, { recursive: true, force: true });

// Compile src/lib + tests using TypeScript compiler (zero unsigned native .node addons)
const tscCli = path.join(rootDir, "node_modules", "typescript", "bin", "tsc");
execFileSync(process.execPath, [tscCli, "-p", "tsconfig.test.json"], {
  stdio: "inherit"
});

// Register "@/..." path alias resolver for compiled CommonJS modules
const origResolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (typeof request === "string" && request.startsWith("@/")) {
    const mapped = path.join(outDir, "src", request.slice(2));
    return origResolveFilename.call(this, mapped, parent, isMain, options);
  }
  return origResolveFilename.call(this, request, parent, isMain, options);
};

// Execute all compiled *.test.js files in tests/
const testsDir = path.join(outDir, "tests");
const testFiles = fs
  .readdirSync(testsDir)
  .filter((f) => f.endsWith(".test.js"))
  .sort();

for (const file of testFiles) {
  const fullPath = path.join(testsDir, file);
  await import(new URL(`file:///${fullPath.replace(/\\/g, "/")}`).href);
}
