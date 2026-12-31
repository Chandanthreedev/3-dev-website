# 3 DEV Tracker — Setup & Integration Guide

## What is fully working without extra configuration
- Offline-first app (home, finance, notes, tasks, calendar, planner, goals, habits, wellness, documents, smart assistant).
- Android WebView shell with durable Room widget queue (3dev-local.db, schema v2).
- Mini widgets: Quick Action Mini, Finance Mini, Daily Focus Mini (glossy black/gold).
- Health Connect permissions + sync (requires Health Connect app installed on device).
- Dropbox integration (requires your own Dropbox App key).
- Smart Assistant natural language (income/expense, notes, reminders, events, tasks, water, sleep, self-care).
- Local backups, safety snapshots, restore (additive — never overwrites).
- Multi-tab sync across browser windows.
- GitHub Actions APK build workflow.

## Integration status
### Fully working (no credentials needed)
- Health Connect (needs Health Connect app installed on the device)
- Local backups / safety snapshots
- Widget queue (offline)
- Smart Assistant

### Requires API credentials / additional configuration
- Google Drive backup/restore → Google Cloud project, Drive API enabled, OAuth consent screen, Android OAuth client (package com.threedev.tracker, SHA1 in SETUP-v1.4.md). SHA1: 7B:19:A3:73:4A:6F:B5:80:33:0C:64:98:11:68:6E:72:DD:B7:DB:40
- Google Calendar import → enable Calendar API on the same project
- Google Tasks import → enable Tasks API on the same project
- Gmail notifications → Gmail API + OAuth (read-only scope gmail.readonly)
- Google Contacts → People API + OAuth (contacts.readonly)
- Dropbox → create a scoped app at https://www.dropbox.com/developers/apps (files.metadata.read, files.content.read, files.content.write), redirect URI from the app's Cloud screen
- Google Keep → sharing/import only (no direct sync)
- Spotify → Web API (optional, not required)
- Maps/navigation → Android intents (no credentials)

## Google setup (Drive / Calendar / Tasks / Gmail / Contacts)
1. Google Cloud Console → create a project.
2. Enable: Drive API, Calendar API, Tasks API, Gmail API, People API as needed.
3. OAuth consent screen → External, add your Gmail as a test user.
4. Create an OAuth client of type Android: package `com.threedev.tracker`, SHA1 `7B:19:A3:73:4A:6F:B5:80:33:0C:64:98:11:68:6E:72:DD:B7:DB:40`.
5. Open 3 DEV Tracker → Connected Apps → Connect. The app uses real OAuth 2.0; without the client registered you will see "Not configured", which is correct.

## Dropbox setup
1. https://www.dropbox.com/developers/apps → Create app (scoped access).
2. Permissions: files.metadata.read, files.content.read, files.content.write.
3. Redirect URI: shown on the app's Cloud screen (https://<your-host>/auth/callback).
4. Paste the App key into the Cloud screen. No app secret is needed (PKCE).

## Build
From the repository root, with JDK 17 and Android SDK installed:
    gradle -p android assembleDebug
APK: android/app/build/outputs/apk/debug/app-debug.apk
GitHub Actions workflow builds the APK on push or manual dispatch.

## Honest limitations
- The website's main application UI is a compiled bundle (assets/index-u2.js). Tab/home-screen restructuring requires the React source; the plus/*.js modules and CSS are the editable surface used here for the premium black/champagne-gold theme and integrations.
- External sync is additive (never overwrites or deletes local data).
- Widget entries are processed when the app is opened (no background JS engine while the WebView is closed).
- Reminders appear only while the app is open.
- Android Health Connect needs a native Android app (not the web app).
- Phone and PC do not auto-sync; move data with a backup.

## Data safety
- Backups add missing records only; nothing is overwritten without explicit confirmation.
- Safety snapshots are saved before any restore/import.
- External sync never silently deletes local information.
- Unique record IDs (gcal_, gtask_, nt_, ev_, tk_, rm_, gl_) prevent duplicate entries.
