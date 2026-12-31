# v1.1
Changed: gold launcher and web icons; three widgets; voice capture tidied, then queued and run by Smart Assistant; k/thousand/lakh/crore amounts; unrecognised entries labelled as notes; destructive database fallback removed.
Checked: JS syntax, XML parsing, amount conversion only.
Not tested: APK build, device, voice, widgets, database, end-to-end commands.
Not done: full module audit (Finance, Notes, Calendar, Planner, Lifestyle), reminders/notifications, backup changes, automated tests.
Widget figures update while the app is open.
BEFORE INSTALLING: export a backup. If Android refuses the update (different signing key), do not uninstall without that backup.
Build: gradle -p android assembleDebug (or the GitHub Actions workflow).

# v1.2
- Categories set for salary, food, bills/electricity/rent, shopping and transport.
- tests/assist.test.js (stand-in engine, not the real one) runs before the GitHub build.
- Fixed debug signing key (android/app/debug.keystore) so later GitHub builds can update each other. Keep the repo private; not for Play Store release.
