# Give Back Decals website

The homepage for Give Back Decals in Bowdoin, Maine. It brings in schools, teams and groups that want a store, and links to the stores that are already open. The stores themselves are a separate app (CustomDecalStore).

| Part | What it is |
|---|---|
| `public/index.html` | The homepage. The items, the give-back section, the open stores, "From the owner" and the reviews are filled in by `functions/index.js` |
| `functions/_lib/content.js` | What those parts say until they are changed in `/admin`, and how they are drawn |
| `public/js/base.js`, `public/css/base.css` | Garment drawings, scroll code and the request form |
| `public/admin/` | The owner's page (below) |
| `functions/` | Cloudflare Pages Functions behind the homepage, the form, the photos and the admin page |
| `schema.sql` | The D1 database tables. Uploaded photos are kept in the database too |
| `scripts/build-preview.mjs` | Packs the homepage into one HTML file to send to someone |

## The owner's page

Go to `/admin` on the site and log in with the `ADMIN_PASSWORD`. Changes show on the homepage as soon as they are saved.

- **What goes in your store**: add photos of real work to each item (up to 12 each), and add, rename, reorder or remove items. An item shows its drawing until it has a photo.
- **How much was given back**: turn the section on or off, and change its heading, words, groups and amounts. The line about $5 per item at the top of the page is edited here too.
- **Open stores**: show or hide each store on the homepage, edit its name and link, add or remove stores, or turn the whole section off. This only changes the homepage, not the stores themselves.
- **From the owner**: the heading, the words, a name and a photo. The logo shows until there is a photo.
- **Reviews**: copy a review from the Facebook page and paste it in. They take turns on the homepage. New Facebook reviews do not appear by themselves. Facebook stopped sharing page reviews with other sites in [version 22 of its API](https://developers.facebook.com/docs/graph-api/changelog/version22.0/).
- **Store requests**: read or delete them, and set the email address they go to.

Staging and the live site have separate databases, so photos and words added on staging do not move to the live site.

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
| `RESEND_API_KEY` | Optional, `production` only. Emails each request. The key of a [Resend](https://resend.com) account where `givebackdecals.com` shows as verified under Domains. Emails come from `requests@givebackdecals.com` |

If a deploy failed because a secret was missing, add it, then open the failed run under Actions and choose **Re-run failed jobs**.

Optional variables: `CF_PAGES_PROJECT` (defaults to `givebackdecals`; set it as a repository variable so both use it) and `MAIL_FROM` (`production` only), to send from another address. If `givebackdecals.pages.dev` is already taken by someone else, set `CF_PAGES_PROJECT` to another name.

To add a domain: Cloudflare → Workers & Pages → givebackdecals → Custom domains.

## Working on it locally

```bash
npm install
echo "ADMIN_PASSWORD=test-password" > .dev.vars
npm run db:local
npm run dev        # http://localhost:8788
```
