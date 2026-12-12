# Receipts

Dubai food discovery backed by real social posts. Built with Next.js App Router,
TypeScript, Tailwind CSS, and shadcn/ui.

## Local development

Use Node.js 20.19 or newer.

```sh
npm ci
cp .env.example .env.local
npm run receipts:prewarm
npm run dev
```

Set `ORIANE_API_KEY` in the environment or ignored `.env.local` before
pre-warming. Open [localhost:3000](http://localhost:3000) for Home or
[/results?category=burgers](http://localhost:3000/results?category=burgers)
for sample navigation. Run `npm test`, `npm run lint` and `npm run build`.

## Cache and credit budget

`data/spots.json` contains the approved venue list and matching rules. The
server writes normalized snapshots, lookup counters and its credit ledger to
`.receipts-cache/` (or `RECEIPTS_CACHE_DIR`). Run the pre-warm script and the
app with the same persistent, writable directory. The six-hour cache is refreshed
on category visits after expiry. Warm reads incur
no credits. Each venue merges the top 20 most-viewed and 20 most-recent basic
results, deduped by platform and native post ID; only the top three matched clips
use default projection. Typed search supports the three categories and approved
venue names or handles only. It reuses the same venue cache; an approved venue
missing from the cache can trigger one of five live lookups per session.
A successful response reconciles the reserved request cost against
Oriane's reported credits; an ambiguous failure keeps the reservation.
Use one shared cache directory for all processes spending against the 6,060
credit cap (4,696 already accounted for plus 60% of the 2,274-credit remaining
wallet balance, rounded down). If a process is terminated mid-write, verify it is no longer running
before removing the directory's `write.lock`; preserve `ledger.json`.

To reset a single test session from the server shell, run
`node --conditions=react-server --import tsx scripts/reset-receipts-session.ts <session-file-hash>`
using the 64-character hash in its `session-<hash>.json` cache filename.
There is no browser endpoint for resetting counters; the wallet ledger is unchanged.

### Deploying on Vercel

Import this repository in Vercel as a Next.js project. With Vercel's system
environment variable `VERCEL=1`, the app serves the checked-in
`data/receipts-snapshot.json` for all 13 approved venues, without filesystem
writes or live API calls. The snapshot contains only public Oriane clip
metadata and cache timestamps. It does not contain session counters, a
credit ledger, or credentials. The cache-age badge reflects when the data
was fetched; there is no automatic refresh on Vercel. To update the
deployment's data, refresh the cache on a persistent Node server with the
server-side `ORIANE_API_KEY`, update the sanitized snapshot, and redeploy.
`ORIANE_API_KEY` is not required for Vercel's read-only snapshot mode.

Results use the list hierarchy from [Keeta](https://mobbin.com/screens/72f3f4f3-a0cc-421d-8f75-ce7e0e8153c1)
and the itemized totals from [Snoonu](https://mobbin.com/screens/00e64379-f0ce-4a44-81cb-025f77fdec13).
Compare follows [Trulia's side-by-side flow](https://mobbin.com/explore/flows/8be18bf9-16df-46c1-8d5b-79d8c7438c03),
and Shortlist takes cues from [Airbnb Wishlists](https://mobbin.com/explore/flows/413b845d-b42d-41bf-9e02-75fc84b52561).
Compare two or three approved venues from Results. Save venues to Shortlist to track changes against a saved snapshot.
Both screens read the existing disk cache without calling Oriane; selections and saves are stored in the browser.

## Integrations

- [Oriane MCP](https://connect.oriane.xyz/mcp) uses an Oriane API key as a
  Bearer token. All social content must come from Oriane and include its real
  creator handle, platform, view count, and publication date.
- The server-side Oriane service uses the [REST content search API](https://connect.oriane.xyz/rest/docs).
  With `ORIANE_API_KEY` set, run `npm run oriane:probe -- "Dubai matcha"`
  to print the raw response and normalized items from a one-result query.
- [Mobbin MCP](https://api.mobbin.com/mcp) requires an authorized OAuth
  connection. Use Mobbin to find real UI flows and screens before building
  product components.

Keep credentials in `.env.local`; do not commit them.
