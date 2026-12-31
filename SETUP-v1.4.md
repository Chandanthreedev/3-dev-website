# v1.4 Google Drive setup (untested)
1. Google Cloud Console: create a project, enable Google Drive API.
2. OAuth consent screen: External, add your Gmail as test user.
3. Create OAuth client, type Android, package com.threedev.tracker,
	 SHA1: 7B:19:A3:73:4A:6F:B5:80:33:0C:64:98:11:68:6E:72:DD:B7:DB:40
Restore adds missing records only; settings are not restored. No automatic backup yet.

## v1.5 (untested)
Also enable Google Calendar API and Google Tasks API. Import is one-way from the primary calendar (next 90 days, 250 max) and default task list (100 max). Re-importing adds new items only; edits and deletions in Google are not synced.

## v1.6 (untested)
Reminder notifications (one-off and daily; timing may be a few minutes late; refreshed while the app is open) and share-to-3 DEV for text, saved as a note.
