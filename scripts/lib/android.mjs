// An Android emulator, through adb.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const APP_PORT = "tcp:4100";
const TAG = "rrmobile-apps";
/** Android's logs that say why an app ended. Android 7 takes no list of them in one option. */
const LOGS = ["main", "system", "crash", "events"].flatMap((name) => ["-b", name]);
/** How long an app may take until it has a process, in ms. GitHub's emulators are far slower than a laptop's. */
const STARTS = 15_000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Android closed the app because the emulator had no memory left, which is no fault of the app. */
export const starved = (log, app) => log.includes(`lowmemorykiller: Kill '${app}' (`);

/** Where the Android SDK may be, the most certain place first. */
export const homes = () =>
  [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    join(homedir(), "Library/Android/sdk"),
    "/Library/Android/sdk",
  ].filter(Boolean);

export function adbPath() {
  const found = homes()
    .map((home) => join(home, "platform-tools/adb"))
    .find(existsSync);
  return found ?? "adb";
}

/**
 * @param serial which emulator, such as `emulator-5554`. A phone is refused: its settings are its
 *   owner's, and no baseline is made with them.
 * @param devices the `devices` of versions.json
 */
export function android(serial, devices) {
  if (!/^emulator-\d+$/.test(serial))
    throw new Error(`"${serial}" is not an emulator. Name one, such as emulator-5554`);
  const file = adbPath();
  const adb = (...list) =>
    execFileSync(file, ["-s", serial, ...list], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  /**
   * Runs a command that may run twice. The shell of Android 7 now and then ends with 255 although
   * the command did its work, so that one code is tried again.
   */
  const shell = (command) => {
    for (let time = 1; ; time++) {
      try {
        return adb("shell", command).replaceAll("\r", "").trim();
      } catch (error) {
        if (error.status !== 255 || time === 3) throw error;
      }
    }
  };

  const version =
    shell("getprop ro.build.version.sdk_full") || shell("getprop ro.build.version.sdk");
  const name = `android-${version.replace(/\.0$/, "")}`;
  const expected = devices[name];
  if (!expected)
    throw new Error(
      `${serial} has API ${version}. versions.json has: ${Object.keys(devices).join(", ")}`,
    );

  /** A recording depends on these settings, so a device that has others is refused. */
  function check() {
    const last = (text) => text.split("\n").at(-1).split(": ").at(-1);
    const setting = (table, key, other) => {
      const value = shell(`settings get ${table} ${key}`);
      return value === "null" || value === "" ? other : value;
    };
    const has = {
      size: last(shell("wm size")),
      density: last(shell("wm density")),
      language: shell("getprop persist.sys.locale") || shell("getprop ro.product.locale"),
      "text size": String(Number(setting("system", "font_scale", "1"))),
    };
    const wanted = {
      size: expected.size,
      density: String(expected.density),
      language: "en-US",
      "text size": "1",
    };
    // Android 7 has no dark mode of its own.
    if (parseFloat(version) >= 29) {
      has["dark mode"] = last(shell("cmd uimode night"));
      wanted["dark mode"] = "no";
    }
    const wrong = Object.keys(wanted)
      .filter((key) => has[key] !== wanted[key])
      .map((key) => `its ${key} is ${has[key]} and not ${wanted[key]}`);
    if (wrong.length) throw new Error(`${serial} is not as ${name} should be: ${wrong.join(", ")}`);
  }

  const alive = (number) => shell(`[ -d /proc/${number} ] && echo yes || true`) === "yes";

  return {
    name,
    serial,
    check,

    install(apk, app) {
      adb("install", "-r", "-d", apk);
      // Animations end at once, so no recording is of a moment between two looks.
      for (const key of [
        "window_animation_scale",
        "transition_animation_scale",
        "animator_duration_scale",
      ])
        shell(`settings put global ${key} 0`);
      if (/\bDEBUGGABLE\b/.test(shell(`dumpsys package ${app} | grep -i flags=`)))
        throw new Error(`${apk} is a debug build. Only release builds are tested`);
    },

    /** Leads the app's port to ours, and gives back a function that undoes it. */
    lead(port) {
      const before = adb("reverse", "--list")
        .split("\n")
        .map((line) => line.trim().split(/\s+/).slice(-2))
        .find(([from]) => from === APP_PORT);
      adb("reverse", APP_PORT, `tcp:${port}`);
      return () => {
        if (before) adb("reverse", ...before);
        else adb("reverse", "--remove", APP_PORT);
      };
    },

    /** Opens a row in a new process, and gives back that process's number, or nothing. */
    async open(app, activity, row) {
      const pids = () => shell(`pidof ${app} || true`).split(" ").filter(Boolean);
      // The process that is ended here can still be listed for a moment, and is not the new one.
      const old = pids();
      shell(`logcat ${LOGS.join(" ")} -c`);
      // One command, so that a second try ends what the first one opened.
      shell(`am force-stop ${app}; am start -n ${app}/${activity} --es row ${row}`);
      // Asked at once: Android may start a crashed app again. And more than once: the process comes
      // after the command, and Android 7 now and then lists a running app without its name.
      const started = Date.now();
      while (Date.now() - started < STARTS) {
        const found = pids().find((one) => !old.includes(one));
        if (found) return found;
        await sleep(50);
      }
      return "";
    },

    alive,

    /** What the screen shows, as a PNG. */
    picture() {
      const png = execFileSync(file, ["-s", serial, "exec-out", "screencap", "-p"], {
        maxBuffer: 64 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      });
      if (!png.subarray(0, 4).equals(Buffer.from("\x89PNG", "latin1")))
        throw new Error(`screencap gave no picture: ${png.subarray(0, 100)}`);
      return png;
    },

    /** What the app logged when the SDK reported an error to it. */
    sdkErrors: () =>
      adb("logcat", "-d", "-v", "raw", "-s", `${TAG}:E`)
        .split("\n")
        .filter((line) => line.trim() && !line.startsWith("-----")),

    /** What Android logged since the row was opened, of the app and of the system around it. */
    log: () => adb("logcat", "-d", "-v", "threadtime", ...LOGS),

    /** The window in front when it is not the app's, such as a box that says another app has stopped. */
    covered(app) {
      const front = /mCurrentFocus=(.*)/.exec(shell("dumpsys window | grep mCurrentFocus"))?.[1];
      return front?.includes(`${app}/`) ? null : (front ?? "nothing");
    },

    close: (app) => shell(`am force-stop ${app}`),
  };
}
