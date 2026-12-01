# WildWatch

A GPS field activity app for animal science teaching — students walk a mapped
site, get prompted when they're near a station, and log observations or
respond to wildlife-rescue scenarios. Lecturers manage everything (stations,
quizzes, join codes) through an in-app admin panel, with no code changes
required.

Originally built for UniSQ Animal Science at Ju Raku En Japanese Garden and
the Toowoomba campus; that content ships as the bundled demo activity, but
the app itself is a general-purpose framework — any lecturer can stand up a
brand new activity set for a different site.

## Quickstart (demo mode, zero setup)

```
npm install
npm run dev
```

Open the app and join with code **WILD26** — this runs entirely against the
bundled demo content with progress saved to your device only (no backend
required). This is also what a fresh deployment runs on before you connect
Supabase.

## Connecting a real backend (Supabase)

Demo mode is great for trying the app, but a real deployment needs:
multiple independent activity sets, lecturer accounts, shared join codes,
and a dashboard that shows actual student submissions. For that, connect
Supabase.

1. Create a Supabase project (or use the one provisioned through Vercel's
   Supabase integration).
2. Open **SQL Editor** in the Supabase dashboard, paste the contents of
   `supabase/migrations/0001_schema.sql`, and run it. This creates every
   table, policy, and function the app needs.
3. Open **Authentication → Providers** and make sure **Anonymous sign-ins**
   are enabled — students join without creating an account, so the app
   signs them in anonymously under the hood.
4. Set two environment variables (locally in `.env.local`, or in your
   hosting provider's dashboard):

   ```
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your publishable key>
   ```

   **Important — use the *publishable* key, not the legacy "anon" key.**
   Supabase is retiring the legacy anon/service_role/JWT-secret key format;
   new projects may not have working legacy keys at all. The publishable
   key is the safe, client-exposable replacement and works as a drop-in
   value for `VITE_SUPABASE_ANON_KEY`.

   **Never** put the secret key, service_role key, or JWT secret in a
   client-exposed variable (anything prefixed `VITE_` or `NEXT_PUBLIC_`).
   Those values grant full database access and must stay server-side only
   — this app is a pure client-side SPA with no server component, and row
   level security (RLS) does all the real data protection, so it never
   needs them.

   If you're deploying on Vercel via its Supabase marketplace integration,
   it adds variables with a `NEXT_PUBLIC_` prefix by default — rename (or
   duplicate) the URL and publishable-key values to `VITE_SUPABASE_URL`
   and `VITE_SUPABASE_ANON_KEY`, since Vite only reads the `VITE_` prefix.

5. Redeploy. The demo-mode notice on the join screen should disappear.

### Creating your first real activity

With a backend connected:

1. Open the drawer (☰) → **Lecturer Admin** → sign up for a lecturer
   account.
2. On the **Overview** tab, tap **Import demo content into a new activity
   set**. This clones the bundled WildWatch stations into a brand new
   activity set you own, with a fresh random join code.
3. Still on Overview, use **Activity settings** to rename it and set
   whatever join code you want students to use.
4. Use the **Edit**, **Add**, **Drag**, and **Bounds** tabs to customise
   stations, add new ones, reposition pins, and redraw site boundaries for
   your own location.
5. Give students the join code shown on Overview.

## Installing as a PWA

WildWatch is an installable Progressive Web App: on a phone, open the
deployed URL in the browser and use "Add to Home Screen" (iOS Safari) or
the install prompt (Android Chrome). It then launches full-screen like a
native app, works offline for content already visited, and queues any
submissions made without signal until the connection comes back.

## Going native later

The app is deliberately plain Vite + React — no PWA-incompatible APIs —
so it can be wrapped with [Capacitor](https://capacitorjs.com/) later to
ship to the App Store / Play Store without a rewrite:

```
npm install @capacitor/core @capacitor/cli
npx cap init
npx cap add ios
npx cap add android
```

This hasn't been set up yet; it's a deliberate "PWA first" sequencing
decision, not a limitation of the architecture.

## Content model

- **Activity set** — one deployable activity (name, join code, map centre,
  proximity trigger distance).
- **Site** — a mapped rectangular boundary shown on the map (e.g. "Ju Raku
  En Japanese Garden").
- **Station** — a single GPS point, either:
  - **Observation** — a behavioural-ecology prompt with custom fields
    (text/select/textarea) a student fills in.
  - **Rescue** — a wildlife first-response scenario with a multi-choice
    quiz and a treatment checklist.

All content-specific fields (quiz questions, treatment options, custom
observation fields) live in a single `jsonb` column per station, which is
what lets a lecturer create an entirely different kind of activity without
any schema or code changes.

## Offline behaviour

- Activity content (stations, sites) is cached to IndexedDB on first load.
- Student progress and submissions are written locally immediately, then
  synced to Supabase. If the device is offline, submissions queue in an
  outbox and flush automatically the moment `navigator.onLine` fires.
- If Supabase is unreachable at load time, the app falls back to the last
  cached copy of the activity rather than failing outright.

## Known limitations

- Lecturer sign-up is self-service (anyone with the sign-up form can
  create a lecturer account) — there's no invite-only gate. Consider this
  before giving out the production URL to students, since the admin login
  screen is just one tap away from the join screen.
- The admin panel's JSON editors (for quiz questions, treatments, and
  custom fields) are plain text — invalid JSON is caught before saving,
  but there's no visual form builder for these yet.
- `fetchActivityOverview` leaderboard caps at 20 participants.
