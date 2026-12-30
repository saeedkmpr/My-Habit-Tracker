# My Habit Tracker (എന്റെ ദിനചര്യ & ജീവിത ട്രാക്കർ)

A calm, editorial Malayalam daily routine, spirituality, muhasaba, writing, article pipeline, and health tracker built for mobile & desktop, backed by **Cloudflare D1** and deployed on **Vercel**.

## Architecture
- `index.html` — Single-page frontend with `localStorage` offline cache + automatic cloud sync to `/api/tracker`
- `api/tracker.js` — Vercel Serverless Function connecting to Cloudflare D1 via the D1 HTTP API
- `schema.sql` — Cloudflare D1 table definition (`tracker_state`)

## Environment Variables (for Vercel)
Set these in your Vercel project settings to enable Cloudflare D1 cloud sync:
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_D1_DATABASE_ID`
- `CLOUDFLARE_API_TOKEN`
