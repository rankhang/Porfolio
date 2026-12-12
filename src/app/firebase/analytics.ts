import { getAnalytics, isSupported } from 'firebase/analytics';
import { initializeFirebase } from './initialize-firebase';

export async function enableAnalytics() {
  if (await isSupported()) getAnalytics(initializeFirebase.initialize());
}
