import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { app, webAppCheck } from '../config/firebase';
import { analyzeOnce, verificationError } from './attestation';

// Register before getAI. Its limited-use token is obtained while building
// headers, before the body is sent. A getToken preflight doubles assessments.
export function prepareAnalysis() {
  if (!webAppCheck()) throw verificationError({ code: 'food/host' });
}
export const generateFood = analyzeOnce;

export function foodModel(settings) {
  const ai = getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true });
  return getGenerativeModel(ai, settings, { timeout: 45000 });
}
