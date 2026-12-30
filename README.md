# MFIT

Expo SDK 58 strength tracker. No checkout or subscription is required. Guest mode works with no Firebase credentials.

## Run locally

Use Node 24.12+ and npm 11.11.1. Run `npm ci`, `npm test`, then `npm start`. Use `npm run web` for the browser. Create a fresh development build after installing native dependencies. Do not rely on Expo Go to validate notifications, media permissions, or native sharing.

Run `npm run firebase:config` after Firebase CLI sign-in to retrieve MFIT's public client settings. The script writes ignored `.env.local`, `GoogleService-Info.plist` and `google-services.json` files. Run this before native prebuild. Local guest mode uses shared, unencrypted storage on this device. Signing in opens separate account storage.

## Firebase release

The [hosted MFIT app](https://mfit-aprameya-in.web.app/) uses project `mfit-aprameya-in`, Firebase Authentication, Cloud Firestore Standard in Mumbai (`asia-south1`), Firebase AI Logic, App Check and classic Hosting. Email/password and Google sign-in are configured. Confirm Android signing fingerprints and Play Integrity in the release project. Apple App Attest and other Apple capabilities need a signed iOS build. Expo Go cannot validate production attestation.

1. Install the lockfile, run `npm run firebase:config`, then run `npm test` and the emulator tests below.
2. Run `npm run build:web`. Host only the resulting `web-build` directory. Expo's compiled font assets under `assets/node_modules` must be included.
3. After reviewing the target and rules, run `npx -y firebase-tools@latest deploy --only hosting,firestore --project mfit-aprameya-in`. Deploy Auth separately when changing providers. The optional planner and Strava functions are independent of this release.
4. Verify the hosted fonts, sign-in, a sample food label, a saved diary entry in a second browser and a private check-in. Test the actual hosting domain for [App Check](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider). Web attestation is scoped to the two default Hosting domains.

## Nutrition

Run `node scripts/build-plan-photos.cjs` after updating the Atelier meal recipes, photo assignments or offline food catalog. Expo bundles the selected photos for plan previews, meal swaps and diary cards. Personal photos and exact product matches take priority. Custom recipes without a match can show an ingredient or a neutral placeholder.

Choose **Personalize my plan** for nutrition setup after workout duration. Guest users can also open **Nutrition** directly, log without a target, or set goals later. No trial or payment is required.

- The diary shares meals, hydration, weight and completed workouts with the rest of MFIT. Tap the calorie ring to switch views, swipe for nutrients or activity, and open the plus menu for logging. The daily score compares intake with configured energy and macro targets. Missing nutrient values are treated as zero. Estimates can be edited before saving.
- Calorie estimates use the [Mifflin–St Jeor resting energy equation](https://pubmed.ncbi.nlm.nih.gov/2305711/) with MFIT activity and pace adjustments. The target date is a linear projection. Use manual targets for special dietary needs, pregnancy and breastfeeding. See the [NIDDK planning guidance](https://www.niddk.nih.gov/bwp). Neither the score nor the estimate is medical advice.
- The built-in food list, meal builder and matching typed descriptions work offline. Barcode lookup sends the product code to [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/) (ODbL). Review serving sizes and values against the package. Voice entry uses platform speech services, which may process audio remotely. The editable text field works without dictation. A new native build is required for speech support.
- Adults may opt to send a selected food photo, label or description to [Firebase AI Logic](https://firebase.google.com/docs/ai-logic/get-started) after confirmation. Only submit food and packaging without personal data. Review [Google’s unpaid service terms](https://ai.google.dev/gemini-api/terms) before use. No profile or diary is appended to a scan. The estimated serving and ingredients are editable. AI service availability and quotas apply.
- Sign in to Expo and [MFIT Flow](docs/atelier/Planner.html) with the same verified account. Goals, planning preferences, workouts, saved routines, meal plans, swaps, diary entries, hydration and weight sync automatically. Check **Profile → Cloud sync** for status and reconnect. Offline changes wait on the device. Wait for **Synced** before clearing storage. The latest confirmed write wins when two devices edit the same record. Photos, imported Health activity, reminder settings and unsaved drafts stay local. See [sync details](scripts/atelier/README.md#sync-model).
- Groups support invitation codes and opt-in aggregate counts. Use **Publish & refresh counts** after membership or check-in changes. Transactions update account-private membership and shared numeric totals together. Verified accounts with the group ID can retrieve totals. No participant list or diary is exposed. The check-in total resets by UTC day.

## Food search and scanning

- Search the 21,989-entry offline catalog, your diary and saved foods by dish, brand, alias or barcode. A prefix such as `43.5 g`, `1.5 oz` or `250 ml` sets the requested quantity when the units match. Weights and drink volumes stay separate. Select a serving or pack when its size is known, review the scaled energy and macros, then tap **Add food**.
- **Search online** submits the query to the [Open Food Facts product database](https://openfoodfacts.github.io/openfoodfacts-server/api/). A product needs a matching identity and complete calorie, protein, carbohydrate and fat data. Missing or incomplete products may require a label scan or manual entry. The app never estimates values from barcode digits. Name and barcode search are subject to database coverage, regional variants and provider availability.
- With food AI configured, adults can opt into Gemini estimates after a database miss. The app reuses that permission for the current search screen. Meal and label scans require separate confirmation. A label uses one printed nutrition column. A meal estimate adds its component amounts once. Unclear portions, cooking oils and recipe differences affect accuracy. Review quantities and any flagged inconsistencies before logging.
- The private device index keeps up to 400 recent lookup records within a 450,000-character budget. It includes estimates and aliases and can recognize the same processed scan by digest. It excludes camera images. Photos attached to diary entries stay on that device. Deleting the profile removes its local index.
- An optional authenticated planner endpoint supports `action: "foodSearch"` with verified email and a private server cache. It retains up to 100 lookup results, reusing product data for seven days and estimates for thirty days. Expired records are ignored and pruned during writes. Deploy the Firestore rules, index overrides and backend together before configuring `EXPO_PUBLIC_MFIT_PLANNER_URL`. Without the endpoint, product requests go directly to Open Food Facts and optional AI runs through the client Firebase SDK with App Check. The device cache works in either configuration.

### Catalog maintenance

Run `node scripts/build-food-catalog.cjs` after changing the [Atelier snapshot](docs/atelier/MFIT.html). This regenerates the mobile catalog, credits, package masks and asset registry. The [Indian serving labels](src/nutrition/indianPortions.json) are keyed by Indian Nutrient Databank reference. See [source notes](docs/atelier/Credits.txt) and [photo credits](docs/atelier/Photo-credits.html). Some foods share representative photos and some have no photo. Live products use available front photos. MFIT does not generate product packaging.

Run `node docs/atelier/verify-photos.cjs` and `npm test` for catalog, serving, photo reference, scanner and cache checks. To exercise authenticated search and security rules locally, run `firebase emulators:exec --project demo-mfit --only auth,firestore 'npm --prefix backend test && npm run test:emulators'`. These tests use simulated provider responses.

### Regional products and scan verification

Use `node scripts/expand-market.cjs <checked-batch.json>` with reviewed commerce records, then rebuild the photo URL index with `node scripts/retail-images.cjs`. Verify `marketCoverage.json` and run `npm test`. Listings describe published products. Only a live check of an exact product can report stock. A missing or shared sample photo should remain withheld. Use `photoStatus: "sample-only"` for an explicitly identified sample, omitting the URL. Keep failed product image links in `sourceImage` for same-origin recovery.

The web client requests App Check when a protected operation starts. Check a real scan on a supported Firebase Hosting domain before release. An automated browser may be denied by reCAPTCHA. Use the [Firebase App Check debug provider](https://firebase.google.com/docs/app-check/web/debug-provider) only in an isolated test environment. Keep debug credentials out of bundles, logs and source control and revoke them after testing. A debug pass verifies the SDK and backend path only.

## Training

In a workout or weekly plan, tap the preview or play button on a matched movement to watch its bundled 3D demonstration. Switching movements closes the previous player. Check playback, pause, resume and backgrounding in both themes when changing the video player or exercise catalog.

- Personalize my plan includes an editable age, height and weight review and a day-by-day preview. The weight ruler stores kilograms and can display pounds.
- Tap the workout title to switch between My plan, Custom workouts and Fast workout. My plan rotates through training days. Adjust your schedule, equipment and focus, choose a program or make an independent routine. Use the menu to export plan text. Import it under saved routines.
- The exercise library includes 1,214 synthetic 3D previews. 85 use choreographed tracks and 1,129 are marked estimated, including 133 concept variations. Estimated equipment and poses need coaching review. Typed custom plans can include movements without videos. All six built-in programs and the local training plan use movements with bundled demonstrations.
- Workout drafts persist on this device. Back leaves a resumable draft. The trash icon discards it. Logged weights are normalized to kg. Timed movements and warm-ups contribute no load volume.
- Recovery is a daily self-report. The muscle chart displays logged set counts, not medical measurements. The finish sheet lets you review completed sets, edit duration or calories and choose an optional photo. Photos only appear in the recap and stay out of workout logs. Native sharing supports image cards. Web sharing sends text.
- Local reminders support selected weekdays. On web, download an iCalendar schedule, import it and manage it in your calendar app. Rest voice alerts run in the foreground. The language selector covers common menus and rest alerts in English, Spanish and Hindi. Full exercise instructions and secondary screens remain in English.
- Pick a custom equipment list in Fast workout. Preview, edit or regenerate before starting. Organize routines into folders, add several exercises at once and edit rest intervals, individual set loads in kilograms, reps and timed targets in seconds. Build up to seven days from saved routines, including repeats, under Programs & saved routines. Plan exports use the first set’s rep or time target for each exercise. Per-set overrides, loads, folder names and notes stay out of the exported text.
- Progress → Calendar & measurements lets you edit duration and calories, track six measurements locally and compare dates. Volume excludes warm-ups. Tap a date to open the journal. Use Muscle recovery to check in, Muscle distribution to compare periods and Muscle targets to set weekly goals. Training review compares the last seven days with the seven before, then shows the most recent sets for the next workout.
- Training review can copy a plan prompt and open ChatGPT or Claude. You choose whether to paste it. Import accepts MFIT JSON, including a fenced JSON response. Invitations share a plan with import instructions. There is no reward balance or paid tier.
- After signing in, choose whether to import eligible guest workouts on this device. The same action is available later under Profile. Import preserves guest records and keeps the signed-in copy of any duplicate. It does not transfer meals, photos, preferences or older unscoped data.

## Native builds and connections

The included identifiers are development defaults. No Apple team or production signing credentials are included. Before distribution, register or change `com.aprameya.mfit`, the `.today` and `.watchkitapp` suffixes, and `group.com.aprameya.mfit.today` together. Set APPLE_TEAM_ID in the native build environment. Sign the host and both targets with matching profiles. Enable HealthKit for iOS, and the same app group for iOS and the widget. Use a clean generated project with Xcode 16 or later, CocoaPods and the SDKs. Run `npx expo prebuild --clean` in a disposable checkout or after saving any native edits. Regenerating over existing targets can fail. The source files under `targets` and `modules` are authoritative.

- Profile → Connections exports a selected workout as TCX. It includes time, duration and optional calories, without GPS or heart rate. Importers requiring location samples may decline it.
- The optional iOS bridge writes a single strength workout to Apple Health on request. It records the start and active duration. Separately, enabling Health in Nutrition requests daily step and active energy totals. The diary uses the higher of imported energy and tracked activity to limit double counting. Health and Strava exports are one-time snapshots. Editing or deleting a local workout does not change external copies.
- Widget and Watch previews are off by default per device. The iOS 17 widgets show the next workout or active exercise and an optional nutrition snapshot. Live Activities can show calorie and macro totals on the Lock Screen. Enable them separately in Nutrition settings. The watchOS 10 companion receives read-only exercise and set previews plus the rest deadline from the phone. Local Watch timers do not update the phone. Delivery depends on pairing and OS scheduling. Log sets on the phone.
- For Apple login enable the Firebase Apple provider, Apple capability and `EXPO_PUBLIC_APPLE_LOGIN=true`. For Google enable the Firebase Google provider, register the Android app and signing fingerprints, set the public web client ID and configure the iOS client ID and reversed scheme. Use a fresh native build. Web login uses popups. Neither provider is required for guest access.
- Optional native Strava posting uses the Firebase function `strava`. Register its HTTPS callback domain with Strava, set the server parameter `STRAVA_CLIENT_ID` and secret `STRAVA_CLIENT_SECRET`, and set the public endpoint and matching client ID from `.env.example`. The user approves each post. The function exchanges a one-time authorization code and sends a generic weight training activity with local start and duration. It does not persist tokens. Review request logging, rate limits, callback security and provider rules before deployment. Without credentials the UI offers manual entry and file export.
- Test with real devices and separate test accounts before release. Exercise denial and revocation, duplicate posts, account deletion, disconnection, offline mode, reminder cancellation and sign-out with previews enabled.

## Optional account-based coaching backend

The app does not embed a Gemini or RapidAPI key. The local scheduler and exercise library work independently. The optional Firebase function in `backend/` expects the Gemini key in Firebase Secret Manager as `GEMINI_API_KEY`. Install its separate lockfile with `npm ci --prefix backend`. Set up the function on the same project as Firebase Auth and Firestore. Set `EXPO_PUBLIC_MFIT_PLANNER_URL` to the HTTPS function endpoint and rebuild. Only verified accounts can use this endpoint. The example permits 40 calls per UID per UTC day. It uses a fixed provider endpoint and does not log prompts. Cloud services can incur operator charges. No deployment is performed by the client.

Before enabling additional cloud features, review usage controls, model availability, App Check, CORS for web, privacy consent for prompts, photos and fitness data, data retention and deletion, and provider costs. Limit Firestore access to each authenticated user's own users/{uid} record. Deny client access to plannerUsage. Verify rules in an emulator before connecting production clients. Do not deploy an unreviewed backend or overwrite existing project rules.

## Configuration and local integration tests

- Leave EXPO_PUBLIC_MFIT_EMULATORS unset in normal builds. For local development install both lockfiles and run `firebase emulators:start --project demo-mfit --only auth,firestore` with a compatible Firebase CLI and Java runtime. In another terminal run `npm run test:emulators`. This uses a demo project, denies cross-account reads and writes, and tests the planner against local tokens, Firestore and a simulated upstream. It requires no production credentials.
- Run `EXPO_PUBLIC_MFIT_EMULATORS=true npm run web` for local signup, verification, password recovery and profile testing. Auth uses port 9099 and Firestore uses 8089. The Android emulator uses the host alias 10.0.2.2. These defaults are for simulators and local browsers.
- For production, enable email and password authentication in Firebase and add the web domain to authorized domains. Review `firestore.rules` against the target project before publishing. Only the authenticated owner can read or change the corresponding user document. Group totals have separate transaction rules. The planner counters stay inaccessible to clients. Existing applications sharing this database may require additional rules.
- Set the backend parameter `MFIT_WEB_ORIGINS` to a comma-separated list of exact approved origins including protocol and any port. Leave it empty for native-only access. Set `GEMINI_MODEL` to a JSON and image capable model available to the project. Set provider secrets in Firebase Secret Manager. Deploy only configured functions. The planner and Strava endpoints are separate. Verify the email in Profile before using connected planning.
- Photo analysis waits for explicit submission after a local preview. Choosing a photo or opening the camera does not initiate a provider request. A quick estimate and a full analysis are separate requests. Review generated plans before applying them.
- For a local-only release use `EXPO_NO_DOTENV=1` with the public provider variables unset. Keep private credentials out of Expo config, build artifacts and version control.

## Dependency maintenance

Run `npm ci` and `npm ci --prefix backend`, then `npm run audit:all` to check both lockfiles. Keep transitive dependency overrides under review. Validate dev-server reload, clean prebuild and platform exports together.

## Validation and release

Run `npx expo install --check`, `npm test`, and `npx expo export --platform ios --platform android --platform web`. These exports are JavaScript and assets. Signing and physical-device testing are separate. Before distribution, confirm bundle/package identifiers, review all media and instructions, test real accounts, offline relaunch, small screens, audio, camera, notifications and sharing, and finish privacy disclosures. Existing application images on remote URLs need review before publishing.

## Asset credits

- MFIT synthetic athlete clips and cropped previews use a customized MakeHuman rig and a modified Écorché atlas. The renders are CC BY-SA 4.0. See [atlas attribution](docs/atelier/Atlas-attribution.md). The app uses explicit ID bindings in src/data/athlete.js. Estimated tracks are approximations and have not been professionally validated.
- Written cues via [wger](https://wger.de/). Instructions from wger have formatting removed and retain their stated CC license. License IDs 1, 2, 3 indicate CC BY-SA 3.0, CC BY-SA 4.0 and CC0 respectively. Each exercise also shows attribution in the app.
- Additional written data only from [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), Unlicense. Its third-party images are not used.

### Checking the exercise videos

Run `npm test` for exercise bindings, posters, cues, and generated plan coverage. With PyAV and NumPy installed, run `python3 scripts/check-motion.py --csv /tmp/mfit-motion.csv` to decode the MP4s and compare eight central frame samples per exercise. The script flags low movement, missing red highlights and identical samples. A pass still requires a visual check of the movement, target and equipment before treating a demo as coaching guidance.
