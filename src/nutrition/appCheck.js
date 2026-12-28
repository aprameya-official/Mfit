import { getToken } from 'firebase/app-check';
import { webAppCheck } from '../config/firebase';
import { protect } from './attestation';

export const appCheckHeaders = protect(() => {
  const check = webAppCheck();
  if (!check) throw Object.assign(Error('Unsupported origin'), { code: 'food/host' });
  return getToken(check);
});
