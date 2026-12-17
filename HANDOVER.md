# MS Data Hub: handover

How to run the dashboard after the person who built it moves on. Each task says what it does and how you'll know it worked.

**Live site:** https://ms-data-hub-dashboard.vercel.app

## 1. Where everything lives

| Piece | Where | What it's for |
|---|---|---|
| Google Sheet | Google Drive of the owner account | All data. **Only the owner opens it.** Everyone else uses the dashboard |
| Google Cloud project `MS Data Hub` | console.cloud.google.com | Google login (OAuth client) and the service account that reads and writes the Sheet |
| Code | GitHub, `ms-data-hub-dashboard` | The dashboard. Every push to `main` goes live in about a minute |
| Hosting | Vercel, project `ms-data-hub-dashboard` | Runs the site and stores the secrets (environment variables) |
| Surveys | Qualtrics | Sign-up, check-in, feedback and suggestions forms. They write into the Sheet |

**Environment variables** (Vercel → Project → **Settings → Environment Variables**):

| Name | What it is |
|---|---|
| `OWNER_EMAIL` | The owner's Google email. Always admin and can't be removed from the dashboard. Comma-separate for more than one |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | The Google login client (Google Cloud → APIs & Services → Credentials) |
| `AUTH_SECRET` | Random secret that signs login cookies |
| `SHEET_ID` | The long ID in the Sheet's URL, between `/d/` and `/edit` |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` | The service account the dashboard uses to reach the Sheet |

After changing any variable: **Deployments** → newest deployment → **⋯ → Redeploy**. Changes don't apply until you redeploy.

## 2. Give or remove access

1. Sign in as an admin → **Access** in the menu.
2. Type their Google email, choose a role, then **Add**. You'll know it worked when they appear in the list and can sign in.
   - **Admin:** everything, including Access and Export.
   - **Editor:** add and edit events, wrap-ups and suggestion statuses. No Access page, no Export.
3. To remove someone, use the controls on their row. It takes effect on their next click; they don't need to sign out.

The list is stored in the **Users** tab of the Sheet. The owner (`OWNER_EMAIL`) isn't in that list and can only be changed in Vercel.

**Change the owner:** edit `OWNER_EMAIL` in Vercel → Redeploy → the new owner signs in and sees the **Access** page.

## 3. Rotate keys

Rotate when someone with access to Google Cloud, Vercel or the key file leaves, when a key may have leaked, and once a year at handover.

**Service account key** (the one that reaches the Sheet):
1. Google Cloud → **IAM & Admin → Service accounts** → click the account → **Keys → Add key → Create new key → JSON**. A file downloads.
2. Open it in Notepad and copy the `private_key` value, from `-----BEGIN` to `END PRIVATE KEY-----\n`.
3. Vercel → `GOOGLE_PRIVATE_KEY` → **Edit** → paste → **Save** → Redeploy.
4. Open the dashboard and click **Refresh**. If the numbers load, the new key works.
5. Back in **Keys**, delete the older key. Then delete the JSON file from your computer, and empty the Recycle Bin.

**Google login secret:**
1. Google Cloud → **APIs & Services → Credentials** → the OAuth client → **Add secret**. Copy it.
2. Vercel → `AUTH_GOOGLE_SECRET` → paste → Save → Redeploy. Sign out and back in to check.
3. Back in Google Cloud, disable and then delete the old secret.

**`AUTH_SECRET`:** in a terminal run `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`, paste the output into Vercel → Redeploy. This signs everyone out, which is the point when someone leaves.

If you run the dashboard on your own computer, update the same values in `.env.local` too. Never commit that file, and never send the key file to anyone.

## 4. Hand over ownership

Do these in order, with the new owner available to accept each invitation.

1. **Google Sheet:** Share → add the new owner as **Editor** → open Share again → the menu next to their name → **Transfer ownership**. They accept from the email. If Google refuses (for example from a personal account to a school or society Workspace account), the new owner makes the copy instead: **File → Make a copy**, then shares the copy with the service account email as **Editor**, and you update `SHEET_ID` in Vercel.
2. **Google Cloud:** **IAM & Admin → IAM → Grant access** → their email → role **Owner**. Once they've accepted, remove yourself. Then **APIs & Services → OAuth consent screen**: change the support and developer contact emails to theirs.
3. **GitHub:** repository → **Settings → General → Danger zone → Transfer ownership**.
4. **Vercel:** project → **Settings → General → Transfer project** (near the bottom). After the GitHub transfer, check **Settings → Git** still shows the repository, and reconnect it if not.
5. Set `OWNER_EMAIL` to the new owner → Redeploy.
6. Rotate all three keys (section 3), so nothing the old owner held still works.

**Done when** the new owner can sign in, sees the Access page, and a test **Refresh** loads data.

## 5. Back up the data

- **Export** (admins, top of Overview or Events): **Everything (Excel)** downloads every data tab, values only. **One tab as CSV** is for a single tab. The files contain names and dietary notes: keep them private and delete them when you're done.
- **Full copy with formulas:** the owner opens the Sheet → **File → Make a copy**. Google also keeps **File → Version history**, if something gets overwritten.

A monthly Excel export plus a copy at each handover is enough.

## 6. Every semester

- **Semester start:** the owner changes **Settings → B2** in the Sheet. The Overview counts events from that date.
- **The Sheet holds SAMPLE DATA** (5 made-up events from autumn 2026, invented names) until someone wipes it. **Wipe it before the first real event**, or it mixes into the real numbers. Make a backup copy first (section 5), then on a computer with `.env.local`:

  ```
  npm run sheet:reset -- --yes --semester-start=2027-02-01
  ```

  This empties Events (input columns only; formulas stay), Signups, Checkins, Feedback and Suggestions, and sets the semester start. Run it without `--yes` first to see what it would clear. `npm run sheet:demo -- --yes` puts the sample data back into an empty Sheet, for demos.
- **Clear only a few test rows by hand** (owner, in the Sheet):
  - **Events:** for each test row, select columns **A to Z** of that row and press **Delete**. Don't delete the row itself, because its grey formula cells must stay.
  - **Signups, Checkins, Feedback:** delete the rows for that EventID (whole rows are fine here).
  - **Suggestions:** delete the test rows.

## 7. Copy the setup (new year or another society)

1. Copy the Sheet (**File → Make a copy**), clear its data as in section 6, and share it with the service account email as **Editor**.
2. On GitHub, create a new repository from this one (or fork it). On Vercel, **Add New → Project** → import it.
3. Add all the environment variables (section 1), with the new `SHEET_ID`. Use a new Google Cloud project if the new team should own their own logins.
4. In Google Cloud → Credentials → the OAuth client, add `https://<new-domain>/api/auth/callback/google` under **Authorised redirect URIs**.
5. Put the four survey links in the new Sheet's **Settings B3–B6**.

**Done when** you can sign in on the new site, create a TEST event, and its links open the right surveys.

## 8. If something goes wrong

| What you see | Likely cause and fix |
|---|---|
| "You don't have access yet" after choosing a Google account | They're not on the Access page, or picked another Google account. Add them, or use **Use a different Google account** |
| Google says **redirect_uri_mismatch** | The site's address isn't in the OAuth client's redirect URIs (section 7, step 4). Wait 5 minutes after saving |
| "Couldn't reach the Google Sheet" | The Sheet isn't shared with the service account any more, the key was deleted, or `SHEET_ID` is wrong. Check sharing first |
| "All 60 event rows in the Sheet are full" | Copy row 61 of the Events tab (with its formulas) further down, then change `LAST_SLOT` in `lib/data/event-writes.ts` and push |
| Numbers look old | Click **Refresh**. Data is cached for about a minute |
| Need to see who exported data | Vercel → project → **Logs**, search for `[export]` |

**Data health banner:** the Overview checks the Sheet on every load and shows a red or amber box when something would make the numbers wrong: responses with an Event ID that isn't on the Events tab (or none at all), renamed columns, answers that aren't on the list (for example a typo in a Qualtrics choice), ratings out of range, unreadable times, duplicate Event IDs, a full Events tab, and silence (no check-ins 20 minutes into an event, no sign-ups 3 days into promotion, no feedback a day after). Each item says which rows and how to fix it. Red means data is being lost or miscounted; amber means worth a look. Nothing shows when all is well. The checks are in `lib/data/health.ts`.

**Checking the numbers:** `npm run verify` (on a computer with `.env.local`) recalculates every metric from the raw tabs and compares it with the Sheet. It only reads, never writes.
