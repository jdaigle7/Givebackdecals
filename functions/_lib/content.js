// The parts of the homepage the owner edits in /admin: the items, "From the owner" and the reviews.
// Each part is one JSON value in the settings table. Until a part is saved, its default below is shown.
export const KINDS = ['hoodie', 'tee', 'crew', 'longsleeve', 'joggers', 'decal'];

export const DEFAULTS = {
  items: {
    list: [
      { name: 'Hoodies', kind: 'hoodie', color: '#14161c', photos: [] },
      { name: 'T-shirts', kind: 'tee', color: '#2391e0', photos: [] },
      { name: 'Sweatshirts', kind: 'crew', color: '#c3085a', photos: [] },
      { name: 'Long sleeves', kind: 'longsleeve', color: '#ff7d12', photos: [] },
      { name: 'Joggers', kind: 'joggers', color: '#00868a', photos: [] },
      { name: 'Decals', kind: 'decal', color: '#0d47b8', photos: [] },
    ],
    more: 'Plus jackets, winter hats, caps, mugs and bags. Adult, youth and toddler sizes, with names and numbers if you want them.',
  },
  // Words from the Facebook page.
  owner: {
    heading: 'From the owner',
    text: '“Last month, I got to do something special with this little business of mine. I drove around dropping off some pretty good-sized checks for some of our Maine communities!”\n\n“I\'m SO grateful to you all for being here and supporting another passion that I have while allowing me to give back to the teams and groups that you care about.”',
    name: '',
    photo: null,
  },
  // Word for word from the reviews on the Facebook page. The Barbara C. and Rachel B. reviews are longer there.
  reviews: {
    list: [
      { name: 'Shenee F.', text: 'Absolutely love! Mariah can make anything you can imagine, with great quality and designs!' },
      { name: 'Nick B.', text: 'Made amazing swag for both the hockey teams I play on! 10/10 recommend and have already ordered more stuff!' },
      { name: 'Lynnette T.', text: "Mariah is incredible to work with and her decals are some of the best I've ever seen. She puts her heart and soul into every detail." },
      { name: 'Barbara C.', text: 'Working with Mariah has been an absolute dream! She’s incredibly easy to work with—responsive, professional, and genuinely invested in making our team gear perfect.' },
      { name: 'Steven S.', text: 'Mariah does an amazing job! fantastic quality and quick turn around time. Very user friendly. Top notch will be using her again and definitely recommended!!!' },
      { name: 'Rachel B.', text: "Her attention to detail is incredible, and she really goes above and beyond to make sure everything is just right. On top of that, she's so friendly and easy to work with." },
      { name: 'Kaytlyn W.', text: 'I have had a couple great experiences! She produces great product and is sooo helpful and caring! I will definitely continue using her in the future!' },
      { name: 'Janine G.', text: 'Mariah is very talented and does an amazing job!' },
    ],
  },
};

const text = (v, max) => String(v ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max);
const photoId = (v) => (Number.isInteger(v) && v > 0 ? v : null);
const rows = (v, max, what) => {
  if (!Array.isArray(v)) throw new Error('Something went wrong. Please reload the page and try again.');
  if (v.length > max) throw new Error(`That's more than ${max} ${what}. Please remove some first.`);
  return v.map((r) => r || {});
};

// Checks what the admin page sent and keeps only the fields we know. Throws with a message for the owner.
export const clean = {
  items: (v) => ({
    list: rows(v.list, 30, 'items').map((r) => {
      const name = text(r.name, 60);
      if (!name) throw new Error('Every item needs a name.');
      return {
        name,
        kind: KINDS.includes(r.kind) ? r.kind : '',
        color: /^#[0-9a-f]{6}$/i.test(r.color) ? r.color : '#0d47b8',
        photos: rows(r.photos, 12, 'photos for one item').map(photoId).filter(Boolean),
      };
    }),
    more: text(v.more, 400),
  }),
  owner: (v) => {
    const o = { heading: text(v.heading, 80) || 'From the owner', text: text(v.text, 3000), name: text(v.name, 80), photo: photoId(v.photo) };
    if (!o.text) throw new Error('Please write something for people to read.');
    return o;
  },
  reviews: (v) => ({
    list: rows(v.list, 40, 'reviews').map((r) => {
      const o = { name: text(r.name, 60), text: text(r.text, 600) };
      if (!o.name || !o.text) throw new Error('Every review needs a name and the words.');
      return o;
    }),
  }),
};

export async function loadContent(env) {
  const { results } = await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('items', 'owner', 'reviews')").all();
  return { ...DEFAULTS, ...Object.fromEntries(results.map((r) => [r.key, JSON.parse(r.value)])) };
}

export async function saveContent(env, key, value) {
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(key, JSON.stringify(value)).run();
  // Clear out photos nothing uses any more. The day's wait protects ones uploaded but not saved yet.
  const { items, owner } = await loadContent(env);
  const used = [...items.list.flatMap((i) => i.photos), owner.photo].filter(Boolean);
  await env.DB.prepare("DELETE FROM photos WHERE created_at < datetime('now', '-1 day') AND id NOT IN (SELECT value FROM json_each(?))").bind(JSON.stringify(used)).run();
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const itemHtml = ({ name, kind, color, photos }) => {
  const n = photos.length;
  if (!n && !kind) return ''; // nothing to show yet
  const pic = n
    ? `<button type="button" class="shot" data-photos="${photos.join()}" aria-label="See ${n > 1 ? `${n} photos` : 'the photo'} of ${esc(name)}"><img src="/photo/${photos[0]}" alt="" width="600" height="600" loading="lazy">${n > 1 ? `<span>${n} photos</span>` : ''}</button>`
    : `<div data-item="${kind},${color}"></div>`;
  return `<li>${pic}<span class="name">${esc(name)}</span></li>`;
};

const ownerHtml = ({ heading, text: words, name, photo }) =>
  `<img ${photo ? `class="photo" src="/photo/${photo}" alt="${esc(name || 'The owner of Give Back Decals')}"` : 'src="/img/logo-people.webp" alt="Give Back Decals" width="622" height="700"'} loading="lazy"><div><h2>${esc(heading)}</h2><div class="story">${words.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}${name ? `<p class="by">${esc(name)}</p>` : ''}</div></div>`;

const reviewsHtml = ({ list }) => list.length && `<section class="reviews" id="reviews" aria-label="Reviews"><div class="wrap"><h2>What people say</h2><div class="card"><div class="quotes">${
  list.map((r, i) => `<figure${i ? '' : ' class="on"'}><blockquote>${esc(r.text).replace(/\n+/g, '<br>')}</blockquote><figcaption>${esc(r.name)}, on Facebook</figcaption></figure>`).join('')
}</div><div class="turn">${list.length > 1 ? '<button type="button" data-step="-1" aria-label="Previous review">←</button><button type="button" data-step="1" aria-label="Next review">→</button><button type="button" class="stop">Pause</button>' : ''}<a href="https://www.facebook.com/profile.php?id=61581348419599&amp;sk=reviews" target="_blank" rel="noopener">Read our reviews on Facebook</a></div></div></div></section>`;

// Fills the <!--slots--> in public/index.html.
export function render(html, { items, owner, reviews }, origin) {
  const slots = {
    origin,
    items: items.list.map(itemHtml).join('\n'),
    more: items.more && `<p class="plus">${esc(items.more)}</p>`,
    owner: ownerHtml(owner),
    reviews: reviewsHtml(reviews) || '',
  };
  return html.replace(/<!--(\w+)-->|\{\{(origin)\}\}/g, (all, a, b) => slots[a || b] ?? all);
}
