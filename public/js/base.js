// Shared by all four designs: garment drawings, scroll progress, link scrolling, request form.
const GB = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // Lighten (+) or darken (-) a hex colour.
  const shade = (hex, by) => '#' + [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(by < 0 ? v * (1 + by) : v + (255 - v) * by).toString(16).padStart(2, '0');
  }).join('');
  const isLight = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 160; };

  // Every drawing sits in a 200 x 200 box. t = lettering, c = garment colour, i = ink colour.
  const print = (t, x, y, w, i) => {
    const lines = Array.isArray(t) ? t : [t];
    const size = Math.min(22, ...lines.map((l) => w / (Math.max(3, l.length) * 0.66)));
    return `<g fill="${i}" font-family="Rubik,Montserrat,Arial,sans-serif" font-weight="800" text-anchor="middle" font-size="${size.toFixed(1)}">${lines.map((l, n) => `<text x="${x}" y="${(y + (n - (lines.length - 1) / 2) * size * 1.02 + size * 0.35).toFixed(1)}">${esc(l)}</text>`).join('')}</g>`;
  };
  const SLEEVES = 'M68 40Q50 45 44 62L15 158L39 168L56 112V178Q100 184 144 178V112L161 168L185 158L156 62Q150 45 132 40Z';
  const folds = (d) => `<path d="M56 112L52 82M144 112L148 82" fill="none" stroke="${d}" stroke-width="2.5" stroke-linecap="round"/>`;
  const cuffs = (d) => `<path d="M18 148L15 158L39 168L42 157ZM182 148L185 158L161 168L158 157ZM56 168V178Q100 184 144 178V168Q100 174 56 168Z" fill="${d}"/>`;
  const draw = {
    tee(t, c, i) {
      const d = shade(c, -0.18);
      return `<path d="M70 24Q100 44 130 24L158 34L188 76L160 93L150 82V180Q100 187 50 180V82L40 93L12 76L42 34Z" fill="${c}"/><path d="M70 24Q100 44 130 24L125 22Q100 37 75 22Z" fill="${d}"/><path d="M50 82L47 62M150 82L153 62" stroke="${d}" stroke-width="2.5" stroke-linecap="round"/>${print(t, 100, 92, 82, i)}`;
    },
    longsleeve(t, c, i) {
      const d = shade(c, -0.18);
      return `<path d="${SLEEVES}" fill="${c}"/><path d="M68 40Q100 60 132 40L126 37Q100 52 74 37Z" fill="${d}"/>${folds(d)}${print(t, 100, 100, 76, i)}`;
    },
    crew(t, c, i) {
      const d = shade(c, -0.18);
      return `<path d="${SLEEVES}" fill="${c}"/><path d="M68 40Q100 64 132 40L124 34Q100 50 76 34Z" fill="${d}"/>${folds(d)}${cuffs(d)}${print(t, 100, 100, 76, i)}`;
    },
    hoodie(t, c, i) {
      const d = shade(c, -0.18), dd = shade(c, -0.42);
      return `<path d="${SLEEVES}" fill="${c}"/><path d="M62 45Q60 10 100 8Q140 10 138 45Q124 68 100 70Q76 68 62 45Z" fill="${d}"/><path d="M76 42Q78 20 100 20Q122 20 124 42Q114 57 100 58Q86 57 76 42Z" fill="${dd}"/><path d="M91 60V84M109 60V84" stroke="${shade(c, 0.75)}" stroke-width="2.6" stroke-linecap="round"/><path d="M73 138H127L138 168Q100 173 62 168Z" fill="${d}"/>${folds(d)}${cuffs(d)}${print(t, 100, 110, 76, i)}`;
    },
    joggers(t, c, i) {
      const d = shade(c, -0.18);
      return `<path d="M62 18H138L149 172L113 178L100 82L87 178L51 172Z" fill="${c}"/><path d="M62 18H138L139 31H61Z" fill="${d}"/><path d="M52 160L51 172L87 178L89 166ZM148 160L149 172L113 178L111 166Z" fill="${d}"/><path d="M95 31V52M105 31V52" stroke="${shade(c, 0.75)}" stroke-width="2.4" stroke-linecap="round"/><g transform="rotate(4 77 90)">${print(t, 77, 88, 34, i)}</g>`;
    },
    decal(t, c, i) {
      return `<g stroke="#fff" stroke-width="13" stroke-linejoin="round"><path d="M100 18L121 41L152 36L158 67L186 82L172 110L182 140L151 148L138 177L109 165L80 181L62 154L30 151L35 119L13 96L37 75L39 43L71 44Z" fill="${c}"/></g><circle cx="100" cy="100" r="55" fill="none" stroke="${i}" stroke-width="3"/>${print(t, 100, 100, 84, i)}`;
    },
  };
  const item = (kind, t = ['YOUR', 'LOGO'], c = '#1660c8', i) =>
    `<svg viewBox="0 0 200 200" aria-hidden="true" class="item ${kind}">${draw[kind](t, c, i || (isLight(c) ? '#14161c' : '#ffffff'))}</svg>`;

  // How far a tall section has scrolled past, 0 to 1. Calls fn(p) on every scroll.
  const watchers = [];
  const pin = (el, fn) => watchers.push(() => { const r = el.getBoundingClientRect(); fn(reduce ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight)), r); });
  const onScroll = (fn) => watchers.push(fn);
  let tick = false;
  const run = () => { tick = false; watchers.forEach((f) => f()); };
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(run); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);

  function start() {
    document.querySelectorAll('[data-gives]').forEach((e) => (e.innerHTML = FACTS.gives.map(([n, d]) => `<li><span>${esc(n)}</span><b>$${d}</b></li>`).join('')));
    document.querySelectorAll('[data-stores]').forEach((e) => (e.innerHTML = FACTS.stores.map(([n, s]) => `<li><a href="${FACTS.storeUrl}${s}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')));
    document.querySelectorAll('[data-item]').forEach((el) => {
      const [k, c, i] = el.dataset.item.split(',');
      el.innerHTML = item(k, (el.dataset.text || 'YOUR|LOGO').split('|'), c, i);
    });
    // Jump links scroll inside this page, also when it is shown in the sample viewer.
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      const to = a && document.getElementById(a.getAttribute('href').slice(1));
      if (!to) return;
      e.preventDefault();
      to.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
    if (reduce) document.documentElement.classList.add('still');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
    document.querySelectorAll('.rise').forEach((el) => io.observe(el));
    form();
    run();
    document.fonts?.ready.then(run);
    addEventListener('load', run);
  }

  // The request form. In the sample files (no server) it says so instead of pretending to send.
  function form() {
    const slot = document.getElementById('form');
    if (!slot) return;
    slot.innerHTML = `<form action="/api/request" method="post" id="request">
      <div class="two"><p><label for="f-name">Your name</label><input id="f-name" name="name" autocomplete="name" required maxlength="100"></p>
      <p><label for="f-group">Team, school or group</label><input id="f-group" name="group_name" autocomplete="organization" maxlength="120"></p></div>
      <div class="two"><p><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" maxlength="200"></p>
      <p><label for="f-phone">Phone</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" maxlength="40"></p></div>
      <p><label for="f-notes">What would you like in your store?</label><textarea id="f-notes" name="notes" rows="4" maxlength="2000"></textarea></p>
      <p hidden><label for="f-web">Leave this empty</label><input id="f-web" name="website" tabindex="-1" autocomplete="off"></p>
      <button class="btn" type="submit">Ask about a store</button>
      <p id="msg" role="status"></p></form>`;
    const f = slot.firstElementChild, msg = document.getElementById('msg');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!f.email.value.trim() && !f.phone.value.trim()) { msg.textContent = 'Please add an email or a phone number so we can reach you.'; f.email.focus(); return; }
      if (self.GB_SAMPLE || /claude/.test(location.hostname) || !location.protocol.startsWith('http')) { msg.textContent = "This is a sample, so nothing was sent. The form works on the live site."; return; }
      const btn = f.querySelector('button');
      btn.disabled = true; msg.textContent = 'Sending…';
      try {
        const res = await fetch('/api/request', { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(f) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(out.error || 'That did not send. Please try again.');
        f.reset(); msg.textContent = "Thank you! We got your request and we'll be in touch.";
      } catch (err) { msg.textContent = err.message; } finally { btn.disabled = false; }
    });
  }
  return { item, shade, isLight, clamp, esc, pin, onScroll, start, reduce };
})();
