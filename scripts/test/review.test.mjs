import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { recordingOf } from "../lib/approve.mjs";
import { logWork, notebook, settings } from "../lib/notes.mjs";
import { list } from "../lib/results.mjs";
import { review } from "../lib/review.mjs";
import { newest } from "../lib/runs.mjs";
import { serve } from "../lib/server.mjs";

const device = Object.keys(list.devices)[0];
/** An app with baselines of its own, and one that is expected to look like it. */
const second = Object.keys(list.apps).find((app) => list.apps[app].like);
const app = list.apps[second].like;

/** A folder with the results of a run and one for baselines, both gone after the test. */
function place(t) {
  const folder = mkdtempSync(join(tmpdir(), "review-"));
  t.after(() => rmSync(folder, { recursive: true }));
  const results = join(folder, "results");
  const baselines = join(folder, "baselines");
  return {
    folder,
    results,
    baselines,
    page: (mayApprove = true) => review({ results, baselines, mayApprove }),
    /** @param rows the wireframes in each row's page, or its events */
    run(of, rows, masked = []) {
      const kept = join(results, of, device, "light");
      rmSync(kept, { recursive: true, force: true });
      for (const [id, children] of Object.entries(rows)) {
        mkdirSync(join(kept, id), { recursive: true });
        const event = {
          type: 2,
          data: { node: { id: 1, type: "root", ...size(100, 200), children } },
        };
        for (const time of [1, 2])
          writeFileSync(join(kept, id, `${time}.ndjson`), `${JSON.stringify(event)}\n`);
      }
      const about = { app: of, sdk: "1.0.0", device, mode: "light", whole: true };
      const all = Object.keys(rows).map((id) => ({ id, title: `Title of ${id}`, masked }));
      writeFileSync(join(kept, "run.json"), JSON.stringify({ ...about, rows: all }));
    },
    baseline: (of, row) => join(baselines, of, device, "light", `${row}.txt`),
  };
}
const size = (width, height) => ({ width, height });
const text = (id, y, words) => ({ id, type: "text", x: 5, y, ...size(50, 10), text: words });
const key = (row, of = app) => `${of}/${device}/${row}`;
const look = (page, row, of) => page.state().find((one) => one.key === key(row, of));

test("a new row is approved with its recording, and undone", (t) => {
  const { run, page, baseline } = place(t);
  run(app, { "TXT-01": [text(2, 0, "a")] });
  const now = page();
  assert.equal(look(now, "TXT-01").status, "new");
  assert.equal(look(now, "TXT-01").title, "Title of TXT-01");
  now.approve([key("TXT-01")]);
  assert.equal(look(now, "TXT-01").status, "same");
  assert.equal(look(now, "TXT-01").approved, true);
  assert.match(now.recording(key("TXT-01"), "before").toString(), /"text":"a"/);
  now.undo(key("TXT-01"));
  assert.equal(look(now, "TXT-01").status, "new");
  assert.equal(existsSync(baseline(app, "TXT-01")), false);
  assert.equal(existsSync(recordingOf(baseline(app, "TXT-01"))), false);
});

test("what changed is outlined where it is on the screen", (t) => {
  const { run, page } = place(t);
  const list = (words) => [
    text(2, 0, "stays"),
    {
      ...{ id: 3, type: "view", x: 10, y: 50, ...size(80, 100), scrollX: 0, scrollY: 30 },
      children: [text(4, 40, words), text(5, 60, "stays too")],
    },
  ];
  run(app, { "SCR-01": list("before") });
  page().approve([key("SCR-01")]);
  run(app, { "SCR-01": list("after") });
  const row = look(page(), "SCR-01");
  assert.equal(row.status, "changed");
  assert.match(row.diff, /-.*"before"[\s\S]*\+.*"after"/);
  assert.deepEqual(row.boxes, { before: [[15, 60, 50, 10]], now: [[15, 60, 50, 10]] });

  run(app, { "SCR-01": [...list("before"), text(6, 180, "one more")] });
  assert.deepEqual(look(page(), "SCR-01").boxes, { before: [], now: [[5, 180, 50, 10]] });
});

test("a leak and a run of this machine cannot be approved", (t) => {
  const { run, page, baseline } = place(t);
  run(app, { "INP-01": [text(2, 0, "the word is linen")] }, ["linen"]);
  assert.equal(look(page(), "INP-01").status, "leaked");
  assert.equal(look(page(), "INP-01").approvable, false);
  assert.throws(() => page().approve([key("INP-01")]), /not approved: leaked/);
  run(app, { "TXT-01": [text(2, 0, "a")] });
  assert.equal(look(page(false), "TXT-01").approvable, false);
  assert.throws(() => page(false).approve([key("TXT-01")]), /made on GitHub/);
  for (const row of ["INP-01", "TXT-01"]) assert.equal(existsSync(baseline(app, row)), false);
});

test("an app with the same screens is settled by the other one", (t) => {
  const { run, page, baseline } = place(t);
  run(app, { "TXT-01": [text(2, 0, "a")], "TXT-04": [text(2, 0, "b")] });
  run(second, { "TXT-01": [text(2, 0, "a")], "TXT-04": [text(2, 0, "other")] });
  const now = page();
  assert.equal(look(now, "TXT-01", second).follows, app);
  assert.equal(look(now, "TXT-01", second).approvable, false);
  assert.equal(look(now, "TXT-04", second).waits, app);
  assert.throws(() => now.approve([key("TXT-04", second)]), /first/);
  now.approve([key("TXT-01"), key("TXT-04")]);
  assert.equal(look(now, "TXT-01", second).status, "same");
  assert.equal(look(now, "TXT-04", second).status, "changed");
  now.approve([key("TXT-04", second)]);
  assert.equal(look(now, "TXT-04", second).status, "same");
  assert.equal(existsSync(baseline(second, "TXT-01")), false);
  assert.equal(existsSync(baseline(second, "TXT-04")), true);
});

test("the baseline of a row that is gone is taken away", (t) => {
  const { run, page, baseline } = place(t);
  run(app, { "TXT-01": [text(2, 0, "a")], "TXT-04": [text(2, 0, "b")] });
  page().approve([key("TXT-01"), key("TXT-04")]);
  run(app, { "TXT-01": [text(2, 0, "a")] });
  const now = page();
  assert.deepEqual(
    now.state().map((row) => row.status),
    ["same", "missing"],
  );
  now.approve([key("TXT-04")]);
  assert.equal(existsSync(baseline(app, "TXT-04")), false);
  assert.equal(existsSync(recordingOf(baseline(app, "TXT-04"))), false);
});

test("a run with a path for a row is refused", (t) => {
  const { run, page, results } = place(t);
  run(app, { "TXT-01": [text(2, 0, "a")] });
  const file = join(results, app, device, "light/run.json");
  writeFileSync(file, readFileSync(file, "utf8").replace('"TXT-01"', '"../TXT-01"'));
  assert.throws(() => page().state(), /is no row/);
});

test("the run of a fork is never taken", () => {
  const made = (id, from, conclusion) => ({
    id,
    conclusion,
    head_repository: from && { full_name: from },
    repository: { full_name: "we/apps" },
  });
  const runs = [
    made(5, "they/apps", "success"),
    made(4, null, "success"),
    made(3, "we/apps", "cancelled"),
    made(2, "we/apps", "failure"),
    made(1, "we/apps", "success"),
  ];
  assert.equal(newest(runs).id, 2);
});

test("notes are kept, and work is logged in a file for its row", (t) => {
  const { folder } = place(t);
  const notes = notebook(join(folder, "own/notes.json"));
  notes.add("a", { kind: "fault", text: "one" });
  notes.add("a", { kind: "limit", text: "two" });
  assert.throws(() => notes.remove("a", 0, "two"), /changed/);
  notes.remove("a", 0, "one");
  assert.deepEqual(notes.all(), { a: [{ kind: "limit", text: "two" }] });
  notes.remove("a", 0, "two");
  assert.deepEqual(notes.all(), {});

  const work = { app, device, row: "TXT-01", status: "changed", diff: "-a\n+b", run: { sdk: "1" } };
  const name = logWork(folder, { ...work, text: "Keep the color", day: "2026-01-01" });
  logWork(folder, { ...work, text: "And the size", day: "2026-01-02" });
  const written = readFileSync(join(folder, name), "utf8");
  assert.match(written, /^# Replay of TXT-01[\s\S]*Keep the color[\s\S]*-a\n\+b/);
  assert.match(written, /## Logged again on 2026-01-02\n\nAnd the size/);

  writeFileSync(join(folder, "own.json"), '{ "work": "not/whole" }');
  assert.throws(() => settings(join(folder, "own.json")), /whole path/);
});

test("the server answers only its own page", async (t) => {
  const { folder, run, page, baseline } = place(t);
  run(app, { "TXT-01": [text(2, 0, "a")] });
  const { url, close } = await serve({
    port: 0,
    rows: page(),
    notes: notebook(join(folder, "notes.json")),
    work: folder,
    run: null,
    trial: true,
  });
  t.after(close);
  const send = (path, given, headers = {}) =>
    new Promise((done, failed) => {
      const { port, host } = new URL(url);
      const all = { host, origin: url, "content-type": "application/json", ...headers };
      const method = given ? "POST" : "GET";
      const request = http.request(
        { host: "127.0.0.1", port, path, method, headers: all },
        (answer) => {
          let body = "";
          answer
            .on("data", (part) => (body += part))
            .on("end", () => done({ status: answer.statusCode, body: JSON.parse(body) }));
        },
      );
      request.on("error", failed).end(given && JSON.stringify(given));
    });
  const approve = { keys: [key("TXT-01")] };
  assert.equal((await send("/state", null, { host: "other.example" })).status, 403);
  assert.equal((await send("/approve", approve, { origin: "http://other.example" })).status, 403);
  assert.equal((await send("/approve", approve, { "content-type": "text/plain" })).status, 403);
  assert.equal((await send("/../package.json")).status, 404);
  assert.equal((await send("/constructor", approve)).status, 404);
  assert.equal(existsSync(baseline(app, "TXT-01")), false);

  const note = { key: key("TXT-01"), kind: "fault", text: " too thin ", log: true };
  const [noted] = (await send("/note", note)).body.rows[0].notes;
  assert.equal(noted.text, "too thin");
  assert.equal(existsSync(join(folder, noted.work)), true);
  assert.equal((await send("/note", { ...note, key: "../x" })).status, 400);
  assert.equal((await send("/approve", approve)).body.rows[0].status, "same");
});
