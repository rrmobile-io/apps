#!/usr/bin/env node
// Opens a page with the replays of a run beside the real screens, to approve them there.
//
//   node scripts/review.mjs                    the last run on GitHub of the branch you are on
//   node scripts/review.mjs 52206029621        another run on GitHub, by its number
//   node scripts/review.mjs --local            what run.mjs left in results/, only to look at
//
// --baselines <folder>   other baselines, to try something out. A run of this machine can be
//                        approved into those
// --port 4170            where the page is
// --no-open              do not open the browser
//
// What is approved is written into this checkout, to be committed as any other change. The page is
// only for this machine.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { notebook, settings } from "./lib/notes.mjs";
import { fail, root } from "./lib/results.mjs";
import { review } from "./lib/review.mjs";
import { download, findRun } from "./lib/runs.mjs";
import { serve } from "./lib/server.mjs";

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      local: { type: "boolean" },
      baselines: { type: "string" },
      port: { type: "string", default: "4170" },
      "no-open": { type: "boolean" },
    },
  });
  if (positionals.length > 1 || (values.local && positionals.length))
    fail("Name one run, or --local");
  if (!existsSync(join(root, "node_modules/@rrweb/replay")))
    fail("The player is not installed yet: pnpm install");

  const own = settings();
  const run = values.local ? null : findRun(positionals[0]);
  if (run) console.log(`Run ${run.id} of ${run.head_branch}: ${run.display_title}`);
  const page = await serve({
    port: Number(values.port),
    rows: review({
      results: run ? download(run) : join(root, "results"),
      baselines: values.baselines ? resolve(values.baselines) : join(root, "baselines"),
      mayApprove: !!run || !!values.baselines,
    }),
    notes: notebook(own.notes),
    work: own.work,
    run: run && {
      id: run.id,
      title: run.display_title,
      branch: run.head_branch,
      commit: run.head_sha.slice(0, 7),
      url: run.html_url,
      day: run.created_at.slice(0, 10),
    },
    trial: !!values.baselines,
  });
  console.log(`\n${page.url}\n\nCtrl+C ends it.`);
  if (!values["no-open"])
    spawn(process.platform === "darwin" ? "open" : "xdg-open", [page.url], { stdio: "ignore" }).on(
      "error",
      () => {},
    );
} catch (error) {
  fail(
    error.code === "EADDRINUSE" ? "The page is open already, or --port is taken" : error.message,
  );
}
