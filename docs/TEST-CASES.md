# MS Data Hub: test cases

A step-by-step script to check that every part of the dashboard works. Work through the tests in order: some later tests use things made by earlier ones.

**How to report a problem.** If anything you see is different from the test, or missing, note the test number and the letter of the check that failed. Put it in the **Report** section at the bottom and send it to me. For example:

> `#28 (b)`: Overview showed 366, the Sheet's Attendance column adds up to 367.

You don't need to explain why. The number, the letter and what you saw are enough.

---

## Before you start

**You need:**
- A laptop with Chrome, plus your phone.
- **Account A:** your owner Google account.
- **Account B:** a second Google account that is **not** on the Access list. A spare Gmail is fine.
- The **MS Data Hub (prototype)** Google Sheet, open in another tab. "The Sheet" below always means this file.
- About 3 hours in total. Sections can be done on different days.

**Words used below:**
- **Site** means https://ms-data-hub-dashboard.vercel.app
- **Refresh** means the dashboard's own **Refresh** button at the top right, not the browser's reload. The dashboard keeps data for up to 60 seconds; Refresh fetches it straight away.
- **Private window** means Chrome → ⋮ → **New Incognito window**. Use it whenever a test signs in as Account B.
- **Sheet edits:** the Signups, Checkins and Feedback tabs are protected with a warning. When Sheets asks "You are trying to edit a protected cell", click **OK**. That's expected.
- **Undo a Sheet edit** with **Ctrl+Z** straight after a test, or by retyping the original value given in the test.

**Never delete a row on the Events tab.** Its grey columns (AA–AX) hold formulas. To remove an event, select columns **A to Z** of its row and press **Delete**. On the other tabs, deleting whole rows is fine.

**Starting point:** the Sheet holds the sample data (5 events from autumn 2026). If you've changed it since, restore it first (see **Cleanup**, #125).

### Baseline: what the sample data shows

Many tests compare against these numbers.

| Overview card | Value |
|---|---|
| Events run | 5 |
| Total attendance | 367 |
| Different people | 87 |
| First-timers | 87 |
| Average rating | 4.3 / 5, "91 responses" |
| Recommend score | +55 |

| Money this semester (Overview) | Value |
|---|---|
| Spent | HK$7,040, "101% of the HK$7,000 budget · 1 event over" |
| Income | HK$3,100 |
| Net (income − spent) | −HK$3,940 |
| Net cost per attendee | HK$11 |

| Event (Events page) | Date | Sign-ups | Attendance | Show-up | First-timers | Rating | Cost / person |
|---|---|---|---|---|---|---|---|
| End-of-Term Family Dinner | 5 Dec 2026 | 59 | 111 | 88% | 12 | 4.2 | HK$39 |
| Islamic Awareness Booth | 11 Nov 2026 | 0 | 140 | – | – | 4.3 | HK$5 |
| Brothers' Hike: Dragon's Back | 24 Oct 2026 | 27 | 25 | 85% | 5 | 4.2 | HK$14 |
| Sisters' Halaqa | 7 Oct 2026 | 24 | 24 | 92% | 4 | 4.3 | HK$10 |
| Welcome Night | 11 Sep 2026 | 72 | 67 | 83% | 66 | 4.3 | HK$21 |

| Sheet tab | Rows of data (not counting the header) |
|---|---|
| Events | 5 (rows 2–6) |
| Signups | 182 |
| Checkins | 170 |
| Feedback | 91 |
| Suggestions | 9 |

---

## A. Signing in

### #1: Signed-out visitors are sent to sign in
**Where:** a private window.
**Do:** open the Site.
**Check:**
- (a) The address changes to `/login`.
- (b) The page shows the MS logo, **Sign in**, "For MS exco and event leads." and a **Continue with Google** button.
- (c) At the bottom: "Private. Only people on the access list can sign in." and a **Privacy policy** link.

Result: ☐ Pass ☐ Fail

### #2: Every page is closed when signed out
**Where:** the same private window, still signed out.
**Do:** type each of these after the Site address, one at a time: `/events`, `/events/2026-12-DINNER-1`, `/suggestions`, `/users`, `/export`.
**Check:**
- (a) Each one ends on the **Sign in** page.
- (b) None of them shows any event name, number or suggestion, even for a moment.

Result: ☐ Pass ☐ Fail

### #3: The privacy policy is public
**Where:** the same private window.
**Do:** click **Privacy policy** on the sign-in page.
**Check:**
- (a) The page opens without signing in, titled **Privacy policy**.
- (b) It has sections "What this is", "Signing in with Google", "What is stored", "Sharing" and "Removing your data".

Result: ☐ Pass ☐ Fail

### #4: Google always asks which account
**Where:** the same private window, on the sign-in page.
**Do:** click **Continue with Google**.
**Check:**
- (a) Google's account chooser appears, even if only one account is signed in to Chrome.

Result: ☐ Pass ☐ Fail

### #5: An account not on the list is refused
**Do:** in the chooser from #4, pick **Account B**. Finish Google's steps.
**Check:**
- (a) You land back on the sign-in page with a yellow box: **You don't have access yet**.
- (b) The box shows Account B's email, then "isn't on the list. Ask an exco member to add you, then sign in again."
- (c) The button now says **Use a different Google account**.
- (d) Typing `/events` after the Site address brings you back to this same page. No data is shown.

Result: ☐ Pass ☐ Fail

### #6: "Use a different Google account" lets you switch
**Do:** click **Use a different Google account**.
**Check:**
- (a) You're on the normal sign-in page again, with **Continue with Google** and no yellow box.

Result: ☐ Pass ☐ Fail

### #7: The owner signs in
**Do:** click **Continue with Google** and pick **Account A**.
**Check:**
- (a) You land on the **Overview**: "Assalamu alaikum, <your first name>".
- (b) The left sidebar shows **Overview, Events, Suggestions, Access**.
- (c) At the bottom of the sidebar: your name, **Admin** under it, and **Sign out**.

Result: ☐ Pass ☐ Fail

### #8: A deep link after sign-in
**Where:** a new private window.
**Do:** open `<Site>/events/2026-12-DINNER-1`, sign in as Account A.
**Check:**
- (a) After signing in you're on the **Overview**, not the Dinner page. That's how it's built today. Flag it only if you'd rather it went straight to the Dinner page.

Result: ☐ Pass ☐ Fail

### #9: Sign out
**Do:** click **Sign out** at the bottom of the sidebar. Then press the browser's **Back** button and reload.
**Check:**
- (a) Sign out takes you to the sign-in page.
- (b) After Back and reload, you're on the sign-in page again, not the dashboard.

Result: ☐ Pass ☐ Fail

**Sign back in as Account A in your normal (not private) window for the rest of the tests.**

---

## B. Access page (as Account A)

### #10: The owner is permanent
**Where:** Site → **Access** in the sidebar.
**Check:**
- (a) Title **Access**, with "Who can sign in to the dashboard, and what they can do."
- (b) Under **People with access**, your owner email is listed with "Permanent full access" and a green **Owner** badge.
- (c) Your row has **no** role dropdown and **no** Remove button.
- (d) Two boxes explain the roles: **Admin**, "Everything, including giving and removing access", and **Editor**, "View everything, create and wrap up events, update suggestions".

Result: ☐ Pass ☐ Fail

### #11: Bad email addresses are refused
**Where:** Access → **Give someone access**.
**Do:**
1. Type `abc` in **Google email**, click **Give access**.
2. Type `a@b`, click **Give access**.
3. Type your own owner email, click **Give access**.

**Check:**
- (a) Step 1: Chrome itself stops it with a small bubble asking for an "@". Nothing is saved.
- (b) Step 2: a red box says "Enter a valid email address."
- (c) Step 3: a red box says "That's the owner account. It always has full access."
- (d) The **People with access** list hasn't changed.

Result: ☐ Pass ☐ Fail

### #12: Give Account B access as Editor
**Do:** type Account B's email, keep **Role** on **Editor**, click **Give access**.
**Check:**
- (a) The button briefly shows **Adding…**.
- (b) A green box says "<Account B's email> can now sign in." and the email box empties.
- (c) Account B appears under **People with access**, with "Added by <your email> · <today's date and time>" and an **Editor** dropdown and **Remove** button.
- (d) The count above the list goes up by one.
- (e) In the Sheet, a **Users** tab exists (the dashboard creates it the first time). Its next row has Account B's email in A, `editor` in B, your email in C, and the date and time in D.

Result: ☐ Pass ☐ Fail

### #13: The same person can't be added twice
**Do:** add Account B's email again, but type it with some capital letters (for example `Name@Gmail.com`).
**Check:**
- (a) A red box says "Couldn't save: That email already has access."
- (b) Only one row for Account B in the list and in the Users tab.

Result: ☐ Pass ☐ Fail

### #14: Remove: Cancel keeps them
**Do:** click **Remove** next to Account B. When Chrome asks "Remove access for <email>? They won't be able to sign in any more.", click **Cancel**.
**Check:**
- (a) Account B is still in the list and in the Users tab.

Result: ☐ Pass ☐ Fail

Leave Account B as Editor. Section N uses it.

---

## C. Layout and navigation

### #15: Sidebar shows where you are
**Do:** click **Overview**, **Events**, **Suggestions** and **Access** in turn.
**Check:**
- (a) The page you're on is highlighted green in the sidebar.
- (b) Opening an event (Events → Welcome Night) keeps **Events** highlighted.
- (c) The browser tab title changes: "MS Data Hub", "Events · MS Data Hub", "Suggestions · MS Data Hub", "Access · MS Data Hub", and "2026-09-WELCOME-1 · MS Data Hub" on the event.

Result: ☐ Pass ☐ Fail

### #16: Phone layout
**Where:** your phone's browser. Sign in as Account A.
**Do:** visit Overview, Events, an event page, Suggestions and Access.
**Check:**
- (a) A bar at the bottom shows **Overview, Events, Suggestions, Access** with icons; the current one is green.
- (b) The top bar shows the logo, your initials and **Sign out**.
- (c) On no page can you scroll sideways (except inside the sign-up list table on an event page, which scrolls on its own).
- (d) The Events page shows cards (name, date, type, and Came / Show-up / New / Rating), not a table.
- (e) Nothing is hidden behind the bottom bar when you scroll to the very bottom.

Result: ☐ Pass ☐ Fail

### #17: Laptop widths
**Where:** laptop. Make the Chrome window narrower and wider by dragging its edge, from about half the screen to full.
**Check:**
- (a) At every width, nothing overlaps and no text runs out of its box.
- (b) On an event page, the four QR cards' buttons (**Copy link**, **Download QR**, **Open**) stay inside their cards at every width.

Result: ☐ Pass ☐ Fail

---

## D. Overview

### #18: Headline numbers match the baseline
**Where:** Site → **Overview**. Make sure **Show test events** is off (grey).
**Check:**
- (a) The line under the greeting says "This semester at a glance, since 1 Sep 2026."
- (b) The six cards match the Baseline table at the top.
- (c) "Updated <day> <month>, <time>" appears next to **Refresh**, in Hong Kong time.
- (d) No **Data health** box appears.

Result: ☐ Pass ☐ Fail

### #19: Total attendance equals the Sheet
**Where:** the Sheet → **Events** tab.
**Do:** select cells **AO2:AO6** (Attendance). Look at the sum in the bottom-right corner of Sheets.
**Check:**
- (a) Sum = 367, the same as the dashboard's **Total attendance**.

Result: ☐ Pass ☐ Fail

### #20: Attendance per event chart
**Where:** Overview → **Attendance per event**.
**Check:**
- (a) Five bars, in this order: Welcome Night 67, Sisters' Halaqa 24, Brothers' Hike: Dragon's Back 25, Islamic Awareness Booth 140, End-of-Term Family Dinner 111.
- (b) The legend shows three colours: First-timers, Returning, Guests or head count. The Booth bar is all one colour (head count).
- (c) Hovering over a bar segment shows its label and number.
- (d) Clicking an event name opens that event's page.
- (e) **Show as table** opens a table with Event, First-timers, Returning, Guests or head count, Total. Each Total matches (a).

Result: ☐ Pass ☐ Fail

### #21: How people heard
**Where:** Overview → **How people heard about events**.
**Check:**
- (a) Bars: WhatsApp group 50, Instagram post 48, Friend 38, Booth 20, Newsletter 14, Instagram story or reel 12.
- (b) They add up to 182, the number of rows in the Signups tab.
- (c) **Show as table** shows the same numbers.

Result: ☐ Pass ☐ Fail

### #22: Rating by event type
**Where:** Overview → **Average rating by event type**.
**Check:**
- (a) Four bars: Religious & learning, Outreach, Big gathering, Community, each with a rating between 4.0 and 5.0.
- (b) **Show as table** lists the same four with their number of responses, which add up to 91.

Result: ☐ Pass ☐ Fail

### #23: Money this semester
**Where:** Overview, scroll down to **Money this semester** (below the charts). **Show test events** off.
**Check:**
- (a) Under the title: "From the wrap-ups of 5 events. Events count once their actual cost is entered."
- (b) Four cards: **Spent** HK$7,040 ("101% of the HK$7,000 budget · 1 event over"), **Income** HK$3,100 ("Tickets and sponsors"), **Net (income − spent)** −HK$3,940 ("MS covered this"), **Net cost per attendee** HK$11 ("After income, across 367 people").
- (c) **Budget vs spent, per event**: five bars, each with a dark tick marking its budget. Only the Family Dinner bar is red, goes past its tick, and says "▲ HK$350 over" under HK$4,350. The other four are green and stop before their tick.
- (d) Hovering over Welcome Night's bar shows "Spent HK$1,380 of HK$1,500: HK$120 under budget".
- (e) **Show as table**: Over / under reads HK$120 under, HK$60 under, HK$50 under, HK$80 under, HK$350 over. Net reads −HK$1,380, −HK$240, −HK$350, −HK$720, −HK$1,250. Net per person reads HK$21, HK$10, HK$14, HK$5, HK$11.
- (f) Against the Sheet's Events tab: the sum of **V2:V6** = 7,040, **U2:U6** = 7,000 and **W2:W6** = 3,100 (select the cells and read the sum at the bottom right).
- (g) On the phone: the cards are two per row and nothing scrolls sideways.

Result: ☐ Pass ☐ Fail

### #24: Refresh shows a Sheet change
**Do:**
1. In the Sheet → Events tab, change cell **V2** (Welcome Night, Actual cost) from `1380` to `1340`.
2. On the Overview, click **Refresh**. Then open **Events**.

**Check:**
- (a) **Refresh** briefly shows **Refreshing…**, and the "Updated" time changes to now.
- (b) The Events page shows Welcome Night's **Cost / person** as HK$20 (was HK$21).
- (c) Overview → **Money this semester**: Spent **HK$7,000** ("100% of the HK$7,000 budget · 1 event over"), Net **−HK$3,900**. In **Show as table**, Welcome Night reads "HK$160 under".
- (d) Welcome Night's own page shows "✓ HK$160 under budget".

**Undo:** set V2 back to `1380`, click Refresh, check it's HK$21 again and Spent is HK$7,040.

Result: ☐ Pass ☐ Fail

### #25: Semester start moves the Overview
**Do:**
1. In the Sheet → **Settings** tab, change **B2** from `2026-09-01` to `2026-10-01`.
2. On the Overview, click **Refresh**.

**Check:**
- (a) The line under the greeting says "since 1 Oct 2026".
- (b) **Events run** = 4 and **Total attendance** = 300 (Welcome Night is no longer counted).
- (c) Welcome Night is gone from **Attendance per event**, but still listed on the Events page.
- (d) **Money this semester**: "From the wrap-ups of 4 events." Spent **HK$5,660** ("103% of the HK$5,500 budget · 1 event over"), Income HK$3,100, Net **−HK$2,560**, Net cost per attendee **HK$9** ("After income, across 300 people"). Welcome Night is gone from the Budget vs spent chart.

**Undo:** set B2 back to `2026-09-01`, Refresh, check the numbers match the Baseline again.

Result: ☐ Pass ☐ Fail

### #26: Empty semester
**Do:** set Settings **B2** to `2027-02-01`, then Refresh the Overview.
**Check:**
- (a) Instead of cards and charts: **No events this semester yet**, with "Once an event is added and people check in, the numbers appear here."
- (b) There's no **Money this semester** section either.

**Undo:** set B2 back to `2026-09-01`, Refresh.

Result: ☐ Pass ☐ Fail

### #27: No semester start at all
**Do:** clear Settings **B2** (select it, press Delete), then Refresh.
**Check:**
- (a) The line under the greeting ends with "all events."
- (b) The numbers match the Baseline (all 5 events count), including **Money this semester**.

**Undo:** type `2026-09-01` back into B2, Refresh.

Result: ☐ Pass ☐ Fail

---

## E. Events list

### #28: The table matches the Sheet
**Where:** Site → **Events**.
**Check:**
- (a) Five rows, matching the Baseline table exactly, newest first (Dinner at the top).
- (b) For each event, **Sign-ups** = column **AK**, **Attendance** = **AO**, **Show-up** = **AP**, **First-timers** = **AQ**, **Rating** = **AU** (rounded to one decimal), **Cost / person** = **AX** in the Events tab.
- (c) The Booth shows "–" for Show-up and First-timers.

Result: ☐ Pass ☐ Fail

### #29: Sorting
**Do:** click each column title once, then again.
**Check:**
- (a) An arrow appears next to the column you sorted by.
- (b) Number columns sort highest first on the first click, lowest first on the second.
- (c) **Event** and **Type** sort A to Z on the first click.
- (d) Empty values ("–") are always at the bottom, whichever direction. Try it with **Show-up**: the Booth stays last both times.

Result: ☐ Pass ☐ Fail

### #30: Search
**Do:** type each of these in **Search events by name or type**, clearing it between each:
`halaqa`, `OUTREACH`, `2026-10`, `zzz`
**Check:**
- (a) `halaqa`: only Sisters' Halaqa.
- (b) `OUTREACH`: only the Booth (search ignores capitals).
- (c) `2026-10`: Halaqa and Hike (search also matches the Event ID).
- (d) `zzz`: the text "No events match “zzz”."

Result: ☐ Pass ☐ Fail

### #31: Test events switch
**Do:** click **Show test events**. Then click it again.
**Check:**
- (a) The switch turns green when on and grey when off.
- (b) With the sample data there are no test events, so the list doesn't change. (After section H it will: see #59.)
- (c) Reload the page: the switch keeps its position. Open the Site in a private window: it starts off there.

Result: ☐ Pass ☐ Fail

---

## F. Event page

### #32: Dinner: headline numbers
**Where:** Events → **End-of-Term Family Dinner**.
**Check:**
- (a) Title "End-of-Term Family Dinner", below it "Sat 5 Dec 2026 · 18:30 · Halal restaurant, Tsim Sha Tsui".
- (b) Cards: Attendance **111** ("check-ins plus guests"), Sign-ups **59** ("130 people incl. guests"), Show-up rate **88%**, First-timers **12** ("77% returning"), Average rating **4.2 / 5** ("22 responses · 20%"), Recommend score **+50**.
- (c) Each matches the Sheet's Events row 6: AO, AK, AL, AP, AQ, AR, AU, AS, AT, AV.

Result: ☐ Pass ☐ Fail

### #33: Dinner: sign-ups vs check-ins
**Check:**
- (a) **Sign-ups vs check-ins** shows one bar in three colours, with a legend: Signed up and came, Signed up, didn't come, Came without signing up.
- (b) Below it: Checked in **52**, Walk-ins **3**, Top channel **Instagram post**.
- (c) **Show as table** gives: Signed up and came **49**, Signed up, didn't come **7**, Came without signing up **3**.
- (d) These agree with the cards: 49 + 3 = 52 checked in, and 49 out of 56 HKUST sign-ups is the 88% show-up rate. (The other 3 of the 59 sign-ups are guests, who have no username.)

Result: ☐ Pass ☐ Fail

### #34: Dinner: star ratings and comments
**Check:**
- (a) **Star ratings**: "22 anonymous responses", five bars from ★★★★★ to ★☆☆☆☆: 7, 14, 0, 1, 0.
- (b) **What people said**: a **Keep** list and a **Change** list. Repeated comments appear once with "×N".
- (c) **Event question: “Was the food portion enough?”** with bars for Yes, No and Not sure (in that order).

Result: ☐ Pass ☐ Fail

### #35: Dinner: money, wrap-up, details
**Check:**
- (a) **Money**: Budget HK$4,000, Actual cost HK$4,350, Income HK$3,100, Net (income − cost) **−HK$1,250** with "MS covered this", Cost per person HK$39, Net cost per person **HK$11**, and a red label "▲ HK$350 over budget".
- (b) **Wrap-up**: What worked, What to change, and Run again? "Yes with changes".
- (c) **Event details**: Type Big gathering, Audience All, Duration 3 h, On campus No, Price HK$50, Quota 70, Promotion start 20 Nov 2026, Days promoted 15, Channels used "Instagram post, WhatsApp group, Newsletter", Partner –, Week of semester 14, Event ID `2026-12-DINNER-1`.
- (d) Open **Welcome Night**: its Money card shows Net −HK$1,380, Net cost per person HK$21 and a green "✓ HK$120 under budget".

Result: ☐ Pass ☐ Fail

### #36: Dinner: sign-up list
**Check:**
- (a) "59 sign-ups. Personal data: only use it to run this event."
- (b) The table is sorted by name A to Z.
- (c) Three rows have a grey **Guest** badge. Their "Checked in" column shows "–".
- (d) Other rows show **Yes** (green) or **No** in "Checked in".
- (e) Some rows have a number under **Guests** and text under **Dietary needs**.
- (f) On the phone, the table scrolls sideways inside its box, and the page itself doesn't.

Result: ☐ Pass ☐ Fail

### #37: Booth: an event without check-in
**Where:** Events → **Islamic Awareness Booth**.
**Check:**
- (a) Attendance **140** with "head count". Sign-ups 0. Show-up rate and First-timers show "–".
- (b) **Sign-ups vs check-ins** says "This event didn't use check-in. Attendance is the head count: **140**."
- (c) In **Links and QR codes**, the Check in card is dashed and says "This event doesn't use check-in, so attendance comes from the head count."
- (d) The sign-up list says **No sign-ups yet**.
- (e) Ratings and comments still show (14 responses).

Result: ☐ Pass ☐ Fail

### #38: Halaqa: no event question
**Where:** Events → **Sisters' Halaqa**.
**Check:**
- (a) **What people said** has Keep and Change, but **no** "Event question" part.
- (b) The **Links and QR codes** box has no "Has an event question" badge.

Result: ☐ Pass ☐ Fail

### #39: An event ID that doesn't exist
**Do:** go to `<Site>/events/NOPE-1`.
**Check:**
- (a) **Event not found**, "It may have been renamed or removed." and a **Back to all events** link that works.

Result: ☐ Pass ☐ Fail

---

## G. Links and QR codes

### #40: Badges match the event's settings
**Where:** the Dinner page → **Links and QR codes**.
**Check:**
- (a) Three badges: "Asks how many guests", "Shows payment note", "Has an event question".
- (b) Four cards: Sign up, Guest sign-up, Check in, Feedback. Each has a QR code, the link in a box, and **Copy link**, **Download QR**, **Open**.

Result: ☐ Pass ☐ Fail

### #41: The links are right
**Do:** click into each card's link box (it selects the whole link) and read it.
**Check:**
- (a) **Sign up** ends with `?event=2026-12-DINNER-1&name=End-of-Term%20Family%20Dinner&family=1&paid=1`
- (b) **Guest sign-up** is the same plus `&guest=1` at the end.
- (c) **Check in** ends with `?event=2026-12-DINNER-1&name=End-of-Term%20Family%20Dinner`
- (d) **Feedback** ends with `?event=2026-12-DINNER-1&q=Was%20the%20food%20portion%20enough%3F`
- (e) Each starts with the survey link in the Sheet's Settings tab (B3 for sign-up, B4 check-in, B5 feedback).
- (f) Compared with the Sheet's Events columns **AD–AG** for row 6: the same, except the Sheet's sign-up links also end in `&wa=1`. That difference is on purpose (no survey uses it).

Result: ☐ Pass ☐ Fail

### #42: Copy link
**Do:** click **Copy link** on the Sign up card. Paste into a new tab's address bar (don't press Enter).
**Check:**
- (a) The button says **Copied ✓** for about 2 seconds, then **Copy link** again.
- (b) The pasted text is exactly the link in the box.

Result: ☐ Pass ☐ Fail

### #43: Download QR
**Do:** click **Download QR** on each card.
**Check:**
- (a) The button briefly says **Saving…**.
- (b) Files download named `2026-12-DINNER-1-signup-qr.png`, `2026-12-DINNER-1-guest-signup-qr.png`, `2026-12-DINNER-1-checkin-qr.png`, `2026-12-DINNER-1-feedback-qr.png`.
- (c) Each image is a large QR with the card title underneath in green ("Sign up", "Guest sign-up", "Check in", "Feedback"), then "End-of-Term Family Dinner", then "Muslim Society, HKUSTSU" in grey.

Delete the downloaded files afterwards.

Result: ☐ Pass ☐ Fail

### #44: Open
**Do:** click **Open** on each card.
**Check:**
- (a) A new tab opens on Qualtrics, with the same link as the card. The dashboard tab stays open.
- (b) The Sign up survey asks for HKUST login. The Guest sign-up survey doesn't.
- (c) Close the survey tabs without submitting.

Result: ☐ Pass ☐ Fail

### #45: Scan with a phone
**Do:** point your phone camera at each QR code on the laptop screen (not the downloaded PNG). Don't submit anything.
**Check:**
- (a) Each scan opens the same survey as **Open** did in #44.
- (b) Also scan one of the downloaded PNGs from #43, opened on the laptop: it opens the same survey.

Result: ☐ Pass ☐ Fail

### #46: A missing survey link
**Do:**
1. In the Sheet → Settings, select **B5** (Feedback survey link). **Copy it first** (Ctrl+C) and paste it somewhere safe, like a note.
2. Delete B5. On the Dinner page click **Refresh**.

**Check:**
- (a) The Feedback card shows an amber box: "Add this survey's link in the Sheet's Settings tab (ask the owner)." and no buttons.
- (b) The other three cards are unchanged.

**Undo:** paste the link back into B5, Refresh, check the Feedback QR is back.

Result: ☐ Pass ☐ Fail

---

## H. New event

These tests create **test events** (ID starting `TEST-`). **Cleanup** at the end removes them.

### #47: The form opens empty with sensible defaults
**Where:** Events → **+ New event**.
**Check:**
- (a) Title **New event**, "Fill in what you know now. Costs and notes come later, in Wrap up."
- (b) Price is `0`. **On campus** and **Uses check-in** are on. **Family guests**, **Paid event**, **WhatsApp group** are off.
- (c) **Type** offers Big gathering, Community, Religious & learning, Outreach. **Audience** offers All, Sisters, Brothers, Members only. **Main channels used** shows 8 options (Instagram post … Other).
- (d) The Event ID box says "Fill in the name and date to make the ID." and **Save event** is greyed out.

Result: ☐ Pass ☐ Fail

### #48: The ID is made from the name and date
**Do:** type the name `Iftar Night`, pick the date **20 Feb 2027**.
**Check:**
- (a) The ID box shows `2027-02-IFTAR-1`.
- (b) Tick **This is a test event**: it becomes `TEST-2027-02-IFTAR-1`.
- (c) Change the name to `The Sisters' Iftar`: still `…-IFTAR-1` (common words like "The" and "Sisters" are skipped).
- (d) Change the name to `開齋晚宴` (Chinese only): it becomes `TEST-2027-02-EVENT-1`.

Result: ☐ Pass ☐ Fail

### #49: Required fields
**Do:** clear the name and click **Save event**. Then put the name back, clear the date and click **Save event**.
**Check:**
- (a) Chrome stops each time with a bubble on the empty field. Nothing is saved (the Events tab has no new row).

Result: ☐ Pass ☐ Fail

### #50: A badly typed ID is refused
**Do:** name `Iftar Night`, date 20 Feb 2027, test box ticked. In **Change the ID (optional)** type `iftar`. Click **Save event**.
**Check:**
- (a) What you type is turned into capitals as you type.
- (b) A **Use the suggested ID** link appears under the box.
- (c) After Save: a red **Not saved** box: "Event ID must look like 2027-02-IFTAR-1 (capital letters, digits and dashes)." The field is outlined red.
- (d) Everything else you typed is still there.
- (e) Click **Use the suggested ID**: the box goes back to `TEST-2027-02-IFTAR-1`.

Result: ☐ Pass ☐ Fail

### #51: An ID that's already used is refused
**Do:** in **Change the ID** type `2026-09-WELCOME-1`. Click **Save event**.
**Check:**
- (a) Red box: "2026-09-WELCOME-1 is already used. Change the number at the end."
- (b) The Sheet's Events tab is unchanged (still 5 events).

Result: ☐ Pass ☐ Fail

### #52: Promotion can't start after the event
**Do:** click **Use the suggested ID**. Set **Promotion start** to **25 Feb 2027** (after the event date). Save.
**Check:**
- (a) Red box: "Promotion start should be on or before the event date."

Result: ☐ Pass ☐ Fail

### #53: Save a full test event
**Do:** fill in exactly:
- Event name: `Iftar Night`
- Date: 20 Feb 2027, Start time: 18:15, Duration: 3
- Type: Big gathering, Audience: All, Venue: `Atrium`, On campus: on
- Price: `0`, Quota: `120`, Promotion start: 6 Feb 2027
- Main channels: Instagram post and WhatsApp group
- Partner: empty
- Family guests: on, Paid event: off, Uses check-in: on, WhatsApp group: on
- Feedback question: `Was there enough food?`
- This is a test event: ticked. ID: `TEST-2027-02-IFTAR-1`

Click **Save event**.

**Check:**
- (a) The button says **Saving to the Sheet…**, then the event's own page opens.
- (b) A green box: **Event saved to the Sheet**, "The links and QR codes below are ready to share. Scan one to test it first." plus (if the test switch is off) "This is a test event, so it's hidden in lists until you turn on “Show test events”."
- (c) The title has an amber **Test event** badge. Under it: "Sat 20 Feb 2027 · 18:15 · Atrium".
- (d) Badges: "Asks how many guests" and "Has an event question". No "Shows payment note".
- (e) In the Sheet → Events, **row 7** (the first empty one) has: A `TEST-2027-02-IFTAR-1`, B `Iftar Night`, C `2027-02-20`, D `18:15`, E `3`, F Big gathering, G All, H Atrium, I Yes, J 0, K 120, L `2027-02-06`, M "Instagram post, WhatsApp group", O Yes, P No, Q Yes, R "Was there enough food?", S Yes. Columns T–Z are empty.
- (f) Row 7's grey columns fill in: AA **Sat**, AD–AG links, AK 0.

Result: ☐ Pass ☐ Fail

### #54: Double-clicking Save makes only one event
**Do:** start another new event: name `Double Click`, date 21 Feb 2027, test ticked. Double-click **Save event** quickly.
**Check:**
- (a) Only **one** new row (row 8) appears in the Events tab, with `TEST-2027-02-DOUBLE-1`.
- (b) You end on the Double Click event page. A red "already used" message flashing for a moment before that is fine.

Result: ☐ Pass ☐ Fail

### #55: The next ID counts up
**Do:** start another new event: name `Iftar Night`, date 27 Feb 2027, test ticked.
**Check:**
- (a) The suggested ID is `TEST-2027-02-IFTAR-2` (because -1 exists).
- (b) Click **Cancel**: you're back on Events, nothing saved.

Result: ☐ Pass ☐ Fail

### #56: Text that looks like a formula stays text
**Do:** new event, name `=1+1`, date 22 Feb 2027, venue `+852 1234`, test ticked. Save.
**Check:**
- (a) The event page title shows `=1+1`, not `2`.
- (b) In the Sheet, that row's B shows `=1+1` and H shows `+852 1234` as text (no #ERROR!, not a number).
- (c) The ID was `TEST-2027-02-11-1` (the name has no letters, so the digits become the keyword).

Result: ☐ Pass ☐ Fail

### #57: Special characters
**Do:** new event, name `Q&A: Brothers' Night 🌙`, date 23 Feb 2027, feedback question `Food & drinks OK?`, test ticked. Save.
**Check:**
- (a) The page title shows the name exactly, emoji included.
- (b) The Sign up link contains `name=Q%26A%3A%20Brothers%27%20Night%20` followed by the emoji's code. The `&` is written as `%26`, so the link isn't cut short.
- (c) The Feedback link ends `&q=Food%20%26%20drinks%20OK%3F`.
- (d) **Open** the Sign up link: the survey shows the name correctly.

Result: ☐ Pass ☐ Fail

### #58: Maximum lengths
**Do:** new event. In **Event name** paste a long text (more than 120 characters). In **Feedback question** paste more than 200.
**Check:**
- (a) Typing stops at 120 characters for the name, 200 for the question.
- (b) Click **Cancel**. Nothing saved.

Result: ☐ Pass ☐ Fail

### #59: Test events in lists
**Do:** Events page, switch **Show test events** on, then off.
**Check:**
- (a) On: your test events appear with a small amber **TEST** label. Off: they disappear.
- (b) The Overview numbers stay at the Baseline with the switch on or off. Test events only count once people check in to them (see #83).

Result: ☐ Pass ☐ Fail

---

## I. Edit details

These tests use **TEST-2027-02-IFTAR-1** from #53. Turn **Show test events** on, then open it from Events.

### #60: The form opens with the saved values
**Do:** on the Iftar Night test page, click **Edit details**.
**Check:**
- (a) Title "Edit: Iftar Night", with "Change the planning details. You'll see a list of your changes to check before anything is saved."
- (b) Every field shows what you saved in #53 (name, date, 18:15, 3, Big gathering, All, Atrium, 0, 120, 6 Feb 2027, the two channels, the switches, the question).
- (c) At the bottom, the **Event ID** section shows `TEST-2027-02-IFTAR-1` with a grey **Locked** badge and "The ID can't be changed…". There is no box to type an ID.

Result: ☐ Pass ☐ Fail

### #61: Saving with no changes
**Do:** click **Save changes** without changing anything.
**Check:**
- (a) A dialog: **Nothing has changed**, "You haven't changed anything, so there's nothing to save." and one button, **Close**.
- (b) **Close** shuts it. The Sheet is unchanged.

Result: ☐ Pass ☐ Fail

### #62: "Go back" saves nothing
**Do:** change **Venue** to `LG7 Hall`. Click **Save changes**. In the dialog click **Go back**. Then open the dialog again and press **Esc**.
**Check:**
- (a) The dialog says **Save these changes to the Sheet?**, "Check them before saving. 1 change."
- (b) It lists **Venue**, with `Atrium` crossed out → `LG7 Hall`.
- (c) **Go back** and **Esc** both close it. The form still shows `LG7 Hall`.
- (d) The Sheet's Events **H7** still says `Atrium`.

Result: ☐ Pass ☐ Fail

### #63: "Yes, save" saves
**Do:** click **Save changes** again, then **Yes, save**.
**Check:**
- (a) You're back on the event page with a green **Changes saved to the Sheet** box.
- (b) The line under the title now ends "· LG7 Hall".
- (c) The Sheet's **H7** = `LG7 Hall`. **A7** is still `TEST-2027-02-IFTAR-1`. **T7–Z7** are still empty.

Result: ☐ Pass ☐ Fail

### #64: Changes that alter the links are flagged
**Do:** Edit details. Change the name to `Iftar Night 2027`. Turn **Paid event** on. Save changes.
**Check:**
- (a) The dialog lists 2 changes: **Event name** and **Paid event** (No → Yes). Both have a small amber "changes links" tag.
- (b) Under the list, an amber note: "The links and QR codes for this event will change. Posters already shared keep working…"
- (c) Click **Yes, save**. The page title is now "Iftar Night 2027". A "Shows payment note" badge has appeared.
- (d) The Sign up link now contains `name=Iftar%20Night%202027&family=1&paid=1`.
- (e) The address bar still ends `/events/TEST-2027-02-IFTAR-1`. The Sheet's A7 is unchanged, B7 = `Iftar Night 2027`, P7 = Yes, and AD7 has the new name.

Result: ☐ Pass ☐ Fail

### #65: Several changes at once
**Do:** Edit details. Start time → 18:30. Quota → `150`. Untick the **WhatsApp group** channel. Save changes.
**Check:**
- (a) The dialog lists exactly 3 changes: Start time 18:15 → 18:30, Quota 120 → 150, Main channels used "Instagram post, WhatsApp group" → "Instagram post".
- (b) After **Yes, save**: the Sheet's D7 = 18:30, K7 = 150, M7 = `Instagram post`.

Result: ☐ Pass ☐ Fail

### #66: Validation on edit
**Do:** Edit details. Set **Promotion start** to 1 Mar 2027 (after the event). Save changes, then **Yes, save**.
**Check:**
- (a) A red **Not saved** box: "Promotion start should be on or before the event date."
- (b) Your other values are still in the form. The Sheet's L7 is still `2027-02-06`.
- (c) Click **Cancel**: you're back on the event page, nothing saved.

Result: ☐ Pass ☐ Fail

### #67: Editing an event that was removed meanwhile
**Do:**
1. Open the **Double Click** test event (TEST-2027-02-DOUBLE-1) → **Edit details**.
2. In the Sheet, find its row (row 8). Select **A8:Z8** and press **Delete**.
3. Back in the dashboard, change Venue to `x`, Save changes, **Yes, save**.

**Check:**
- (a) A red **Not saved** box: "This event is no longer in the Sheet."
- (b) The Sheet's row 8 stays empty. Nothing was written anywhere else.

Result: ☐ Pass ☐ Fail

### #68: Two people editing at once (known limitation)
**Do:**
1. Open Iftar Night 2027 → **Edit details** in two browser tabs.
2. Tab 1: change Venue to `Tab one`, save.
3. Tab 2 (still showing the old form): change Quota to `175`, save. Its dialog lists only Quota.

**Check:**
- (a) After both saves, the Sheet's K7 = 175 **and H7 = `LG7 Hall` again**: tab 2 saved its whole form, so it undid tab 1's venue change.

This is how it works today: the last save wins. It only matters if two people edit the same event within minutes. Mark **Fail** if you want me to make the second save warn "someone changed this since you opened it".

**Undo:** nothing needed.

Result: ☐ Pass ☐ Fail

---

## J. Wrap-up

### #69: The wrap-up form
**Do:** on Iftar Night 2027's page, click **Wrap up event**.
**Check:**
- (a) The button said **Wrap up event** (it hasn't been wrapped up yet).
- (b) Title "Wrap up: Iftar Night 2027", with "Sat 20 Feb 2027. Fill this in after the event. You can come back and change it."
- (c) No **Attendance / Head count** section (this event uses check-in).
- (d) **Money**: Budget, Actual cost, Income, all empty. **How it went**: What worked, What to change next time, and **Run it again?** offering Choose…, Yes, Yes with changes, No.

Result: ☐ Pass ☐ Fail

### #70: Save a wrap-up
**Do:** Budget `2000`, Actual cost `1800`, Income `0`, What worked `=SUM(1,2) should stay as text`, What to change `Start earlier`, Run it again? **Yes**. Click **Save wrap-up**.
**Check:**
- (a) The dialog lists 6 changes, each from "(empty)" to the new value.
- (b) After **Yes, save**: the event page shows a green **Wrap-up saved** box.
- (c) The button now says **Edit wrap-up**.
- (d) **Money**: Budget HK$2,000, Actual cost HK$1,800, Income HK$0, Net −HK$1,800 ("MS covered this"), a green "✓ HK$200 under budget". Cost per person and Net cost per person show "–" (nobody has checked in, so there's nothing to divide by).
- (e) **Wrap-up** card shows the two texts and "Yes". The text starting `=SUM` shows as typed.
- (f) The Sheet's row 7: U 2000, V 1800, W 0, X `=SUM(1,2) should stay as text` (as text, not 3), Y `Start earlier`, Z Yes. **A–T unchanged.**

Result: ☐ Pass ☐ Fail

### #71: Edit wrap-up
**Do:** click **Edit wrap-up**.
**Check:**
- (a) Every field shows what you saved in #70.
- (b) Change Actual cost to `1750`, Save, the dialog lists only "Actual cost (HK$): 1800 → 1750". Click **Go back**: nothing saved.
- (c) Click **Cancel**: back on the event page, still HK$1,800.

Result: ☐ Pass ☐ Fail

### #72: Bad numbers are refused
**Do:** Edit wrap-up. In Budget type `-5`. Click **Save wrap-up**. Then try typing letters into Budget.
**Check:**
- (a) Chrome stops the save with a bubble saying the value must be 0 or more. No dialog, nothing saved.
- (b) Letters can't be typed into the number boxes.
- (c) Click **Cancel**.

Result: ☐ Pass ☐ Fail

### #73: Head count for an event without check-in
**Do:** Events → Islamic Awareness Booth → **Edit wrap-up**.
**Check:**
- (a) An **Attendance** section with **Head count** = 140. Budget 800, Actual cost 720, Income 0, Run it again? "Yes with changes".
- (b) Change Head count to `150`, save. The Booth page shows Attendance **150**, Cost per person **HK$5**.
- (c) The Overview's **Total attendance** is now **377**, and **Net cost per attendee** under Money this semester is **HK$10** ("across 377 people"). Spent stays HK$7,040.
- (d) The Booth's Money card: Net cost per person **HK$5**, Net −HK$720, "✓ HK$80 under budget".
- (e) Try Head count `12.5`: Chrome refuses it (whole numbers only).

**Undo:** Edit wrap-up → Head count back to `140`, save. Overview shows 367 and HK$11 again.

Result: ☐ Pass ☐ Fail

### #74: A paid event with no income entered
**Do:** Events → End-of-Term Family Dinner → **Edit wrap-up**. Clear the **Income** box. Save wrap-up → **Yes, save**.
**Check:**
- (a) The Money card: Income "–", Net **−HK$4,350**, and an amber note: "Income not entered yet. This is a paid event: expect about HK$2,950 (HK$50 × 59 sign-ups). Add the real figure in Wrap up."
- (b) Overview → **Money this semester**: an amber note "1 paid event has no income entered, so income looks lower than it was: End-of-Term Family Dinner", with the name as a link.
- (c) The cards: Income HK$0, Net −HK$7,040, Net cost per attendee HK$19.

**Undo:** Edit wrap-up → Income `3100` → save. The Overview shows Income HK$3,100 again and the note is gone.

Result: ☐ Pass ☐ Fail

### #75: A past event that isn't wrapped up
**Do:** Events → Islamic Awareness Booth → **Edit wrap-up**. Clear **Actual cost**. Save wrap-up → **Yes, save**.
**Check:**
- (a) The Booth's Money card: Actual cost "–", Net "–", no budget label, and "The net result appears once the actual cost is entered in Wrap up."
- (b) Overview → Money this semester: "From the wrap-ups of 4 events." and an amber note "1 past event isn't wrapped up yet, so it isn't in these totals: Islamic Awareness Booth".
- (c) The cards: Spent HK$6,320 ("102% of the HK$6,200 budget · 1 event over"), Net cost per attendee HK$14. The Booth is gone from the chart.
- (d) Your test events dated February 2027 are never in that note: they haven't happened yet.

**Undo:** Edit wrap-up → Actual cost `720` → save. The Overview is back to the Baseline money figures.

Result: ☐ Pass ☐ Fail

### #76: A surplus, and an event with no budget
**Do:**
1. Events → Sisters' Halaqa → **Edit wrap-up**. Income `500` → save.
2. Events → Brothers' Hike: Dragon's Back → **Edit wrap-up**. Clear **Budget** → save.

**Check:**
- (a) Halaqa's Money card: Net **+HK$260** with "Surplus", Net cost per person **HK$0**, still "✓ HK$60 under budget".
- (b) The Hike's Money card has **no** budget label, and Budget shows "–".
- (c) Overview → Money this semester: Income **HK$3,600**, Net **−HK$3,440**, Net cost per attendee **HK$9**.
- (d) Spent now says "101% of the **HK$6,600** budget": the Hike has no budget, so it's left out of the percentage.
- (e) In the Budget vs spent chart, the Hike's bar has no budget tick. In **Show as table**, its Budget and Over / under read "–", and Halaqa's Net reads +HK$260.

**Undo:** Halaqa → Edit wrap-up → Income `0` → save. Hike → Edit wrap-up → Budget `400` → save. The Overview is back to the Baseline money figures.

Result: ☐ Pass ☐ Fail

### #77: Long text
**Do:** Edit wrap-up on Iftar Night 2027. Paste a very long text (over 1000 characters) into **What worked**.
**Check:**
- (a) It stops at 1000 characters.
- (b) Click **Cancel**.

Result: ☐ Pass ☐ Fail

---

## K. The real surveys, end to end

Uses **Iftar Night 2027** (TEST-2027-02-IFTAR-1), which has family guests, payment note and a question switched on. Use your phone. Keep **Show test events** on.

### #78: Sign up
**Do:** on the laptop, open the Iftar event page. Scan the **Sign up** QR with your phone. Log in with ITSC and submit, saying you're bringing 1 adult guest.
**Check:**
- (a) The survey shows the event name "Iftar Night 2027", asks how many guests, and shows the payment note.
- (b) Within a minute, the Sheet's **Signups** tab has a new last row: B `TEST-2027-02-IFTAR-1`, C your ITSC username, D your name, J 1.
- (c) Dashboard → **Refresh**: Sign-ups **1**, "2 people incl. guests". The sign-up list shows you, Guests 1, Checked in **No**.
- (d) No **Data health** box on the Overview.

Result: ☐ Pass ☐ Fail

### #79: Guest sign-up
**Do:** scan the **Guest sign-up** QR. Submit as `Test Guest`.
**Check:**
- (a) No HKUST login is asked for.
- (b) The new Signups row has B = the Iftar ID, C empty, L `Yes`.
- (c) After Refresh: Sign-ups **2**. "Test Guest" has a **Guest** badge and "–" under Checked in.

Result: ☐ Pass ☐ Fail

### #80: Check in
**Do:** scan the **Check in** QR. Log in, say you have 1 guest with you, submit.
**Check:**
- (a) A new **Checkins** row: B the Iftar ID, C your username, D 1.
- (b) After Refresh: Attendance **2** (you + 1 guest), Show-up rate **100%**, First-timers 0 or 1 (1 only if you've never checked in to an MS event before).
- (c) In the sign-up list, your row's Checked in = **Yes**.
- (d) **Sign-ups vs check-ins**: Signed up and came 1, didn't come 0, without signing up 0.

Result: ☐ Pass ☐ Fail

### #81: Checking in twice counts once
**Do:** scan the Check in QR again and submit again, this time with **0** guests.
**Check:**
- (a) The Checkins tab has a second row for you.
- (b) After Refresh: the **Checked in** number is still **1** (each person counts once).

Result: ☐ Pass ☐ Fail

### #82: Feedback
**Do:** scan the **Feedback** QR. Give 5 stars, recommend 10, Keep `Test keep`, answer the event question **Yes**. Submit.
**Check:**
- (a) The survey shows the question "Was there enough food?".
- (b) A new **Feedback** row: B the Iftar ID, C 5, D 10, E `Test keep`, G the question, H Yes. No name or username anywhere in the row.
- (c) After Refresh: Average rating **5.0**, "1 response", Recommend **+100**. Star ratings: one 5★. **What people said** shows "Test keep" and the question with a Yes bar of 1.

Result: ☐ Pass ☐ Fail

### #83: Overview with a test event that has people
**Do:** go to the Overview. Turn **Show test events** on, then off.
**Check:**
- (a) On: Events run **6**, and Iftar Night 2027 appears in **Attendance per event**. The line under the greeting adds "(including test events)".
- (b) On, **Money this semester** includes the Iftar wrap-up from #70: "From the wrap-ups of 6 events.", Spent **HK$8,840** ("98% of the HK$9,000 budget · 1 event over"), Net **−HK$5,740**. Iftar Night 2027 has a green bar in Budget vs spent, "HK$200 under" in the table.
- (c) If the Iftar page's Attendance is 2 (as in #80), Net cost per attendee on the Overview is **HK$16** and the Iftar page's Net cost per person is **HK$900**.
- (d) Your other test events (Double Click, `=1+1`, Q&A) have no actual cost, so they're not in the money totals. Being dated February 2027, they're not listed as "not wrapped up" either.
- (e) Off: back to the Baseline numbers, money included.

Result: ☐ Pass ☐ Fail

---

## L. Suggestions

### #84: The inbox
**Where:** Site → **Suggestions**.
**Check:**
- (a) Description: "Anonymous suggestions from members, newest first. Mark each one In progress or Done."
- (b) A red bar: "1 urgent suggestion is still open." with **Show them**.
- (c) Tabs with counts: Open **6**, New **4**, In progress **2**, Done **3**, All **9**. **Open** is selected.
- (d) Six cards, newest first. The first is dated 14 Dec 2026 ("Loved the family dinner!…").
- (e) The exam-stress card has a red border and a red **! Urgent** badge.
- (f) At the bottom: "Suggestions are anonymous. A reply email appears only when the person chose to leave one."

Result: ☐ Pass ☐ Fail

### #85: Status tabs
**Do:** click each tab.
**Check:**
- (a) **New**: 4 cards with a blue **New** badge (halal food, clock, exam stress, family dinner).
- (b) **In progress**: 2 (Arabic reading circle, sisters' badminton), each with an "Action taken:" line.
- (c) **Done**: 3 (Friday prayer room, wudu area, earlier event notice).
- (d) **All**: 9.
- (e) In the Sheet, the New ones have an empty column G. That's expected: empty means New.

Result: ☐ Pass ☐ Fail

### #86: Topic and urgent filters
**Do:**
1. **Open** tab, Topic **Prayer room (2)**.
2. Switch to the **All** tab, keeping the topic.
3. Topic **All topics**, then click **Show them** in the red bar.
4. Keep **Urgent only** ticked and click **Done**.

**Check:**
- (a) The Topic list reads: All topics, Events (3), Prayer room (2), Welfare (2), Communication (1), Something else (1).
- (b) Step 1: 1 card (the clock). Step 2: 2 cards.
- (c) Step 3: the Open tab, **Urgent only** ticked, 1 card (exam stress).
- (d) Step 4: 1 card (wudu area, Done).

Result: ☐ Pass ☐ Fail

### #87: No matches
**Do:** **New** tab, Topic **Communication**.
**Check:**
- (a) "No suggestions match these filters." and a **Clear filters** link.
- (b) **Clear filters** goes back to Open, All topics, Urgent only off, 6 cards.

Result: ☐ Pass ☐ Fail

### #88: Reply email is hidden until asked
**Check:**
- (a) The exam-stress card says "Left an email for a reply:" and a **Show email** link, but no address.
- (b) Click **Show email**: `finals.help@example.com` appears as a link. Clicking it opens your email app with that address.
- (c) Cards without an email show nothing about email.

Result: ☐ Pass ☐ Fail

### #89: Update a status
**Do:** on the "halal food options" card (New), click **Update status**. Choose **In progress**, type `Dashboard test` in **Action taken**, click **Save**.
**Check:**
- (a) The editor showed **New** selected and an empty Action taken.
- (b) The dialog lists 2 changes: Status New → In progress, Action taken (empty) → Dashboard test.
- (c) After **Yes, save**: the card shows "Saved ✓", an **In progress** badge and "Action taken: Dashboard test".
- (d) Tabs now show New **3**, In progress **3**.
- (e) The Sheet's Suggestions **row 7**: G `In progress`, H `Dashboard test`. Columns A–F unchanged.

Result: ☐ Pass ☐ Fail

### #90: Nothing changed / Go back / Cancel
**Do:** on the same card, **Update status** → **Save** straight away. Then change the status, Save, **Go back**. Then **Cancel**.
**Check:**
- (a) First: **Nothing has changed** with a **Close** button.
- (b) After Go back and Cancel: the card is unchanged and the Sheet's G7 is still `In progress`.

Result: ☐ Pass ☐ Fail

### #91: Undo through the dashboard
**Do:** **Update status** → **New**, clear Action taken, Save, **Yes, save**.
**Check:**
- (a) The card is back to **New** with no Action taken line. Counts: New 4, In progress 2.
- (b) The Sheet's G7 = `New`, H7 empty.

Result: ☐ Pass ☐ Fail

### #92: A suggestion changed in the Sheet meanwhile
**Do:**
1. On the "clock" card (Sheet row 8), click **Update status**, choose **Done**. Don't save yet.
2. In the Sheet, add ` (edited)` to the end of **C8**.
3. Back in the dashboard, click **Save** → **Yes, save**.

**Check:**
- (a) Red text in the card: "This suggestion couldn't be found in the Sheet any more. Refresh the page and try again."
- (b) The Sheet's G8 is still empty.

**Undo:** remove ` (edited)` from C8 (Ctrl+Z). Refresh.

Result: ☐ Pass ☐ Fail

### #93: Statuses typed by hand in the Sheet
**Do:** in the Sheet, type `in progress` (lower case) in **G10**. Refresh Suggestions. Then try `done` and `Resolved`.
**Check:**
- (a) `in progress` shows as **In progress**. `done` and `Resolved` both show as **Done**.

**Undo:** clear G10. Refresh: the card is **New** again.

Result: ☐ Pass ☐ Fail

### #94: Suggestions survey end to end
**Do:** open the Suggestions survey link (Sheet → Settings **B6**) on your phone. Topic **Something else**, message `(test) dashboard check`, not urgent, no email. Submit.
**Check:**
- (a) Within a minute, a new last row in the Sheet's Suggestions tab, with no name and no username.
- (b) After Refresh: the card is first in the **Open** list with a **New** badge. Counts: Open 7, New 5, All 10.

Result: ☐ Pass ☐ Fail

---

## M. Export (as Account A)

### #95: The menu
**Where:** Overview → **Export**.
**Check:**
- (a) A menu: **Everything (Excel)** ("All tabs in one .xlsx file"), then "One tab as CSV" with Events, Sign-ups, Check-ins, Feedback, Suggestions, and the note "Includes names and dietary notes. Store the file somewhere private and delete it when done."
- (b) Clicking outside the menu closes it. So does **Esc**.
- (c) The same **Export** button is on the Events page.

Result: ☐ Pass ☐ Fail

### #96: Everything (Excel)
**Do:** Export → **Everything (Excel)**. Open the file in Excel or Google Sheets.
**Check:**
- (a) File name `ms-data-hub-<today's date>.xlsx`, for example `ms-data-hub-2026-12-17.xlsx`.
- (b) Tabs: Events, Signups, Checkins, Feedback, Suggestions, Settings, and Users (because you added Account B in #12).
- (c) Each tab's first row is bold and stays on screen when you scroll down.
- (d) Row counts (not counting the header) match the Sheet right now. With only the sample data: Events 5, Signups 182, Checkins 170, Feedback 91, Suggestions 9. Add the test events and survey rows you've made since.
- (e) Numbers are numbers (you can sum the Rating column). Text like `=SUM(1,2) should stay as text` stays text.
- (f) The Events tab includes the grey formula columns as values (Attendance, Show-up rate…).

Delete the file afterwards.

Result: ☐ Pass ☐ Fail

### #97: One tab as CSV
**Do:** Export → **Sign-ups**. Open the file in Excel.
**Check:**
- (a) File name `ms-data-hub-signups-<date>.csv`.
- (b) Opens with the right columns (SubmittedAt … DietaryNotes). Names with accents or Chinese characters show properly, not as garbled symbols.
- (c) Same number of rows as the Signups tab.

Delete the file afterwards.

Result: ☐ Pass ☐ Fail

### #98: Bad export links
**Do:** type each after the Site address:
1. `/export?format=csv`
2. `/export?format=csv&tab=Nope`
3. `/export?format=csv&tab=Users`

**Check:**
- (a) 1 and 2 show a plain page: "Choose which tab to export as CSV."
- (b) 3 downloads the Users tab as CSV (it exists since #12).

Result: ☐ Pass ☐ Fail

---

## N. The Editor role (Account B)

Account B was made an Editor in #12. Use a **private window** for Account B and your normal window for Account A.

### #99: Editor signs in
**Do:** private window → Site → **Continue with Google** → Account B.
**Check:**
- (a) Account B reaches the Overview.
- (b) The sidebar shows **Overview, Events, Suggestions** only. No **Access**.
- (c) Under Account B's name: **Editor**.
- (d) No **Export** button on the Overview or Events page.
- (e) Account B does see **Money this semester** on the Overview and the **Money** card on event pages, with the same figures Account A sees.

Result: ☐ Pass ☐ Fail

### #100: Editor can't open admin pages
**Do:** as Account B, type `/users` after the Site address. Then `/export`. Then `/export?format=csv&tab=Signups`.
**Check:**
- (a) `/users` sends you to the Overview.
- (b) Both export links show a plain page: "Only admins can export data." Nothing downloads.

Result: ☐ Pass ☐ Fail

### #101: Editor can work on events and suggestions
**Do:** as Account B:
1. Events → **+ New event**: name `Editor Test`, date 24 Feb 2027, test ticked, Save.
2. On it, **Edit details**: Venue `Room 1`, save.
3. **Wrap up event**: Budget `10`, save.
4. Suggestions → any New card → **Update status** → In progress → save. Then set it back to New.

**Check:**
- (a) All four save, with the same green messages as for Account A.
- (b) The Sheet shows the new event `TEST-2027-02-EDITOR-1` and its changes.
- (c) The suggestion's Sheet row ends as G `New`, H empty.
- (d) Editor Test's Money card: Budget HK$10, Net "–", and "The net result appears once the actual cost is entered in Wrap up." With **Show test events** on, the Overview's money totals don't change, because there's no actual cost yet.

Result: ☐ Pass ☐ Fail

### #102: Promote and demote
**Do:**
1. Account A → Access → Account B's dropdown → **Admin**.
2. Account B: wait about a minute, then reload.
3. Account A: set Account B back to **Editor**. Account B: wait a minute, reload.

**Check:**
- (a) After step 1, the Sheet's Users tab shows `admin` for Account B.
- (b) After step 2, Account B sees **Access** and **Export**, and "Admin" under the name.
- (c) On Account B's Access page, Account B's own row shows "(you)" and a plain **Admin** badge: no dropdown and no Remove, so an admin can't demote or remove themselves.
- (d) Account B also can't change or remove the **Owner** row.
- (e) After step 3, Account B is an Editor again (no Access, no Export).

Result: ☐ Pass ☐ Fail

### #103: Removing access takes effect
**Do:**
1. Account A → Access → **Remove** next to Account B → **OK**.
2. Account B: wait about a minute, then click any page.

**Check:**
- (a) Account B disappears from the list, the count drops by one, and its row is gone from the Users tab.
- (b) Account B lands on the sign-in page with **You don't have access yet** and its email. No data is visible.

Result: ☐ Pass ☐ Fail

### #104: Nobody can remove the owner
**Check, from everything above:**
- (a) The Owner row never had a Remove button or a role dropdown, for any admin.
- (b) Adding the owner email was refused (#11).
- (c) Deleting the Users tab entirely (don't do it, just know): the owner still gets in, because the owner is set in Vercel, not in the Sheet.

Result: ☐ Pass ☐ Fail

---

## O. Data health banner

Each test breaks one thing in the Sheet on purpose, checks the banner on the **Overview** after **Refresh**, then puts it back. After every **Undo**, Refresh and check the banner is gone, before starting the next test.

"The next empty row" means the first empty row at the bottom of that tab. On the **Events** tab, use any row between 2 and 61 whose column A is empty, and never delete it: only clear what you typed.

Type times with an apostrophe in front, for example `'2026-12-17 12:00`. The apostrophe keeps the time exactly as typed, so Sheets doesn't reformat it.

### #105: Healthy data shows nothing
**Check:**
- (a) With the Sheet as it is now, the Overview has no **Data health** box (your test events don't cause any).
- (b) If it does show something, read it before going on. It may be a real mismatch between the live surveys and the Sheet (for example the "Sisiter" spelling). Report it with this test number.

Result: ☐ Pass ☐ Fail

### #106: A misspelled Event ID
**Do:** Sheet → **Signups**, next empty row: A `'2026-12-17 12:00`, B `2026-12-DINNR-1`, C `zztest`. Refresh the Overview.
**Check:**
- (a) A red box: **Data health: 1 problem**, with "Some survey data isn't being counted, or is counted wrong. The numbers below may be off until it's fixed."
- (b) One item with a red **Problem** label: "1 response for an event that isn't on the Events tab: 2026-12-DINNR-1".
- (c) Under it: "1 in Signups. It isn't counted anywhere." and a **Fix:** line.

**Undo:** delete that whole row (right-click the row number → **Delete row**).

Result: ☐ Pass ☐ Fail

### #107: A response with no Event ID
**Do:** Signups, next empty row: A `'2026-12-17 12:00`, C `zztest` (leave B empty). Refresh.
**Check:**
- (a) Problem: "Signups: 1 response with no Event ID", with the row number, and a Fix about links without `?event=…`.

**Undo:** delete the row.

Result: ☐ Pass ☐ Fail

### #108: A rating out of range
**Do:** Sheet → **Feedback**, next empty row: A `'2026-12-17 12:00`, B `2026-12-DINNER-1`, C `7`, D `9`. Refresh.
**Check:**
- (a) Problem: "Feedback: 1 value in "Rating" is out of range", with "Should be a whole number from 1 to 5. These skew the averages and totals."
- (b) The Overview's Average rating has moved (the bad value is being counted). That's what the warning is about.

**Undo:** delete the row. Average rating is back to 4.3 with 91 responses.

Result: ☐ Pass ☐ Fail

### #109: An answer that isn't on the list
**Do:** Signups, next empty row: A `'2026-12-17 12:00`, B `2026-12-DINNER-1`, C `zztest`, G `Sisiter`, H `TikTok`. Refresh.
**Check:**
- (a) An amber-labelled **Check**: "Signups: "Gender" has "Sisiter", which isn't an expected answer", with "Expected: Brother, Sister."
- (b) Another Check for "Channel" has "TikTok", listing the channels from Settings.
- (c) The box header counts both, for example "Data health: 2 things to check". The box is amber if there are no red problems.

**Undo:** delete the row.

Result: ☐ Pass ☐ Fail

### #110: A renamed column
**Do:** Sheet → **Feedback**, cell **C1**: change `Rating` to `Ratings`. Refresh.
**Check:**
- (a) Problem: "Feedback: a column is missing", with "Not found in row 1: "Rating". Those values read as blank."
- (b) Average rating on the Overview shows "–".

**Undo:** change C1 back to `Rating` exactly. Refresh: 4.3 again.

Result: ☐ Pass ☐ Fail

### #111: The same Event ID twice
**Do:** Sheet → **Events**, an empty row's column A: type `2026-09-WELCOME-1`. Refresh.
**Check:**
- (a) Problem: "Event ID 2026-09-WELCOME-1 is on the Events tab twice", with both row numbers.

**Undo:** clear that **A** cell only (don't delete the row).

Result: ☐ Pass ☐ Fail

### #112: Event details without an ID
**Do:** Events, an empty row's column **B**: type `Orphan`. Refresh.
**Check:**
- (a) Check: "Event details without an Event ID", with the row number.

**Undo:** clear that B cell.

Result: ☐ Pass ☐ Fail

### #113: An event type that isn't on the list
**Do:** Events **F3** (Halaqa's Type): change `Religious & learning` to `Religious`. Refresh.
**Check:**
- (a) Check: "Events: "Type" has "Religious", which isn't in the list", with "Pick one of: Big gathering, Community, Religious & learning, Outreach."

**Undo:** Ctrl+Z, or retype `Religious & learning` exactly.

Result: ☐ Pass ☐ Fail

### #114: Times that can't be read, or are in the future
**Do:** Signups, two new rows:
- Row 1: A `yesterday`, B `2026-12-DINNER-1`, C `zztest1`
- Row 2: A `'2027-06-01 10:00`, B `2026-12-DINNER-1`, C `zztest2`

Refresh.
**Check:**
- (a) Check: "Signups: 1 timestamp can't be read".
- (b) Check: "Signups: 1 timestamp in the future".

**Undo:** delete both rows.

Result: ☐ Pass ☐ Fail

### #115: Qualtrics test runs are ignored
**Do:** Feedback, next empty row: A `'2026-12-17 12:00`, B `${e://Field/event}`, C `99`. Refresh.
**Check:**
- (a) **No** Data health box, and the Overview's numbers don't change. (Qualtrics' "Run immediately" test writes rows like this, so they're skipped on purpose.)

**Undo:** delete the row.

Result: ☐ Pass ☐ Fail

### #116: No check-ins during an event
**Do:**
1. Note the time now. Events → **+ New event**: name `Health Check`, date **today**, start time **30 minutes ago**, duration 2. **Untick** "This is a test event" (test events are skipped by this check). Save.
2. Refresh the Overview.

**Check:**
- (a) Problem: "No check-ins have arrived for Health Check", "It started at <time> today." and a Fix telling you to scan the check-in QR yourself.
- (b) Scan the event's **Check in** QR with your phone and submit. Refresh: the problem is gone.

Don't clean up yet: #117 uses this event.

Result: ☐ Pass ☐ Fail

### #117: No sign-ups during promotion
**Do:** Health Check → **Edit details**: date **7 days from today**, Promotion start **4 days ago**. Save. Refresh the Overview.
**Check:**
- (a) Check: "No sign-ups yet for Health Check", with "Promoted since <date>."

**Undo:**
1. In the Sheet → Events, find Health Check's row. Select **A to Z** of that row, press **Delete**.
2. In **Checkins**, delete the row your scan created in #116 (its B column is Health Check's ID).
3. Refresh: no Data health box. The Overview matches the Baseline.

Result: ☐ Pass ☐ Fail

### #118: Many problems at once
**Do:** repeat #106, #108 and #109 together (three new rows). Refresh.
**Check:**
- (a) The header counts them, for example "Data health: 2 problems, 2 things to check".
- (b) Red **Problem** items come before amber **Check** items.
- (c) Only 3 items show. A **Show 1 more** link opens the rest and turns into **Show fewer**.
- (d) On your phone, the box fits the screen with no sideways scrolling.
- (e) Account B (if you've re-added it as Editor) sees the same box.

**Undo:** delete the three rows. Refresh: the box is gone.

Result: ☐ Pass ☐ Fail

Not covered here, because they're impractical by hand: "no feedback a day after an event" (needs 10+ check-ins) and "the Events tab is almost full" (needs 55 events). I tested both with made-up data.

---

## P. Edge cases

### #119: Unknown pages
**Do:** go to `<Site>/nothing-here`, `<Site>/events/NOPE-1/edit` and `<Site>/events/NOPE-1/wrap-up`.
**Check:**
- (a) The first shows a "404 This page could not be found." page.
- (b) The other two show **Event not found** with a working **Back to all events** link.

Result: ☐ Pass ☐ Fail

### #120: Signed out in the middle of a form
**Do:**
1. Open Iftar Night 2027 → **Edit details**. Change Venue to `Signed out test`.
2. In a second tab, open the Site and click **Sign out**.
3. Back in the first tab, Save changes → **Yes, save**.

**Check:**
- (a) You end on the sign-in page. Nothing was saved: the Sheet's H7 hasn't changed.
- (b) The sign-in page may say **You don't have access yet**, which is the wrong message for someone who simply signed out. Mark **Fail** if you want me to change it to "You were signed out".

Sign back in.

Result: ☐ Pass ☐ Fail

### #121: The browser's Back button after saving
**Do:** make any small change in Edit details on Iftar Night 2027 and save. Then press the browser's **Back** button twice.
**Check:**
- (a) Going back shows the form or the event page. It never saves a second time, and no "Resubmit form?" message appears.

Result: ☐ Pass ☐ Fail

### #122: Long names don't break the layout
**Do:** Edit Iftar Night 2027's name to a 120-character name (type or paste until it stops). Save. Look at the event page, the Events list, and the Overview (switch test events on) on laptop and phone.
**Check:**
- (a) The long name wraps onto several lines. Nothing overlaps and nothing makes the page scroll sideways.

**Undo:** set the name back to `Iftar Night 2027`.

Result: ☐ Pass ☐ Fail

### #123: The Sheet can't be reached (optional)
Only do this if you're comfortable changing sharing settings. It takes 2 minutes and is fully reversible.
**Do:**
1. Sheet → **Share**. Find the dashboard's service account (an address ending in `.iam.gserviceaccount.com`). Note its exact role (**Editor**), then change it to **Remove access**. Save.
2. Wait 1 minute. On the Overview, click Refresh.

**Check:**
- (a) A red **Couldn't reach the Google Sheet** box with "Google didn't answer just now. Wait a minute and press Refresh. If it keeps happening, check that the Sheet is still shared with the dashboard's service account."
- (b) The owner (you) can still sign in. Other admins and editors can't while it's broken.

**Undo:** Share the Sheet with the service account again as **Editor** (untick "Notify people"). Wait a minute, Refresh: everything is back.

Result: ☐ Pass ☐ Fail

### #124: Slow phone connection
**Where:** your phone, on mobile data in a weak signal spot (or Chrome's DevTools "Slow 4G" on the laptop, if you know how).
**Do:** open Overview, Events and an event page. Click Refresh.
**Check:**
- (a) Pages load, perhaps slowly, without errors.
- (b) **Refresh** shows **Refreshing…** while it works, and buttons can't be pressed twice.

Result: ☐ Pass ☐ Fail

---

## Q. Cleanup

### #125: Put the Sheet back to the sample data
Your tests left test events, survey rows and maybe a suggestion. Choose one:

**Option 1, one command (recommended).** On the laptop, in a terminal in the `ms-dashboard` folder:

```
npm run sheet:reset -- --yes
npm run sheet:demo -- --yes
```

This empties the data tabs and refills the exact sample data. It doesn't touch the Users tab or the Settings links.

**Option 2, by hand in the Sheet:**
1. **Events:** for each row whose ID starts with `TEST-`, select **A to Z** and press **Delete**.
2. **Signups, Checkins, Feedback:** delete every row whose EventID (column B) starts with `TEST-`.
3. **Suggestions:** delete the `(test) dashboard check` row.
4. **Settings B2** must be `2026-09-01`.

**Then check:**
- (a) Overview (test switch off and on): the Baseline numbers, including Money this semester (Spent HK$7,040, Net −HK$3,940), and no Data health box.
- (b) Events with **Show test events** on: only the 5 sample events.
- (c) Suggestions: Open 6, New 4, In progress 2, Done 3, All 9.
- (d) Access: if you want Account B removed, remove it.
- (e) Downloaded QR images and export files are deleted from your laptop's Downloads folder.

Result: ☐ Pass ☐ Fail

---

## Report

Copy this section, fill it in, and send it to me. One line per failed check.

```
Date tested:
Laptop browser:
Phone:

Failed:
#__ (_): what I saw:
#__ (_): what I saw:

Skipped (and why):
#__:

Anything else that felt wrong or confusing, even if no test covers it:
```
