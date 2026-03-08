"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { db } from '@/firebase/config';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MapPin, Globe, Loader2, MessageCircle, UserPlus, ChevronLeft } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function PublicProfile() {
  const { username } = useParams();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProfile() {
      if (!username) return;
      try {
        const q = query(
          collection(db, 'users'),
          where('username', '==', username),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          setProfile(querySnapshot.docs[0].data());
        }
      } catch (error) {
        console.error("Error fetching public profile:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [username]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
        <p className="mt-4 font-headline font-bold">Loading Profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center">
        <h1 className="text-4xl font-headline font-bold mb-4">User Not Found</h1>
        <p className="text-muted-foreground mb-8">The profile you're looking for doesn't exist or has been moved.</p>
        <Link href="/">
          <Button className="rounded-2xl gap-2"><ChevronLeft size={18} /> Back to Home</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto w-full p-4 md:p-8">
        <Card className="overflow-hidden border-none shadow-2xl rounded-[3rem]">
          <div className="h-64 bg-gradient-to-r from-primary via-blue-500 to-accent relative">
            <Image 
              src="https://picsum.photos/seed/public-banner/1200/400" 
              alt="Banner"
              fill
              className="object-cover opacity-60"
              priority
              data-ai-hint="cityscape background"
            />
            <div className="absolute -bottom-16 left-12">
               <div className="h-40 w-40 rounded-[2.5rem] bg-card border-8 border-card shadow-2xl overflow-hidden relative">
                  <Image src={profile.photoURL} alt={profile.displayName} fill className="object-cover" />
               </div>
            </div>
          </div>
          <div className="pt-20 pb-12 px-12 space-y-8">
             <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h1 className="text-5xl font-headline font-bold tracking-tight">{profile.displayName}</h1>
                    <p className="text-primary font-bold text-xl">@{profile.username}</p>
                  </div>
                  <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">{profile.bio || "No bio available yet."}</p>
                  <div className="flex gap-4 text-muted-foreground text-sm">
                     <span className="flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-full font-medium"><MapPin size={16} className="text-primary" /> Earth</span>
                     <span className="flex items-center gap-2 px-4 py-2 bg-muted/50 rounded-full font-medium"><Globe size={16} className="text-accent" /> rizer.chat/{profile.username}</span>
                  </div>
                </div>
                <div className="flex gap-3">
                   <Button className="rounded-2xl h-14 px-8 bg-primary shadow-xl shadow-primary/20 gap-2 text-lg font-bold"><UserPlus size={20} /> Connect</Button>
                   <Button variant="secondary" className="rounded-2xl h-14 w-14 p-0 shadow-lg"><MessageCircle size={24} /></Button>
                </div>
             </div>
          </div>
        </Card>
      </main>
    </div>
  );
}
