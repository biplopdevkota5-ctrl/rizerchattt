
"use client";
import { useState, useEffect } from 'react';
import { db } from '@/firebase/config';
import { collection, onSnapshot, query, limit } from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, MessageCircle, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface ChatListProps {
  onSelectChat: (chat: { id: string, name: string, photo: string }) => void;
}

export function ChatList({ onSelectChat }: ChatListProps) {
  const { user } = useAuth();
  const [friends, setFriends] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!user) return;

    // In a real app, we fetch from /users/{uid}/friends
    // For this prototype, we'll list users who are your friends
    const friendsRef = collection(db, 'users', user.uid, 'friends');
    const unsubscribe = onSnapshot(friendsRef, (snapshot) => {
      const friendIds = snapshot.docs.map(doc => doc.id);
      
      // Now listen for those specific user profiles
      const usersRef = collection(db, 'users');
      const unsubUsers = onSnapshot(usersRef, (uSnapshot) => {
        const friendProfiles = uSnapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(u => friendIds.includes(u.id));
        setFriends(friendProfiles);
      });

      return () => unsubUsers();
    });

    return () => unsubscribe();
  }, [user]);

  const filteredFriends = friends.filter(f => 
    f.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    f.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getChatId = (uid1: string, uid2: string) => {
    return [uid1, uid2].sort().join('_');
  };

  return (
    <div className="w-full md:w-80 flex flex-col h-full bg-background border-r">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-headline font-bold text-2xl tracking-tight">Messages</h2>
          <div className="bg-primary/10 p-2 rounded-xl text-primary">
            <MessageCircle size={20} />
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input 
            placeholder="Search conversations..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 rounded-2xl bg-muted/50 border-none h-11"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="px-3 pb-6 space-y-2">
          {filteredFriends.length > 0 ? (
            filteredFriends.map((friend) => (
              <button
                key={friend.id}
                onClick={() => onSelectChat({ 
                  id: getChatId(user!.uid, friend.id), 
                  name: friend.displayName, 
                  photo: friend.photoURL 
                })}
                className="w-full flex items-center gap-4 p-3 rounded-2xl hover:bg-muted/50 transition-all group text-left"
              >
                <div className="relative">
                  <Avatar className="h-14 w-14 rounded-2xl overflow-hidden border-2 border-transparent group-hover:border-primary/20 transition-all">
                    <AvatarImage src={friend.photoURL} className="object-cover" />
                    <AvatarFallback>{friend.displayName?.[0]}</AvatarFallback>
                  </Avatar>
                  <span className={friend.status === 'online' ? "absolute bottom-0 right-0 h-3.5 w-3.5 bg-green-500 rounded-full border-2 border-background" : "hidden"} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <p className="font-bold text-sm truncate">{friend.displayName}</p>
                    <span className="text-[10px] text-muted-foreground font-medium">Just now</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate font-medium">Click to start chatting...</p>
                </div>
              </button>
            ))
          ) : (
            <div className="py-20 flex flex-col items-center justify-center text-center gap-4 px-6">
              <div className="bg-muted/50 p-6 rounded-full text-muted-foreground">
                <Users size={40} strokeWidth={1.5} />
              </div>
              <div>
                <p className="font-bold text-sm">No Conversations</p>
                <p className="text-xs text-muted-foreground leading-relaxed mt-1">Add friends from the sidebar to start a new chat with them!</p>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
