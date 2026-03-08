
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
    // Safety timeout: Ensure the loading screen is removed after 4 seconds even if Firebase hangs
    const timer = setTimeout(() => {
      if (loading) {
        console.warn("Auth loading timed out. Proceeding to app state.");
        setLoading(false);
      }
    }, 4000);

    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      try {
        setUser(authUser);
        if (authUser) {
          const docRef = doc(db, 'users', authUser.uid);
          try {
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
              setProfile(docSnap.data());
            } else {
              const fallbackProfile = {
                uid: authUser.uid,
                displayName: authUser.displayName || 'User',
                email: authUser.email,
                photoURL: authUser.photoURL || `https://picsum.photos/seed/${authUser.uid}/150/150`,
                status: 'online',
                createdAt: new Date().toISOString(),
              };
              
              setDoc(docRef, fallbackProfile).catch(() => {});
              setProfile(fallbackProfile);
            }
          } catch (err) {
            console.error("Firestore error in AuthContext:", err);
          }
        } else {
          setProfile(null);
        }
      } catch (authError) {
        console.error("Auth state change error:", authError);
      } finally {
        setLoading(false);
        clearTimeout(timer);
      }
    });

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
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
