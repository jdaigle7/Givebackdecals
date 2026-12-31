// Packs the four samples into one HTML file that can be sent to anyone: node scripts/build-share.mjs out.html
import { readFileSync, writeFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../public/' + p, import.meta.url));
const TYPES = { webp: 'image/webp', png: 'image/png' };
const images = (s) => s.replace(/(?:\.\.\/)?img\/([\w-]+\.(webp|png))/g, (_, f, t) => `data:${TYPES[t]};base64,${read('img/' + f).toString('base64')}`);
const pages = {};
for (const id of ['ribbon', 'brush', 'peel', 'storefront']) {
  pages[id] = images(String(read(`designs/${id}.html`)))
    .replace('<link rel="stylesheet" href="../css/base.css">', () => `<style>${read('css/base.css')}</style>`)
    .replace(/<script src="\.\.\/js\/(\w+)\.js"><\/script>/g, (_, f) => `<script>${f === 'facts' ? 'self.GB_SAMPLE=true;' : ''}${read(`js/${f}.js`)}</script>`);
}
const data = JSON.stringify(pages).replace(/</g, '\\u003c');
writeFileSync(process.argv[2], images(String(read('index.html'))).replace('<script>', () => `<script>const PAGES=${data};self.PAGES=PAGES;</script>\n<script>`));
