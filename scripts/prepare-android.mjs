import { readdir, mkdir, copyFile, rm, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { build } from 'esbuild';
const root = process.cwd();
const dest = join(root, 'www');
await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });
const keep = new Set(['.html', '.css', '.js', '.svg', '.webmanifest', '.png', '.jpg', '.jpeg', '.webp', '.ico']);
const files = await readdir(root, { withFileTypes: true });
for (const file of files) {
  if (!file.isFile() || !keep.has(extname(file.name))) continue;
  await copyFile(join(root, file.name), join(dest, file.name));
}
const webClientId = String(process.env.BANSURI_GOOGLE_WEB_CLIENT_ID || '').trim();
if (webClientId && !/^[0-9]+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(webClientId)) {
  throw new Error('BANSURI_GOOGLE_WEB_CLIENT_ID must be a public Google OAuth Web client ID');
}
await writeFile(join(dest,'android-google-config.js'), 'window.BANSURI_GOOGLE_WEB_CLIENT_ID = ' + JSON.stringify(webClientId) + ';\n');
await build({
  entryPoints: [join(root, 'scripts/native-google-auth.js')],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2022'],
  outfile: join(dest, 'native-google-auth.js')
});
const htmlPath = join(dest, 'index.html');
let html = await readFile(htmlPath, 'utf8');
const cloudTag = '<script type="module" src="./cloud.js"></script>';
if (!html.includes(cloudTag)) throw new Error('Bansuri Guru cloud.js script tag not found');
html = html.replace('</head>', '<link rel="stylesheet" href="./android-ui.css"><link rel="stylesheet" href="./android-focus.css"></head>');
html = html.replace(cloudTag,
  '<script src="./android-google-config.js"></script><script src="./native-google-auth.js"></script>' + cloudTag);
html = html.replace('</body></html>', '<script src="./android-ui.js"></script><script src="./android-focus.js"></script></body></html>');
await writeFile(htmlPath, html);
console.log('Prepared native Android assets (native Google login + focused practice view).');
