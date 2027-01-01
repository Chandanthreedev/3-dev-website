# v1.7: new Home screen and avatar

## Home
Greeting (morning, afternoon, evening, night), live clock, priorities and today's tasks, day summary, finance, activity,
reminders and quick actions (task, expense, note, Smart Assistant). The previous Home is one tap away:
"Open the full dashboard". Nothing was removed and the data format is unchanged.

## Avatar
- Built-in character: hand-drawn layered SVG based on your reference photo (2.5D, not a true 3D model).
  Walks in, breathes, blinks, waves (tap it), cheers when a task is ticked, nods on saving and on reaching the step goal.
- Settings (gear on the Home card): show/hide, left/right, size, motion on/off. Phone "reduce motion" is respected.
- Your own artwork: upload a PNG/WebP/JPG (transparent background looks best). It is stored only on that device,
  is not part of backups, and moves as one piece.
- Your photograph is not included in the project. The drawn character is (website/plus/avatar.js), so anyone who can
  open a public copy of the website can see it.

## If you want automatic photo-to-3D later
This needs an outside avatar or image-generation service, an account and API key, and a small server to keep the key
secret (never put it in the app or website). It is not built.

## Known gaps
- APK not compiled or run on a phone here. Build with the `apk` GitHub workflow.
- Connected Apps (Android screen): the Dropbox card opens an address that will not work from the external browser;
  Gmail and Contacts cards only open Google's websites; "Auto sync" boxes save a setting that nothing acts on.
- Money baskets: see BASKETS.md. Character artwork: see CHARACTER.md.
