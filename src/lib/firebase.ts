import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function connect() {
  if (!config.apiKey || !config.projectId || !config.authDomain) return null;
  try {
    const app = initializeApp(config);
    return { auth: getAuth(app), db: getFirestore(app) };
  } catch (error) {
    console.error('Firebase initialization failed', error);
    return null;
  }
}

export const firebase = connect();
