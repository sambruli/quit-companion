# Respiro — personal quit-smoking companion

Private, offline PWA built from `SPEC.md`. Italian (default) + English. No backend, no accounts, no trackers; all data in IndexedDB on the phone.

## Run
    npm install
    npm run dev          # development
    npm test             # unit tests (Vitest)
    npm run test:e2e     # Playwright: onboarding, SOS, slip, language, export/wipe, offline
    node scripts/icons.mjs   # re-render PNG icons from public/icon.svg

## Deploy
Push to `main` on GitHub, then Settings → Pages → Source: GitHub Actions. The build uses a relative base, so it works at `https://<user>.github.io/<repo>/`.

## Adding a language
Copy `src/i18n/en.ts` to e.g. `fr.ts`, translate (UI strings and the 60 nudges are in the same file), add it to `LOCALES` in `src/i18n/index.ts` and to `Lang` in `src/lib/types.ts`. Tests fail if a key or placeholder is missing.

## Notifications: what's realistic without a server
- The nudge schedule (spec 4.6) runs in the page whenever the app is open or brought to the foreground, and in the service worker via Periodic Background Sync (Chrome on Android, installed app; the browser decides how often, roughly hourly at best).
- iPhone has no background wake-up for web apps without a push server, so there nudges mostly arrive when she opens the app. The "Message of the day" card on the Today screen always shows the latest one.
- True SMS-like reliability needs Web Push from a server, which the spec rules out.

## Notes / deviations from the spec
- Italian copy addresses her in the feminine ("Benvenuta").
- E-cigarette toggle left out (as decided).
- Nudges live in the locale files (one file per language) instead of a separate JSON, so a new language is one file.
- Health milestones count from quit day, not from the last slip (no reset shaming).
- SOS works even before onboarding.
