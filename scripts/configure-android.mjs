import { readFile, writeFile } from 'node:fs/promises';
const file = 'android/app/src/main/AndroidManifest.xml';
let source = await readFile(file, 'utf8');
for (const permission of ['android.permission.RECORD_AUDIO', 'android.permission.MODIFY_AUDIO_SETTINGS']) {
  if (!source.includes('android:name="' + permission + '"')) {
    const tag = '<uses-permission android:name="' + permission + '" />';
    if (!source.includes('<application')) throw new Error('AndroidManifest.xml missing application node');
    source = source.replace('<application', tag + '\n    <application');
  }
}
await writeFile(file, source);
console.log('Microphone permissions ensured in AndroidManifest.xml');
