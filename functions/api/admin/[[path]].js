// The /admin page: log in, read store requests, set where they are emailed, and edit the homepage.
import { checkPassword, sessionCookie, clearCookie, isLoggedIn } from '../../_lib/auth.js';
import { clean, loadContent, saveContent } from '../../_lib/content.js';

const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const fail = (status, error) => json({ error }, status);

export async function onRequest({ request, env, params }) {
  const [kind, id] = params.path || [], method = request.method, url = new URL(request.url), secure = url.protocol === 'https:';
  if (!env.ADMIN_PASSWORD) return fail(500, 'The admin password has not been set up yet (ADMIN_PASSWORD).');
  // Changes must come from the admin page itself (the cookie is also SameSite=Strict).
  const origin = request.headers.get('Origin');
  if (method !== 'GET' && origin && origin !== url.origin) return fail(403, 'Not allowed.');
  const input = kind !== 'photos' && (method === 'POST' || method === 'PUT') ? (await request.json().catch(() => null)) || {} : {};

  if (kind === 'login' && method === 'POST') {
    if (await checkPassword(env, input.password)) return json({ ok: true }, 200, { 'Set-Cookie': await sessionCookie(env, secure) });
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return fail(401, "That password didn't work.");
  }
  if (kind === 'logout' && method === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': clearCookie(secure) });
  if (!(await isLoggedIn(request, env))) return fail(401, 'Please log in.');

  if (kind === 'state' && method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM requests ORDER BY id DESC LIMIT 200').all();
    const notify_email = await env.DB.prepare("SELECT value FROM settings WHERE key = 'notify_email'").first('value');
    return json({ requests: results, content: await loadContent(env), notify_email: notify_email || '', email_ready: Boolean(env.RESEND_API_KEY) });
  }
  if (kind === 'settings' && method === 'PUT') {
    const to = String(input.notify_email || '').trim().slice(0, 200);
    if (to && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return fail(400, 'That email address looks off.');
    await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('notify_email', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(to).run();
    return json({ ok: true });
  }
  if (kind === 'content' && Object.hasOwn(clean, id || '') && method === 'PUT') {
    let value;
    try { value = clean[id](input); } catch (e) { return fail(400, e.message); }
    await saveContent(env, id, value);
    return json({ value });
  }
  if (kind === 'photos' && method === 'POST') {
    const type = request.headers.get('Content-Type');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) return fail(400, 'Please choose a JPEG, PNG or WebP photo.');
    const data = await request.arrayBuffer();
    if (!data.byteLength || data.byteLength > 1.5 * 1024 * 1024) return fail(400, 'That photo is too big.');
    const { meta } = await env.DB.prepare('INSERT INTO photos (type, data) VALUES (?, ?)').bind(type, data).run();
    return json({ id: meta.last_row_id });
  }
  if (kind === 'requests' && id && method === 'DELETE') {
    await env.DB.prepare('DELETE FROM requests WHERE id = ?').bind(Number(id)).run();
    return json({ ok: true });
  }
  return fail(404, 'Not found.');
}
