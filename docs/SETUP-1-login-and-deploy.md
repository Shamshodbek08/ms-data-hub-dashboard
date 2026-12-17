# Setup, milestone 1: Google login + Vercel

About 20 minutes. Do the parts in order. Each part says what it's for and how you'll know it worked.

You need: your personal Google account (the one that owns the Sheet), your GitHub account, your Vercel account.

---

## Part A: Create the Google Cloud project

**What it's for:** a "home" in Google for the dashboard's login (and, in milestone 2, its access to the Sheet).

1. Go to **console.cloud.google.com** and make sure you're signed in with your personal Google account (top right).
2. Click the **project picker** in the top bar (it says "Select a project" or shows a project name) → **New project**.
3. **Project name:** `MS Data Hub` → leave Organisation as "No organisation" → **Create**.
4. When the notification says it's done, click **Select project**.

**You'll know it worked:** the top bar shows **MS Data Hub**.

---

## Part B: Set up the Google sign-in screen

**What it's for:** this is the "Sign in with Google" page people see. It only asks for name and email.

1. In the search bar at the top, type **Google Auth Platform** and open it (it may also be under ☰ → APIs & Services → OAuth consent screen).
2. Click **Get started**.
3. **App information**
   - App name: `MS Data Hub`
   - User support email: your email
   - → **Next**
4. **Audience:** choose **External** → **Next**.
5. **Contact information:** your email → **Next**.
6. Tick the agreement → **Continue** → **Create**.
7. In the left menu click **Audience** → under "Publishing status" click **Publish app** → **Confirm**.
   - **Why:** in "Testing" mode you'd have to add every exco member in Google Cloud *as well as* in the dashboard. We only ask for name and email, which Google treats as basic, so publishing needs no review. Who can actually get in is controlled by the dashboard's Access page.

**You'll know it worked:** Audience shows **Publishing status: In production**.

---

## Part C: Create the login credentials (OAuth client)

**What it's for:** the ID and secret the dashboard uses to talk to Google sign-in.

1. Left menu → **Clients** → **+ Create client**.
2. **Application type:** `Web application`
3. **Name:** `MS Data Hub dashboard`
4. **Authorised JavaScript origins** → **+ Add URI**: `http://localhost:3000`
5. **Authorised redirect URIs** → **+ Add URI**: `http://localhost:3000/api/auth/callback/google`
   (We add the Vercel address in Part F, once we know it.)
6. **Create**.
7. A box shows the **Client ID** and **Client secret**. Click **Download JSON** and keep the file somewhere private (not in the project folder).
   **The secret may only be shown once.**

**You'll know it worked:** the Clients list shows "MS Data Hub dashboard".

---

## Part D: Test login on your computer

**What it's for:** checking login works before putting it online.

1. Open `ms-dashboard\.env.local` in a text editor (Notepad is fine). It already has an `AUTH_SECRET`; leave that.
2. Fill in these three lines (no spaces around `=`, no quotes):
   ```
   AUTH_GOOGLE_ID=<Client ID from Part C>
   AUTH_GOOGLE_SECRET=<Client secret from Part C>
   OWNER_EMAIL=<your Google email>
   ```
3. Save, then tell Claude "env filled", and it will start the dashboard on `http://localhost:3000`.
   (Or run it yourself in the `ms-dashboard` folder: `npm run dev`.)
4. Open `http://localhost:3000` → **Continue with Google** → pick your account.

**You'll know it worked:** you land on "Assalamu alaikum, (your name)" with Overview, Events, Suggestions and Access in the menu.

---

## Part E: Put the code on GitHub

**What it's for:** Vercel deploys from GitHub, and every future change is saved there.

1. Go to **github.com/new**.
2. **Repository name:** `ms-data-hub-dashboard`
3. Choose **Private**.
4. **Don't** tick "Add a README", .gitignore or licence (the project already has them).
5. **Create repository**, then copy the URL it shows (ends in `.git`).
6. Give the URL to Claude. It will commit and push the code. The first push may open a browser window asking you to sign in to GitHub; approve it.

**You'll know it worked:** refreshing the GitHub page shows the project files (`app`, `lib`, `components`…). `.env.local` must **not** be there (it's ignored on purpose).

---

## Part F: Deploy on Vercel

**What it's for:** puts the dashboard online at a link you can open on your phone.

1. Go to **vercel.com/new** → find `ms-data-hub-dashboard` under "Import Git Repository" → **Import**.
   (If it's not listed: **Adjust GitHub App Permissions** → give Vercel access to that repo.)
2. **Framework Preset:** Next.js (it detects this automatically). Leave the build settings alone.
3. Open **Environment Variables** and add these four:

   | Key | Value |
   |---|---|
   | `AUTH_SECRET` | a **new** random secret (see below; don't reuse the local one) |
   | `AUTH_GOOGLE_ID` | Client ID from Part C |
   | `AUTH_GOOGLE_SECRET` | Client secret from Part C |
   | `OWNER_EMAIL` | your Google email |

   To make the secret, run this in PowerShell and copy the output:
   ```powershell
   $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
   ```
4. **Deploy**. Wait for the confetti, then copy the domain it shows, for example `ms-data-hub-dashboard.vercel.app`.
5. Back in **Google Cloud → Google Auth Platform → Clients → MS Data Hub dashboard**, add:
   - Authorised JavaScript origins: `https://<your-domain>`
   - Authorised redirect URIs: `https://<your-domain>/api/auth/callback/google`
   - → **Save**. Google says it can take a few minutes to apply.

> **Vercel Hobby plan** is for non-commercial use only. A student society dashboard fits that. If MS ever sells things through it, that would need the Pro plan.

**You'll know it worked:** opening `https://<your-domain>` sends you to the MS Data Hub sign-in page.

---

## Part G: The milestone 1 check

1. **On your phone**, open `https://<your-domain>` → Continue with Google → your account → you see the Overview.
2. Sign out, then sign in with **any other Google account** (a second account, or ask a friend to try).
   → It must show **"You don't have access yet"**.

Both pass means milestone 1 is done. Adding exco members on the **Access** page starts working in milestone 2, once the Sheet is connected.

---

## If something goes wrong

| What you see | Likely cause |
|---|---|
| Google says **"Error 400: redirect_uri_mismatch"** | The redirect URI in Part C / F step 5 doesn't exactly match. Check `https`, no trailing `/`, and wait 5 minutes after saving. |
| Dashboard shows **"Sign-in didn't work"** | A missing or wrong `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` or `AUTH_SECRET` in Vercel. After fixing variables, **Redeploy** (Deployments → ⋯ → Redeploy). |
| **Your own account** gets "You don't have access yet" | `OWNER_EMAIL` is missing or misspelled in Vercel. Fix it and redeploy. |
