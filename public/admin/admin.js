// The owner's page: store requests, and the parts of the homepage that can be changed without code.
const $ = (id) => document.getElementById(id);
const note = (t = '') => ($('note').textContent = t);

async function api(path, method = 'GET', body) {
  const raw = body instanceof Blob;
  const r = await fetch('/api/admin/' + path, { method, headers: { 'Content-Type': raw ? body.type : 'application/json' }, body: raw ? body : body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { status: r.status });
  return d;
}

// h('button', { class: 'btn', onclick }, 'Save')
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on') || k === 'value' || k === 'disabled') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.filter((k) => k != null));
  return e;
}
let ids = 0;
// A labelled box that writes what is typed straight into obj[key].
function field(label, obj, key, { area, type, max, hint, changed }) {
  const id = 'f' + ++ids;
  const box = h(area ? 'textarea' : 'input', { id, maxlength: max, value: obj[key], oninput: () => { obj[key] = box.value; changed(); } });
  if (area) box.rows = area;
  if (type) { box.type = type; box.value = obj[key]; }
  return h('div', {}, h('label', { for: id }, label), box, hint ? h('small', {}, hint) : null);
}

// Phone photos are huge, so they are made smaller here before they are sent.
async function shrink(file) {
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error(`${file.name} can't be opened here. Please save it as a JPEG and try again.`); }
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height)), c = h('canvas');
  c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // see-through pictures get a white background
  g.drawImage(img, 0, 0, c.width, c.height);
  for (const q of [0.82, 0.7, 0.55]) {
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', q));
    if (blob.size < 1.4 * 1024 * 1024) return blob;
  }
  throw new Error(`${file.name} is too big.`);
}
// A button that picks photos, uploads them, and hands each new id to add().
function picker(label, multiple, say, add) {
  const input = h('input', { type: 'file', accept: 'image/*', 'aria-label': label, onchange: async () => {
    const files = [...input.files];
    input.disabled = true;
    try {
      for (const [i, f] of files.entries()) {
        say(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : 'Uploading…');
        add((await api('photos', 'POST', await shrink(f))).id);
      }
    } catch (e) { say(e.message); }
    input.disabled = false; input.value = '';
  } });
  input.multiple = multiple;
  return h('span', { class: 'btn soft file' }, label, input);
}

const move = (list, i, by) => list.splice(i + by, 0, ...list.splice(i, 1));
const arrows = (list, i, what, after, [back, on] = ['↑', '↓']) => [
  h('button', { type: 'button', class: 'icon', 'aria-label': `Move ${what} earlier`, disabled: i === 0, onclick: () => { move(list, i, -1); after(); } }, back),
  h('button', { type: 'button', class: 'icon', 'aria-label': `Move ${what} later`, disabled: i === list.length - 1, onclick: () => { move(list, i, 1); after(); } }, on),
];

// One part of the homepage with its own Save button. body(part) returns what goes inside.
const unsaved = new Set();
function part(key, value, title, help, body) {
  const slot = h('div'), status = h('span', { role: 'status' });
  const say = (t) => (status.textContent = t);
  const p = {
    value, say,
    changed: () => { unsaved.add(key); say('Not saved yet'); },
    redraw: () => { p.changed(); draw(); },
  };
  const draw = () => slot.replaceChildren(...body(p));
  const save = h('button', { type: 'button', class: 'btn', onclick: async () => {
    save.disabled = true; say('Saving…');
    const sent = JSON.stringify(p.value);
    try {
      await api('content/' + key, 'PUT', p.value);
      if (JSON.stringify(p.value) === sent) { unsaved.delete(key); say('Saved. It\'s on the website now.'); } else p.changed();
    } catch (e) { say(e.message); }
    save.disabled = false;
  } }, 'Save');
  draw();
  $(key).replaceChildren(h('h2', {}, title), h('p', { class: 'help' }, help), slot, h('div', { class: 'save' }, save, status));
}
addEventListener('beforeunload', (e) => { if (unsaved.size) e.preventDefault(); });

// A tick box that sets obj[key].
function tick(label, obj, key, changed) {
  const box = h('input', { type: 'checkbox', onchange: () => { obj[key] = box.checked; changed(); } });
  box.checked = obj[key];
  return h('label', { class: 'check' }, box, label);
}

const DRAWINGS = { hoodie: 'Hoodie', tee: 'T-shirt', crew: 'Sweatshirt', longsleeve: 'Long sleeve', joggers: 'Joggers', decal: 'Decal', '': 'None (hidden until it has a photo)' };

const itemsBody = (p) => [
  h('ul', { class: 'rows' }, ...p.value.list.map((it, i) => {
    const what = it.name || 'this item', id = 'f' + ++ids;
    const kind = h('select', { id, onchange: () => { it.kind = kind.value; p.redraw(); } }, ...Object.entries(DRAWINGS).map(([v, t]) => h('option', { value: v }, t)));
    kind.value = it.kind;
    return h('li', {},
      field('Item', it, 'name', { max: 60, changed: p.changed }),
      h('ul', { class: 'photos' }, ...it.photos.map((ph, n) => h('li', {},
        h('img', { src: '/photo/' + ph, alt: `${what} photo ${n + 1}` }),
        h('div', { class: 'tools' }, ...arrows(it.photos, n, `photo ${n + 1}`, p.redraw, ['←', '→']),
          h('button', { type: 'button', class: 'icon', 'aria-label': `Remove photo ${n + 1}`, onclick: () => { it.photos.splice(n, 1); p.redraw(); } }, '×'))))),
      it.photos.length ? null : h('div', { class: it.kind ? 'pair' : '' }, h('div', {}, h('label', { for: id }, 'Drawing to show until you add a photo'), kind),
        it.kind ? field('Color', it, 'color', { type: 'color', changed: p.changed }) : null),
      h('div', { class: 'tools' }, picker('Add photos', true, p.say, (ph) => { it.photos.push(ph); p.redraw(); }), ...arrows(p.value.list, i, what, p.redraw),
        h('button', { type: 'button', class: 'btn plain', onclick: () => { p.value.list.splice(i, 1); p.redraw(); } }, 'Remove item')));
  })),
  h('p', { class: 'field' }, h('button', { type: 'button', class: 'btn soft', onclick: () => { p.value.list.push({ name: '', kind: '', color: '#0d47b8', photos: [] }); p.redraw(); } }, 'Add an item')),
  field('The line under the items', p.value, 'more', { area: 3, max: 400, changed: p.changed }),
];

const giveBody = (p) => {
  const g = p.value, total = h('small');
  const add = () => {
    const sum = g.list.reduce((n, r) => n + (Number(String(r.amount).replace(/[$,\s]/g, '')) || 0), 0);
    total.textContent = `These add up to $${sum.toLocaleString('en-US', { minimumFractionDigits: sum % 1 ? 2 : 0, maximumFractionDigits: 2 })}. If your heading has a total in it, change it to match.`;
  };
  add();
  return [
    h('div', { class: 'field' }, tick('Show this section on the homepage', g, 'show', p.changed)),
    h('div', { class: 'field' }, field('Heading', g, 'heading', { max: 100, changed: p.changed })),
    h('div', { class: 'field' }, field('The words under it', g, 'text', { area: 3, max: 400, changed: p.changed })),
    h('ul', { class: 'rows' }, ...g.list.map((r, i) => h('li', {},
      h('div', { class: 'sum' }, field('Group', r, 'name', { max: 80, changed: p.changed }), field('Dollars', r, 'amount', { max: 12, changed: () => { add(); p.changed(); } })),
      h('div', { class: 'tools' }, ...arrows(g.list, i, r.name || 'this group', p.redraw),
        h('button', { type: 'button', class: 'btn plain', onclick: () => { g.list.splice(i, 1); p.redraw(); } }, 'Remove group'))))),
    h('p', { class: 'field' }, h('button', { type: 'button', class: 'btn soft', onclick: () => { g.list.push({ name: '', amount: '' }); p.redraw(); } }, 'Add a group')),
    h('p', { class: 'field' }, total),
    field('Give-back line at the top of the homepage', g, 'promise', { max: 200, hint: 'This is separate from the section. It shows even when the section is off. Empty the box to hide it.', changed: p.changed }),
  ];
};

const storesBody = (p) => {
  const s = p.value;
  return [
    h('div', { class: 'field' }, tick('Show this section on the homepage', s, 'show', p.changed)),
    h('div', { class: 'field' }, field('Heading', s, 'heading', { max: 100, changed: p.changed })),
    h('div', { class: 'field' }, field('The words under it', s, 'text', { area: 2, max: 400, changed: p.changed })),
    h('p', { class: 'field' }, h('button', { type: 'button', class: 'btn soft', onclick: () => { s.list.unshift({ name: '', url: '', show: true }); p.redraw(); } }, 'Add a store')),
    h('ul', { class: 'rows' }, ...s.list.map((r, i) => h('li', {},
      tick(r.name ? `Show ${r.name}` : 'Show this store', r, 'show', p.changed),
      field('Store', r, 'name', { max: 80, changed: p.changed }),
      field('Link', r, 'url', { max: 300, changed: p.changed }),
      h('div', { class: 'tools' }, ...arrows(s.list, i, r.name || 'this store', p.redraw),
        h('button', { type: 'button', class: 'btn plain', onclick: () => { s.list.splice(i, 1); p.redraw(); } }, 'Remove store'))))),
  ];
};

const ownerBody = (p) => {
  const o = p.value;
  return [
    h('div', { class: 'field' }, field('Heading', o, 'heading', { max: 80, changed: p.changed })),
    h('div', { class: 'field' }, field('What you want to say', o, 'text', { area: 9, max: 3000, hint: 'Leave an empty line to start a new paragraph.', changed: p.changed })),
    h('div', { class: 'field' }, field('Your name (you can leave this empty)', o, 'name', { max: 80, changed: p.changed })),
    h('ul', { class: 'photos field' }, h('li', {}, h('img', { src: o.photo ? '/photo/' + o.photo : '/img/logo-people.webp', alt: o.photo ? 'Your photo' : 'The logo, shown until you add a photo' }))),
    h('div', { class: 'tools' }, picker(o.photo ? 'Change photo' : 'Add your photo', false, p.say, (ph) => { o.photo = ph; p.redraw(); }),
      o.photo ? h('button', { type: 'button', class: 'btn plain', onclick: () => { o.photo = null; p.redraw(); } }, 'Use the logo instead') : null),
  ];
};

const reviewsBody = (p) => [
  h('p', { class: 'field' }, h('button', { type: 'button', class: 'btn soft', onclick: () => { p.value.list.unshift({ name: '', text: '' }); p.redraw(); } }, 'Add a review')),
  h('ul', { class: 'rows' }, ...p.value.list.map((r, i) => h('li', {},
    field('Name to show', r, 'name', { max: 60, changed: p.changed }),
    field('What they wrote', r, 'text', { area: 4, max: 600, changed: p.changed }),
    h('div', { class: 'tools' }, ...arrows(p.value.list, i, `the review from ${r.name || 'this person'}`, p.redraw),
      h('button', { type: 'button', class: 'btn plain', onclick: () => { p.value.list.splice(i, 1); p.redraw(); } }, 'Remove review'))))),
];

function requests(list) {
  $('list').replaceChildren(...(list.length ? list.map((r) => {
    const del = h('button', { type: 'button', class: 'btn plain', onclick: async () => {
      if (del.textContent === 'Delete') { del.textContent = 'Delete for good?'; return; }
      try { await api('requests/' + r.id, 'DELETE'); requests(list.filter((x) => x !== r)); } catch (e) { note(e.message); }
    } }, 'Delete');
    return h('li', {}, h('h3', {}, r.group_name ? `${r.group_name} (${r.name})` : r.name), h('small', {}, new Date(r.created_at.replace(' ', 'T') + 'Z').toLocaleString()),
      h('p', {}, [r.email, r.phone].filter(Boolean).join(' · ')), h('p', {}, r.notes), h('div', { class: 'tools' }, del));
  }) : [h('li', {}, 'No requests yet.')]));
}

async function load() {
  let s;
  try { s = await api('state'); } catch (e) {
    $('app').hidden = $('out').hidden = true; $('login').hidden = false;
    if (e.status !== 401) note(e.message);
    return;
  }
  $('login').hidden = true; $('app').hidden = $('out').hidden = false;
  requests(s.requests);
  part('items', s.content.items, 'What goes in your store', 'Add photos of your work to each item. The first photo shows on the homepage, and people can tap it to see the rest.', itemsBody);
  part('give', s.content.give, 'How much was given back', 'The colored section with the amounts each group earned.', giveBody);
  part('stores', s.content.stores, 'Open stores', 'The links to your open stores. Untick a store to keep it off the homepage; the store itself stays open.', storesBody);
  part('owner', s.content.owner, 'From the owner', 'Your words and photo near the bottom of the homepage.', ownerBody);
  part('reviews', s.content.reviews, 'Reviews', 'These take turns on the homepage. To add one, copy it from your Facebook page and paste it here. A first name and last initial is enough.', reviewsBody);
  unsaved.clear();
  $('to').value = s.notify_email;
  $('ready').textContent = s.email_ready ? 'Email is set up.' : 'Email is not set up yet (RESEND_API_KEY). Requests are still saved here.';
}
$('login').onsubmit = async (e) => { e.preventDefault(); note(); try { await api('login', 'POST', { password: $('pw').value }); $('pw').value = ''; load(); } catch (x) { note(x.message); } };
$('mail').onsubmit = async (e) => { e.preventDefault(); try { await api('settings', 'PUT', { notify_email: $('to').value }); $('ready').textContent = 'Saved.'; } catch (x) { $('ready').textContent = x.message; } };
$('out').onclick = async () => { await api('logout', 'POST'); load(); };
load();
