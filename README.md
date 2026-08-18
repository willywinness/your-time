# your time

A simple personal time tracker. Create a profile, pick a project, press Start.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

On first launch, create your name and a 4-digit PIN. Data stays on this device. Set your hourly rate in Profile to see pay summaries. Log out from Profile to lock the app.

## Deploy

The app is a Next.js PWA and can be deployed on Vercel. For multi-device sync later, use the SQL in `supabase/schema.sql`.
