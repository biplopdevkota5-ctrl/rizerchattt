
"use client";
import { useEffect, useState } from 'react';
import { db } from '@/firebase/config';
import { collection, query, limit, onSnapshot, where, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Users2, UserPlus, Check } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';

export function RightSidebar() {
  const [onlineUsers, setOnlineUsers] = useState<any[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;
    
    // Optimized: Fetch users who are NOT the current user, limited to 10
    const q = query(collection(db, 'users'), where('uid', '!=', user.uid), limit(10));
    const unsubscribeUsers = onSnapshot(q, (snapshot) => {
      const users = snapshot.docs.map(doc => doc.data());
      setOnlineUsers(users);
    });

    // Fetch current user's friends list
    const friendsRef = collection(db, 'users', user.uid, 'friends');
    const unsubscribeFriends = onSnapshot(friendsRef, (snapshot) => {
      const friendsList = snapshot.docs.map(doc => doc.id);
      setFriends(friendsList);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeFriends();
    };
  }, [user]);

  const handleAddFriend = async (friendId: string, friendName: string) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid, 'friends', friendId), {
        addedAt: serverTimestamp(),
        displayName: friendName
      });
      toast({
        title: "Friend Added",
        description: `You are now friends with ${friendName}!`,
      });
    } catch (error) {
      console.error("Error adding friend:", error);
    }
  };

  return (
    <aside className="w-80 border-l bg-card hidden xl:flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar p-6 sticky top-16 gap-8">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-headline font-bold text-lg">Real People</h3>
          <Badge variant="secondary" className="font-mono">{onlineUsers.length}</Badge>
        </div>
        <div className="space-y-4">
          {onlineUsers.map((u, idx) => (
            <div key={idx} className="flex items-center gap-3 group">
              <div className="relative">
                <Avatar className="h-10 w-10 ring-2 ring-transparent group-hover:ring-primary/50 transition-all">
                  <AvatarImage src={u.photoURL} />
                  <AvatarFallback>{u.displayName?.[0]}</AvatarFallback>
                </Avatar>
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-green-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{u.displayName}</p>
                <p className="text-[10px] text-muted-foreground capitalize">{u.status || 'Online'}</p>
              </div>
              {friends.includes(u.uid) ? (
                <div className="text-primary bg-primary/10 p-1.5 rounded-full">
                  <Check size={14} />
                </div>
              ) : (
                <Button 
                  onClick={() => handleAddFriend(u.uid, u.displayName)}
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 rounded-full text-muted-foreground hover:text-primary hover:bg-primary/10"
                >
                  <UserPlus size={16} />
                </Button>
              )}
            </div>
          ))}
          {onlineUsers.length === 0 && (
            <p className="text-xs text-muted-foreground italic">No other users found yet.</p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-headline font-bold text-lg">Active Communities</h3>
          <Users2 size={18} className="text-muted-foreground" />
        </div>
        <Card className="p-4 border-dashed border-2 hover:bg-muted/50 transition-colors cursor-pointer group">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-lg text-primary group-hover:scale-110 transition-transform">
              <Plus size={20} />
            </div>
            <div>
              <p className="text-sm font-bold">Discover More</p>
              <p className="text-xs text-muted-foreground">Find groups you love</p>
            </div>
          </div>
        </Card>
      </div>
      
      <Card className="bg-primary text-primary-foreground p-5 rounded-3xl mt-4 relative overflow-hidden">
        <div className="relative z-10">
          <p className="font-headline font-bold text-lg mb-1">Invite Friends</p>
          <p className="text-xs opacity-90 mb-4">Share Rizer Chat with your friends and get rewarded.</p>
          <button className="bg-white text-primary px-4 py-2 rounded-xl text-xs font-bold hover:bg-opacity-90 transition-all">
            Share Link
          </button>
        </div>
        <div className="absolute -right-4 -bottom-4 bg-white/10 w-24 h-24 rounded-full blur-2xl" />
      </Card>
    </aside>
  );
}
