# MFIT

Expo SDK 54 strength tracker. No checkout or subscription is required. Guest mode works with no Firebase credentials.

## Run locally

Use Node 22.13+ and npm. Run `npm ci`, `npm test`, then `npm start`. Use `npm run web` for the browser. Create a fresh development build after installing native dependencies. Do not rely on Expo Go to validate notifications, media permissions, or native sharing.

Set public Firebase project settings from `.env.example` for email and password authentication. Keep private keys out of Expo config. For the guest-only version omit those values. Only the local user can see their logs within the signed-in UI. Logs and preferences use device storage, not encrypted storage. Guest mode is shared on the same device. Legacy unscoped storage is not attributed to an account automatically. Before rolling this version out to existing users, provide a migration with explicit ownership confirmation.

## Training

- My plan rotates through training days. Adjust your schedule, equipment and focus, choose a program or make an independent routine. Use the menu to export plan text. Import it under saved routines.
- Exercises starts in video mode. Turn off Videos only to include the written reference library. Typed custom plans can include movements without videos. All six built-in programs and the local training plan use movements with bundled demonstrations.
- Workout drafts persist on this device. Back leaves a resumable draft. The trash icon discards it. Logged weights are normalized to kg. Timed movements and warm-ups contribute no load volume.
- Recovery is a daily self-report. The muscle chart displays logged set counts, not medical measurements. Photos chosen for the share card are not uploaded by MFIT.
- Local notifications require OS permission. The share sheet opens only after the user requests it. Apple Health, Apple Watch, Strava, external coaching apps, social sign-in and home-screen widgets are not integrated.

## Optional AI backend

The app does not embed a Gemini or RapidAPI key. The local scheduler and exercise library work independently. The optional Firebase function in `backend/` expects the Gemini key in Firebase Secret Manager as `GEMINI_API_KEY`. Install its separate lockfile with `npm ci --prefix backend`. Set up the function on the same project as Firebase Auth and Firestore. Set `EXPO_PUBLIC_MFIT_PLANNER_URL` to the HTTPS function endpoint and rebuild. Only verified accounts can use this endpoint. The example permits 40 calls per UID per UTC day. It uses a fixed provider endpoint and does not log prompts. Cloud services can incur operator charges. No deployment is performed by the client.

Before enabling cloud features, review usage controls, model availability, App Check, CORS for web, privacy consent for prompts, photos and fitness data, data retention and deletion, and provider costs. Limit Firestore access to each authenticated user's own users/{uid} record. Deny client access to plannerUsage. Verify rules in an emulator before connecting production clients. Do not deploy an unreviewed backend or overwrite existing project rules.

## Validation and release

Run `npx expo install --check`, `npm test`, and `npx expo export --platform ios --platform android --platform web`. These exports are JavaScript and assets. Signing and physical-device testing are separate. Before distribution, assign bundle/package identifiers, review all media and instructions, test real accounts, offline relaunch, small screens, audio, camera, notifications and sharing, and finish privacy disclosures. Existing application images on remote URLs need review before publishing.

## Asset credits

- 143 synthetic MP4 demonstrations from [Workout Free Videos v2.2.0](https://github.com/namnq/workout-free-videos/tree/v2.2.0), CC0. The license is in assets/demos/LICENSE.
- Additional human clips via [wger](https://wger.de/), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The wg-prefixed videos and thumbnails are adaptations, resized, muted and transcoded, distributed under the same license. See src/data/wger.js for author and source URLs. Instructions from wger have formatting removed and retain their stated CC license. License IDs 1, 2, 3 indicate CC BY-SA 3.0, CC BY-SA 4.0 and CC0 respectively. Each exercise also shows attribution in the app.
- Additional written data only from [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), Unlicense. Its third-party images are not used.
