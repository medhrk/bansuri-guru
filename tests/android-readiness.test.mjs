import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(p, 'utf8');
test('Firebase browser login is separate from native Android credential sign-in', () => {
  const cloud = read('cloud.js');
  assert.match(cloud, /isNativePlatform/);
  assert.match(cloud, /bansuriNativeGoogleSignIn/);
  assert.match(cloud, /signInWithCredential/);
  assert.match(cloud, /signInWithPopup/);
});
test('native Google sign-in never uses redirect-based Firebase browser OAuth', () => {
  const source = read('scripts/native-google-auth.js');
  assert.match(source, /GoogleSignIn\.signIn\(\)/);
  assert.match(source, /idToken/);
  assert.doesNotMatch(source, /signInWithRedirect|signInWithPopup/);
});
test('Android practice controls and screen awake are installed in the APK source', () => {
  const androidUI = read('android-ui.js');
  const awake = read('practice-awake.js');
  assert.match(androidUI, /apk-quickbar/);
  assert.match(androidUI, /guidedMonitor\.appendChild\(guidedControls\)/);
  assert.match(androidUI, /questMonitor\.appendChild\(questControls\)/);
  assert.match(awake, /bansuriKeepAwake/);
});
