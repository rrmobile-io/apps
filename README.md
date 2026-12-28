# rrmobile apps

Small apps that try the released [rrmobile](https://github.com/rrmobile-io/rrmobile) SDKs on the oldest and the newest versions they support.

The apps are made from templates and are not kept here. Each installs the SDK from the registry it is published to, never from a copy of its code: installing the package is part of the test. Only release builds are made, because a shrunk app is what people use.

## The apps

| App                    | Compose | Material 3 | Kotlin | Android Gradle plugin |
| ---------------------- | ------- | ---------- | ------ | --------------------- |
| `android-compose-1.10` | 1.10.0  | 1.4.0      | 2.2.21 | 8.13.2                |
| `android-compose-1.13` | 1.13.1  | 1.5.0      | 2.5.0  | 9.5.3                 |

| App             | AppCompat | Material Components | Kotlin | Android Gradle plugin |
| --------------- | --------- | ------------------- | ------ | --------------------- |
| `android-views` | 1.8.0     | 1.14.0              | 2.5.0  | 9.5.3                 |

The app of Views and XML has no Compose in it, and installs the SDK without its reader of Compose. All of them run on Android 7 (API 24) and later. An Android version is an emulator that runs the same app, not another app.

## Make and run one

It needs Node 24, Java 17 or later, and the Android SDK with platform 37.1. Gradle builds with a Java 17 of its own, which it looks for on the machine.

```sh
node scripts/create.mjs android-compose-1.10
cd generated/android-compose-1.10
./gradlew :app:assembleRelease
adb install -r app/build/outputs/apk/release/app-release.apk
```

The app opens on a list of its rows. A row can be opened by name, which is how a test does it:

```sh
adb shell am start -n io.rrmobile.apps.compose/io.rrmobile.apps.MainActivity --es row TXT-01
```

A row the app does not have stops the app, so that a wrong name never passes as a test.

It sends its recording to `http://localhost:4100` on the device. A test leads that port to itself. To look at a recording by hand, start the collector service of the rrmobile repo and run `adb reverse tcp:4100 tcp:4100`.

## Test one

A test opens every row on an emulator, records it, and compares the screen in the recording with an approved one, its baseline.

GitHub does it for every pull request and every change of `main`, for all apps on all Android versions ([`android.yml`](.github/workflows/android.yml)). The run's page shows the reports. To do it on your machine:

```sh
node scripts/create.mjs --build android-compose-1.13
node scripts/emulator.mjs android-24
node scripts/run.mjs android-compose-1.13 --device emulator-5554
adb -s emulator-5554 emu kill
```

`--rows BTN-01,TXT-01` runs only those. Two emulators can be tested at the same time: give the second one `--port 5556`, and `run` its name, `emulator-5556`.

`emulator` makes a new emulator each time, as `versions.json` describes it, and runs it without a window. It needs the system image, and names the command that installs it. With `--install` it does that itself, which downloads a few gigabytes.

An emulator of your own works too when its Android version, its screen's size and its density are those of `versions.json`, its language is English (United States), its text size is the usual one and it is not in dark mode. A recording depends on all of these, so the run stops when one differs. It turns the animations off and leaves them off.

The result is `results/<app>/<device>/light/report.md`, with each row's recording beside it. `run` ends with 0 only when every row is the same.

| Result       | What it means                                                                      |
| ------------ | ---------------------------------------------------------------------------------- |
| `same`       | The screen is the baseline's                                                       |
| `changed`    | It is not, twice in the same way. The report shows the lines that differ           |
| `new`        | The row has no baseline yet                                                        |
| `missing`    | There is a baseline, and the app has no such row                                   |
| `unstable`   | Two recordings of the row differ, so there is nothing to compare                   |
| `leaked`     | The recording holds a text that a masked field shows. No baseline can approve that |
| `crashed`    | The app ended, even if its recording looks whole                                   |
| `silent`     | No recording came                                                                  |
| `unfinished` | The row did not come, or the recording was never quiet, in 20 seconds              |
| `error`      | The SDK reported an error to the app                                               |
| `broken`     | The recording's events do not fit together                                         |
| `covered`    | Another window was in front, such as a box that says that another app has stopped  |

`node scripts/compare.mjs <app> --device android-24` compares the last run again, without a device. To see a recording as a replay, send it to the collector service:

```sh
curl --data-binary @results/android-compose-1.13/android-24/light/TXT-01/1.ndjson \
  -H "Content-Type: application/x-ndjson" http://localhost:4100/recordings/txt-01/events
```

## Approve a baseline

Read the report first. Then take the results from GitHub, with the number of the run that its address ends with, and approve them:

```sh
rm -rf results
gh run download <run> --name results --dir results
node scripts/approve.mjs android-compose-1.13 --device android-24
```

It takes the new and the changed rows, or those of `--rows`. It takes no row with another result, and only a run made on GitHub, so that every baseline comes from the same kind of machine. To try it out, give `run` and `approve` a folder of your own with `--baselines <folder>`.

A baseline is a text file with one line for each wireframe, so a pull request shows what changed. An app with `like` in `versions.json` is compared with that other app's baselines, and has one of its own only where it differs.

## What is where

| Path                        | What it is                                                            |
| --------------------------- | --------------------------------------------------------------------- |
| `versions.json`             | The SDK's version, the devices, and every app with its versions       |
| `templates/<template>/`     | The app itself, with `{{name}}` where a version goes                  |
| `templates/android-common/` | What every Android app has: Gradle, the SDK's setup and the pictures  |
| `templates/*/locks/`        | The exact version of every library each app is built with             |
| `scripts/create.mjs`        | Makes the apps in `generated/`, which Git ignores                     |
| `scripts/emulator.mjs`      | Makes an emulator in `emulators/`, which Git ignores, and starts it   |
| `scripts/run.mjs`           | Tests an app on an emulator, and writes `results/`, which Git ignores |
| `scripts/compare.mjs`       | Compares the last run again                                           |
| `scripts/approve.mjs`       | Makes the last run the baseline                                       |
| `baselines/`                | The approved screens. There are none yet                              |

## Change a version

1. Change it in `versions.json`.
2. Run `node scripts/create.mjs --lock <app>`, which builds the app and writes its lock file again. Without this, `create` refuses the app.
3. Read what changed in the lock file: it is what the new version brings into an app.

## Add a row

A row is one file in the template's `rows/` folder. The comments at its top say what it is:

```kotlin
// row: BTN-01-SIZES
// title: Button: the expressive sizes and shapes
// needs: compose 1.13
```

The function has the name of the file. `needs` leaves the row out of an app with an older version, and `create` lists what it left out. `// screen: own` is for a row that fills the screen and scrolls by itself. Nothing in a row may depend on the time, on chance or on the network, because recordings of it are compared. The recording waits for a test tag that is the row's ID or begins with it, so a row has one.

In `android-views` the function gets the parent and returns the row's view, and the layout is `res/layout/row_btn_01.xml`. There an `android:id` such as `btn_01` or `btn_01_filled` does what the test tag does in Compose.

A row that fills in a field names what the field holds, so that a test can look for it in the recording:

```kotlin
// masked: linen | AB12
```

## Test the scripts

```sh
node --test 'scripts/test/*.test.mjs'
```

## License

[MIT](LICENSE)
