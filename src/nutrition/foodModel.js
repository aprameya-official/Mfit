import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { app } from '../config/firebase';
export function foodModel(settings) {
  const ai = getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true });
  return getGenerativeModel(ai, settings, { timeout: 45000 });
}
