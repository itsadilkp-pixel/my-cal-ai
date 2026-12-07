# Bulky AI sequential execution roadmap

Start at the [Wayfinder Map](https://github.com/itsadilkp-pixel/my-cal-ai/issues/1) for the decision workflow. This roadmap covers every numbered build step in the source guidebook `my-cal-ai_complete_technical_build_guidebook.md` and each hard verification gate. Guide references such as **1.3.2** identify where to recover exact configuration blocks, implementation prompts, UI details, dashboard paths and fixture values. The source’s model recommendations are optional staffing suggestions. The tickets and release evidence also cover guide conflicts and gaps surfaced during planning. The procedure below assigns responsibility to the build agent, the workspace owner or the verifier.

Track the implementation in [Build Bulky AI v1](https://github.com/itsadilkp-pixel/my-cal-ai/issues/13).

## How to run the roadmap

1. Start with Part 1 and work through Part 6 in order. Settle each linked Wayfinder decision before its dependent work. Finish the previous part’s hard gate and Git checkpoint before starting the next part. Part 1 also has a separate foundation commit.
2. For each build step, take the source prompt’s target files, untouched files, contracts, and self-check as the scope. Keep guide refactors marked `REFACTORED AHEAD` in their specified parts. Stage only reviewed files at each checkpoint.
3. Run `npx tsc --noEmit` and `npm run lint` wherever the gate requires them. Record the exact revision, environment, device or emulator, command, expected and observed results, and which provider checks used live services or mocks. Keep credentials and personal data out of the record.
4. If a gate fails, capture the failing command or reproduction and a redacted log. Use that part’s guidebook triage prompt to diagnose read-only first. Apply the smallest supported fix within the relevant step and rerun the failed check and the full gate before committing. A mock can verify a code path. A live provider check remains pending until there is live evidence.
5. Adapt the guide’s Bash examples to the active shell. Use Windows and Android steps on this workstation where supported, with the selected macOS, cloud, or device path for iOS. Use owner-provided identifiers and artwork. Test nutrition and account workflows with synthetic adult fixtures and disposable QA identities.

### Environment handoff

| Stage | Local or native build | Worker or hosted service |
| --- | --- | --- |
| Part 1 | Create ignored `.env` from the placeholder-only `.env.example`. Reserve all keys below, including the documented legal preview default. | Keep repo, credentials, and infrastructure ownership documented. |
| Part 2 | Set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` for the client and `CLERK_SECRET_KEY` for the API runtime. | Enable Google and Apple SSO in the chosen Clerk development instance and confirm redirect/scheme settings. |
| Part 3 | Set `DATABASE_URL`, `TRIGGER_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`. Keep the webhook signing secret at the API runtime. | Set `DATABASE_URL` in Trigger.dev Development and use the same Neon development branch as the API. |
| Part 4 | Verify `CLERK_SECRET_KEY` and add `OPENAI_API_KEY` to the ignored local environment as the guide specifies. | Set `OPENAI_API_KEY` in Trigger.dev Development for the plan and later vision workers. |
| Part 5 | Set server-only `IMAGEKIT_SECRET_KEY`. Keep `IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_URL_ENDPOINT` as optional references. | Check that the Trigger worker sees both the DB and OpenAI keys. |
| Part 6 | Set `EXPO_PUBLIC_SENTRY_DSN`, build-time `SENTRY_AUTH_TOKEN`, and `EXPO_PUBLIC_LEGAL_ORIGIN`. Supply optional `SEED_CLERK_USER_ID`, `SEED_EMAIL`, and `SEED_TIMEZONE` only for the approved QA seed target. | Configure distinct production values on the API host, build service and Trigger.dev Production. Use the production Clerk webhook secret and the production Trigger dispatch key for the production API. |

Client configuration uses the explicitly public Expo variables. DB credentials, provider private keys, webhook signing and dispatch secrets, and source-map upload tokens stay in the intended server, worker, or build environment. Restart Expo or the affected worker after changes and rebuild when native settings change.

## Part 1 · Repository, Expo foundation and welcome screen

**Entry.** Empty workspace. For the parts that depend on approved versions, assets, or accounts, resolve [Choose the runtime and native targets](https://github.com/itsadilkp-pixel/my-cal-ai/issues/3) and [Choose service environments and QA access](https://github.com/itsadilkp-pixel/my-cal-ai/issues/5).

### Phase 0 · Preflight and governance

| Guide step | Owner | Ordered work and tangible output |
| --- | --- | --- |
| **1.2.1** | Workspace owner | Confirm Node 22 LTS at the selected patch, npm, Git, optional GitHub CLI, and native platform tools. On macOS verify Xcode and CocoaPods for iOS. On Windows verify Android Studio, SDK/platform tools, and an emulator or device. Decide the workspace name and initialize Git on `main` when the build starts. |
| **1.2.2** | Build agent | Create `.gitignore`, `.env.example`, `docs/plans/.gitkeep`, `AGENTS.md`, `CLAUDE.md`, `PLAN.md`, `design-prompt.md`, and `README.md`. Add Expo, native-build and secret ignore rules first, then the redacted environment contract. Document the chosen versioned Expo docs and Trigger skills, single TS repo, shared schema, metric and UTC storage, IANA display-day rule, webhook/profile upserts, light design and v1 deferrals. Verify `.env`, `.env.local`, and `.trigger` are ignored. |
| **1.2.3** | Workspace owner | Commit the foundation files and connect/push to the designated private remote via GitHub CLI or an existing private remote. Make the ignored local `.env` after ignore verification and leave it on placeholders for Part 1. Record the baseline revision. |

### Phase 1 · Build configurations and first native boot

| Guide step | Owner | Ordered work and tangible output |
| --- | --- | --- |
| **1.3.1** | Workspace owner or build agent | Scaffold the selected Expo SDK template into a temporary directory. Bring over only the default icon/splash/adaptive-icon assets and the reset script if provided. Check asset paths then remove the verified temporary scaffold directory using the current shell. |
| **1.3.2** | Build agent | Apply the canonical version matrix and the guide’s `package.json`, `app.json`, Babel, Metro, Tailwind, NativeWind declarations, TypeScript, lint, global CSS and icon manifest blocks. Keep server-mode web output, typed routes, React Compiler, native permission plugins, path aliases, Sentry/NativeWind wrapper order, Trigger browser resolution, the streamstore shim, and the Bugsnag cuid fix. Use the accepted native identifiers and scheme. Install dependencies, capture `package-lock.json`, confirm Metro/Babel load, and reconcile any SDK patch drift before proceeding. |
| **1.4.1** | Workspace owner | Provide `assets/images/logo-mark.png` and `assets/images/phone-mockup.png` or use the guide’s valid temporary PNG fallback. Track artwork replacement as M1.1. |
| **1.4.2** | Build agent | Add shared theme/macro tokens, SSR-safe web color scheme and native theme hooks, per-instance React Query client and headerless Stack in `src/app/_layout.tsx`. Build Welcome in `index.tsx` with the brand mark, hero, two-line headline, primary Get Started button and Sign In link. Implement the Part 1 staging interactions. Clerk and Sentry root wiring follow in their own parts. |
| **1.4.3** | Workspace owner or verifier | Build and boot the selected native development client with `npx expo run:android` or `npx expo run:ios`. Record the device/platform and initial render. Use a development client for native verification. |

**Hard gate · §1.5.** Check types, lint, secret ignores and assets. Verify NativeWind styling on-device, light surface, brand and hero layout, two-line headline, and both actions. Confirm the app boots with placeholder service credentials. If blocked, triage missing assets, alias/glob or Metro/Babel configuration, CSS transforms, or native toolchain support. Record the passing Part 1 feature commit.

## Part 2 · Local onboarding, plan generation and Clerk SSO

**Entry.** Part 1 green. Resolve [Set eligibility and consent before onboarding](https://github.com/itsadilkp-pixel/my-cal-ai/issues/4) before implementing production-facing data collection. Use the accepted native control contract and resolve [Define Clerk identity and webhook ordering](https://github.com/itsadilkp-pixel/my-cal-ai/issues/6) before the bearer verifier is finalized.

| Guide step | Owner | Ordered work and tangible output |
| --- | --- | --- |
| **2.2.1** | Build agent | Build `src/lib/plan.ts` (Zod inputs, metric data, date-only DOB, deterministic Mifflin-St Jeor plan, plausibility bounds and macro consistency), `src/onboarding/steps.ts` (typed cards/date/ruler, nine ordered questions, five activity levels including `extra`, in-memory answers and draft), and standalone `plan.check.ts`. Preserve native type-only imports and the Node assertion entry point. Apply the agreed eligibility and date validation at the shared boundary. |
| **2.3.1** | Build agent | Create the staging `src/lib/api.ts` with the delayed local formula and typed save mutation stub. Build the shared progress shell, selectable cards, and snapped vertical ruler with fixed center indicator, safe areas and the pace note from the guide. |
| **2.3.2** | Build agent | Wire `[step]`, `building`, `plan` and `plan-includes`. Handle invalid or missing draft routes, selected field state, birthday/ruler controls, loading status and one request per visit, retry, scrollable calorie/macro/rationale result with pinned Continue, and signed-in save versus sign-in handoff. Validate final typed routes after the sign-in and smoke routes exist. |
| **2.4.1** | Workspace owner | Provision the Clerk application with Google and iOS Apple sign-in, the two environment values and the agreed provider settings. Add `assets/images/google-g.svg` per M2.1 and use the approved provider branding. |
| **2.4.2** | Build agent | Implement the server bearer verifier and common 401 response. Wrap the root with Clerk and its SecureStore-backed token cache, connect Welcome links and signed-in redirect, implement the SSO activation/cancellation/error and draft save flow, and create the temporary protected `/home` route with user ID, draft display and sign-out. Verify the selected behavior for missing credentials and invalid tokens. |

**Hard gate · §2.5.** Typecheck and lint. Run `node --experimental-strip-types src/lib/plan.check.ts` and require `plan.check: ok`. Cover maintain/loss/gain formula behavior, diet splits, clamps, plausibility, valid/invalid schema cases and step-field coverage with fixtures. Walk `gender → birthday → height → weight → goal → target-weight → activity → pace → diet → building → plan → plan-includes → sign-in`, including the ruler warning and retry. Verify Google and applicable iOS Apple SSO, session survival after reload, signed-in redirect, and sign-out back to Welcome. Verify the approved birthday cutoff, rejection of impossible dates, and consent timing in the UI and shared input boundary. Check native rebuild, assets, environment, and typed-route cache if triage is needed. Record the passing Part 2 feature commit.

## Part 3 · Neon/Drizzle and Clerk lifecycle synchronization

**Entry.** Part 2 green, authorized development accounts and test credentials ready. Resolve [Define Clerk identity and webhook ordering](https://github.com/itsadilkp-pixel/my-cal-ai/issues/6).

| Guide step | Owner | Ordered work and tangible output |
| --- | --- | --- |
| **3.2.1** | Workspace owner | Provision the Neon development database and copy the unquoted TLS connection string to ignored local config. Confirm the schema target before migrations. |
| **3.2.2** | Build agent | Add `drizzle.config.ts`, server-only Neon HTTP client `src/db/index.ts`, and `src/db/schema.ts`. Match snake-case config in Drizzle Kit and runtime, model both `users` and `meals`, five enums, unique Clerk identity, metric values and UTC timestamps, cascading meal FK and descending `(user_id, logged_at)` index. Include `extra` in the first activity enum migration. |
| **3.2.3** | Workspace owner or verifier | Run `npm run db:generate`, review and retain the generated migration and metadata, then run `npm run db:migrate`. Inspect Neon DDL directly or via Studio. Confirm both named tables, all enums, constraints, cascade and index. |
| **3.3.1** | Workspace owner | Provision Trigger.dev Development, record its project ref, put the dispatch key in local config and DB URL in the Development environment. Authenticate the CLI and install the guide’s Trigger.dev skills when using the indicated coding environment. |
| **3.3.2** | Build agent | Add `trigger.config.ts` with project ref, task directory and retry/duration settings, plus the guide’s `.claude/settings.json`. Implement `/api/webhooks/clerk` with signature verification, primary-email lookup (safe fallback), global idempotency keyed by the delivery ID and queued create/update/delete tasks. Use relative imports in workers and type-only worker imports from API routes. Upsert identity/email without losing saved onboarding data, and delete using Clerk ID under the agreed event-order rules. |
| **3.3.3** | Workspace owner or verifier | Start Expo on the actual local port, an authorized HTTPS ngrok tunnel to the development server, and the Trigger worker. Register `user.created`, `user.updated`, and `user.deleted` for the Clerk webhook, configure its signing secret, restart Expo, and confirm the three task IDs are registered. |

**Hard gate · §3.4.** Typecheck and lint, verify Neon schema/enum parity and confirm an unsigned webhook receives 400 `Invalid signature`. Confirm successful signed deliveries, one Clerk-linked Neon row after create/update/retry, preserved profile-owned fields where applicable, and the correct deletion on a disposable user. Retain redacted delivery and worker evidence. Diagnose DB URL/SSL, migration state, worker env/root imports, actual tunnel port, signing secret and registration if needed. Commit the migration artifacts and Part 3 feature.

## Part 4 · OpenAI plans, persisted profiles and Home

**Entry.** Part 3 green. Resolve [Choose the pre-sign-in plan API boundary](https://github.com/itsadilkp-pixel/my-cal-ai/issues/7) and [Define the meal day across devices](https://github.com/itsadilkp-pixel/my-cal-ai/issues/8) before implementing their respective backend and UI paths. Resolve [Choose telemetry and test-data boundaries](https://github.com/itsadilkp-pixel/my-cal-ai/issues/11) before logging real plan events.

| Guide step | Owner | Ordered work and tangible output |
| --- | --- | --- |
| **4.2.1** | Workspace owner | Configure the OpenAI key locally and in Trigger.dev Development, verify the Clerk server secret, validate model access with the selected account, and restart affected processes. |
| **4.2.2** | Build agent | Add the `generate-plan` schemaTask using Responses structured output and shared inputs/validation. Preserve two bounded AI attempts and deterministic formula fallback with source attribution. Implement `POST /api/plan` with the agreed pre-sign-in access, malformed request 400, task trigger/poll and incomplete run 502. Add authenticated profile GET/POST with column projection, validation and a unique Clerk-keyed upsert that preserves webhook-owned email. Store IANA timezone, targets and completion timestamps. Stage an authenticated empty `GET /api/meals` response. |
| **4.3.1** | Build agent | Replace the Part 2 API adapter without changing onboarding callers. Wire `requestPlan`, `useProfile`, `useSaveProfile`, `deleteAccount`, `useMeals` and `useLogMeal`, including bearer headers, profile cache seeding, date-keyed meals and polling only while analyzing. Add clamped SVG `Ring` and fade-backdrop/animated `StreakSheet` primitives. Apply agreed telemetry rules to plan source/events. |
| **4.3.2** | Build agent | Add central auth/profile/onboarding gate and Home/Scan/Profile NativeTabs. Keep network failures on a retry screen. Replace the smoke screen with calendar, saved targets, shared macro progress and meal feed/status/empty states. Preserve the 21-day week-snapping strip, disabled future dates, tab-safe padding, and one Scan entry. Sum completed meals only and keep the zero-streak demo behavior. Add temporary Scan and Profile placeholders with working sign-out. |

**Hard gate · §4.4.** Typecheck and lint. Malformed plan JSON gives 400 and unauthenticated profile GET/POST give 401. Confirm `generate-plan` plus the three Clerk handlers are registered. Exercise AI success and forced formula fallback using a synthetic fixture. Confirm one saved profile with timezone, target and completion fields, signed-in tabs, two weeks of selectable past dates with future days disabled, macro display, streak sheet, and profile error retry. Confirm temporary meals/auth states before Part 5 replaces them. Triage provider model and worker env, token verification, cache behavior, and tab layout. Record the passing Part 4 feature commit.

## Part 5 · Scan pipeline, meal history and account deletion

**Entry.** Part 4 green. Resolve [Define scan recovery and account deletion](https://github.com/itsadilkp-pixel/my-cal-ai/issues/9), and apply the agreed meal-day rule.

| Guide step | Owner | Ordered work and tangible output |
| --- | --- | --- |
| **5.2.1** | Workspace owner | Provision ImageKit credentials, enable only the intended image access, restart Expo and confirm the worker’s DB and OpenAI config. |
| **5.2.2** | Build agent | Create the server-only ImageKit helper for authenticated uploads, exact account-scoped lookup, pagination and batching. Replace the meals stub with authenticated date-filtered GET (IANA day bucketing in Postgres, newest first) and POST (image validation, user lookup, upload, `analyzing` row, enqueue and scoped run ID/token). Add the `analyze-meal` schemaTask with the `?tr=w-1024,q-80,f-jpg` transform, structured Vision output, guide retries, completed macro update, non-food row discard and terminal `analysis_failed`. Apply the agreed recovery behavior for orphaned photos or records. Add authenticated `DELETE /api/profile` with the ordered ImageKit → Neon (cascading meals) → Clerk flow, error handling and 204 on completion. |
| **5.3.1** | Build agent | Replace the Scan and Profile placeholders. Build native permissions, settings recovery, gallery fallback, focus-only camera, preview/retake, upload, Realtime with run-scoped access and skipped payload, loading/result/non-food/error states, and Done back to Home with fresh data. Verify the Realtime notification and Home cache refresh after settlement. Build Profile avatar/member details, four deferred rows, legal browser links, Sentry feedback, sign-out above confirmed account deletion, bottom clearance, cache clearing and retry. Rebuild the development client if permissions changed. |

**Hard gate · §5.4.** Typecheck and lint. Verify unauthenticated meals GET/POST and profile DELETE return 401. Verify authenticated invalid dates/images are rejected and unonboarded uploads follow the agreed 409 boundary. Confirm all five tasks are registered. Check that two QA accounts cannot read or affect each other's meals or use each other's Realtime results. On a development device exercise permission denial/gallery, successful scan into Home, non-food discard with no feed entry, exhausted retries, private user scoping, and day changes across the selected timezone cases. Test account deletion on a disposable user, including the agreed interruption/retry cases, and confirm ImageKit photos, Neon user/meals, Clerk identity and local cache outcomes. Check keys, native permissions, Metro shims, Realtime scope, transformation and cleanup if triage is needed. Record the passing Part 5 feature commit.

## Part 6 · Observability, fixtures, legal preview and release parity

**Entry.** Part 5 green. Resolve [Choose preview and production deployment targets](https://github.com/itsadilkp-pixel/my-cal-ai/issues/10) and [Choose telemetry and test-data boundaries](https://github.com/itsadilkp-pixel/my-cal-ai/issues/11). Settle [Define the public launch gate](https://github.com/itsadilkp-pixel/my-cal-ai/issues/12) before moving a preview to public release.

| Guide step | Owner | Ordered work and tangible output |
| --- | --- | --- |
| **6.2.1** | Workspace owner | Provision the Sentry React Native project, set DSN and source-map upload token in their intended environments, replace sample organization/project values in `app.json`, and rebuild for native verification. |
| **6.2.2** | Build agent | Add DSN-conditional Sentry init, environment-specific behavior, tracing/profiling, navigation tracking, Logs, user binding/clearing and feedback. Carry forward C6 production Replay masking and guide rates (production traces/profiles 0.1, sessions 0.1 and error replays 1.0), subject to the approved telemetry boundaries. Audit the guide’s default PII flag and early plan/scan logs independently of Replay masking. Add `debug-sentry.tsx` with crash/handled error, logs, trace and miscellaneous checks, and gate both the route and Profile row with `__DEV__`. |
| **6.3.1** | Build agent | Add `scripts/seed.ts`. Load the approved QA Neon URL and optional seed settings, upsert the test profile by Clerk ID, use the returned DB ID, and replace only the designated fixture account’s five completed meals, with three today and two yesterday. Use UTC instants derived from local wall times in the selected IANA zone. Verify two consecutive runs, exact row counts, tenant isolation, and dates including a DST boundary. |
| **6.4.1** | Workspace owner | Copy the logo and phone mockup into `legal/`. Add the cropped shadowless Home hero `demo1-hero.png` or copy the permitted phone mockup as a preview fallback. Track M6.1 until final art is in place. |
| **6.4.2** | Build agent | Build `legal/index.html`, `privacy.html`, `terms.html`, `style.css` and `_headers`. Preserve the guide’s light styling, landing hero/how/feature sections, disclosures and eight FAQs, 15 privacy and 19 terms sections, processor disclosures, and extensionless mobile destinations. Retain highlighted placeholders, reviewer sections and the draft `noindex` header for preview. Reconcile draft eligibility, consent, retention and deletion claims against accepted decisions and actual behavior. Validate direct links, tables, assets and anchors. |
| **6.4.3** | Workspace owner or verifier | Authenticate Wrangler and deploy the static `legal/` directory to the selected Cloudflare Pages preview project. Configure `EXPO_PUBLIC_LEGAL_ORIGIN`, restart the client, and verify `/`, `/privacy` and `/terms` from the device. Keep unreviewed content on a preview appropriate for the owner’s access requirements. |
| **6.5.1** | Workspace owner or verifier | Run the guide’s export, `npx expo export --platform ios --platform web`, against the agreed baseline and include the Android export/build in the release matrix when supported. Inspect `dist/` for both client and Expo Router server output. Check the following production parity list before signing off. |

**Production parity · §§6.5–6.6 and Appendix.**

1. Pick the stable Expo API origin and deploy the server output to the selected runtime. Configure the native Expo Router `origin`, production secrets and Clerk webhook URL, plus the production Trigger.dev deployment and DB/OpenAI worker variables. Apply reviewed migrations to the selected production Neon target. Exercise authenticated and public entry points from a release build.
2. Validate native identifiers, scheme, signing, provider redirects, camera/gallery permissions, source-map uploads and release Sentry settings. Confirm the debug route redirects and its Profile row is absent in release. Keep the release build and API rollback targets identifiable.
3. Resolve legal placeholders (owner, contact, dates, jurisdiction, transfers and provider retention), reviewer callouts, consent timing, data declarations including `PrivacyInfo.xcprivacy`, and any placeholder Profile/landing claims. Confirm actual provider names/regions, retention and deletion scope. Replace flagged artwork and store links. Set the final legal domain, then remove draft indexing controls when the owner approves the public site.
4. Use a disposable account on the release-candidate environment to verify onboarding, sign-in/reload, live or fallback plan, photo processing, Home date boundaries, legal links, sign-out and account deletion. Record the selected store acceptance and publishing steps plus the owner’s release approval. Store submission, review and public publication are separate milestones after the guide’s dry-run.

**Hard gate · §6.6.** Run types, lint, and the plan suite. Smoke-test the legal pages locally with `npx serve legal -l 4173` (asset loads, FAQ, placeholder treatment), then verify successful production export. Run the seeder twice on the approved target, showing three meals today and two yesterday. With the rebuilt dev client and live Sentry project, confirm grouped errors with context, structured logs, three-child-span trace, Replay and feedback under the agreed QA policy. Confirm live preview routes return 200 with `X-Robots-Tag: noindex` and both legal links open inside the app. Optional Seer verification remains a separate QA activity. Triage Sentry identifiers or auth, seed target/timezone/FK, release export, Pages paths and origins before repeating checks. Record the Part 6 feature commit and the status of each public-release prerequisite.

## Appendix reconciliation

| Guide item | v1 roadmap disposition |
| --- | --- |
| **M1.1 · Welcome artwork** | Part 1 confirms valid asset paths and temporary fallbacks. Replace with final logo and phone artwork before public release. |
| **M2.1 · Google sign-in mark** | Part 2 provisions the sign-in asset and checks provider branding for release. |
| **M6.1 · Landing hero** | Part 6 accepts a preview fallback and requires the final Home mockup for the launch gate. |
| **C1 · Design and feature scope** | Light app and landing designs, with the dark camera capture surface the guide specifies. Defer the dark-first trial paywall, Foods, Progress and push notification screens. |
| **C2 · Streak** | Home and StreakSheet show the guide’s zero-streak placeholder. Consecutive-day SQL, if prioritized, belongs to a later scope. Review any public streak claim. |
| **C3 · Meal detail and editing** | Keep daily list and scan results. Defer the individual detail route and meal PATCH/DELETE endpoints. State current edit availability accurately. |
| **C4 · Profile editing** | Preserve four demo rows (Personal Details, Preferences, Language, Family Plan). Profile PATCH and target regeneration stay deferred. Remove or revise placeholders for release per the launch decision. |
| **C5 · Draft persistence** | Keep answers and draft in memory. AsyncStorage recovery across process termination is deferred. |
| **C6 · Sentry** | Parameterized DSN, production masking and lower sampling, and dev-only bench are in Part 6. Owner can remove the bench after QA. |
| **C7 · Origins and legal** | Maintain separate native API and legal site origins. Parameterize Profile links, retain reference ImageKit keys, and complete the preview-to-public legal and custom-domain checklist. |
| **C8 · Pins** | Record the guide’s Node 22 LTS, SDK 57 and model pins; apply validated patches and document any accepted difference before creating the lockfile. |
| **C9 · Remaining exclusions** | Defer payments/paywalls, notifications, barcode scanning, manual/search food entry and food DB, progress/weight charts, water, exercise or calorie burn, social, end-user web app, offline mode, i18n and CodeRabbit. Expo server-mode output and the Pages site remain in v1. |

The build handoff is ready when the six checkpoint revisions and their verification evidence are recorded and the owner has a release-candidate decision. The guide’s preview-site deployment and bundle dry-run are independently verifiable milestones along that route.
