// Packs the homepage, with its starting words and reviews, into one HTML file to send to someone: node scripts/build-preview.mjs out.html
import { readFileSync, writeFileSync } from 'node:fs';
import { DEFAULTS, render } from '../functions/_lib/content.js';
const read = (p) => readFileSync(new URL('../public/' + p, import.meta.url));
const TYPES = { webp: 'image/webp', png: 'image/png' };
const html = render(String(read('index.html')), DEFAULTS, '')
  .replace(/<meta property="og:image"[^>]*>/, '')
  .replace('<link rel="stylesheet" href="/css/base.css">', () => `<style>${read('css/base.css')}</style>`)
  .replace(/<script src="\/js\/(\w+)\.js"><\/script>/g, (_, f) => `<script>${f === 'facts' ? 'self.GB_PREVIEW=true;' : ''}${read(`js/${f}.js`)}</script>`)
  .replace(/\/img\/([\w-]+\.(webp|png))/g, (_, f, t) => `data:${TYPES[t]};base64,${read('img/' + f).toString('base64')}`);
writeFileSync(process.argv[2], html);
