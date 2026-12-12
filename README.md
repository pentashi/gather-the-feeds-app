# Gather the Feeds

Foundation for the Dubai hackathon app, built with Next.js App Router,
TypeScript, Tailwind CSS, and shadcn/ui.

## Local development

Use Node.js 20.19 or newer.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run lint` and
`npm run build` before committing changes.

## Integrations

- [Oriane MCP](https://connect.oriane.xyz/mcp) uses an Oriane API key as a
  Bearer token. All social content must come from Oriane and include its real
  creator handle, platform, view count, and publication date.
- The server-side Oriane service uses the [REST content search API](https://connect.oriane.xyz/rest/docs).
  With `ORIANE_API_KEY` set, run `npm run oriane:probe -- "Dubai matcha"`
  to print the raw response and normalized items from a one-result query.
  Search responses do not include Instagram permalinks or a documented shortcode,
  so those results are not normalized into video items.
- [Mobbin MCP](https://api.mobbin.com/mcp) requires an authorized OAuth
  connection. Use Mobbin to find real UI flows and screens before building
  product components.

Keep credentials in `.env.local`; do not commit them.
