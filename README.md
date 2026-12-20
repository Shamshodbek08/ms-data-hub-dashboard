# MS Data Hub

One central system that collects data from all Muslim Society (HKUSTSU) events and turns it into clear insights, so the committee can make better decisions.

Before this, event data was scattered across separate forms and spreadsheets. Now every sign-up, check-in, feedback and suggestion form writes into one Google Sheet, and committee members see the numbers in a dashboard instead of opening the Sheet.

**Live site:** https://ms-data-hub-dashboard.vercel.app (Google sign-in; society committee members only)

## What it does

- **Overview:** attendance, sign-ups and feedback across all events, plus "Money this semester" (spending against budget).
- **Event pages:** numbers, charts and money (net and budget) for each event, and an event details and wrap-up form for the organizers.
- **Links and QR codes:** creates the sign-up, check-in and feedback links for each event, with QR codes to put on posters and slides.
- **Data health banner:** checks the data on every load and warns when something would make the numbers wrong, such as a response with an unknown event, a renamed column, a rating out of range, duplicate events, or no check-ins 20 minutes into an event. Each warning says which rows and how to fix them.
- **Suggestions inbox:** collects members' suggestions in one place.
- **Export:** download the data for reports.
- **Access control:** Google sign-in with two roles, admin and editor. Admins manage who has access from the dashboard.

## How it's built

| Part | Tool |
|---|---|
| Website | Next.js, React, TypeScript |
| Sign-in | Google login (Auth.js) |
| Data | Google Sheets, read and written through the Google Sheets API |
| Forms | Qualtrics (they write into the Sheet) |
| Hosting | Vercel (every push to `main` goes live in about a minute) |

All code that talks to Google Sheets is in `lib/data/`. The rest of the app only calls its functions, so the storage could move to a database later by changing one folder.

## Testing

`docs/TEST-CASES.md` has 125 step-by-step test cases, each with the expected numbers, covering the Overview, events, money, access and the data health checks. `npm run verify` runs automated checks against the Sheet.

## Run it locally

```powershell
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and fill it in first. Then open http://localhost:3000.

## Docs

- [Setup: Google login and deploy](docs/SETUP-1-login-and-deploy.md)
- [Handover: how to run the system](HANDOVER.md)
- [Test cases](docs/TEST-CASES.md)
