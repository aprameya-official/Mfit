# MFIT Flow planner

The runnable app is in [docs/atelier](../../docs/atelier/Planner.html). Open it in Chrome with Cloud, Intelligence, art and Motion alongside MFIT.html. The app loads its model locally. The web client uses the public Firebase app configuration, email authentication and the project's Firestore database. It contains no admin credential. A new user must verify the email address before syncing.

## Updating the gallery

Edit planner.js and its modules or finish.css and finish.js here. Run `python3 update.py` in this directory to update those marked blocks in the checked-in MFIT.html. Other gallery code stays in that file. The supplied vectors match the order of Movements.json and foods.json. Do not reorder either catalog without regenerating its embeddings.

Use Node 22 or newer. Install the root, backend and scripts/atelier dependencies with npm ci in each directory. Run `node build.cjs` here to regenerate Cloud/cloud.js from client.js using the root .env.local public web settings. The checked-in page works without a local build.

Run `node test.cjs`, `node check.cjs` and `node design-check.cjs` with Chrome installed. For the isolated sync suite, start the Firebase CLI from the repository root with `firebase emulators:start --project demo-mfit --only auth,firestore --config firebase.atelier.json`. In another terminal in this directory run `node build.cjs --test && node security.cjs && node smoke.cjs`. The test SDK is written under node_modules and substituted by Playwright. The offline test intentionally interrupts the connection.

## Sync model

Each verified owner has a private users/{uid}/plannerRecords collection protected by the root firestore.rules. Goals, preferences, dated workouts, meal slots, diary items, routines, set logs and recent edit history use independent document keys. The browser writes changed records together in batches and listens for server-confirmed changes. A pending local change takes priority until acknowledged. Concurrent changes to the same record use last write wins. Up to 15 recent plan edits are available for undo. Unsaved suggestions and selected dates are local UI state.

Signed-in caches and offline queues are scoped to the account in local browser storage. These caches are not encrypted at rest by the app. Use a trusted device. Normal sign-out clears the synchronized cache. Signing out before syncing retains queued changes for that account. Guest data stays local until the owner requests import into an empty account. Account deletion in the native app removes planner documents before removing the user. Expo listens to the same collection. The first upgraded device merges the legacy diaryCopy and device history into individual records. The import marker prevents replaying the old cloud copy after a deletion. Upgrade all clients before making changes because older builds still write to the old snapshot.

Expo stores pending writes under an account-specific AsyncStorage key. Its adapter in src/sync/records.js uses calendar dates, meal slot numbers, stable entry IDs and the shared exercise catalog. A swap updates the schedule while the original logged portion stays in the diary. Workouts recorded with the Expo timer appear as sessions in Flow Progress and the calendar. Flow set counts appear in Expo history without inventing loads or durations. Device photos, Health imports, notifications, watch and widget visibility stay local.

## Cross-client check

1. Run npm test at the root and start Expo with npm run web or a development build. Open Planner.html separately. Use a dedicated verified test account in both clients.
2. Apply a week in Flow, log one lunch, save a routine and complete sets. Verify the dated routine on Expo Home and the lunch on Nutrition. Log a different meal and swap a planned dinner from Expo.
3. Check Flow's diary and scheduled dinner, then remove an entry. Reload Expo and confirm the deletion. Disconnect one client, make a change, reconnect and wait for Synced.
4. Sign into a different verified test account. Confirm the first account's private records are absent and cross-account collection reads fail. Remove the test records and accounts.
