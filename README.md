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
- [Mobbin MCP](https://api.mobbin.com/mcp) requires an authorized OAuth
  connection. Use Mobbin to find real UI flows and screens before building
  product components.

Keep credentials in `.env.local`; do not commit them.
