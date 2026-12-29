import { foodModel, prepareAnalysis, generateFood } from './foodModel';
import { app } from '../config/firebase';
import { confirmAction } from '../training/confirm';
import { useOnboarding } from '../context/OnboardingContext';

export const foodAIEnabled =
  !!app && app.options.projectId !== 'demo-mfit' && process.env.EXPO_PUBLIC_MFIT_FOOD_AI === 'true';
export function useFoodAI() {
  const { prefs } = useOnboarding();
  const available = foodAIEnabled && (!prefs.age || Number(prefs.age) >= 18);
  function request(send) {
    if (!available) return;
    confirmAction(
      'Analyze with Google Gemini?',
      'Only share food or packaging. Leave out people, private details and health information. Google may review inputs to improve its services. Check estimates before logging.',
      [{ text: 'Cancel' }, { text: 'I’m 18 or older · Analyze', onPress: send }],
    );
  }
  return { available, request };
}

// The free AI path receives only food input explicitly submitted from the editor or scanner.
export async function recognizeFood(parts) {
  if (!foodAIEnabled) throw Error('Food analysis unavailable');
  await prepareAnalysis();
  const model = foodModel({
    model: 'gemini-3.5-flash-lite',
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
      maxOutputTokens: 4096,
    },
  });
  try {
    const result = await generateFood(model, parts);
    return result.response.text();
  } catch (error) {
    // The AI SDK can wrap a provider failure in an AIError.
    if (/app.?check|attestation|recaptcha/i.test([error?.code, error?.message].join(' ')))
      throw require('./attestation').verificationError(error);
    throw error;
  }
}
