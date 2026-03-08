
"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  User, 
  signOut 
} from 'firebase/auth';
import { auth, db } from '@/firebase/config';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  logout: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        setUser(user);
        if (user) {
          const docRef = doc(db, 'users', user.uid);
          try {
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
              setProfile(docSnap.data());
            } else {
              // Create a profile if it doesn't exist
              const newProfile = {
                uid: user.uid,
                displayName: user.displayName || 'New User',
                email: user.email,
                photoURL: user.photoURL || `https://picsum.photos/seed/${user.uid}/150/150`,
                status: 'online',
                createdAt: new Date().toISOString(),
              };
              await setDoc(docRef, newProfile);
              setProfile(newProfile);
            }
          } catch (firestoreError) {
            console.error("Firestore initialization error or permission denied. Ensure Firestore is enabled in console:", firestoreError);
            // Fallback profile if Firestore is not yet ready or permission denied
            setProfile({
              uid: user.uid,
              displayName: user.displayName || 'User',
              email: user.email,
              photoURL: user.photoURL || `https://picsum.photos/seed/${user.uid}/150/150`,
              status: 'online'
            });
          }
        } else {
          setProfile(null);
        }
      } catch (authError) {
        console.error("Auth state change error:", authError);
      } finally {
        // Always set loading to false to prevent infinite spinner
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
