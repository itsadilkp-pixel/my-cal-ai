# Bulky AI v1

- Build one Expo SDK 57 TypeScript app with Expo Router server routes and Trigger.dev workers. Share the Drizzle schema and validate the coordinated Expo and React Native patch set. Commit the lockfile.
- Build and test Android first on Windows. Verify iOS before a v1 release.
- Store measurements in metric units and instants in UTC. Use the profile's IANA timezone for meal days and convert units at the display boundary.
- Use Clerk as the identity source. Converge profile saves and Clerk events through upserts on `clerk_user_id`.
- Store profiles in `users` and scans in `meals`. Index meals by user and descending log time. Delete linked meal records when their profile is deleted.
- v1 covers onboarding, plan preview, sign-in, camera meal scans, history, account deletion, and a static landing and legal site.
- Defer payments, push notifications, barcode scanning, manual food entry and search, food databases, weight history, water and exercise tracking, social features, an end-user web app, offline mode, and translations.
