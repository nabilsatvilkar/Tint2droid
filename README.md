# Tint2Droid

**The tint2 taskbar, on your Android phone.**

If you have ever used [tint2](https://gitlab.com/o9000/tint2) on Linux, you know how good a clean, lightweight taskbar can feel. Tint2Droid brings that look and feel to Android.

It has two parts that work together:

1. **The studio** is a web app where you design your panel: pick a preset, reorder the modules, set the size, position, colours and borders, and watch a live phone or tablet preview update as you go. When you are happy, you export a standard `tint2rc` file.
2. **The Android launcher** is a small app that reads that file and draws the same panel over everything on your phone, with a working taskbar, system tray and executor.

It is built to ask for as little as possible. There are no third-party libraries in the Android app, no storage permission (you import the config through the system file picker) and no internet access.

Live studio: <https://tint2droid.ai.studio/>

## What the studio does

- Four presets to start from: BunsenLabs Slate, Floating Android Dock, Top CrunchBang Rail and Vertical Left Rail.
- Panel modules you can reorder and remove: **L** launcher, **T** taskbar, **E** executor, **S** system tray, **B** battery, **C** clock.
- Geometry and edge docking, margins, auto-hide, background definitions (fill, border, corner radius, opacity) and task, tray and clock styling.
- A live preview on a phone or tablet with two workspaces, an app launcher, and a test of the overlay on top of other apps.
- **Export tint2rc** downloads the config. The *Android Export* tab shows the matching manifest and a Kotlin sketch.

## Run the studio on your computer

You need Node.js 20.19 or newer.

```bash
git clone https://github.com/nabilsatvilkar/Tint2droid.git
cd Tint2droid
npm install
npm run dev        # opens on http://localhost:3000
```

Other commands: `npm run lint` (type check), `npm run build` (production build into `dist/`), `npm run preview`.

## Put the panel on your phone

1. Get the APK (see [Build the Android app](#build-the-android-app) below) and install it.
2. In the studio tap **Export tint2rc**.
3. In the Tint2Droid app tap **Import tint2rc** and pick that file.
4. Tap **Panel on** and allow *Draw over other apps* when Settings opens, then tap **Panel on** again.
5. Tap **Taskbar access** and switch Tint2Droid on (Usage access). This fills the taskbar.
6. Tap **Tray access** and switch Tint2Droid on (Notification access). This fills the tray.

You can also make Tint2Droid your home app, which gives you the app grid underneath the panel.

### What each panel module does on Android

| Code | Module | How it behaves |
|------|--------|----------------|
| L | Launcher | Icons from `launcher_item_app`. Use a package name (for example `com.termux`), or the `.desktop` names the studio exports for its sample apps. |
| T | Taskbar | Apps you opened in the last 6 hours, with the one in front highlighted. Tap one to bring it forward. Android cannot report truly running apps, so this is the closest it allows. |
| S | System tray | An icon for each app that has a notification (package names only, the text is never read), plus Wi-Fi and volume. |
| E | Executor | Runs `execp_command` through `/system/bin/sh` every `execp_interval` seconds and shows the output. It runs with the app's own limited rights and gives up after 5 seconds, so stick to phone-side commands such as `uname -r`, `date` or `cat /proc/loadavg`. |
| B | Battery | The level, with a `+` while charging. |
| C | Clock | `time1_format`, plus `time2_format` when the panel is 40 dp or thicker. |

## Build the Android app

The Android project lives in [`android/`](android/). You do not need Android Studio: GitHub builds it for you.

1. Push the repository to GitHub.
2. Open the **Actions** tab, choose **Android APK** and run it (it also runs on every push that touches `android/`).
3. When it finishes, download **Tint2Droid-apk** from the run's Artifacts.

To publish a release with the APK attached, push a tag such as `v0.2.0`.

### Signed builds, so updates install over the old version

Without a signing key, GitHub makes a new debug key on every run, so one build cannot update the previous one. Create a key once and add it as repository secrets (full steps in [`android/README.md`](android/README.md)): `KEYSTORE_BASE64`, `STORE_PASSWORD`, `KEY_ALIAS` and `KEY_PASSWORD`. After that, every build is a signed release. Keep your key file somewhere safe and never commit it. If you lose it you cannot update the app.

## Publish the studio on GitHub Pages

1. In the repository go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `main`. The **Build and deploy** workflow type-checks, builds and publishes the studio.

The site will be at `https://nabilsatvilkar.github.io/Tint2droid/`.

## Project layout

```
.
├── src/                    The studio (React, TypeScript, Tailwind)
│   ├── App.tsx             Layout, state, export button
│   ├── components/         Inspector, live panel renderer, phone and tablet stage
│   └── utils/              tint2rc parser and writer, Android export text
├── public/                 Favicon
├── android/                The Android launcher and overlay panel (Kotlin, Gradle)
│   └── app/src/main/java/org/tint2droid/launcher/
│       ├── MainActivity.kt                 Home screen and the control buttons
│       ├── Tint2OverlayService.kt          Draws the panel and its modules
│       ├── Tint2Rc.kt                      Reads the exported tint2rc
│       ├── TaskTracker.kt                  Feeds the taskbar
│       └── Tint2NotificationListener.kt    Feeds the tray
└── .github/workflows/
    ├── deploy.yml          Type-check, build and publish the studio to Pages
    └── android.yml         Build the APK (signed when the secrets exist)
```

## Good to know

- The studio's "Studio storage" switch only controls whether it saves your profiles and custom icons in the browser. The Android app itself needs no storage permission.
- The studio is a design tool and a simulation. The real behaviour of the taskbar, tray and executor is what the Android app does, as described above.
- Not implemented yet on the phone: pop-up tooltips, task grouping and the urgent-task blink.

## Credits

Inspired by the tint2 panel for Linux by the tint2 project. The BunsenLabs and CrunchBang preset names are a nod to the desktops that made tint2 popular.
