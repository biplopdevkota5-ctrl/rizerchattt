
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
    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      try {
        setUser(authUser);
        if (authUser) {
          const docRef = doc(db, 'users', authUser.uid);
          try {
            // Use getDoc but handle potential "offline" errors
            const docSnap = await getDoc(docRef).catch((err) => {
              console.warn("Firestore fetch error (likely offline):", err);
              return null;
            });
            
            if (docSnap && docSnap.exists()) {
              setProfile(docSnap.data());
            } else {
              // Fallback to basic profile if Firestore is unavailable or record missing
              const fallbackProfile = {
                uid: authUser.uid,
                displayName: authUser.displayName || 'User',
                email: authUser.email,
                photoURL: authUser.photoURL || `https://picsum.photos/seed/${authUser.uid}/150/150`,
                status: 'online',
                createdAt: new Date().toISOString(),
              };
              
              // Only try to save if we think we might be online
              setDoc(docRef, fallbackProfile).catch(() => {});
              setProfile(fallbackProfile);
            }
          } catch (firestoreError) {
            console.error("Firestore initialization error:", firestoreError);
            setProfile({
              uid: authUser.uid,
              displayName: authUser.displayName || 'User',
              email: authUser.email,
              photoURL: authUser.photoURL || `https://picsum.photos/seed/${authUser.uid}/150/150`,
              status: 'online'
            });
          }
        } else {
          setProfile(null);
        }
      } catch (authError) {
        console.error("Auth state change error:", authError);
      } finally {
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
