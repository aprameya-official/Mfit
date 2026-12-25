/**
 * Gemini AI Service for Mfit
 * Generates personalized workout and meal plans using Google's Gemini 2.5 Flash API.
 */

import Constants from 'expo-constants';
import { getExerciseByName, getAllExerciseNames } from './exerciseDbService';

const GEMINI_API_KEY = Constants.expoConfig?.extra?.geminiApiKey;
const GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

/**
 * Build the expert-level system prompt for Gemini
 */
function buildPrompt(prefs, dbList) {
    const {
        gender, experience, frequency, goal, location, focusAreas,
        age, height, weight, goalWeight, diet, allergies,
        workoutDays, workoutDuration, country, regionalDiet,
    } = prefs;

    // Map duration codes to actual minutes
    const durationMap = {
        quick: '15-20 minutes',
        short: '20-40 minutes',
        standard: '40-60 minutes',
        long: '60-90 minutes',
    };
    const durationStr = durationMap[workoutDuration] || '40-60 minutes';

    // Map location codes
    const locationMap = {
        large_gym: 'a fully-equipped commercial gym with all machines, barbells, cables, and dumbbells',
        small_gym: 'a small gym with basic equipment (dumbbells, a bench, a cable machine, a few machines)',
        home_gym: 'a home gym with dumbbells, a bench, resistance bands, and possibly a pull-up bar',
        bodyweight: 'no equipment — bodyweight exercises only',
    };
    const locationStr = locationMap[location] || 'a fully-equipped gym';

    // Map goal codes
    const goalMap = {
        fitness: 'improve overall fitness, cardiovascular health, and general well-being',
        stronger: 'build maximal strength and increase compound lift numbers',
        lean: 'get lean, reduce body fat percentage, and achieve visible muscle definition',
        bulk: 'maximize muscle hypertrophy and gain lean mass',
    };
    const goalStr = goalMap[goal] || 'improve overall fitness';

    // Map experience codes
    const expMap = {
        beginner: 'Beginner (less than 1 year of training)',
        intermediate: 'Intermediate (1-2 years of consistent training)',
        advanced: 'Advanced (more than 2 years of serious training)',
    };
    const expStr = expMap[experience] || 'Intermediate';

    const focusStr = focusAreas && focusAreas.length > 0
        ? focusAreas.join(', ')
        : 'full body';

    const allergyStr = allergies && allergies.length > 0 && !allergies.includes('none')
        ? `STRICT EXCLUSIONS (allergies): ${allergies.join(', ')}. Do NOT include any food containing these ingredients.`
        : 'No food allergies.';

    return `You are an elite-level certified personal trainer (CSCS, NASM-CPT) and registered sports dietitian (ISSN-CISSN) with 15+ years of experience training professional athletes and physique competitors. You create plans that are better than any fitness app on the market.

GENERATE A COMPLETE, PERSONALIZED WEEKLY FITNESS PLAN for this client:

═══ CLIENT PROFILE ═══
• Gender: ${gender || 'Not specified'}
• Age: ${age} years
• Height: ${height} cm
• Current Weight: ${weight} kg
• Goal Weight: ${goalWeight} kg
• Experience Level: ${expStr}
• Current Training Frequency: ${frequency || 'Not specified'}

═══ TRAINING GOALS ═══
• Primary Goal: ${goalStr}
• Focus Areas: ${focusStr}
• Available Equipment: ${locationStr}
• Training Days: ${workoutDays} days per week
• Session Duration: ${durationStr}

═══ NUTRITION PROFILE ═══
• Dietary Preference: ${diet}
• Country of Residence: ${country}
• Prefer Regional Food: ${regionalDiet ? 'YES' : 'NO'}
• ${allergyStr}

═══ OUTPUT INSTRUCTIONS ═══
Return ONLY a valid JSON object (no markdown, no code blocks, no explanation text) with this EXACT structure:

{
  "summary": {
    "workoutsPerWeek": <number>,
    "avgDurationMinutes": <number>,
    "planName": "<creative plan name>"
  },
  "dailyTargets": {
    "calories": <number>,
    "protein": <number>,
    "carbs": <number>,
    "fat": <number>,
    "fiber": <number>,
    "sugar": <number>,
    "sodium": <number>,
    "calcium": <number>,
    "vitaminD": <number>,
    "vitaminC": <number>,
    "iron": <number>,
    "potassium": <number>,
    "magnesium": <number>,
    "zinc": <number>,
    "waterLiters": <number>,
    "steps": <number>,
    "activeMinutes": <number>
  },
  "workoutPlan": [
    {
      "day": "Day 1",
      "title": "<Muscle group or theme, e.g. Push Day / Upper Body Power>",
      "warmup": "<3-5 min warmup description>",
      "exercises": [
        {
          "name": "<primary exercise name for fully-equipped gym>",
          "reps": "<exact prescribed weight & reps based on user strength profile, e.g. '15kg x 10' or 'Bodyweight x 15'>",
          "rest": "<rest period, e.g. '60-90 sec'>",
          "notes": "<coaching cue or tip>",
          "muscleGroup": "<primary muscle group>",
          "suggestedWeight": "<weight string, e.g. '15kg' or '20lbs'>",
          "setsScaling": {
            "beginner": <number>,
            "intermediate": <number>,
            "advanced": <number>
          },
          "locationAlternatives": {
            "large_gym": "<exercise name for fully-equipped gym>",
            "small_gym": "<exercise name for basic gym>",
            "home_gym": "<exercise name for dumbbells and bench>",
            "bodyweight": "<exercise name for no equipment>"
          }
        }
      ],
      "cooldown": "<cool-down description>"
    }
  ],
  "mealPlan": {
    "dailyCalories": <number>,
    "days": [
      {
        "day": "Day 1",
        "meals": [
          {
            "meal": "<Breakfast / Lunch / Dinner / Snack>",
            "name": "<appetizing meal name>",
            "ingredients": ["<ingredient 1>", "<ingredient 2>"],
            "calories": <number>,
            "protein": <number>,
            "carbs": <number>,
            "fat": <number>,
            "prepTime": "<e.g. 15 min>"
          }
        ]
      }
    ]
  }
}

═══ CRITICAL QUALITY REQUIREMENTS ═══
1. WORKOUT PLAN must include EXACTLY 7 days. This 7-day plan represents a WEEKLY SPLIT that the user will repeat consistently week-over-week for PROGRESSIVE OVERLOAD. If the user requested less than 7 days, designate the remaining days as Active Recovery or Rest.
2. Every day MUST include EXACTLY 6 exercises so the app can scale them down based on Time settings.
3. EXERCISE SELECTION IS STRICT. You MUST ONLY select exercises from the APPROVED EXERCISES LIST below. The names of the exercises in your JSON response ("name" and "locationAlternatives" names) MUST EXACTLY MATCH the names provided in the list character-for-character. Do not invent any exercises.
4. "reps" MUST include your exact prescribed starting weight directly inside the string based on their gender, weight, and experience (e.g., if beginner male doing dumbbell curls: '10kg x 12'). For bodyweight moves use 'Bodyweight x 15'.
5. "suggestedWeight" MUST be exactly the weight you prescribed in the reps string (e.g. '10kg') so the UI can parse it.
6. You must provide valid integer values for all 3 levels in "setsScaling" (e.g., beginner: 2, intermediate: 3, advanced: 4).
7. You must provide a valid exercise name for all 4 environments in "locationAlternatives", adjusting the movement pattern if the equipment isn't mechanically available, but EVERY alternative name MUST ALSO come strictly from the APPROVED EXERCISES LIST.
8. MEAL PLAN must strictly follow the "${diet}" dietary preference and must provide a full 7 DAYS of varied meals. Variety across the 7 days is paramount.

[APPROVED EXERCISES LIST]:
${dbList}

8. ${allergyStr}
9. Meals must be practical, delicious, and easy to prepare (most under 30 min)

═══ MANDATORY: ACCURATE dailyTargets CALCULATION ═══
You MUST calculate dailyTargets using this EXACT method:
- Step 1: BMR using Mifflin-St Jeor: Males = 10×weight(kg) + 6.25×height(cm) - 5×age + 5, Females = 10×weight(kg) + 6.25×height(cm) - 5×age - 161
- Step 2: TDEE = BMR × activity multiplier (1-2 days: 1.375, 3-5 days: 1.55, 6-7 days: 1.725)
- Step 3: Adjust for goal: "lean"/cut = TDEE - 500, "bulk"/gain = TDEE + 400, "stronger" = TDEE + 200, "fitness"/maintain = TDEE
- Step 4: Set protein = 2g per kg bodyweight for lean/stronger, 1.6g for bulk, 1.4g for fitness
- Step 5: Set fat = 25-30% of calories, carbs = remaining calories
- Step 6: dailyTargets.calories MUST EQUAL mealPlan.dailyCalories — they are the SAME number
- Step 7: The sum of all meal calories in mealPlan.meals MUST equal dailyTargets.calories (±50 cal)
- Step 8: waterLiters = bodyweight(kg) × 0.033 + 0.5 if active; steps = 10000 for lean, 8000 otherwise; activeMinutes = workout duration
- Step 9: fiber = 14g per 1000 cal, sugar = max 10% of cal / 4, sodium = 2300mg, calcium = 1000mg
- Step 10: Set athlete-optimized micronutrient targets: Vitamin D = 1000-2000 IU, Vitamin C = 200-500mg, Iron = 18mg (females) / 8mg (males), Potassium = 3500-4700mg, Magnesium = 400-450mg, Zinc = 11-15mg.

ALL dailyTargets fields are MANDATORY — calories, protein, carbs, fat, fiber, sugar, sodium, calcium, vitaminD, vitaminC, iron, potassium, magnesium, zinc, waterLiters, steps, activeMinutes. Do NOT skip any.

7. Make the plan SPECIFIC — real exercise names, exact sets/reps, real food with portions
8. ${regionalDiet ? `CULTURAL RELEVANCE: Prioritize traditional and common regional foods from ${country}. Ingredients and meals should be easily found and recognizable in ${country}.` : `GEOGRAPHIC RELEVANCE: Ensure ingredients are commonly available in ${country}.`}
9. This plan should be SIGNIFICANTLY better than generic app-generated plans

RESPOND WITH ONLY THE JSON. NO OTHER TEXT.`;
}

/**
 * Call the Gemini API to generate a personalized fitness plan.
 * Includes retry logic with exponential backoff.
 * @param {object} prefs - All user preferences from OnboardingContext
 * @returns {Promise<object>} - Parsed plan object
 */
export async function generatePlan(prefs) {
    const dbList = await getAllExerciseNames();
    const prompt = buildPrompt(prefs, dbList);
    const MAX_RETRIES = 2;
    let lastError = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            if (attempt > 0) {
                // Exponential backoff: 2s, 4s
                const delay = Math.pow(2, attempt) * 1000;
                console.log(`Retry attempt ${attempt} after ${delay}ms...`);
                await new Promise(r => setTimeout(r, delay));
            }

            console.log(`[GeminiService] Calling API (attempt ${attempt + 1}/${MAX_RETRIES + 1})...`);

            const response = await fetch(GEMINI_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [{ text: prompt }],
                        },
                    ],
                    generationConfig: {
                        temperature: 0.7,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 16384,
                        responseMimeType: 'application/json',
                        thinkingConfig: {
                            thinkingBudget: 0,
                        },
                    },
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`[GeminiService] API error ${response.status}:`, errorText);

                // If rate limited (429), throw immediately so user can see retry button
                if (response.status === 429) {
                    throw new Error('429 Rate limit exceeded');
                }
                // For 503/500, retry
                if ((response.status >= 500 || response.status === 503) && attempt < MAX_RETRIES) {
                    lastError = new Error(`Gemini API returned ${response.status}`);
                    continue;
                }
                throw new Error(`Gemini API returned ${response.status}: ${errorText.substring(0, 200)}`);
            }

            const data = await response.json();

            // Check for blocked / no candidates
            if (!data.candidates || data.candidates.length === 0) {
                console.error('[GeminiService] No candidates in response:', JSON.stringify(data).substring(0, 500));
                if (data.promptFeedback?.blockReason) {
                    throw new Error(`Request blocked: ${data.promptFeedback.blockReason}`);
                }
                throw new Error('No candidates in Gemini response');
            }

            // Check finish reason
            const candidate = data.candidates[0];
            const finishReason = candidate.finishReason;
            console.log('[GeminiService] Finish reason:', finishReason);

            // Extract the text content — handle multi-part responses (Gemini 2.5 may return thought + text parts)
            const parts = candidate?.content?.parts || [];
            const textContent = parts
                .filter(p => p.text && !p.thought)
                .map(p => p.text)
                .join('');
            if (!textContent) {
                console.error('[GeminiService] No text in candidate parts:', JSON.stringify(parts).substring(0, 500));
                if (attempt < MAX_RETRIES) {
                    lastError = new Error('Empty response from Gemini');
                    continue;
                }
                throw new Error('No content in Gemini response');
            }

            console.log('[GeminiService] Response length:', textContent.length, 'chars');

            // Parse the JSON from the response
            let cleanedText = textContent.trim();
            // Remove markdown code block wrappers if present
            if (cleanedText.startsWith('```json')) {
                cleanedText = cleanedText.slice(7);
            }
            if (cleanedText.startsWith('```')) {
                cleanedText = cleanedText.slice(3);
            }
            if (cleanedText.endsWith('```')) {
                cleanedText = cleanedText.slice(0, -3);
            }
            cleanedText = cleanedText.trim();

            let plan;
            try {
                plan = JSON.parse(cleanedText);
            } catch (parseError) {
                console.error('[GeminiService] JSON parse failed, text starts with:', cleanedText.substring(0, 200));
                console.error('[GeminiService] JSON parse failed, text ends with:', cleanedText.substring(cleanedText.length - 200));

                // If truncated (MAX_TOKENS hit or STOP not reached), retry with shorter prompt
                if (finishReason === 'MAX_TOKENS' || finishReason === 'LENGTH') {
                    console.warn('[GeminiService] Response was truncated! Retrying...');
                    if (attempt < MAX_RETRIES) {
                        lastError = new Error('Response was truncated');
                        continue;
                    }
                }

                throw new Error('Failed to parse AI response as JSON');
            }

            // Validate the plan has the expected structure
            if (!plan.summary || !plan.workoutPlan || !plan.mealPlan) {
                console.warn('[GeminiService] Plan is missing expected fields:', Object.keys(plan));
                // Still return it — partial plans are better than no plans
            }

            // [ExerciseDB] Post-process to attach cached URLs and instructions
            try {
                if (plan.workoutPlan && Array.isArray(plan.workoutPlan)) {
                    for (const day of plan.workoutPlan) {
                        if (day.exercises && Array.isArray(day.exercises)) {
                            for (let i = 0; i < day.exercises.length; i++) {
                                const ex = day.exercises[i];
                                const match = await getExerciseByName(ex.name);
                                if (match) {
                                    ex.exerciseDbData = match; // Expose full matched object
                                    ex.gifUrl = match.gifUrl;  // Direct shortcut for UI
                                }
                            }
                        }
                    }
                }
            } catch (postErr) {
                console.error('[GeminiService] Error attaching ExerciseDB data:', postErr);
            }

            console.log('[GeminiService] Plan generated successfully!');
            return plan;

        } catch (error) {
            lastError = error;
            // Only retry on non-user-facing errors
            if (error.message.includes('429') || attempt >= MAX_RETRIES) {
                throw error;
            }
            console.warn(`[GeminiService] Attempt ${attempt + 1} failed:`, error.message);
        }
    }

    // Should not reach here, but just in case
    throw lastError || new Error('Failed to generate plan after all retries');
}

/**
 * Build a lighter prompt for daily plan regeneration.
 * Takes workout history and the base plan to produce today's workout + meals.
 */
function buildDailyPrompt(prefs, history, dbList) {
    const plan = prefs.generatedPlan;
    const targets = plan?.dailyTargets || {};
    const workoutDays = prefs.workoutDays || 3;

    // Summarise recent workout history (last 7 entries)
    const recentWorkouts = (history || []).slice(0, 7).map(w =>
        `${w.date}: ${w.workoutName} (${w.durationMin}min, muscles: ${(w.muscleGroups || []).join(', ')})`
    ).join('\n') || 'No recent workouts logged.';

    // Previous meal names to avoid repetition
    const prevMeals = plan?.mealPlan?.days 
        ? plan.mealPlan.days.flatMap(d => d.meals || []).map(m => m.name).join(', ')
        : (plan?.mealPlan?.meals?.map(m => m.name).join(', ') || 'None');

    const { gender, age, height, weight, goal, diet, allergies, location, workoutDuration, country, regionalDiet } = prefs;

    const durationMap = { quick: '15-20 min', short: '20-40 min', standard: '40-60 min', long: '60-90 min' };
    const durationStr = durationMap[workoutDuration] || '40-60 min';

    const locationMap = {
        large_gym: 'fully-equipped gym',
        small_gym: 'small gym with basic equipment',
        home_gym: 'home gym with dumbbells/bench/bands',
        bodyweight: 'bodyweight only',
    };
    const locationStr = locationMap[location] || 'gym';

    const allergyStr = allergies && allergies.length > 0 && !allergies.includes('none')
        ? `STRICT EXCLUSIONS: ${allergies.join(', ')}.`
        : 'No food allergies.';

    return `You are an elite personal trainer and sports dietitian. Generate TODAY's personalized workout and meal plan.

═══ CLIENT ═══
Gender: ${gender || 'Not specified'}, Age: ${age}, Height: ${height}cm, Weight: ${weight}kg
Goal: ${goal}, Diet: ${diet}, Equipment: ${locationStr}, Session: ${durationStr}
${allergyStr}
Country: ${country}, Regional food: ${regionalDiet ? 'YES' : 'NO'}

═══ DAILY TARGETS (from their base plan) ═══
Calories: ${targets.calories || 2200}, Protein: ${targets.protein || 150}g, Carbs: ${targets.carbs || 250}g, Fat: ${targets.fat || 70}g
Micros: Fiber: ${targets.fiber || 30}g, Sugar: ${targets.sugar || 50}g, Sodium: ${targets.sodium || 2300}mg, Calcium: ${targets.calcium || 1000}mg, Vitamin D: ${targets.vitaminD || 1000}IU, Vitamin C: ${targets.vitaminC || 200}mg, Iron: ${targets.iron || 15}mg, Potassium: ${targets.potassium || 3500}mg, Magnesium: ${targets.magnesium || 400}mg, Zinc: ${targets.zinc || 11}mg

═══ RECENT WORKOUT HISTORY (last 7 days) ═══
${recentWorkouts}

═══ PREVIOUS MEALS (avoid exact repeats) ═══
${prevMeals}

═══ INSTRUCTIONS ═══
1. Based on the workout history, decide which muscle groups to train TODAY. Ensure proper recovery — do NOT repeat a muscle group worked in the last 48 hours unless it's an active recovery day.
2. If the user has already trained ${workoutDays} times this week, make today a REST DAY (set isRestDay to true).
3. EXERCISE SELECTION IS STRICT. You MUST ONLY select exercises from the APPROVED EXERCISES LIST below. The exact string from the list must be used.
4. Generate 4-5 meals that hit the daily calorie/macro targets. Vary the meals from previous ones.
5. ${regionalDiet ? `Use regional foods from ${country}.` : `Use foods available in ${country}.`}

[APPROVED EXERCISES LIST]:
${dbList}

Return ONLY a valid JSON object with this structure:
{
  "isRestDay": <boolean>,
  "todayWorkout": {
    "title": "<e.g. Upper Body Push>",
    "warmup": "<warmup description>",
    "exercises": [
      {
        "name": "<exercise name>",
        "sets": <number>,
        "reps": "<rep range>",
        "rest": "<rest period>",
        "notes": "<coaching cue>",
        "muscleGroup": "<primary muscle>"
      }
    ],
    "cooldown": "<cooldown description>",
    "estimatedDurationMin": <number>,
    "estimatedCaloriesBurned": <number>
  },
  "todayMeals": [
    {
      "meal": "<Breakfast/Lunch/Dinner/Snack>",
      "name": "<meal name>",
      "ingredients": ["<ingredient 1>", "<ingredient 2>"],
      "calories": <number>,
      "protein": <number>,
      "carbs": <number>,
      "fat": <number>,
      "prepTime": "<e.g. 15 min>"
    }
  ]
}

If isRestDay is true, set todayWorkout to null but STILL provide todayMeals.
RESPOND WITH ONLY THE JSON.`;
}

/**
 * Generate today's workout + meal plan using workout history.
 * @param {object} prefs - User preferences from OnboardingContext
 * @param {Array} history - Recent workout logs from WorkoutLogContext
 * @returns {Promise<object>} - { isRestDay, todayWorkout, todayMeals }
 */
export async function generateDailyPlan(prefs, history) {
    const dbList = await getAllExerciseNames();
    const prompt = buildDailyPrompt(prefs, history, dbList);
    const MAX_RETRIES = 2;
    let lastError = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            if (attempt > 0) {
                const delay = Math.pow(2, attempt) * 1000;
                console.log(`[GeminiService][Daily] Retry ${attempt} after ${delay}ms...`);
                await new Promise(r => setTimeout(r, delay));
            }

            console.log(`[GeminiService][Daily] Calling API (attempt ${attempt + 1})...`);

            const response = await fetch(GEMINI_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.8,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 8192,
                        responseMimeType: 'application/json',
                        thinkingConfig: { thinkingBudget: 0 },
                    },
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`[GeminiService][Daily] API error ${response.status}:`, errorText);
                if (response.status === 429) throw new Error('429 Rate limit exceeded');
                if (response.status >= 500 && attempt < MAX_RETRIES) {
                    lastError = new Error(`API returned ${response.status}`);
                    continue;
                }
                throw new Error(`API returned ${response.status}`);
            }

            const data = await response.json();
            const candidate = data?.candidates?.[0];
            if (!candidate) throw new Error('No candidates in response');

            const parts = candidate?.content?.parts || [];
            const textContent = parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
            if (!textContent) {
                if (attempt < MAX_RETRIES) { lastError = new Error('Empty response'); continue; }
                throw new Error('No content in response');
            }

            let cleanedText = textContent.trim();
            if (cleanedText.startsWith('```json')) cleanedText = cleanedText.slice(7);
            if (cleanedText.startsWith('```')) cleanedText = cleanedText.slice(3);
            if (cleanedText.endsWith('```')) cleanedText = cleanedText.slice(0, -3);
            cleanedText = cleanedText.trim();

            const dailyPlan = JSON.parse(cleanedText);
            
            // [ExerciseDB] Post-process to attach cached URLs
            try {
                if (dailyPlan.todayWorkout && dailyPlan.todayWorkout.exercises) {
                    for (let i = 0; i < dailyPlan.todayWorkout.exercises.length; i++) {
                        const ex = dailyPlan.todayWorkout.exercises[i];
                        const match = await getExerciseByName(ex.name);
                        if (match) {
                            ex.exerciseDbData = match;
                            ex.gifUrl = match.gifUrl;
                        }
                    }
                }
            } catch (postErr) {
                console.error('[GeminiService][Daily] Error attaching ExerciseDB data:', postErr);
            }

            console.log('[GeminiService][Daily] Plan generated successfully!');
            return dailyPlan;

        } catch (error) {
            lastError = error;
            if (error.message.includes('429') || attempt >= MAX_RETRIES) throw error;
            console.warn(`[GeminiService][Daily] Attempt ${attempt + 1} failed:`, error.message);
        }
    }
    throw lastError || new Error('Failed to generate daily plan');
}

/**
 * Analyze a food item using Gemini AI.
 * Returns nutritional info per 100g matching our food database schema.
 * @param {string} foodName - Name of the food to analyze
 * @returns {Promise<object>} - Food object with all nutritional fields
 */
export async function analyzeFood(foodName) {
    const prompt = `You are a certified nutritionist and USDA database expert. Analyze "${foodName}" and return its nutritional information per 100 grams.

Return ONLY a valid JSON object with EXACTLY these fields:
{
  "name": "Proper Capitalized Food Name",
  "calories": 0,
  "protein": 0,
  "carbs": 0,
  "fat": 0,
  "fiber": 0,
  "sugar": 0,
  "sodium": 0,
  "calcium": 0,
  "vitaminD": 0,
  "vitaminC": 0,
  "iron": 0,
  "potassium": 0,
  "magnesium": 0,
  "zinc": 0,
  "category": "meals",
  "icon": "restaurant",
  "harmfulIngredients": []
}

RULES:
1. "category" MUST be one of: protein, carbs, fruits, vegetables, dairy, nuts, meals, snacks, beverages, supplements.
2. "icon" MUST be one of: restaurant, fish, egg, leaf, nutrition, cafe, water, cube, flask, beer.
3. All nutritional values must be numbers (integers or floats).
4. "harmfulIngredients" MUST be an array of strings listing potentially unhealthy or harmful ingredients commonly found in this food (e.g., ["MSG", "Palm Oil", "High Fructose Corn Syrup", "Artificial Colors"]). Leave empty if it is a whole, healthy food (like an Apple or Chicken Breast).
5. Return ONLY the JSON object. Do not wrap in markdown or explain.`;

    const MAX_RETRIES = 1;
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            console.log(`[GeminiService][Food] Attempt ${attempt + 1} for "${foodName}"`);
            const response = await fetch(GEMINI_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.1,
                        maxOutputTokens: 2048,
                        responseMimeType: 'application/json',
                    },
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Gemini API error ${response.status}: ${errText}`);
            }

            const data = await response.json();
            const parts = data?.candidates?.[0]?.content?.parts || [];
            const textContent = parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
            if (!textContent) throw new Error('Empty response from Gemini');

            const foodData = JSON.parse(textContent);

            // Validate required fields
            if (!foodData.name || typeof foodData.calories !== 'number') {
                throw new Error('Invalid food data structure from AI');
            }

            console.log(`[GeminiService][Food] Success: ${foodData.name} - ${foodData.calories} kcal`);

            // Ensure all micro fields exist with defaults
            return {
                fiber: 0, sugar: 0, sodium: 0, calcium: 0, vitaminD: 0,
                vitaminC: 0, iron: 0, potassium: 0, magnesium: 0, zinc: 0,
                icon: 'restaurant',
                category: 'meals',
                ...foodData,
                isAIGenerated: true,
            };

        } catch (error) {
            lastError = error;
            console.warn(`[GeminiService][Food] Attempt ${attempt + 1} failed:`, error.message);
            if (attempt >= MAX_RETRIES) throw error;
            // Wait a bit before retry
            await new Promise(r => setTimeout(r, 1000));
        }
    }
    throw lastError || new Error('Failed to analyze food');
}

/**
 * Analyze a food item from an image (Base64) using Gemini 2.5 Flash Vision capabilities.
 * Returns nutritional info per 100g (or estimated serving size) matching our food schema.
 * @param {string} base64Image - The raw base64 string of the captured food photo.
 * @returns {Promise<object>} - Food object with all nutritional fields
 */
export async function analyzeFoodImage(base64Image) {
    const prompt = `You are an elite sports nutritionist and AI vision expert. Analyze this image of food and extract its detailed nutritional metadata. Estimate the actual portion size shown in the image and provide the macros for that specific serving.

Return ONLY a valid JSON object with EXACTLY these fields:
{
  "name": "Proper Capitalized Food Name",
  "calories": 0,
  "protein": 0,
  "carbs": 0,
  "fat": 0,
  "fiber": 0,
  "sugar": 0,
  "sodium": 0,
  "calcium": 0,
  "vitaminD": 0,
  "vitaminC": 0,
  "iron": 0,
  "potassium": 0,
  "magnesium": 0,
  "zinc": 0,
  "category": "meals",
  "icon": "restaurant",
  "servingSize": "e.g., 1 bowl (350g) or 1 plate",
  "harmfulIngredients": []
}

RULES:
1. "category" MUST be one of: protein, carbs, fruits, vegetables, dairy, nuts, meals, snacks, beverages, supplements.
2. "icon" MUST be one of: restaurant, fish, egg, leaf, nutrition, cafe, water, cube, flask, beer.
3. All nutritional values must be numbers (integers or floats).
4. If you see harmful ingredients (deep fried oil, excessive artificial syrups), list them.
5. Return ONLY the JSON object. Do not wrap in markdown or explain.`;

    const MAX_RETRIES = 1;
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            console.log(`[GeminiService][Vision] Attempt ${attempt + 1} analyzing food image...`);
            const response = await fetch(GEMINI_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [
                                { text: prompt },
                                {
                                    inlineData: {
                                        mimeType: 'image/jpeg',
                                        data: base64Image
                                    }
                                }
                            ]
                        }
                    ],
                    generationConfig: {
                        temperature: 0.2, // Slightly higher to allow creative identification of complex meals
                        maxOutputTokens: 2048,
                        responseMimeType: 'application/json',
                    },
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Gemini Vision API error ${response.status}: ${errText}`);
            }

            const data = await response.json();
            const parts = data?.candidates?.[0]?.content?.parts || [];
            const textContent = parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
            if (!textContent) throw new Error('Empty response from Gemini Vision');

            const foodData = JSON.parse(textContent);

            // Validate required fields
            if (!foodData.name || typeof foodData.calories !== 'number') {
                throw new Error('Invalid vision data structure from AI');
            }

            console.log(`[GeminiService][Vision] Success: ${foodData.name} - ${foodData.calories} kcal`);

            // Ensure all micro fields exist with defaults
            return {
                fiber: 0, sugar: 0, sodium: 0, calcium: 0, vitaminD: 0,
                vitaminC: 0, iron: 0, potassium: 0, magnesium: 0, zinc: 0,
                icon: 'restaurant',
                category: 'meals',
                servingSize: '1 serving',
                ...foodData,
                isAIGenerated: true,
                isScanned: true,
            };

        } catch (error) {
            lastError = error;
            console.warn(`[GeminiService][Vision] Attempt ${attempt + 1} failed:`, error.message);
            if (attempt >= MAX_RETRIES) throw error;
            await new Promise(r => setTimeout(r, 1000));
        }
    }
    throw lastError || new Error('Failed to analyze food image');
}

/**
 * High-speed real-time food identification for HUD overlay.
 * Optimized for frequent calls during live camera preview.
 * @param {string} base64Image - Low-res base64 frame
 * @returns {Promise<object>} - { name: string, calories: number }
 */
export async function analyzeFoodRealtime(base64Image) {
    const prompt = `Identify the main food item in this image. 
    Return ONLY a valid JSON object: {"name": "Food Name", "calories": approximate_kcal_per_100g}.
    Be extremely concise. If no food is clear, return {"name": null, "calories": 0}.`;

    try {
        const response = await fetch(GEMINI_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        { inlineData: { mimeType: 'image/jpeg', data: base64Image } }
                    ]
                }],
                generationConfig: {
                    temperature: 0.1,
                    maxOutputTokens: 128,
                    responseMimeType: 'application/json',
                },
            }),
        });

        if (!response.ok) return { name: null, calories: 0 };

        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const result = JSON.parse(text);
        return {
            name: result.name || null,
            calories: result.calories || 0
        };
    } catch (e) {
        return { name: null, calories: 0 };
    }
}


/**
 * Generate smart food swap alternatives.
 * @param {object} swappedFood - The food item being replaced (name, calories, macros)
 * @param {object} prefs - User preferences (diet, country, etc.)
 * @returns {Promise<Array>} - Array of 4-5 alternative foods
 */
export async function generateSmartSwaps(swappedFood, prefs) {
    const { diet, allergies, country, regionalDiet } = prefs;

    const allergyStr = allergies && allergies.length > 0 && !allergies.includes('none')
        ? `STRICT EXCLUSIONS: ${allergies.join(', ')}.`
        : 'No food allergies.';

    const regionalStr = regionalDiet
        ? `Prioritize regional recipes/dishes from ${country || 'their location'}.`
        : `Ensure ingredients are common in ${country || 'their location'}.`;

    const prompt = `You are an elite sports dietitian. The user wants to SWAP OUT this meal from their plan:
"${swappedFood.name}"
Macros: ${swappedFood.calories} kcal | Protein: ${swappedFood.protein}g | Carbs: ${swappedFood.carbs}g | Fat: ${swappedFood.fat}g
Meal Slot: ${swappedFood.mealSlot || 'snack'}

Return EXACTLY a JSON array of 5 delicious, healthy alternative meals that closely match these macros (within ±40 kcal, ±5g protein).
DO NOT return the exact same meal.

User constraints:
- Diet: ${diet || 'Any'}
- ${allergyStr}
- ${regionalStr}

Format each of the 5 objects exactly like this (all numbers, no strings for macros):
{
  "name": "Appetizing Recipe/Meal Name",
  "calories": 0,
  "protein": 0,
  "carbs": 0,
  "fat": 0,
  "fiber": 0,
  "sugar": 0,
  "sodium": 0,
  "category": "meals",
  "icon": "restaurant"
}

Return ONLY the JSON array. Do not wrap in markdown or explain.`;

    const MAX_RETRIES = 1;
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            console.log(`[GeminiService][Swaps] Generating swaps for "${swappedFood.name}" (Attempt ${attempt + 1})...`);
            const response = await fetch(GEMINI_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.2, // Lower temperature for more reliable structural JSON
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 8192, // Increased to prevent random truncation of the generated swaps
                        responseMimeType: 'application/json',
                        thinkingConfig: {
                            thinkingBudget: 0,
                        },
                    },
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`API error ${response.status}: ${errText}`);
            }

            const data = await response.json();
            const textContent = data?.candidates?.[0]?.content?.parts?.filter(p => p.text && !p.thought)?.map(p => p.text)?.join('') || '';

            if (!textContent) throw new Error('Empty response from Gemini');

            let cleanedText = textContent.trim();

            // Clean markdown ONLY if it incorrectly supplied it despite mimeType
            if (cleanedText.startsWith('```json')) cleanedText = cleanedText.slice(7);
            if (cleanedText.startsWith('```')) cleanedText = cleanedText.slice(3);
            if (cleanedText.endsWith('```')) cleanedText = cleanedText.slice(0, -3);
            cleanedText = cleanedText.trim();

            // Attempt auto-repair on truncated JSON in case token limit was hit
            let parsed;
            try {
                parsed = JSON.parse(cleanedText);
            } catch (err) {
                if (err.message.includes('end of input')) {
                    // It got truncated, try fixing the array
                    try {
                        const repaired = cleanedText.replace(/,\s*$/, '') + '}]';
                        parsed = JSON.parse(repaired);
                    } catch (e2) {
                        const repaired2 = cleanedText.replace(/,\s*$/, '') + ']';
                        parsed = JSON.parse(repaired2);
                    }
                } else {
                    throw err;
                }
            }

            if (!Array.isArray(parsed) || parsed.length === 0) {
                throw new Error('AI did not return an array of foods');
            }

            // Ensure the AI outputs have the needed fields
            const formattedSwaps = parsed.map(food => ({
                icon: 'restaurant',
                category: 'meals',
                fiber: 0, sugar: 0, sodium: 0,
                ...food,
                mealSlot: swappedFood.mealSlot || 'snack',
                isAISuggested: true,
            }));

            console.log(`[GeminiService][Swaps] Successfully generated ${formattedSwaps.length} smart swaps.`);
            return formattedSwaps;

        } catch (error) {
            lastError = error;
            console.warn(`[GeminiService][Swaps] Attempt ${attempt + 1} failed:`, error.message);
            if (attempt >= MAX_RETRIES) throw error;
            await new Promise(r => setTimeout(r, 1000));
        }
    }
    throw lastError || new Error('Failed to generate smart swaps');
}

/**
 * Generate AI Progress Insights based on user's recent activity.
 * Returns an array of structured insight objects.
 * @returns {Promise<Array<{icon: string, title: string, detail: string, rating: string}>>}
 */
export async function generateProgressInsights(prefs, stats, weeklySummary, recentWorkouts, recentNutrition, topMuscles) {
    const userWeight = prefs?.weight || 70;
    const goalProtein = Math.round(userWeight * 1.6);

    const prompt = `You are an elite sports performance coach and clinical nutritionist. Analyze this user's weekly fitness data and return EXACTLY a JSON array with 5 insight objects.

USER PROFILE:
- Goal: ${prefs?.goal || 'General Fitness'}
- Experience: ${prefs?.experience || 'Intermediate'}
- Weight: ${userWeight} kg (recommended daily protein: ~${goalProtein}g)
- Activity Level: ${prefs?.activityLevel || 'Moderate'}

THIS WEEK'S DATA:
- Workouts completed: ${weeklySummary?.thisWorkouts || 0} (last week: ${weeklySummary?.lastWorkouts || 0})
- Active minutes: ${weeklySummary?.thisMinutes || 0} (last week: ${weeklySummary?.lastMinutes || 0})
- Total weight lifted: ${stats?.weightLifted || 0} kg across ${stats?.workouts || 0} sessions
- Most trained muscles: ${(topMuscles || []).map(m => `${m.name} ${m.pct}%`).join(', ') || 'None logged'}
- Avg daily calories: ${recentNutrition?.avgCal || 0} kcal
- Avg daily protein: ${recentNutrition?.avgP || 0}g (target: ~${goalProtein}g)
- Avg daily carbs: ${recentNutrition?.avgC || 0}g
- Avg daily fat: ${recentNutrition?.avgF || 0}g

Return ONLY a valid JSON array with exactly 5 objects. Each object must have:
- "icon": one of "💪", "🍽️", "⚖️", "😴", "🎯"
- "title": a short bold label (3-5 words max)
- "detail": one specific, actionable sentence using REAL numbers from the data. Be direct — say what is GOOD or what is BAD and exactly what to change.
- "rating": "good" if on track, "warn" if needs attention, "bad" if seriously lacking

The 5 insights MUST cover (in order):
1. Training Volume & Consistency (compare this vs last week). If workouts > 0 but weight lifted is 0kg, PRAISE their bodyweight/cardio consistency rather than penalizing them for 0kg.
2. Protein & Calorie Intake (compare actual vs recommended for their goal/weight)
3. Muscle Balance (identify imbalances — e.g. too much chest, not enough back). If weight lifted is 0kg, do NOT assume severe imbalance; treat it as general bodyweight/cardio conditioning.
4. Recovery & Overtraining Risk (based on volume and frequency)
5. #1 Priority Action (the single most impactful thing they should change this week)

IMPORTANT: Be brutally honest but CONTEXT-AWARE. If workouts = 0, call it out directly. If workouts > 0 but weight = 0kg, appreciate their cardio/calisthenics effort, but politely suggest incorporating progressive overload if their goal requires it. Do NOT make up fake compliments.

Return ONLY the JSON array, no explanation, no markdown.`;

    const MAX_RETRIES = 1;
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const response = await fetch(GEMINI_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.6,
                        maxOutputTokens: 2048,
                        responseMimeType: 'application/json',
                    },
                }),
            });

            if (!response.ok) throw new Error('API error');
            const data = await response.json();
            const parts = data?.candidates?.[0]?.content?.parts || [];
            const textContent = parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
            if (!textContent) throw new Error('Empty response');

            const parsed = JSON.parse(textContent);
            if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('Invalid format');
            return parsed;
        } catch (error) {
            lastError = error;
            if (attempt >= MAX_RETRIES) throw error;
        }
    }
    throw lastError || new Error('Failed to generate insights');
}

/**
 * Analyze a user's physique from a mirror selfie using Gemini 2.5 Flash Vision.
 * Estimates body fat percentage and provides visual progress insights.
 * @param {string} base64Image - The raw base64 string of the physique photo.
 * @param {object} userStats - Current user stats (weight, gender, age) for better estimation.
 * @returns {Promise<object>} - Analysis object with bf%, score, and string insights.
 */
export async function analyzePhysiqueImage(base64Image, userStats = {}) {
    const { weight, gender, age } = userStats;
    
    const prompt = `You are an elite sports scientist and physique coach. Analyze this physique photo and estimate the user's current body composition.

CONTEXT:
The user is ${gender ? gender : 'unspecified gender'}, ${age ? age + ' years old' : 'unspecified age'}, and weighs ${weight ? weight + 'kg' : 'unspecified weight'}.

Return ONLY a valid JSON object with EXACTLY these fields:
{
  "estimatedBodyFatPct": 15.5,
  "muscleDefinitionScore": 6,
  "visualInsights": [
    "Short string insight 1 (e.g., 'Visible vascularity in forearms')",
    "Short string insight 2 (e.g., 'Abs are becoming faintly visible')",
    "Short string insight 3"
  ],
  "focusRecommendation": "Short string advice (e.g., 'Focus on lower chest and core')"
}

RULES:
1. "estimatedBodyFatPct" MUST be a realistic float number (e.g., 12.5, 22.0) based on typical visual markers.
2. "muscleDefinitionScore" MUST be an integer between 1 and 10 (1 = very soft/high body fat, 10 = stage-lean bodybuilder).
3. "visualInsights" MUST be exactly 3 brief, encouraging, and highly specific physiological observations based on the image.
4. "focusRecommendation" MUST be a single actionable sentence.
5. Do NOT include any markdown formatting, \`\`\`json blocks, or explanation text. Output raw JSON only.`;

    const MAX_RETRIES = 1;
    let lastError;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            console.log(`[GeminiService][Physique] Attempt ${attempt + 1} analyzing physique image...`);
            const response = await fetch(GEMINI_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [
                                { text: prompt },
                                {
                                    inlineData: {
                                        mimeType: 'image/jpeg',
                                        data: base64Image
                                    }
                                }
                            ]
                        }
                    ],
                    generationConfig: {
                        temperature: 0.2,
                        maxOutputTokens: 4096,
                        responseMimeType: 'application/json',
                    },
                    safetySettings: [
                        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
                        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
                        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
                        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
                    ],
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Gemini Vision API error ${response.status}: ${errText}`);
            }

            const data = await response.json();

            // Check if safety blocked the response entirely
            const candidate = data?.candidates?.[0];
            if (!candidate) {
                const blockReason = data?.promptFeedback?.blockReason;
                console.error('[GeminiService][Physique] No candidates. Block reason:', blockReason);
                throw new Error(blockReason ? `Blocked: ${blockReason}` : 'No candidates in response');
            }

            const finishReason = candidate.finishReason;
            console.log('[GeminiService][Physique] Finish reason:', finishReason);

            const parts = candidate?.content?.parts || [];
            const textContent = parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
            if (!textContent) throw new Error('Empty response from Gemini Vision');

            console.log('[GeminiService][Physique] Response length:', textContent.length, 'chars');

            let cleanedText = textContent.trim();
            if (cleanedText.startsWith('```json')) cleanedText = cleanedText.slice(7);
            if (cleanedText.startsWith('```')) cleanedText = cleanedText.slice(3);
            if (cleanedText.endsWith('```')) cleanedText = cleanedText.slice(0, -3);
            cleanedText = cleanedText.trim();

            let analysisData;
            try {
                analysisData = JSON.parse(cleanedText);
            } catch (parseError) {
                console.warn('[GeminiService][Physique] JSON parse failed. Full text:', cleanedText);
                // Aggressively repair truncated JSON
                try {
                    let r = cleanedText.trim();
                    // Remove any trailing incomplete string (truncated mid-word)
                    r = r.replace(/,\s*"[^"]*$/, '');       // remove trailing incomplete key-value
                    r = r.replace(/,\s*$/, '');              // remove trailing comma
                    // Count open/close brackets to figure out what to append
                    const openBraces = (r.match(/{/g) || []).length;
                    const closeBraces = (r.match(/}/g) || []).length;
                    const openBrackets = (r.match(/\[/g) || []).length;
                    const closeBrackets = (r.match(/]/g) || []).length;
                    // If we are inside a string, close it
                    const quoteCount = (r.match(/(?<!\\)"/g) || []).length;
                    if (quoteCount % 2 !== 0) r += '"';
                    // Close missing brackets/braces
                    for (let i = 0; i < openBrackets - closeBrackets; i++) r += ']';
                    for (let i = 0; i < openBraces - closeBraces; i++) r += '}';
                    analysisData = JSON.parse(r);
                    console.log('[GeminiService][Physique] Repaired truncated JSON successfully');
                } catch (e) {
                    console.error('[GeminiService][Physique] Repair also failed:', e.message);
                    throw parseError;
                }
            }

            // Provide defaults for missing fields from truncation
            if (!analysisData.visualInsights) analysisData.visualInsights = ['Analysis partially completed.'];
            if (!analysisData.focusRecommendation) analysisData.focusRecommendation = 'Continue consistent training and nutrition.';
            if (typeof analysisData.muscleDefinitionScore !== 'number') analysisData.muscleDefinitionScore = 5;

            // Validate required fields
            if (typeof analysisData.estimatedBodyFatPct !== 'number') {
                throw new Error('Invalid physique data structure from AI');
            }

            console.log(`[GeminiService][Physique] Success: BF% ~ ${analysisData.estimatedBodyFatPct}%`);
            return analysisData;

        } catch (error) {
            lastError = error;
            console.warn(`[GeminiService][Physique] Attempt ${attempt + 1} failed:`, error.message);
            if (attempt >= MAX_RETRIES) throw error;
            await new Promise(r => setTimeout(r, 1000));
        }
    }
    throw lastError || new Error('Failed to analyze physique image');
}
