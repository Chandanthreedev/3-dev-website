# 3 DEV Tracker – Android and Web package (upgraded)

## Summary
- Preserved the supplied website deployment bundle and its existing assets/scripts intact.
- Preserved the existing native Android WebView shell and AppWidget implementation.
- Upgraded the native widget's SharedPreferences submission queue to a durable Room database (`3dev-local.db`), schema version 2, with a real migration (1 -> 2) adding prefix/source columns, and fallback-to-destructive-migration only as a last resort.
- Added duplicate suppression for identical pending submissions within a 60-second window (native + queue).
- Added Android permissions: RECORD_AUDIO, POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, RECEIVE_BOOT_COMPLETED, ACCESS_NETWORK_STATE.
- Added ThreeDevApp (Application) to initialise Room early so the widget keeps working before the main app is opened.
- Added ConnectivityReceiver and BootReceiver to keep the queue durable across network changes and reboots.
- Hardened the WebView (file URL access disabled, mixed content never allowed, no auto popups).
- Hardened the website-to-native queue drain with exponential backoff, online-event retry, and reset of busy state on errors; entries remain queued on failure.
- Kept widget actions for general quick add, Finance, Notes, Calendar, Planner and Smart Assistant access, plus voice dictation.
- Kept the GitHub Actions APK build workflow.
- Kept the offline daily quote generator (12,369,167 distinct messages).

## Architecture boundary (honest)
The native Room database in this package is the durable widget-to-app handoff queue, not a replacement for the website's existing application database. The website persists its main application state through its browser-side data layer (IndexedDB + localStorage, see index-u2.js VD/o1). When the Android app is open, website/plus/native.js passes queued widget commands into the existing Smart Assistant engine (__d3engine via __d3x) and saves them through the website's current persistence layer. A native background worker cannot safely execute the existing JavaScript Smart Assistant/data engine while the WebView is closed, so widget entries are processed when the app loads. This limitation is stated rather than represented as full background sync.

## Build
From the repository root, with JDK 17 and Android SDK installed:

    gradle -p android assembleDebug

The debug APK is generated at:

    android/app/build/outputs/apk/debug/app-debug.apk

The included GitHub Actions workflow also builds a debug APK on push or manual workflow dispatch.

## Install and add the widget
1. Install app-debug.apk on a Pixel device.
2. Open 3 DEV Tracker once and allow its local website data to initialise.
3. Long-press an empty area of the home screen.
4. Choose Widgets, find 3 DEV Tracker, then drag 3 DEV Quick Add onto the home screen.
5. Tap the widget's entry, Finance, Note, Event or Task control, type or dictate an instruction, and tap Save to 3 DEV.
6. Open 3 DEV Tracker to let the existing Smart Assistant engine process the pending item.

## Validation performed in this environment
- JavaScript syntax check for website/plus/native.js passed with Node.js.
- Android XML files parsed successfully.
- ZIP structure and required source/configuration files checked.

## Not validated here
- APK compilation and installation (no Android SDK or Gradle in this environment).
- Runtime widget rendering on a Pixel 9 Pro XL.
- Runtime Room migration/device behaviour.
- Full natural-language command coverage, calendar notifications, and multi-device sync.
