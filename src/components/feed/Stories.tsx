
"use client";
import { useState, useEffect } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/firebase/config';
import { collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import Image from 'next/image';

export function Stories() {
  const { profile, user } = useAuth();
  const [stories, setStories] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    // Optimized: Query only 10 most recent stories
    const q = query(
      collection(db, 'stories'), 
      orderBy('timestamp', 'desc'), 
      limit(10)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedStories = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setStories(fetchedStories);
    });
    return () => unsubscribe();
  }, []);

  const handleAddStory = async () => {
    if (!user || !profile) return;
    setIsUploading(true);
    try {
      const randomId = Math.floor(Math.random() * 1000);
      await addDoc(collection(db, 'stories'), {
        userId: user.uid,
        username: profile.displayName || 'Anonymous',
        avatarUrl: profile.photoURL || `https://picsum.photos/seed/${user.uid}/150/150`,
        contentUrl: `https://picsum.photos/seed/${randomId}/400/700`,
        type: 'image',
        timestamp: serverTimestamp()
      });
    } catch (error) {
      console.error("Error adding story:", error);
    } finally {
      setIsUploading(false);
    }
  };
  
  return (
    <div className="flex gap-4 overflow-x-auto custom-scrollbar pb-4 -mx-1 px-1">
      <div 
        onClick={handleAddStory}
        className="flex-shrink-0 flex flex-col items-center gap-2 group cursor-pointer"
      >
        <div className="relative h-20 w-20 rounded-3xl overflow-hidden ring-2 ring-primary ring-offset-2 ring-offset-background transition-all group-hover:scale-105">
          <Image 
            src={profile?.photoURL || `https://picsum.photos/seed/${user?.uid}/150/150`} 
            alt="Your story" 
            fill
            className="object-cover brightness-75 group-hover:scale-110 transition-transform duration-500" 
            sizes="80px"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-primary text-white p-1 rounded-full border-2 border-white shadow-lg">
              {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            </div>
          </div>
        </div>
        <span className="text-xs font-medium text-muted-foreground">Add Story</span>
      </div>

      {stories.map((story) => (
        <div key={story.id} className="flex-shrink-0 flex flex-col items-center gap-2 group cursor-pointer">
          <div className="h-20 w-20 rounded-3xl p-[2px] bg-gradient-to-tr from-primary to-accent group-hover:rotate-6 transition-transform">
            <div className="h-full w-full rounded-[22px] overflow-hidden bg-card border-2 border-card relative">
              <Image 
                src={story.contentUrl} 
                alt={story.username} 
                fill
                className="object-cover group-hover:scale-110 transition-transform duration-500" 
                sizes="80px"
                loading="lazy"
              />
            </div>
          </div>
          <span className="text-xs font-medium text-muted-foreground truncate w-16 text-center">{story.username}</span>
        </div>
      ))}
      
      {stories.length === 0 && !isUploading && (
        <div className="flex items-center justify-center h-20 px-4 text-xs text-muted-foreground italic">
          No other stories yet...
        </div>
      )}
    </div>
  );
}
