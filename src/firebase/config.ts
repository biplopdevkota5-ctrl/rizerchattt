
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBEb3VkIB5fH5B3_WzfpvNOc4frZUmHjRE",
  authDomain: `${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "chatwithrizer"}.firebaseapp.com`,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "chatwithrizer",
  storageBucket: `${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "chatwithrizer"}.firebasestorage.app`,
  messagingSenderId: "471768305675",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:471768305675:web:f0b42f20085575e747370e",
};

// Check if config is partially or fully missing
const isMissingConfig = !firebaseConfig.apiKey || firebaseConfig.apiKey === 'YOUR_FIREBASE_API_KEY' || firebaseConfig.apiKey === 'undefined';

if (isMissingConfig && typeof window !== 'undefined') {
  console.warn(
    "Firebase config is missing. Please go to the Firebase Console, " +
    "get your Web App configuration, and add it to your .env file."
  );
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
