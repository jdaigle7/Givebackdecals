// Serves photos uploaded in /admin: /photo/<id>. A new photo always gets a new id, so each one can be cached for good.
export async function onRequestGet({ params, env }) {
  const id = Number(params.id);
  const row = Number.isInteger(id) && id > 0 && (await env.DB.prepare('SELECT type, data FROM photos WHERE id = ?').bind(id).first());
  if (!row) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: { 'Content-Type': row.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
}
