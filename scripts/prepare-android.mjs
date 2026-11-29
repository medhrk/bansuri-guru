import { readdir, mkdir, copyFile, rm } from 'node:fs/promises';
import { extname, join } from 'node:path';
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
console.log('Prepared static Bansuri Guru Android assets in www/');
