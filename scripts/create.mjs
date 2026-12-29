#!/usr/bin/env node
// Makes the apps of versions.json in generated/, each from its template.
//
//   node scripts/create.mjs                     every app
//   node scripts/create.mjs <name> [<name>...]  these apps
//   node scripts/create.mjs --build <name>...   and builds them for release
//   node scripts/create.mjs --lock <name>       writes the app's lock file again: do it after
//                                               a version changed, and read what it changed
//
// Only versions that are published can be asked for. A path to a copy of an SDK is refused,
// because installing the published package is part of the test.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const list = JSON.parse(readFileSync(join(root, "versions.json"), "utf8"));
const VERSION = /^\d+(\.\d+)*$/;
const ROWS = "app/src/main/java/io/rrmobile/apps/rows";
/** How a row's function is called: in Compose it draws, and in Views it makes a view for its parent. */
const CALL = { "android-compose": "()", "android-views": "(it)" };

function fail(message) {
  console.error(message);
  process.exit(1);
}

/** Negative when version a is older than b, and 0 when they are the same: 1.9 is older than 1.10. */
function compare(a, b) {
  const [left, right] = [a, b].map((one) => one.split(".").map(Number));
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
}

function* files(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else yield path;
  }
}

/** Writes the versions where the template has {{name}} for them. */
function fill(folder, values) {
  for (const path of files(folder)) {
    if (!/\.(kts|properties|xml)$/.test(path)) continue;
    const text = readFileSync(path, "utf8");
    const filled = text.replace(/\{\{(\w+)\}\}/g, (all, key) => {
      if (values[key] === undefined)
        fail(`${path} asks for ${key}, which versions.json does not have`);
      return values[key];
    });
    if (filled !== text) writeFileSync(path, filled);
  }
}

/** Keeps the rows this version of the framework can build, and writes the list of them. */
function rows(folder, app) {
  const call = CALL[app.template];
  const kept = [];
  const left = [];
  for (const file of readdirSync(folder).sort()) {
    const text = readFileSync(join(folder, file), "utf8");
    const about = Object.fromEntries(
      [...text.split("\npackage ")[0].matchAll(/^\/\/ (\w+): (.+)$/gm)].map((one) => [
        one[1],
        one[2],
      ]),
    );
    if (!about.row) continue;
    const [framework, needed] = about.needs?.split(" ") ?? [];
    if (needed && !VERSION.test(app[framework] ?? ""))
      fail(`${file} needs ${about.needs}, which the app does not name`);
    if (needed && compare(app[framework], needed) < 0) {
      rmSync(join(folder, file));
      left.push(`${about.row} (needs ${about.needs})`);
    } else {
      kept.push({ ...about, name: file.replace(".kt", "") });
    }
  }
  const lines = kept.map(
    (one) =>
      `    Row(id = ${JSON.stringify(one.row)}, title = ${JSON.stringify(one.title)}` +
      `${one.screen === "own" ? ", ownScreen = true" : ""}) { ${one.name}${call} },`,
  );
  writeFileSync(
    join(folder, "Rows.kt"),
    `package io.rrmobile.apps.rows\n\n/** Written by scripts/create.mjs. */\nval Rows: List<Row> = listOf(\n${lines.join("\n")}\n)\n`,
  );
  // What a test has to know: the rows, and the texts that their masked fields hold.
  const about = kept.map((one) => ({
    id: one.row,
    title: one.title,
    masked: one.masked?.split(" | ") ?? [],
  }));
  return { kept, left, about };
}

function gradle(folder, ...more) {
  try {
    execFileSync("./gradlew", [":app:assembleRelease", ...more], { cwd: folder, stdio: "inherit" });
    return true;
  } catch {
    return false;
  }
}

function create(name, { lock = false, build = false } = {}) {
  const app = list.apps[name];
  if (!app) fail(`versions.json has no app ${name}. It has: ${Object.keys(list.apps).join(", ")}`);
  const sdk = list.sdk.android;
  if (!/^\d+\.\d+\.\d+$/.test(sdk))
    fail(`The SDK's version is "${sdk}", and must be a published one such as 1.2.3`);

  const template = join(root, "templates", app.template);
  const target = join(root, "generated", name);
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  // What every app of a platform has comes first, such as Gradle and the SDK's setup.
  for (const from of [join(root, "templates", `${app.template.split("-")[0]}-common`), template])
    cpSync(from, target, {
      recursive: true,
      filter: (path) => path !== join(from, "locks") && !/\/(build|\.gradle|\.kotlin)$/.test(path),
    });
  fill(target, { ...app, name, sdk });
  const { kept, left, about } = rows(join(target, ROWS), app);
  writeFileSync(join(target, "rows.json"), `${JSON.stringify(about, null, 2)}\n`);

  const locked = join(template, "locks", `${name}.lockfile`);
  const lockfile = join(target, "app", "gradle.lockfile");
  // Gradle does not say when the lock overrules a version: it builds the older one without a word.
  // So the lock file's first line holds the versions it was written for.
  const { like, ...built } = app; // which baselines it is compared with changes nothing in the build
  const versions = `# ${JSON.stringify({ sdk, ...built })}`;
  if (!lock) {
    const again = `node scripts/create.mjs --lock ${name}`;
    if (!existsSync(locked)) fail(`${name} has no lock file yet: ${again}`);
    if (readFileSync(locked, "utf8").split("\n")[0] !== versions)
      fail(`The versions of ${name} changed after its lock file was written: ${again}`);
    copyFileSync(locked, lockfile);
    if (build && !gradle(target)) fail(`${name} did not build`);
  } else {
    if (!gradle(target, "--write-locks"))
      fail(`${name} did not build, so its lock file was not written`);
    mkdirSync(dirname(locked), { recursive: true });
    writeFileSync(locked, `${versions}\n${readFileSync(lockfile, "utf8")}`);
  }

  console.log(`generated/${name}  SDK ${sdk}, ${kept.length} rows`);
  for (const one of left) console.log(`  left out: ${one}`);
}

const names = process.argv.slice(2).filter((one) => !one.startsWith("--"));
const lock = process.argv.includes("--lock");
const build = process.argv.includes("--build");
if (lock && !names.length) fail("--lock needs the name of an app");
for (const name of names.length ? names : Object.keys(list.apps)) create(name, { lock, build });
