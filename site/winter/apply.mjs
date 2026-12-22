// Puts the Winter set on saralobolibrary.com: node apply.mjs <folder of the site>
// It copies the set's files there and applies patches.json to the pages. Each patch names the exact text it replaces and
// must find it once, so on a site that has changed since it stops before writing anything instead of breaking a page.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), site = process.argv[2];
if (!site) throw new Error('usage: node apply.mjs <site folder>');
const pages = {};
for (const { file, from, to } of JSON.parse(readFileSync(join(here, 'patches.json'), 'utf8'))) {
  const text = pages[file] ?? readFileSync(join(site, file), 'utf8'), parts = text.split(from);
  if (parts.length !== 2) throw new Error(`${file}: "${from.trim().slice(0, 70)}" found ${parts.length - 1} times (is the set already there?)`);
  pages[file] = parts.join(to);
}
for (const [file, text] of Object.entries(pages)) writeFileSync(join(site, file), text);
for (const f of ['winter.js', 'winter-demo.js', 'winter-film.mp4', 'winter-poster.jpg', 'og/winter.jpg']) cpSync(join(here, f), join(site, f));
console.log('winter set: ' + Object.keys(pages).join(', '));
