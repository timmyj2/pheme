// Fails if the version or the README has drifted from the code. Run by `npm run verify` and CI.
// Checks: every version number agrees, the README names the current release zip, and every screenshot the README uses exists.
import fs from "node:fs";

const read = (f) => fs.readFileSync(f, "utf8");
const version = JSON.parse(read("package.json")).version;
const errors = [];

for (const f of ["packages/server/package.json", "packages/ui/package.json"]) {
  const v = JSON.parse(read(f)).version;
  if (v !== version) errors.push(`${f} is ${v}, package.json is ${version}`);
}
const lock = JSON.parse(read("package-lock.json"));
for (const [k, v] of [["", lock.version], ...["", "packages/server", "packages/ui"].map((k) => [k, lock.packages?.[k]?.version])]) {
  if (v !== version) errors.push(`package-lock.json ${k || "root"} is ${v}, package.json is ${version}`);
}
const main = read("packages/server/src/main.ts").match(/const VERSION = "([^"]+)"/)?.[1];
if (main !== version) errors.push(`packages/server/src/main.ts VERSION is ${main}, package.json is ${version}`);

const readme = read("README.md");
for (const m of readme.matchAll(/pheme-v(\d+\.\d+\.\d+)/g)) {
  if (m[1] !== version) errors.push(`README.md mentions pheme-v${m[1]}, current is ${version}`);
}
if (!readme.includes(`pheme-v${version}.zip`)) errors.push(`README.md does not name pheme-v${version}.zip`);
for (const m of readme.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
  if (!/^https?:/.test(m[1]) && !fs.existsSync(m[1])) errors.push(`README.md image missing: ${m[1]}`);
}
if (!read("PROGRESS.md").includes(`v${version}`)) errors.push(`PROGRESS.md has no entry for v${version}`);

if (errors.length) {
  console.error("Docs are out of date:\n- " + errors.join("\n- "));
  console.error("\nFix them (see CLAUDE.md, 'Keeping docs current'), then run again.");
  process.exit(1);
}
console.log(`Docs ok for v${version}.`);
