#!/usr/bin/env node
// Opens every row of an app on an emulator, records it, and compares it with its baseline.
//
//   node scripts/run.mjs <app> --device emulator-5554 [--rows BTN-01,TXT-01] [--baselines <folder>]
//
// The app must have been made and built: node scripts/create.mjs --build <app>. A row that is not
// the same as its baseline is recorded once more, to tell a change from a recording that does not
// repeat. The result is in results/<app>/<device>/<mode>/, and the exit code is 0 only when every
// row is the same.
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { android, starved } from "./lib/android.mjs";
import { receiver } from "./lib/receiver.mjs";
import {
  MODE,
  baseline,
  compare,
  fail,
  judge,
  list,
  options,
  read,
  resultsOf,
  root,
  show,
} from "./lib/results.mjs";
import { tree, wireframes } from "./lib/tree.mjs";

const ACTIVITY = "io.rrmobile.apps.MainActivity";
/** How long the recording must be quiet, how early that counts, and when the wait ends, in ms. */
const QUIET = 1500;
const EARLIEST = 3000;
const LATEST = 20_000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const asked = options(["device", "rows", "baselines"]);
const { app } = asked;
if (!asked.device) fail("Name the emulator: --device emulator-5554");
const baselines = asked.baselines ?? join(root, "baselines");

const made = join(root, "generated", app);
const output = join(made, "app/build/outputs/apk/release");
if (!existsSync(join(output, "output-metadata.json")))
  fail(`${app} is not built: node scripts/create.mjs --build ${app}`);
const build = JSON.parse(read(join(output, "output-metadata.json")));
if (build.variantName !== "release") fail("Only release builds are tested");
const all = JSON.parse(read(join(made, "rows.json")));
const unknown = asked.rows?.filter((id) => !all.some((row) => row.id === id)) ?? [];
if (unknown.length) fail(`${app} has no row ${unknown.join(", ")}`);
const rows = asked.rows ? all.filter((row) => asked.rows.includes(row.id)) : all;

let device;
let folder;
try {
  device = android(asked.device, list.devices);
  folder = resultsOf(app, device.name);
  // Before the check, so that a run that is refused leaves no older report behind.
  rmSync(folder, { recursive: true, force: true });
  device.check();
} catch (error) {
  fail(error.message);
}
mkdirSync(folder, { recursive: true });

const inbox = await receiver();
const undo = device.lead(inbox.port);
try {
  device.install(join(output, build.elements[0].outputFile), build.applicationId);
  const done = [];
  for (const row of rows) {
    let problem = await take(row, 1);
    if (!problem) {
      const against = baseline(baselines, app, device.name, row.id).file;
      const { status } = judge(folder, row, against);
      if (status === "new" || status === "changed") problem = await take(row, 2);
    }
    done.push({ ...row, problem });
    process.stderr.write(problem ? "x" : ".");
  }
  process.stderr.write("\n");
  const run = {
    app,
    sdk: list.sdk.android,
    device: device.name,
    mode: MODE,
    madeOn:
      process.env.GITHUB_ACTIONS === "true" ? "made on GitHub" : "made on a developer's machine",
    whole: !asked.rows,
    rows: done,
  };
  writeFileSync(join(folder, "run.json"), `${JSON.stringify(run, null, 2)}\n`);
  show(compare(app, device.name, baselines));
} finally {
  device.close(build.applicationId);
  undo();
  inbox.close();
}

/** Records a row once and keeps its events. Gives back what went wrong, or nothing. */
async function take(row, time) {
  const before = new Set(inbox.recordings.keys());
  const started = Date.now();
  const running = await device.open(build.applicationId, ACTIVITY, row.id);
  let settled = false;
  let recording;
  while (!settled && Date.now() - started < LATEST) {
    await sleep(100);
    recording = [...inbox.recordings.values()].findLast((one) => !before.has(one.id));
    // A recording can look whole although the app crashed right after it was sent.
    if (!running) return crashed(row, "the app did not start");
    if (!device.alive(running)) return crashed(row, "the app's process is gone");
    settled =
      recording !== undefined &&
      Date.now() - recording.last >= QUIET &&
      Date.now() - started >= EARLIEST &&
      arrived(row, recording.events);
  }
  if (!recording) return { status: "silent", why: "no recording came" };
  // An event that was too large for the WebSocket comes by POST, later than those after it.
  const events = recording.events.toSorted((a, b) => a.timestamp - b.timestamp);
  mkdirSync(join(folder, row.id), { recursive: true });
  writeFileSync(
    join(folder, row.id, `${time}.ndjson`),
    events.map((event) => `${JSON.stringify(event)}\n`).join(""),
  );
  if (time === 1) photograph(row);
  const about = events.find((event) => event.data?.tag === "recording-meta")?.data.payload;
  if (about?.app !== app || about?.recordVersion !== list.sdk.android)
    throw new Error(
      `The recording is of ${about?.app} with SDK ${about?.recordVersion}, not of ${app} with ${list.sdk.android}`,
    );
  const errors = device.sdkErrors();
  if (errors.length) return { status: "error", why: `the SDK reported: ${errors[0]}` };
  const other = device.covered(build.applicationId);
  // Asked last: an app that is gone has no window in front either.
  if (!device.alive(running)) return crashed(row, "the app's process is gone");
  if (other) return { status: "covered", why: `another window is in front: ${other}` };
  if (!settled)
    return { status: "unfinished", why: `not whole and quiet after ${LATEST / 1000} seconds` };
}

/** Keeps Android's log beside the recording: it is the only place that says why an app is gone. */
function crashed(row, why) {
  mkdirSync(join(folder, row.id), { recursive: true });
  const log = device.log();
  writeFileSync(join(folder, row.id, "crash.txt"), log);
  if (starved(log, build.applicationId))
    why = "Android closed the app because the emulator had no memory left";
  return { status: "crashed", why: `${why}. Its log is in ${row.id}/crash.txt` };
}

/**
 * Keeps what the emulator shows, for the person who reviews the replay. Nothing is compared with it,
 * so a row does not fail without it.
 */
function photograph(row) {
  try {
    writeFileSync(join(folder, row.id, "screen.png"), device.picture());
  } catch (error) {
    console.error(`\nNo picture of ${row.id}: ${error.message}`);
  }
}

/** Whether the row itself is on the screen: a page is often recorded empty first. */
function arrived(row, events) {
  try {
    for (const { identifier } of wireframes(tree(events))) {
      // In Views it is the name of the view's ID, such as btn_01_filled.
      const name = identifier?.toUpperCase().replaceAll("_", "-");
      if (name === row.id || name?.startsWith(`${row.id}-`)) return true;
    }
    return false;
  } catch {
    // The events do not fit together, and the comparison says how.
    return true;
  }
}
