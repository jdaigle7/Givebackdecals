// The homepage: public/index.html with the owner's items, words and reviews filled in.
import { DEFAULTS, loadContent, render } from './_lib/content.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const [page, content] = await Promise.all([
    env.ASSETS.fetch(new URL('/', url)),
    loadContent(env).catch((e) => (console.error(e), DEFAULTS)), // the page still shows if the database is down
  ]);
  return new Response(render(await page.text(), content, url.origin), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
}
