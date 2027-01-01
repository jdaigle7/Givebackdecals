// Keeps the site out of search results while it is a preview on *.pages.dev.
export async function onRequest({ request, next }) {
  const res = await next();
  if (!new URL(request.url).hostname.endsWith('.pages.dev')) return res;
  const out = new Response(res.body, res);
  out.headers.set('X-Robots-Tag', 'noindex');
  return out;
}
