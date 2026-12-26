// What a run left in results/, and what it means next to the approved baselines.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lines, texts, tree } from "./tree.mjs";

export const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
export const list = JSON.parse(readFileSync(join(root, "versions.json"), "utf8"));
/** Dark and right-to-left are to come. */
export const MODE = "light";

export function fail(message) {
  console.error(message);
  process.exit(1);
}

/** `--name value` for each of `known`, and what is left. */
export function options(known) {
  const found = {};
  const rest = [];
  const given = process.argv.slice(2);
  while (given.length) {
    const one = given.shift();
    if (!one.startsWith("--")) rest.push(one);
    else if (!known.includes(one.slice(2)) || !given.length)
      fail(`${one} is not an option here, or has no value. There are: --${known.join(", --")}`);
    else found[one.slice(2)] = given.shift();
  }
  const [app] = rest;
  if (rest.length !== 1 || !list.apps[app])
    fail(`Name one app of versions.json: ${Object.keys(list.apps).join(", ")}`);
  return { app, ...found, rows: found.rows?.split(",") };
}

export const resultsOf = (app, device) => join(root, "results", app, device, MODE);
const baselineOf = (folder, app, device, row) => join(folder, app, device, MODE, `${row}.txt`);
export const read = (file) => readFileSync(file, "utf8");

/** The app's own baseline, or else the one of the app it is expected to look like. */
export function baseline(folder, app, device, row) {
  const own = baselineOf(folder, app, device, row);
  const like = list.apps[app].like;
  const shared = like && baselineOf(folder, like, device, row);
  return { own, like, shared, file: [own, shared].find((one) => one && existsSync(one)) };
}

/** The recording of a row, taken once or twice. */
const takes = (folder, row) =>
  [1, 2]
    .map((time) => join(folder, row, `${time}.ndjson`))
    .filter(existsSync)
    .map((file) =>
      read(file)
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line)),
    );

export const screen = (events) => `${lines(tree(events)).join("\n")}\n`;

/**
 * What one row's recordings say:
 *
 * - same, changed, new: next to the baseline. The last two are certain only with two takes.
 * - unstable: two takes of the same row differ, so there is nothing to compare
 * - leaked: what a masked field holds can be read in the recording. No baseline can approve that.
 * - broken: the events do not fit together
 */
export function judge(folder, { id, masked }, against) {
  const all = takes(folder, id);
  for (const events of all) {
    const seen = [...texts(events)];
    const leaked = masked.filter((secret) => seen.some((text) => text.includes(secret)));
    if (leaked.length)
      return { status: "leaked", why: `a masked field's text is in it: ${leaked.join(", ")}` };
  }
  let screens;
  try {
    screens = all.map(screen);
  } catch (error) {
    return { status: "broken", why: error.message };
  }
  const file = join(folder, id, "screen.txt");
  writeFileSync(file, screens[0]);
  if (against && read(against) === screens[0] && new Set(screens).size === 1)
    return { status: "same" };
  if (new Set(screens).size > 1) {
    const other = join(folder, id, "screen-2.txt");
    writeFileSync(other, screens[1]);
    return {
      status: "unstable",
      why: "recorded twice, two screens",
      diff: difference(file, other),
    };
  }
  if (!against) return { status: "new", why: "no baseline yet" };
  return { status: "changed", diff: difference(against, file) };
}

function difference(before, after) {
  const { stdout } = spawnSync(
    "git",
    ["diff", "--no-index", "--no-color", "--no-ext-diff", "-U1", "--", before, after],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return stdout.split("\n").slice(4).join("\n").trimEnd();
}

/** Compares every row of a run, writes report.md beside the recordings and gives back the verdicts. */
export function compare(app, device, baselines) {
  const folder = resultsOf(app, device);
  if (!existsSync(join(folder, "run.json"))) fail(`There is no run of ${app} on ${device}`);
  const run = JSON.parse(read(join(folder, "run.json")));
  const verdicts = run.rows.map((row) => ({
    row: row.id,
    ...(row.problem ?? judge(folder, row, baseline(baselines, app, device, row.id).file)),
  }));
  if (run.whole) {
    const kept = dirname(baselineOf(baselines, app, device, "row"));
    for (const file of existsSync(kept) ? readdirSync(kept).sort() : []) {
      const row = file.replace(/\.txt$/, "");
      if (!run.rows.some((one) => one.id === row))
        verdicts.push({
          row,
          status: "missing",
          why: "it has a baseline, and the app has no such row",
        });
    }
  }
  writeFileSync(join(folder, "report.md"), report(run, verdicts));
  return { run, folder, verdicts };
}

function report(run, verdicts) {
  const count = Object.groupBy(verdicts, (one) => one.status);
  const out = [
    `# ${run.app} on ${run.device}`,
    "",
    `SDK ${run.sdk}, ${run.mode}, ${run.madeOn}. ` +
      Object.entries(count)
        .map(([status, all]) => `${all.length} ${status}`)
        .join(", ") +
      ".",
    "",
    "| Row | Result | Why |",
    "| --- | ------ | --- |",
    ...verdicts.map(
      (one) =>
        `| ${one.row} | ${one.status} | ${(one.why ?? "").replaceAll("|", "\\|").replaceAll("\n", " ")} |`,
    ),
  ];
  for (const one of verdicts.filter(({ diff }) => diff)) {
    const all = one.diff.split("\n");
    out.push("", `## ${one.row}: ${one.status}`, "", "````diff", ...all.slice(0, 80), "````");
    if (all.length > 80) out.push("", `And ${all.length - 80} lines more.`);
  }
  return `${out.join("\n")}\n`;
}

export function show({ folder, verdicts }) {
  for (const { row, status, why } of verdicts)
    console.log(`${status.padEnd(9)} ${row}${why ? `  (${why})` : ""}`);
  console.log(`\n${join(folder, "report.md")}`);
  if (verdicts.some((one) => one.status !== "same")) process.exitCode = 1;
}

export function save(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}
