// Makes a row of a run the baseline, or takes away the baseline of a row that is gone. A baseline is
// the screen as text, which is compared, and beside it the recording it was read from, which is
// only there to be replayed.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { baseline, read } from "./results.mjs";

/** The recording beside a baseline. */
export const recordingOf = (file) => file.replace(/\.txt$/, ".ndjson.gz");

/**
 * @param verdict what `compare` said of the row. Only new, changed and missing rows are taken.
 * @param folder where the run is that `compare` read
 * @returns `done` when the row is approved now, and then `undo`, which puts the files back;
 *   otherwise `why` not
 */
export function approve({ app, device, baselines, folder, verdict }) {
  const { row, status, why } = verdict;
  if (!["new", "changed", "missing"].includes(status))
    return { done: false, why: `${status}${why ? `, ${why}` : ""}` };
  const { own, like, shared } = baseline(baselines, app, device, row);
  if (status !== "missing" && like && !existsSync(shared))
    return { done: false, why: `approve it for ${like} first, so that only what differs is kept` };

  const files = [own, recordingOf(own)];
  const before = files.map((file) => (existsSync(file) ? readFileSync(file) : null));
  const put = (contents) =>
    files.forEach((file, i) => {
      if (contents[i] === null) return rmSync(file, { force: true });
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, contents[i]);
    });

  const now = status === "missing" ? null : read(join(folder, row, "screen.txt"));
  if (now === null || (like && read(shared) === now)) put([null, null]);
  else put([now, gzipSync(readFileSync(join(folder, row, "1.ndjson")), { level: 9 })]);
  return { done: true, undo: () => put(before) };
}
