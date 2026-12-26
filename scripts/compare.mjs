#!/usr/bin/env node
// Compares the last run of an app with the baselines again, without a device.
//
//   node scripts/compare.mjs <app> --device android-24 [--baselines <folder>]
import { join } from "node:path";
import { compare, fail, options, root, show } from "./lib/results.mjs";

const { app, device, baselines = join(root, "baselines") } = options(["device", "baselines"]);
if (!device) fail("Name the device as the run did, such as --device android-24");
show(compare(app, device, baselines));
