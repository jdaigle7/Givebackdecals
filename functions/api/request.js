// The "Start a store" form posts here. Saves the request, then emails the owner.
import { sendRequestEmail } from '../_lib/email.js';

const LIMITS = { name: 100, group_name: 120, email: 200, phone: 40, notes: 2000 };
const fail = (error) => Response.json({ error }, { status: 400 });

export async function onRequestPost({ request, env, waitUntil }) {
  let form;
  try { form = await request.formData(); } catch { return fail('Please fill in the form.'); }
  if (form.get('website')) return Response.json({ ok: true }); // only bots fill in the hidden box

  const r = {};
  for (const [k, max] of Object.entries(LIMITS)) r[k] = String(form.get(k) || '').trim().slice(0, max);
  if (!r.name) return fail('Please add your name.');
  if (!r.email && !r.phone) return fail('Please add an email or a phone number so we can reach you.');
  if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return fail('That email address looks off.');

  const { meta } = await env.DB.prepare('INSERT INTO requests (name, group_name, email, phone, notes) VALUES (?, ?, ?, ?, ?)')
    .bind(r.name, r.group_name, r.email, r.phone, r.notes).run();
  waitUntil((async () => {
    const to = await env.DB.prepare("SELECT value FROM settings WHERE key = 'notify_email'").first('value');
    const sent = await sendRequestEmail(env, to, r).catch((e) => (console.error(e), false));
    if (sent) await env.DB.prepare('UPDATE requests SET emailed = 1 WHERE id = ?').bind(meta.last_row_id).run();
  })());
  return Response.json({ ok: true });
}
