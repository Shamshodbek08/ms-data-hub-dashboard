# MS Data Hub dashboard

Private dashboard for the Muslim Society, HKUSTSU: event numbers, sign-up/check-in/feedback links and QR codes, event forms, suggestions inbox and export. Data lives in a Google Sheet that only the owner opens; everyone else uses this dashboard.

## Run locally

```powershell
npm install
npm run dev
```

Then open http://localhost:3000. Copy `.env.example` to `.env.local` and fill it in first.

## How it's organised

| Path | What it is |
|---|---|
| `lib/data/` | **The only code that talks to Google Sheets.** Pages call its functions, so storage can move (for example to Supabase) by changing only this folder. Columns are found by header name, never by letter. |
| `lib/auth/` | Roles (`admin`, `editor`) and permission checks. `OWNER_EMAIL` is always admin; everyone else is listed in the Sheet's **Users** tab, managed from the Access page. |
| `auth.ts`, `auth.config.ts`, `proxy.ts` | Google sign-in (Auth.js). `proxy.ts` sends anyone not signed in to `/login`. |
| `app/(app)/` | The signed-in pages. |
| `docs/` | Setup guides. |

## Setup guides

- [Milestone 1: Google login and deploy](docs/SETUP-1-login-and-deploy.md)
