import assert from "node:assert/strict";
import { test } from "node:test";
import { starved } from "../lib/android.mjs";

const line = (app) =>
  `12-29 06:30:29.020   289   289 I lowmemorykiller: Kill '${app}' (6980), uid 10229, oom_score_adj 905`;

test("an app that Android closed for lack of memory is told apart from a crash", () => {
  assert.equal(starved(line("io.rrmobile.apps.views"), "io.rrmobile.apps.views"), true);
});

test("another app that Android closed says nothing about ours", () => {
  assert.equal(starved(line("com.android.vending"), "io.rrmobile.apps.views"), false);
  assert.equal(starved(line("io.rrmobile.apps.views.other"), "io.rrmobile.apps.views"), false);
});
