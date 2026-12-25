import { useAuth } from './AuthContext';
export function useLocalKey(key) {
  const { currentUser } = useAuth();
  return '@mfit/' + (currentUser?.uid || 'signed-out') + '/' + key;
}
