# Build spec: personal quit-smoking companion (for Claude Code)

Paste this whole file into Claude Code as the brief, or save it as `SPEC.md` in an empty folder and tell Claude Code: "Read SPEC.md and build it. Ask me the open questions in section 9 first."

---

## 1. What this is, and the premise it rests on

A small, private Progressive Web App (installable on her phone from the browser) that helps **one person** quit smoking. She is the only user and the owner of all data.

The app is not the treatment. The research is clear that apps on their own show no reliable effect on quit rates, while medication (varenicline, cytisine, or combination nicotine replacement) plus behavioural counselling roughly doubles to triples success. So the app's job is to:

1. Get her onto the things that actually work (medication via GP or pharmacist, and repeated counselling sessions).
2. Get her through the first 4 to 12 weeks: cravings, slips, motivation dips.
3. Stay out of her way otherwise.

Design rule for every feature: if it does not push toward (1) or help with (2), cut it.

## 2. Hard constraints

- **No partner monitoring.** No feature reports her smoking, slips, logs or location to anyone else. The partner never gets a dashboard. The only sharing is the optional "support person" feature in section 4.7, which she triggers manually, every time.
- **Local-first, no backend.** All data in IndexedDB on her device. No accounts, no analytics, no third-party trackers, no external fonts or CDNs at runtime.
- **Export and delete.** One button exports all data as JSON; one button wipes everything (with confirmation).
- **No medical dosing advice.** The app never recommends drugs, doses or schedules. It can remind her of a schedule *she enters* after talking to a GP or pharmacist.
- **Tone:** warm, adult, never shaming. No graphic health-scare imagery. A slip is data, not failure.
- **Languages:** UI strings in a single i18n file. Ship German and English; structure so French and Italian can be added by editing one file.
- **Offline:** everything works offline after first load (service worker).

## 3. Tech stack

- Vite + TypeScript + React (or Svelte; pick one and stay consistent).
- IndexedDB via `idb` or Dexie.
- Service worker for offline and local notifications (Notifications API; on iOS this requires the PWA to be installed to the home screen, so show a one-time install hint).
- No backend. Deployable as static files (e.g. GitHub Pages, Netlify, or simply served locally).
- Tests: Vitest for logic, Playwright for the 3 critical flows (onboarding, craving SOS, logging a slip).

## 4. Features, in priority order

### 4.1 Onboarding (max 2 minutes)
Ask, all optional except the quit date:
- Cigarettes per day, price per pack, cigarettes per pack (for money saved).
- How soon after waking she smokes (a simple dependence indicator; under 30 minutes means higher dependence, which strengthens the medication nudge in 4.2).
- Her own reasons for quitting, in her words (free text, up to 3). These are shown back to her during cravings. Do not pre-fill reasons.
- Quit date (default: suggest a date 1 to 2 weeks out, to allow preparation).
- Language.

### 4.2 "What actually works" checklist (the most important screen)
A short, plain checklist shown on the home screen until done:
- [ ] Talk to GP or pharmacist about stop-smoking medication. Short neutral text: varenicline, cytisine and combined nicotine replacement (patch plus gum or lozenge) are the most effective aids; a professional decides which fits. In Switzerland, some are reimbursed by basic insurance when prescribed.
- [ ] Book counselling with the Swiss stop-smoking line: **0848 000 181** (DE/FR/IT, English on request; Mon to Fri 11:00 to 19:00). One-tap `tel:` link. Note that several sessions work better than one, so the item becomes "Session 1 / 2 / 3 / 4 / 5" with optional date fields.
- [ ] Tell one person she trusts (optional, she decides who).
- [ ] Remove cigarettes, lighters and ashtrays before quit day.

Each item can be ticked or dismissed ("not for me"). Dismissed items never nag again.

### 4.3 Craving SOS (one big button on the home screen)
Cravings usually peak and fade within a few minutes. Flow:
1. Tap SOS. A 5-minute countdown starts with a slow breathing guide (4 s in, 6 s out, animated circle).
2. Below the timer: one of her own reasons (rotating), and one distraction suggestion from her own list (editable; seed with neutral options like "drink a glass of water", "walk around the block", "text someone").
3. At the end: "Did it pass?" Yes / Still strong (offers another round or the support-person button) / I smoked (goes to 4.5, no judgement).
4. Logs time, optional trigger tag (stress, coffee, alcohol, after meal, boredom, social, other) and intensity 1 to 5. Logging must be skippable.

Must open and start the timer in under 2 taps from the installed app icon.

### 4.4 Progress
- Smoke-free time since quit date (days, hours).
- Cigarettes not smoked, money saved (CHF by default, configurable).
- A "savings jar" goal she sets herself (e.g. a trip, a concert). Progress bar toward it. Rewarding abstinence has evidence behind it; letting her pick the reward matters.
- Health milestones timeline with neutral, sourced, non-dramatic wording (e.g. 20 min, 12 h, 2 weeks to 3 months, 1 year). Keep copy short; put sources in an info screen.
- No streak-reset shaming: a slip does not zero the counter. Show "smoke-free days" (count) alongside "current run".

### 4.5 Slip handling
- Logging a slip asks only: when, how many, what was going on (trigger tags), and one optional line "what could help next time".
- Response copy: most people who quit successfully had slips along the way; one cigarette is not a relapse; continue with the plan.
- If 3+ slips in 7 days: gently suggest calling the counselling line or revisiting medication. Once, not repeatedly.

### 4.6 Daily nudges (text-message style)
Text-message support has the strongest evidence of any phone-based approach, so emulate that pattern with local notifications:
- Before quit day: 1 per day, preparation tips.
- Quit day to week 4: 2 per day (morning and a user-set "hard time", e.g. after dinner).
- Week 5 to 12: 1 every 2 to 3 days.
- After 12 weeks: off unless she turns them on.
- Content: short (under 160 characters), varied, practical, sometimes using her own reasons. Write ~60 messages per language in a JSON file. No guilt, no scare tactics.
- Quiet hours and a one-tap "pause for a week".

### 4.7 Support person (optional, entirely under her control)
- She can save one contact (name and phone number).
- A button "I'm having a hard moment" opens her messaging app with a pre-written text she can edit ("Hey, craving hit hard, could you call me for 5 min?"). Use `sms:` link; nothing is sent automatically.
- Nothing else is ever shared.

### 4.8 Patterns (light)
After 2 weeks of logs, one simple screen: cravings by time of day and by trigger tag. One sentence of plain-language insight ("Most cravings were after coffee in the morning"). No charts beyond a simple bar chart.

## 5. Explicitly out of scope
- Social feeds, leaderboards, badges for everything.
- AI chatbot.
- Any partner or "accountability" dashboard.
- Cloud sync (can be considered later only if she asks for it).
- Vaping-specific tracking (if she uses e-cigarettes to quit, allow a simple toggle so they are not logged as slips).

## 6. Data model (IndexedDB)
- `profile`: language, cigsPerDay, packPrice, cigsPerPack, timeToFirstCig, reasons[], quitDate, currency, quietHours, hardTime, supportContact?
- `checklist`: id, status (open, done, dismissed), dates (for counselling sessions)
- `events`: id, type (craving, slip), timestamp, intensity?, triggers[], outcome?, note?
- `settings`: notificationsEnabled, nudgePausedUntil, savingsGoal {label, amount}

## 7. UX
- Mobile-first, one-hand use, large touch targets.
- Home screen order: SOS button (top, large), checklist (until done), progress, then the rest.
- Calm palette, good contrast, supports dark mode and system font size.
- Every screen reachable in 2 taps.

## 8. Acceptance criteria
- Fresh install to first SOS timer running: under 60 seconds including onboarding skip.
- Works with airplane mode on after first load.
- No network requests after first load (verify in Playwright by blocking network).
- Export produces valid JSON containing all stores; wipe leaves IndexedDB empty.
- Slip logging never resets the "smoke-free days" count.
- Notifications respect quiet hours and pause.
- All UI strings come from the i18n file; switching language changes every visible string.

## 9. Open questions Claude Code must ask before building
1. React or Svelte?
2. Which languages to ship first?
3. Hosting: static host (which one) or run locally only?
4. Currency and default pack price?
5. Should the e-cigarette toggle (section 5) be included?

## 10. Build order
1. Scaffold, i18n, IndexedDB layer, offline service worker.
2. Onboarding and home screen.
3. Craving SOS with logging.
4. Checklist with tel: link.
5. Progress and savings jar.
6. Slip flow.
7. Notifications and nudge content.
8. Support-person button.
9. Patterns screen.
10. Export, wipe, tests, install hint.

After each step, run the tests and show a screenshot of the new screen.
