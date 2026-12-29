#!/usr/bin/env node
// Makes the last run of an app the baseline of its new and changed rows. Look at the replays first,
// with review.mjs, which can approve too: from then on, what is approved here counts as right.
//
//   node scripts/approve.mjs <app> --device android-24 [--rows BTN-01,TXT-01] [--baselines <folder>]
//
// baselines/ takes only runs made on GitHub, so that all of them come from the same kind of machine.
// To try something out, give another folder.
import { join } from "node:path";
import { approve } from "./lib/approve.mjs";
import { compare, fail, options, root } from "./lib/results.mjs";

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
for (const verdict of chosen) {
  const { row, status } = verdict;
  if (status === "same") continue;
  const { done, why } = approve({ app, device, baselines: folder, folder: results, verdict });
  if (!done) refused++;
  if (done && status === "missing") console.log(`removed   ${row}`);
  else console.log(done ? `approved  ${row}: it was ${status}` : `left out  ${row}: ${why}`);
}
if (refused) process.exitCode = 1;
