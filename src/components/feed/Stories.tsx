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
    // Listen for the 15 most recent stories globally across the app
    const q = query(
      collection(db, 'stories'), 
      orderBy('timestamp', 'desc'), 
      limit(15)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedStories = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setStories(fetchedStories);
    }, (error) => {
      console.error("Story stream error:", error);
    });
    return () => unsubscribe();
  }, []);

  const handleAddStory = async () => {
    if (!user || !profile) return;
    setIsUploading(true);
    try {
      // For the prototype, we add a random curated image as a story
      // In a real app, this would be a file upload to Firebase Storage
      const randomSeed = Math.floor(Math.random() * 10000);
      await addDoc(collection(db, 'stories'), {
        userId: user.uid,
        username: profile.displayName || profile.username || 'User',
        avatarUrl: profile.photoURL || `https://picsum.photos/seed/${user.uid}/150/150`,
        contentUrl: `https://picsum.photos/seed/${randomSeed}/400/700`,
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
    <div className="flex gap-4 overflow-x-auto custom-scrollbar pb-6 -mx-1 px-1">
      {/* Create Story Button */}
      <div 
        onClick={handleAddStory}
        className="flex-shrink-0 flex flex-col items-center gap-3 group cursor-pointer"
      >
        <div className="relative h-24 w-24 rounded-[2rem] overflow-hidden ring-2 ring-primary ring-offset-4 ring-offset-background transition-all group-hover:scale-105 group-active:scale-95 shadow-xl shadow-primary/10">
          <Image 
            src={profile?.photoURL || `https://picsum.photos/seed/${user?.uid}/150/150`} 
            alt="Your story" 
            fill
            className="object-cover brightness-75 group-hover:scale-110 transition-transform duration-700" 
            sizes="96px"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
            <div className="bg-primary text-white p-2 rounded-2xl border-2 border-white shadow-2xl transform transition-transform group-hover:rotate-12">
              {isUploading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} strokeWidth={3} />}
            </div>
          </div>
        </div>
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Post Story</span>
      </div>

      {/* Story List */}
      {stories.map((story) => (
        <div key={story.id} className="flex-shrink-0 flex flex-col items-center gap-3 group cursor-pointer animate-in fade-in slide-in-from-right-4">
          <div className="h-24 w-24 rounded-[2.2rem] p-[3px] bg-gradient-to-tr from-primary via-blue-400 to-accent group-hover:rotate-6 transition-all duration-500 shadow-xl group-hover:shadow-primary/20">
            <div className="h-full w-full rounded-[2rem] overflow-hidden bg-card border-2 border-card relative">
              <Image 
                src={story.contentUrl} 
                alt={story.username} 
                fill
                className="object-cover group-hover:scale-125 transition-transform duration-1000" 
                sizes="96px"
                loading="lazy"
              />
              <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />
            </div>
          </div>
          <span className="text-[10px] font-bold text-muted-foreground truncate w-20 text-center tracking-tight">{story.username}</span>
        </div>
      ))}
      
      {stories.length === 0 && !isUploading && (
        <div className="flex items-center justify-center h-24 px-6 text-[10px] font-bold text-muted-foreground uppercase tracking-tighter opacity-40">
          Be the first to share...
        </div>
      )}
    </div>
  );
}
