import { getToken } from 'firebase/app-check';
import { appCheck } from '../config/firebase';

export async function appCheckHeaders() {
  if (!appCheck) throw Error('Open MFIT on its secure hosting domain to use AI.');
  const { token } = await getToken(appCheck);
  if (!token) throw Error('Unable to verify this browser.');
  return { 'X-Firebase-AppCheck': token };
}
