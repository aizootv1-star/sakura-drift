// Bundles everything into one HTML file that runs by double click (no server, no network): code, styles and the baked landscape.
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { ROOT, ESBUILD } from './server.mjs';
import { bake, fresh } from './bakeworld.mjs';
const CHECK = process.argv.includes('--check'); // only proves that everything bundles, writes nothing
if (!CHECK && !fresh()) await bake();
const SRC = process.argv.includes('--stage') ? path.join(ROOT, '.cache/stage') : ROOT; // --stage: the tested copy of the sources, see stage.mjs
const r = await esbuild.build({ ...ESBUILD, entryPoints: [path.join(SRC, 'src/main.js')], format: 'iife', minify: true, legalComments: 'none' });
if (CHECK) { console.log('bundles, nothing written'); process.exit(0); }
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const worldPath = path.join(ROOT, '.cache/world.small');
const worldBuf = fs.readFileSync(worldPath);
const mark = '<script type="module" src="/src/main.js"></script>', page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); if (!page.includes(mark)) throw new Error('script tag not found in index.html');
// Fast slim dist/index.html fetches binary dist/world.small directly (saves ~90 MB RAM & ~4s parse on phones!)
const distDir = path.join(ROOT, 'dist'); fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(path.join(distDir, 'world.small'), worldBuf);
const distHtml = page.replace(mark, () => `<script>${js}</script>`);
fs.writeFileSync(path.join(distDir, 'index.html'), distHtml);
// Keep slim standalone file marker too
const out = path.join(ROOT, 'SAKURA-DRIFT.html');
if (worldBuf.length < 10e6) {
  fs.writeFileSync(out, page.replace(mark, () => `<script type="text/plain" id="world-data">${worldBuf.toString('base64')}</script>\n<script>${js}</script>`));
} else {
  fs.writeFileSync(out, distHtml);
}
// Copy studio Vorbis .ogg audio loops into dist/audio/ (zero base64 bloat in JS bundle!)
const pubAudio = path.join(ROOT, 'public', 'audio');
if (fs.existsSync(pubAudio)) {
  const dstAudio = path.join(distDir, 'audio');
  fs.mkdirSync(dstAudio, { recursive: true });
  for (const f of fs.readdirSync(pubAudio)) if (f.endsWith('.ogg')) fs.copyFileSync(path.join(pubAudio, f), path.join(dstAudio, f));
}
console.log(distDir, `index ${(distHtml.length / 1e6).toFixed(2)} MB + world.small ${(worldBuf.length / 1e6).toFixed(2)} MB`);
