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

| When | Where it goes | Database |
|---|---|---|
| A pull request to `main` is opened or updated | Staging: `https://staging.givebackdecals.pages.dev` | `givebackdecals-staging` |
| A pull request is merged into `main` | Live: `https://givebackdecals.pages.dev` and the real domain | `givebackdecals` |

GitHub Actions does both with the same script (`.github/scripts/deploy-site.sh`), after the same checks. The first run creates the Pages project and each database. There is one staging site, so it shows the pull request that was pushed last. Requests sent on staging stay in staging's own database and are never emailed. Both `pages.dev` addresses are kept out of search results. Pull requests from forks are checked but not deployed.

One-time setup, before the first pull request. In this repo: Settings → Environments, make two environments, `staging` and `production`, and add these secrets to **each**:

| Secret | What it is |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare → My Profile → API Tokens → Custom token with **Account › Cloudflare Pages › Edit** and **Account › D1 › Edit**. The same token works in both |
| `CLOUDFLARE_ACCOUNT_ID` | Shown on Cloudflare's Workers & Pages page. The same in both |
| `ADMIN_PASSWORD` | The password for `/admin`, at least 10 characters. Use a different one for staging |
| `RESEND_API_KEY` | Optional, `production` only. Emails each request. Make the [Resend](https://resend.com) account with the owner's email address, because without a verified domain it only delivers there |

Optional variables: `CF_PAGES_PROJECT` (defaults to `givebackdecals`; set it as a repository variable so both use it) and `MAIL_FROM` (`production` only). If `givebackdecals.pages.dev` is already taken by someone else, set `CF_PAGES_PROJECT` to another name.

To add a domain: Cloudflare → Workers & Pages → givebackdecals → Custom domains.

## Working on it locally

```bash
npm install
echo "ADMIN_PASSWORD=test-password" > .dev.vars
npm run db:local
npm run dev        # http://localhost:8788
```
