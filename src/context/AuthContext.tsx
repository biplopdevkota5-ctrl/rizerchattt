
"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  User, 
  signOut 
} from 'firebase/auth';
import { auth, db } from '@/firebase/config';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';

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
    let unsubProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (authUser) => {
      // Cleanup previous profile listener if it exists
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(authUser);

      if (authUser) {
        const docRef = doc(db, 'users', authUser.uid);
        
        // Use onSnapshot for real-time profile updates across the app
        unsubProfile = onSnapshot(docRef, (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data());
            setLoading(false);
          } else {
            // Initialize user profile if it doesn't exist
            const baseUsername = authUser.email?.split('@')[0] || 'user' + Math.floor(Math.random() * 1000);
            const fallbackProfile = {
              uid: authUser.uid,
              displayName: authUser.displayName || 'User',
              username: baseUsername.toLowerCase().replace(/\s/g, ''),
              email: authUser.email,
              photoURL: authUser.photoURL || `https://picsum.photos/seed/${authUser.uid}/150/150`,
              status: 'online',
              createdAt: new Date().toISOString(),
              privacy: {
                showOnlineStatus: true,
                allowFriendRequests: true
              }
            };
            
            // Non-blocking set
            setDoc(docRef, fallbackProfile).catch(console.error);
            setProfile(fallbackProfile);
            setLoading(false);
          }
        }, (error) => {
          console.error("Profile sync error:", error);
          setLoading(false);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    // Safety timeout to prevent infinite loading screens
    const safetyTimeout = setTimeout(() => {
      setLoading(false);
    }, 5000);

    return () => {
      unsubscribeAuth();
      if (unsubProfile) unsubProfile();
      clearTimeout(safetyTimeout);
    };
  }, []);

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
