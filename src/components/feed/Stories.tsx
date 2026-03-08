
"use client";
import { useState, useEffect, useRef } from 'react';
import { Plus, Loader2, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/firebase/config';
import { collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';

export function Stories() {
  const { profile, user } = useAuth();
  const { toast } = useToast();
  const [stories, setStories] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !profile) return;

    if (file.size > 2 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Image too large", description: "Stories must be under 2MB." });
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        await addDoc(collection(db, 'stories'), {
          userId: user.uid,
          username: profile.displayName || profile.username || 'User',
          avatarUrl: profile.photoURL || `https://picsum.photos/seed/${user.uid}/150/150`,
          contentUrl: reader.result as string,
          type: 'image',
          timestamp: serverTimestamp()
        });
        toast({ title: "Story Posted!", description: "Your followers can now see your update." });
      } catch (error) {
        console.error("Error adding story:", error);
        toast({ variant: "destructive", title: "Upload Failed" });
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };
  
  return (
    <div className="flex gap-4 overflow-x-auto custom-scrollbar pb-6 -mx-1 px-1">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        className="hidden" 
        accept="image/*" 
      />
      
      {/* Create Story Button */}
      <div 
        onClick={() => fileInputRef.current?.click()}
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
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">New Story</span>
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
          Share a photo...
        </div>
      )}
    </div>
  );
}
