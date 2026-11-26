# WildWatch

WildWatch is a GPS field activity app: students walk a real site, get proximity-triggered stops at observation stations and wildlife rescue scenarios, fill in worksheet data, take quizzes, and build a treatment plan — all against a live map. This is a rebuild of the original single-file WildWatch prototype (the UniSQ Animal Science / Ju Raku En Garden field trip), restructured to be a maintainable, installable, offline-tolerant app with a real backend instead of a 2,100-line HTML file backed by nothing but one browser's `localStorage`.

## What changed from the original prototype

The original was a solid design — the rebuild keeps its content, scoring, and visual language, but replaces the mechanics underneath it:

- **Real backend, not just `localStorage`.** Content (stations, sites, quizzes) and student progress now live in Postgres (Supabase). A lecturer's edits are visible to every student on next load; a student's submissions survive a cleared browser or a dead phone, because they're recorded server-side, not only in that one device's storage.
- **Installable PWA.** A manifest and service worker mean "Add to Home Screen" gives a real full-screen app icon, and the app keeps working (map tiles included) after a spotty-signal dead zone — the original had no offline story at all.
- **Offline-safe submissions.** If a student submits an observation or completes a rescue with no signal, it's queued in IndexedDB and flushed automatically the moment connectivity returns. Nothing is lost to a bad connection in the garden.
- **Data-driven content, not hard-coded arrays.** A lecturer can create a brand new activity (different site, different stations, different rescue scenarios) from the admin panel without touching code. The original WildWatch content ships as the bundled demo/seed dataset, not as the only possible content.
- **Real lecturer authentication.** The original gated the admin panel with a hardcoded client-side PIN (`1234`, visible in page source, unrelated to any real account). Lecturer access now requires a real Supabase account tied to a `lecturer` role, checked server-side by row-level security — not bulletproof against a determined attacker (see Limitations), but a genuine improvement over a PIN anyone could read in the browser's dev tools.
- **Fixed the shipped bugs.** The original admin tab bar rendered duplicate `at-edit`/`at-add` buttons with clashing DOM ids; the drawer's filter toggle ran the same "which button is active" logic twice. Both are gone in the rewrite.
- **Works with zero setup.** With no Supabase project connected, the app runs entirely in **demo mode**: the bundled WildWatch content, on-device-only progress, full map/observation/rescue/quiz flow, join code `WILD26`. This is what lets you `npm run dev` and try the whole thing before deciding whether to stand up a backend at all.

## Quickstart (demo mode, no setup)

```bash
npm install
npm run dev
```

Open the printed local URL on your phone (same Wi-Fi network) or in a desktop browser sized to a phone viewport, and join with code **WILD26**. Progress is saved to that browser's IndexedDB only — this is the same trust model as the original app, just without the bugs.

## Connecting a real backend (Supabase)

This is what unlocks live lecturer↔student sync, central submission records, and lecturer accounts.

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase dashboard, open **SQL Editor**, paste the contents of `supabase/migrations/0001_schema.sql`, and run it. This creates every table, row-level-security policy, and the two helper functions the app calls (`get_activity_set_by_join_code`, `become_lecturer`).
3. In **Project Settings → API**, copy the **Project URL** and the **anon public key**.
4. Copy `.env.example` to `.env.local` and fill in both values:
   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
5. In **Authentication → Providers**, make sure **Anonymous sign-ins** is enabled — that's how students join without needing a password.
6. Restart `npm run dev`. The app now talks to your Supabase project instead of the bundled demo data.
7. To get the original WildWatch content into your new backend: sign up as a lecturer from the app's admin login (**☰ menu → Lecturer Admin → sign up**), then use **Admin → Overview → "Import demo content into a new activity set"**. That clones the garden/campus content into a brand-new activity set you own, with its own join code you can hand to students.
8. To build a *different* activity from scratch instead: sign up as a lecturer, then use **Admin → Add** to create stations one at a time, or insert rows into `activity_sets` / `sites` / `stations` directly via SQL if you're loading a large existing dataset.

## Deploying

The app is a static build (`npm run build` → `dist/`) plus your Supabase project — any static host works.

**Vercel** (recommended, zero-config):
```bash
npm i -g vercel
vercel
```
Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as project environment variables in the Vercel dashboard (Settings → Environment Variables), then redeploy.

**Netlify**, **Cloudflare Pages**, or **GitHub Pages** work the same way: build command `npm run build`, publish directory `dist`, same two environment variables.

### Testing the installed-app experience

Once deployed to a real HTTPS URL (PWAs require HTTPS — `localhost` is exempt for local testing):
- **Android/Chrome**: visit the site, tap the browser menu → "Add to Home Screen" (or wait for the automatic install prompt).
- **iOS/Safari**: visit the site, tap Share → "Add to Home Screen".
- Either way you get a real home-screen icon and a full-screen launch with no browser chrome — and the app keeps working (map tiles cached) if you lose signal after the first load.

## Going native later

Because this is a standard installable PWA, wrapping it for the App Store / Play Store later is additive, not a rewrite:

1. `npm install -D @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android`
2. `npx cap init` (point it at your built `dist/` output)
3. `npx cap add ios` / `npx cap add android`
4. `npx cap sync` after every `npm run build`

Capacitor wraps the same web app in a native shell, so none of the work here — the map, offline queue, admin panel, Supabase integration — needs to change. The main native-only additions worth doing at that point are push notifications (e.g. "you're near a rescue site") and tighter GPS/background-location permissions than a browser can request.

## Content model

Everything content-wise is data-driven, in three tables:

- **`activity_sets`** — one deployable field activity (name, join code, map centre, proximity trigger distance). A lecturer can own several — different units, different terms.
- **`sites`** — mapped boundary polygons within an activity set (e.g. "Ju Raku En Garden", "Campus").
- **`stations`** — either `type: 'observation'` (worksheet fields, behaviour tags, a video) or `type: 'rescue'` (quiz + treatment-plan minigame). Type-specific fields live in a `data` JSON column so the schema doesn't need to change as content evolves.

The admin panel (**☰ → Lecturer Admin**) covers day-to-day editing: repositioning stations by drag, editing text/video/quiz/treatment content, adding new observation stations, and adjusting site boundaries. For bulk content loads (a whole new field trip's worth of stations), writing directly to the `stations` table via SQL or the Supabase table editor is faster than the one-at-a-time admin form.

## Known limitations — read before relying on this for graded assessment

- **Lecturer signup is self-service.** Any authenticated user can call `become_lecturer()` once and gain lecturer rights. Fine for a single-course deployment where you trust everyone with the URL; for anything wider, add an email-domain check or an invite code to that function before relying on it.
- **Sync is poll-on-load, not real-time.** A lecturer's edit reaches students the next time their app loads or refreshes data — there's no push/websocket layer. This was a deliberate tradeoff: a field trip with patchy mobile coverage is a bad environment for a live-socket dependency, and "changes apply next load" is both simpler and more robust than "changes should apply instantly but might silently fail to."
- **Anonymous auth means device-bound identity, not verified identity.** A student's submissions are tied to a random anonymous Supabase user created on first join, matched to a typed display name / student ID. Nothing cryptographically ties that identity to the real person — someone could join once, do the activity, then join again claiming to be someone else. Fine for a formative field activity; not sufficient on its own if this feeds into a mark without some other verification step (e.g. checking the leaderboard against a roll call).
- **The demo dataset's coordinates are the original real-world site** (Ju Raku En Garden and UniSQ Toowoomba campus). If you're not running the activity at that specific location, don't just change the join code — create a proper new `activity_set` with your own site's boundaries and station coordinates.

## Project structure

```
src/
  lib/          data layer, Supabase client, demo dataset, scoring rules, geo helpers
  stores/       zustand state (session, activity progress, UI/navigation)
  hooks/        geolocation, online-status + outbox flush, proximity detection
  components/   map, top bar, drawer, join screen, observation/rescue flows, admin panel
supabase/
  migrations/   schema.sql — run this once against a fresh Supabase project
```
