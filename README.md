# Receipts

**Dubai food discovery with receipts.** Instead of relying on star ratings or generic “Top 10” lists, find spots ranked by recent creator activity and see the original posts behind each ranking.

[Live demo](https://receipts-six-tan.vercel.app) · [Explore Burgers](https://receipts-six-tan.vercel.app/results?category=burgers) · [Compare two spots](https://receipts-six-tan.vercel.app/compare?venue=houseofbun.ae&venue=bossmansburgrfactory)

Built at **Gather the Feeds Dubai 2026** with Devin, Oriane, and Mobbin.

## Screenshots

![Burgers results on desktop with ranked venue receipts and original post evidence](docs/screenshots/burgers-desktop.webp)

| What people say · mobile | Shortlist · mobile |
| --- | --- |
| ![A verbatim creator quote, comment coverage and clip excerpts on a burger receipt](docs/screenshots/creator-evidence-mobile.webp) | ![Saved venues and their changes since saving](docs/screenshots/shortlist-mobile.webp) |

![Two burger venues compared side by side, including crowd mood and top clips](docs/screenshots/compare-desktop.webp)

## Features

- **Ranked receipts.** Browse 13 selected Dubai spots across matcha, burgers, and brunch. Each receipt shows views, distinct creators, the latest post date, and links to the original clips.
- **What people say.** Read attributed, verbatim creator quotes and clip excerpts from spoken transcripts or captions. Comment totals show how many clips contributed counts. Crowd mood shows the share of scored clips with positive Oriane comment sentiment—not the share of individual comments. Missing sentiment is omitted.
- **Compare.** Pick two or three venues to compare hype, views, creators, recency, platform mix, top clips, and available crowd mood.
- **Shortlist.** Save spots in your browser and see how views, clip count, and the latest post have changed relative to when you saved them.
- **Typed search.** Find an approved venue by name or handle, or search one of the three categories. Unsupported terms show category suggestions without calling Oriane.

## How it works

**No mock social content.** Every post comes from Oriane with its real creator handle, platform, view count, publication date, and original URL. The public demo serves previously fetched data and shows its age; it is not a live feed.

1. **Fetch.** For each venue, merge up to 20 most-viewed and 20 most-recent Oriane results from the basic projection. Use the default projection for up to three top clips to enrich thumbnails and evidence.
2. **Match.** Apply the venue-specific name, handle, and Dubai rules in [`data/spots.json`](data/spots.json). Extra rules disambiguate hotel brunches and Brunch & Cake and filter multi-venue roundups for Maxzi. Deduplicate by platform and native post ID, preserve cross-posts, and count known creator aliases once. Venue and organizer accounts do not count as independent creators.
3. **Rank.** A venue needs at least two clips and two distinct creators. Hype is `Σ views × 0.5^(ageDays/30)`: a clip’s contribution halves every 30 days.
4. **Cache.** On a persistent Node host, category visits can refresh the six-hour disk cache. Warm reads and Compare and Shortlist reads do not call Oriane. A cache miss on an approved venue search can trigger a refresh, capped at five live lookups per session. The app enforces a 6,060-credit ceiling per persistent ledger.

### Data and privacy

The checked-in snapshot contains normalized public clip metadata, selected public excerpts, available comment counts and sentiment, and fetch timestamps. It does not include creator emails or bios, raw API responses, session counters, billing ledgers, or credentials. Shortlist saves are local to the current browser.

## Tech stack

Next.js App Router · React · TypeScript · Tailwind CSS · shadcn/ui · Oriane REST API · Vercel

```text
data/          Approved venues, creator aliases, and the deployment snapshot
docs/          Production screenshots
scripts/       Cache prewarm, Oriane probe, and session reset
src/app/       Home, Results, Compare, and Shortlist routes
src/components/ Receipt UI, clip evidence, and browser controls
src/lib/       Oriane client, matching, ranking, caching, and tests
```

## Getting started

Use **Node.js 24 LTS** and npm. For live fetching, create an Oriane API key and set `ORIANE_API_KEY` in the ignored `.env.local` file.

```sh
npm ci
cp .env.example .env.local
# Set ORIANE_API_KEY in .env.local before prewarming.
npm run receipts:prewarm
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Prewarming makes billable Oriane requests where the cache needs refreshing. To try the bundled snapshot without a key or prewarming, run `VERCEL=1 npm run dev` instead.

```sh
npm test
npm run lint
npm run build
```

| Environment variable | Purpose |
| --- | --- |
| `ORIANE_API_KEY` | Server-only key for live fetches and prewarming. Not required in snapshot mode. |
| `RECEIPTS_CACHE_DIR` | Optional persistent writable cache directory. Defaults to `.receipts-cache`. Share it across processes using the same credit ledger. |
| `VERCEL` | Vercel sets this automatically when system environment variables are enabled. `1` selects read-only snapshot mode. |

For local testing, `node --conditions=react-server --import tsx scripts/reset-receipts-session.ts <session-file-hash>` resets one session counter using the hash from its cache filename. It does not reset the credit ledger.

### Deploy to Vercel

Import the repository as a Next.js project and leave Vercel’s system environment variables enabled. In snapshot mode, the app serves [`data/receipts-snapshot.json`](data/receipts-snapshot.json) without disk writes or Oriane requests. There’s no automatic refresh on Vercel: to update the demo data, refresh the cache on a persistent Node host, update the sanitized snapshot, and redeploy.

## Credits

- [Gather the Feeds](https://luma.com/8p0642a0) — Dubai hackathon.
- [Devin](https://devin.ai/) — implementation.
- [Oriane](https://connect.oriane.xyz/rest/docs) — social discovery and post metadata.
- [Mobbin](https://mobbin.com/) — [Keeta](https://mobbin.com/screens/72f3f4f3-a0cc-421d-8f75-ce7e0e8153c1) for ranked-list hierarchy, [Snoonu](https://mobbin.com/screens/00e64379-f0ce-4a44-81cb-025f77fdec13) for itemized totals, [Trulia](https://mobbin.com/explore/flows/8be18bf9-16df-46c1-8d5b-79d8c7438c03) for side-by-side comparison, and [Airbnb](https://mobbin.com/explore/flows/413b845d-b42d-41bf-9e02-75fc84b52561) for Shortlist.
