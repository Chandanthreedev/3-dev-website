'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const buildGradle = read('android/app/build.gradle');
assert.match(buildGradle, /applicationId\s*=\s*?"com\.threedev\.tracker"|applicationId\s+"com\.threedev\.tracker"/,
  'Android application ID must remain com.threedev.tracker');

const manifest = read('android/app/src/main/AndroidManifest.xml');
const widgetNames = [
  'QuickWidget', 'DashboardWidget', 'FullWidget', 'FocusWidget',
  'FinanceWidget', 'HabitWidget', 'MoodWidget', 'WaterWidget', 'NotesWidget'
];
for (const name of widgetNames) {
  const receiver = new RegExp(`<receiver\\b(?=[^>]*android:name="\\.${name}")[^>]*>[\\s\\S]*?<\\/receiver>`);
  const match = manifest.match(receiver);
  assert.ok(match, `Manifest receiver missing: ${name}`);
  assert.match(match[0], /android\.appwidget\.provider/,
    `${name} must declare AppWidget provider metadata`);
  const xml = match[0].match(/android:resource="@xml\/([^"]+)"/);
  assert.ok(xml, `${name} must reference widget provider metadata`);
  assert.ok(fs.existsSync(path.join(root, 'android/app/src/main/res/xml', `${xml[1]}.xml`)),
    `${name} references missing ${xml[1]}.xml`);
}
assert.equal((manifest.match(/<receiver\b/g) || []).length >= 9, true,
  'Manifest should retain all widget receivers');

const widgetSource = read('android/app/src/main/java/com/threedev/tracker/Widgets.kt');
for (const name of widgetNames) assert.match(widgetSource, new RegExp(`class\\s+${name}\\b`),
  `Kotlin widget class missing: ${name}`);
assert.match(read('android/app/src/main/java/com/threedev/tracker/Quick.kt'), /3dev-local\.db/, 'Native queue database name changed unexpectedly');

const website = path.join(root, 'website');
const jsFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.js')) jsFiles.push(full);
  }
}
walk(website);
for (const file of jsFiles) execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });

for (const file of [
  'website/assets/index-u2.js',
  'website/assets/index-BfDtZRGD.css',
  'website/plus/native.js',
  'website/plus/baskets.js',
  'website/plus/locker-overlay.js',
  'website/plus/wellness-tools.js',
  'android/app/src/main/AndroidManifest.xml',
  '.github/workflows/apk.yml'
]) assert.ok(fs.existsSync(path.join(root, file)), `Required project file missing: ${file}`);

console.log(`Project integrity passed: ${widgetNames.length} widget classes, ${jsFiles.length} website JavaScript files, core project files present.`);
