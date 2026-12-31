# Give Back Decals website

The homepage for Give Back Decals in Bowdoin, Maine. It brings in schools, teams and groups that want a store, and links to the stores that are already open. The stores themselves are a separate app (CustomDecalStore).

Right now `/` shows **four sample designs** with a switcher: Ribbon, Brush, Peel and Storefront. Once one is picked, it becomes the homepage and the others are removed.

| Part | What it is |
|---|---|
| `public/designs/` | The four sample homepages |
| `public/js/facts.js` | Give-back totals and open-store links, used by every design |
| `public/js/base.js`, `public/css/base.css` | Shared drawings, scroll code and the request form |
| `public/admin/` | Password-protected page: read store requests, set the email they go to |
| `functions/` | Cloudflare Pages Functions behind the form and the admin page |
| `schema.sql` | The D1 database tables |
| `scripts/build-share.mjs` | Packs the samples into one HTML file to send to someone |

## Deploying

Merging into `main` deploys to Cloudflare Pages through GitHub Actions, the same way as Simple Body Solutions. The first run creates the Pages project and the database, and the site goes live at `https://givebackdecals.pages.dev` (kept out of search results).

One-time setup, before the first merge. In this repo: Settings → Environments → New environment → `production`, then add these secrets:

| Secret | What it is |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare → My Profile → API Tokens → Custom token with **Account › Cloudflare Pages › Edit** and **Account › D1 › Edit** |
| `CLOUDFLARE_ACCOUNT_ID` | Shown on Cloudflare's Workers & Pages page |
| `ADMIN_PASSWORD` | The password for `/admin`, at least 10 characters |
| `RESEND_API_KEY` | Optional. Emails each request. Make the [Resend](https://resend.com) account with the owner's email address, because without a verified domain it only delivers there |

Optional variables: `CF_PAGES_PROJECT` (defaults to `givebackdecals`) and `MAIL_FROM`.

To add a domain: Cloudflare → Workers & Pages → givebackdecals → Custom domains.

## Working on it locally

```bash
npm install
echo "ADMIN_PASSWORD=test-password" > .dev.vars
npm run db:local
npm run dev        # http://localhost:8788
```
