# Tint2Droid launcher (Android)

A home-screen launcher plus a tint2-style overlay panel, driven by the `tint2rc`
file that the Tint2Droid studio exports.

## First run
1. Install the APK and set Tint2Droid as your home app (optional).
2. In the studio tap **Export tint2rc**, then in the app tap **Import tint2rc**.
3. Tap **Panel on** and allow *Draw over other apps*.
4. Tap **Taskbar access** and switch on Tint2Droid (Usage access). This fills the taskbar.
5. Tap **Tray access** and switch on Tint2Droid (Notification access). This fills the tray.

## What each panel item does
| Code | Item | Notes |
|------|------|-------|
| L | Launcher | Icons from `launcher_item_app`. Use a package name, or the .desktop names the studio exports. |
| T | Taskbar | Apps opened in the last 6 hours; the front app is highlighted. Android cannot report truly running apps. |
| S | System tray | Apps with a notification (package names only), plus Wi-Fi and volume. |
| E | Executor | Runs `execp_command` through `/system/bin/sh` every `execp_interval` seconds, 5 s timeout. Phone-side commands only (uname, date, cat /proc/...). |
| B | Battery | Level, "+" while charging. |
| C | Clock | `time1_format` (and `time2_format` when the panel is 40 dp or thicker). |

## Signed releases (so new builds install over old ones)
GitHub makes a fresh debug key on every run, so debug APKs cannot update each other.
Create one key and store it as repository secrets:

```
keytool -genkeypair -v -keystore release.jks -alias tint2droid -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.jks     # copy the output
```
Repo Settings > Secrets and variables > Actions, add:
`KEYSTORE_BASE64` (the base64 text), `STORE_PASSWORD`, `KEY_ALIAS` (tint2droid), `KEY_PASSWORD`.
Keep `release.jks` somewhere safe and never commit it: losing it means you can no longer update the app.
