#!/usr/bin/env node
// Makes the last run of an app the baseline of its new and changed rows. Read report.md first: from
// then on, what is approved here counts as right.
//
//   node scripts/approve.mjs <app> --device android-24 [--rows BTN-01,TXT-01] [--baselines <folder>]
//
// baselines/ takes only runs made on GitHub, so that all of them come from the same kind of machine.
// To try something out, give another folder.
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { baseline, compare, fail, options, read, root, save } from "./lib/results.mjs";

const { app, device, rows, baselines } = options(["device", "rows", "baselines"]);
if (!device) fail("Name the device as the run did, such as --device android-24");
const folder = baselines ?? join(root, "baselines");
const { run, folder: results, verdicts } = compare(app, device, folder);
if (!baselines && run.madeOn !== "made on GitHub")
  fail(
    "This run was not made on GitHub, so it cannot go into baselines/. Give --baselines <folder> to try it out",
  );

const chosen = verdicts.filter((one) => (rows ? rows.includes(one.row) : one.status !== "same"));
const missing = rows?.filter((row) => !verdicts.some((one) => one.row === row)) ?? [];
if (missing.length) fail(`The run has no row ${missing.join(", ")}`);
let refused = 0;
for (const { row, status, why } of chosen) {
  const { own, like, shared } = baseline(folder, app, device, row);
  if (status === "missing") {
    rmSync(own);
    console.log(`removed   ${row}`);
  } else if (status !== "new" && status !== "changed") {
    if (status !== "same") refused++;
    console.log(`left out  ${row}: ${status}${why ? `, ${why}` : ""}`);
  } else if (like && !existsSync(shared)) {
    refused++;
    console.log(
      `left out  ${row}: approve it for ${like} first, so that only what differs is kept`,
    );
  } else {
    const now = read(join(results, row, "screen.txt"));
    if (like && read(shared) === now) rmSync(own, { force: true });
    else save(own, now);
    console.log(`approved  ${row}: it was ${status}`);
  }
}
if (refused) process.exitCode = 1;
