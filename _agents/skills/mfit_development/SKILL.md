---
name: mfit_development
description: Extremely detailed technical and design guidelines for developing the Mfit AI Fitness & Nutrition App based on past learnings.
---

# Mfit Development Skill Reference

This skill document defines the comprehensive architectural decisions, design language, user preferences, and engineering patterns learned over the lifespan of Mfit. Any Antigravity agent or developer working on this codebase should adhere strictly to these guidelines.

## 🎨 1. Design System & Aesthetics (The "Premium Dark" Look)
The app must evoke a "State of the Art", premium, and high-performance aesthetic. MVP or generic styling is unacceptable.

### Color Palette Constraints
- **Background**: `#051317` (Deep Obsidian - Never use pure black `#000` for backgrounds outside of shadows.)
- **Primary/Accent**: `#39FF14` (Vibrant Neon Green - Used to indicate active states, progression, confirmation, and major CTA buttons.)
- **Surface Layer 1**: `#0F2125` (Dark Teal Glass)
- **Surface Layer 2 (Lighter)**: `#111E22`
- **Error/Destructive**: `#FF6B6B` or `#EF5350`
- **Warning**: `#FFB74D`
- **Standard Macronutrient Colors**: 
    - **Protein**: `#9E86C6` (Lavender)
    - **Carbs**: `#FF7043` (Coral/Pulse)
    - **Fat**: `#FFCA28` (Amber)

### Layout & Component Rules
- **Glassmorphism**: When building cards, heavily favor transparent overlapping surfaces. Use `backgroundColor: 'rgba(15,33,37,0.6)'` paired with a subtle border `borderWidth: 1`, `borderColor: 'rgba(255,255,255,0.05)'` to separate foreground from background.
- **Corner Radii** (Strict Scaling):
    - Small badges/chips/inputs: `12px` or `16px`
    - Standard UI Cards (like Meal Cards): `24px`
    - Large Hero Elements (like the Home Dashboard Ring or Workout Start Card): `32px` to `36px`
- **Spacing / Margins**: Prefer `20px` or `24px` for container padding edges.

### Typography
- **Core Font Family**: The app heavily utilizes `Lexend` font faces (e.g., `Lexend_700Bold`, `Lexend_900Black`) for strong hero statements, numbers, and main headers.
- **Sizes**:
    - Value/Hero Numbers: `40px` to `56px`, `fontWeight: '900'`
    - Headings: `22px` to `28px`
    - Body Text: `13px` to `16px`, using `Colors.textSecondary` (`#9E9E9E`) or `Colors.textTertiary` (`#757575`).

### Animations & Haptics
- Every interactive element or action completion must feel *alive*.
- **Haptics** (`expo-haptics`):
    - **Light Impact**: Micro-interactions (e.g., ticking off a small checkbox, logging water).
    - **Medium Impact**: Significant standard actions (e.g., navigation, taking a photo scanner).
    - **Success Notification**: Completing a heavy async task (e.g., AI returned the plan, workout finished).
- **Animations** (`Animated` API): Required for complex visual indicators (e.g., the scanning laser in `FoodScannerScreen.js` sweeping across the camera frame).

---

## 🧠 2. Deep AI Integration Patterns (Google Gemini)
Mfit is distinctly powered by Gemini.

- **No Mocks / No Fake Data Allowed**: Past mistakes included building completely fake response strings. Mfit *must* actually process images/text via live endpoints.
- **Model Standard**:
  - Use `Gemini 2.5 Flash` for text-based heavy JSON generation (Diet/Workout Plan formulation).
  - Use `Gemini Vision` (via Base64 processing) for camera interactions (like identifying food).
- **Response Shape Constraint**: You must forcefully prompt Gemini to return extremely strict, raw JSON structures without backticks or markdown injection by adding `'Respond ONLY with a raw, valid JSON object.'` to system prompts.
- **AI Plan Generation Flow**:
  - Respect the user's choice: Only generate an AI plan when the user explicitly chooses "AI-Generated Plan" in `PlanTypeScreen`. "Custom Plan" defaults strictly to navigating straight to the dashboard.
- **Rate Limit & Retry Handling**: Expect `429 Too Many Requests`. The UI must capture this explicitly and offer a gentle "Rate limited. Will retry later" status instead of crashing the app context.

---

## 💾 3. State Management & Architecture
Mfit orchestrates state primarily via React Context wrapping the navigation tree. Avoid Redux or external state engines unless requested.

### Current Context Mapping:
1. **`AuthContext` (Firebase)**
   - Manages login, logout, account creation, and user entity.
   - **Crucial Account Deletion Gotcha**: Trigerring `deleteUser()` can throw `auth/requires-recent-login`. Catch this exact string! The user *must* be prompted to re-authenticate with their password via a prompt before permanent deletion is allowed to securely remove their data from Firebase.
   
2. **`FoodLogContext`**
   - Handles `AsyncStorage` dictionary indexing for ingested foods (`logs`) and liquid intake (`waterLogs`).
   - Standard structure: Keys are `"YYYY-MM-DD"`. Items must have standard macronutrients mapped to grams, and micronutrients mapped locally.

3. **`WorkoutLogContext`**
   - Stores completed workout timestamps and sets.
   - **Personal Record Calculation**: PR extraction logic MUST scan against `session.maxSetWeight`. *Do not* average weights or include empty warmup sets. The UI strictly tracks absolute maximal weight moved per exercise.

4. **`OnboardingContext`**
   - Holds raw user physical telemetry (age, height, weight, activity multiplier).
   - Serves as the persistence layer for the `prefs.generatedPlan` block shipped down from Gemini, containing the 7-day `workoutPlan` and dynamic `mealPlan`.

---

## ⏱ 4. Crucial Time & Date Handling Rules
Date calculation drift is a major recurring bug source in fitness apps tracking streaks or timelines.

- **The Timestamp Midnight Rule**: **Always** index items by a strict `"YYYY-MM-DD"` string built via `.split('T')[0]`.
- **"Trained Yesterday" Bug**: Never use blind JavaScript Date milliseconds subtraction crossing midnight (e.g. subtracting 24 hours). Compare the `"YYYY-MM-DD"` string values to check "yesterday" or "today".
- **Resetting Date Pointers**: When selecting an older/upcoming date from the UI week strip, force unmount/reset the React tree if navigating between same-day models. Example: Passing a `key={Math.random()}` or `reset: Date.now()` in `navigation.navigate` parameters to force child screens to refresh state from Context hooks.

---

## 📐 5. Component Construction Quirks
- **Icons**: Utilize `@expo/vector-icons` targeting the `Ionicons` family exclusively. Use standard line icons ending in `-outline` for unselected states and filled forms for active states.
- **SVG Branding**: For competitor references or specific company logos, find precise SVG layouts parsed via `react-native-svg`.
- **Dashboard Synchronization**: The `DashboardScreen.js` relies strictly on iterating local memory. Variable values (like tracking completed sets) must synchronously bounce against `logs.some(l => l.date === todayStr)` to instantly reveal "DONE" checkmarks without pulling-to-refresh.

---

## 🔒 6. Security & Best Practices
- **API Keys**: Keys like `GEMINI_API_KEY` must never be hardcoded into the component layer in a genuine production environment. Always map them backwards to `.env` or Firebase Cloud secrets if requested during audit phases.
- **Git Push Protection**: Always double-check source trees for accidental plaintext API key spillage before executing `git commit` commands for the `TextCraftPro` or `Mfit` repositories. Ensure `.gitignore` is heavily enforced.
