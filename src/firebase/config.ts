import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  "projectId": "chatwithrizer",
  "appId": "1:471768305675:web:48d3a461474e109a47370e",
  "apiKey": "AIzaSyBEb3VkIB5fH5B3_WzfpvNOc4frZUmHjRE",
  "authDomain": "chatwithrizer.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "471768305675"
};

// Initialize Firebase only once
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
