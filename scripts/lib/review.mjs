// The rows of a run as the review page shows them, and what can be done with each.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { approve, recordingOf } from "./approve.mjs";
import { baseline, compare, differing, list, read, resultsOf } from "./results.mjs";
import { placed, tree } from "./tree.mjs";

const parse = (text) => text.trim().split("\n").map(JSON.parse);

/**
 * @param results the folder with the results of the run
 * @param mayApprove whether the run may become a baseline: only one made on GitHub may
 */
export function review({ results, baselines, mayApprove }) {
  /** What was approved since the page was opened, and how to undo it. */
  const approved = new Map();

  function rows() {
    const all = [];
    for (const app of Object.keys(list.apps))
      for (const device of Object.keys(list.devices)) {
        if (!existsSync(join(resultsOf(app, device, results), "run.json"))) continue;
        const { run, folder, verdicts } = compare(app, device, baselines, results);
        for (const verdict of verdicts) {
          const { title } = run.rows.find((one) => one.id === verdict.row) ?? {};
          all.push({ ...verdict, app, device, title, sdk: run.sdk, folder });
        }
      }
    return all.map((one) => ({
      ...one,
      key: `${one.app}/${one.device}/${one.row}`,
      follows: follows(one),
    }));
  }

  /** The app whose baseline will settle this row as well, because both have the same screen. */
  function follows({ app, device, row, folder, status }) {
    const { own, like } = baseline(baselines, app, device, row);
    if (!like || existsSync(own) || (status !== "new" && status !== "changed")) return null;
    const other = join(resultsOf(like, device, results), row, "screen.txt");
    return existsSync(other) && read(other) === read(join(folder, row, "screen.txt")) ? like : null;
  }

  const find = (key) => {
    const row = rows().find((one) => one.key === key);
    if (!row) throw new Error(`There is no row ${key}`);
    return row;
  };
  const files = ({ app, device, row, folder }) => {
    const against = baseline(baselines, app, device, row).file;
    return {
      now: join(folder, row, "1.ndjson"),
      before: against && recordingOf(against),
      picture: join(folder, row, "screen.png"),
      against,
    };
  };

  /** Where the changed parts are, in the approved replay and in the new one. */
  function boxes(row) {
    const { now, before, against } = files(row);
    if (row.status !== "changed" || !existsSync(before)) return { before: [], now: [] };
    const places = [gunzipSync(readFileSync(before)).toString(), read(now)].map((text) =>
      placed(tree(parse(text))),
    );
    const lines = differing(against, join(row.folder, row.row, "screen.txt"));
    // The recording of a baseline from before a change of these scripts may give other lines.
    const old = `${places[0].map(({ line }) => line).join("\n")}\n` === read(against);
    return {
      before: old ? lines.before.map((i) => places[0][i].box) : [],
      now: lines.after.map((i) => places[1][i].box),
    };
  }

  return {
    find,
    /** What the page needs to know of every row. */
    state: () =>
      rows().map((row) => {
        const { now, before, picture } = files(row);
        const { folder, ...rest } = row;
        const first = list.apps[row.app].like;
        const wait =
          first &&
          !row.follows &&
          !existsSync(baseline(baselines, row.app, row.device, row.row).shared)
            ? first
            : null;
        return {
          ...rest,
          has: {
            now: existsSync(now),
            before: !!before && existsSync(before),
            picture: existsSync(picture),
          },
          boxes: boxes(row),
          waits: row.status === "missing" ? null : wait,
          approvable:
            mayApprove &&
            (row.status === "missing" ||
              (["new", "changed"].includes(row.status) && !row.follows && !wait)),
          approved: approved.has(row.key),
        };
      }),

    picture: (key) => readFileSync(files(find(key)).picture),
    /** @param which `now`, or `before` for the approved one */
    recording(key, which) {
      const file = files(find(key))[which === "before" ? "before" : "now"];
      return which === "before" ? gunzipSync(readFileSync(file)) : readFileSync(file);
    },

    /** Approves rows. Stops at one that cannot be approved, whatever the page thought. */
    approve(keys) {
      if (!mayApprove) throw new Error("Only a run made on GitHub can be approved");
      const all = rows();
      for (const key of keys) {
        const row = all.find((one) => one.key === key);
        if (!row) throw new Error(`There is no row ${key}`);
        const { done, why, undo } = approve({ ...row, baselines, verdict: row });
        if (!done) throw new Error(`${key} is not approved: ${why}`);
        // Approved twice, it goes back to what was there before the first time.
        if (!approved.has(key)) approved.set(key, undo);
      }
    },
    undo(key) {
      approved.get(key)?.();
      approved.delete(key);
    },
  };
}
