# your time

A simple personal time tracker. Create a profile, pick a project, press Start.

The app is invite-only. Each person creates their own account and tracks their own hours.

## Run locally

```bash
npm install
cp .env.example .env.local
# set INVITE_SECRET and ADMIN_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

On first launch, enter an invite code (or your owner key), then your name and a 4-digit PIN.

Create invites in **Profile** after unlocking with your owner key. Data stays on each person’s device.

## Deploy

The app is a Next.js PWA. Set `INVITE_SECRET` and `ADMIN_KEY` in Vercel environment variables.
