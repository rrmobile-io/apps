// The runs of this repo on GitHub, through its command line tool, gh.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { root } from "./results.mjs";

const RUNS = "repos/{owner}/{repo}/actions";

function gh(...words) {
  try {
    return execFileSync("gh", words, {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (error.code === "ENOENT")
      throw new Error("GitHub's command line tool is not here: https://cli.github.com");
    throw new Error(`gh ${words.slice(0, 2).join(" ")}: ${error.stderr?.trim() || error.message}`);
  }
}

export const branch = () =>
  execFileSync("git", ["branch", "--show-current"], { cwd: root, encoding: "utf8" }).trim();

/**
 * A run of a fork is not ours: whoever made it chose what is in its results. It must not reach the
 * page, and far less the baselines.
 */
export const ours = (run) =>
  !!run.head_repository && run.head_repository.full_name === run.repository.full_name;

/** The newest of `runs` that has results to look at. */
export const newest = (runs) =>
  runs.find((run) => ours(run) && ["success", "failure"].includes(run.conclusion));

/** The run with this number, or else the last one that ended on this branch. */
export function findRun(number) {
  if (number) {
    if (!/^\d+$/.test(number)) throw new Error(`"${number}" is not the number of a run`);
    const run = JSON.parse(gh("api", `${RUNS}/runs/${number}`));
    if (!ours(run))
      throw new Error(`Run ${number} is of a fork, ${run.head_repository?.full_name}`);
    if (run.status !== "completed") throw new Error(`Run ${number} has not ended`);
    return run;
  }
  const here = branch();
  const query = `branch=${encodeURIComponent(here)}&status=completed&per_page=50`;
  const { workflow_runs: runs } = JSON.parse(
    gh("api", `${RUNS}/workflows/android.yml/runs?${query}`),
  );
  const run = newest(runs);
  if (!run) throw new Error(`No run has ended on the branch "${here}". Name one by its number`);
  return run;
}

/** Downloads the results of a run once, and gives back their folder. */
export function download(run) {
  // A run that was started again keeps its number.
  const folder = join(root, "reviews", `${run.id}-${run.run_attempt}`);
  if (existsSync(folder)) return folder;
  const part = `${folder}.part`;
  rmSync(part, { recursive: true, force: true });
  mkdirSync(part, { recursive: true });
  gh("run", "download", String(run.id), "--name", "results", "--dir", part);
  renameSync(part, folder);
  return folder;
}
