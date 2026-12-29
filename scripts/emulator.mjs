#!/usr/bin/env node
// Starts a new emulator that is as versions.json says, and waits until it is ready.
//
//   node scripts/emulator.mjs <device> [--port 5554] [--install]
//
// The emulator is made again each time, in emulators/, so nothing of an earlier run is on it. It has
// no window and keeps running: adb -s emulator-5554 emu kill ends it. --install downloads the system
// image when it is not there, a few gigabytes. Without it, the script names the command that does.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { adbPath, homes } from "./lib/android.mjs";
import { fail, list, root } from "./lib/results.mjs";

/** How long an emulator may take to start, in ms. A machine of GitHub is slower than a laptop. */
const LATEST = 8 * 60_000;
/** How long the screen must stay as it is before an app is opened on it, in ms. */
const STEADY = 10_000;
/** The emulator's memory, in MB. With 4096, Android 17 closes apps for lack of it, even the one under test. */
const MEMORY = 6144;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { port: { type: "string", default: "5554" }, install: { type: "boolean" } },
});
const [name] = positionals;
const device = list.devices[name];
if (!device || positionals.length !== 1)
  fail(`Name one device of versions.json: ${Object.keys(list.devices).join(", ")}`);
const port = Number(values.port);
if (!Number.isInteger(port) || port % 2 || port < 5554 || port > 5682)
  fail("The port is an even number from 5554 to 5682");
const serial = `emulator-${port}`;

const home = homes().find(existsSync);
if (!home) fail("There is no Android SDK. Say where it is in ANDROID_HOME");
const adb = (...rest) =>
  execFileSync(adbPath(), rest, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
if (adb("devices").includes(`${serial}\t`)) fail(`${serial} is running already`);

const abi = process.arch === "arm64" ? "arm64-v8a" : "x86_64";
const image = `${device.image};${abi}`;
const system = join("system-images", ...image.split(";").slice(1));
const wanted = [
  [image, join(home, system)],
  ["emulator", join(home, "emulator/emulator")],
]
  .filter(([, path]) => !existsSync(path))
  .map(([one]) => one);
if (wanted.length) {
  const tool = join(home, "cmdline-tools/latest/bin/sdkmanager");
  if (!values.install)
    fail(`Not installed yet: ${tool} ${wanted.map((one) => `"${one}"`).join(" ")}`);
  if (!existsSync(tool)) fail(`${tool} is not there. Install the SDK's command-line tools`);
  execFileSync(tool, wanted, { stdio: ["ignore", "ignore", "inherit"] });
}

// The two files that make an emulator. avdmanager writes the same, but takes its screen from a list
// of phones that is not the same in every version of the tool.
const avds = join(root, "emulators");
const avd = join(avds, `${name}.avd`);
rmSync(avd, { recursive: true, force: true });
mkdirSync(avd, { recursive: true });
const [width, height] = device.size.split("x");
const properties = (values) =>
  Object.entries(values)
    .map(([key, value]) => `${key}=${value}\n`)
    .join("");
writeFileSync(
  join(avds, `${name}.ini`),
  properties({ "avd.ini.encoding": "UTF-8", path: avd, target: image.split(";")[1] }),
);
writeFileSync(
  join(avd, "config.ini"),
  properties({
    AvdId: name,
    "PlayStore.enabled": image.includes("playstore"),
    "abi.type": abi,
    "avd.ini.encoding": "UTF-8",
    "disk.dataPartition.size": "4G",
    "hw.cpu.arch": abi === "x86_64" ? "x86_64" : "arm64",
    "hw.cpu.ncore": 4,
    "hw.gpu.enabled": "yes",
    "hw.initialOrientation": "portrait",
    "hw.keyboard": "yes",
    "hw.lcd.density": device.density,
    "hw.lcd.height": height,
    "hw.lcd.width": width,
    "hw.mainKeys": "no",
    "hw.ramSize": MEMORY,
    "image.sysdir.1": `${system}/`,
    showDeviceFrame: "no",
    "tag.id": image.split(";")[2].replace("_ps16k", ""),
    target: image.split(";")[1],
    "vm.heapSize": 256,
  }),
);

const log = join(avds, `${name}.log`);
const out = openSync(log, "w");
const options =
  "-no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader -camera-back none";
const running = spawn(
  join(home, "emulator/emulator"),
  ["-avd", name, "-port", String(port), ...options.split(" ")],
  { detached: true, stdio: ["ignore", out, out], env: { ...process.env, ANDROID_AVD_HOME: avds } },
);
let ended;
running.on("exit", (code) => (ended = code ?? "a signal"));
running.on("error", (error) => (ended = error.message));
running.unref();

const started = Date.now();
const shell = (command) => {
  try {
    return adb("-s", serial, "shell", command);
  } catch {
    return ""; // not reachable yet
  }
};
/** The system is up, and it can install an app and show one. */
const ready = () =>
  shell("getprop sys.boot_completed") === "1" &&
  shell("pm path android").startsWith("package:") &&
  /mCurrentFocus=Window/.test(shell("dumpsys window | grep mCurrentFocus"));
while (!ready()) {
  const late = Date.now() - started > LATEST;
  if (ended !== undefined || late) {
    if (late) running.kill();
    const why = late ? `was not ready after ${LATEST / 60_000} minutes` : `ended with ${ended}`;
    fail(`${readFileSync(log, "utf8").split("\n").slice(-40).join("\n")}\nThe emulator ${why}`);
  }
  await sleep(1000);
}
// A new emulator of Android 17 is in a dark mode of its own at first, and leaves it some time later.
// Android 7 has no such command, and no dark mode.
shell("cmd uimode night no");
// A box that says that another app has stopped would cover the app under test.
shell("settings put global hide_error_dialogs 1");
// Leaving the dark mode makes Android 17 build its navigation bar again. It is away for some seconds,
// and an app opened then gets a screen without it, so its page is higher than in every later row.
const bars = () =>
  shell("dumpsys window | grep -E 'mCurrentFocus=|InsetsSource id=.*type=navigationBars'");
let seen;
let since;
while (!seen || Date.now() - since < STEADY) {
  if (Date.now() - started > LATEST)
    fail(`The screen of ${serial} did not come to rest after ${LATEST / 60_000} minutes:\n${seen}`);
  const now = bars();
  if (now !== seen || now.includes("visible=false")) [seen, since] = [now, Date.now()];
  await sleep(500);
}
console.log(
  `${serial}  ${name}, ${image}, ready in ${Math.round((Date.now() - started) / 1000)} s`,
);
