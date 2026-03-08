
"use client";
import { useEffect, useState } from 'react';
import { db } from '@/firebase/config';
import { collection, query, limit, onSnapshot, where, doc, setDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, UserPlus, Check, Loader2, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

export function RightSidebar() {
  const [onlineUsers, setOnlineUsers] = useState<any[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;
    
    const q = query(collection(db, 'users'), where('uid', '!=', user.uid), limit(5));
    const unsubscribeUsers = onSnapshot(q, (snapshot) => {
      const users = snapshot.docs.map(doc => doc.data());
      setOnlineUsers(users);
    });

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

  const handleSearch = async () => {
    if (!searchQuery.trim() || !user) return;
    setIsSearching(true);
    try {
      const q = query(
        collection(db, 'users'), 
        where('username', '==', searchQuery.toLowerCase().trim()),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      const results = querySnapshot.docs.map(doc => doc.data());
      setSearchResults(results);
      if (results.length === 0) {
        toast({
          title: "Not Found",
          description: "No user found with that username.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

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
      setSearchResults([]);
      setSearchQuery('');
    } catch (error) {
      console.error("Error adding friend:", error);
    }
  };

  return (
    <aside className="w-80 border-l bg-card hidden xl:flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar p-6 sticky top-16 gap-8">
      {/* Search Section */}
      <div className="space-y-4">
        <h3 className="font-headline font-bold text-lg">Find People</h3>
        <div className="relative">
          <Input 
            placeholder="Search username..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="pr-10 rounded-xl"
          />
          <button 
            onClick={handleSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary"
          >
            {isSearching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </button>
        </div>

        {searchResults.length > 0 && (
          <Card className="p-3 space-y-3 bg-primary/5 border-primary/20 relative">
             <button onClick={() => setSearchResults([])} className="absolute top-2 right-2 text-muted-foreground hover:text-foreground">
               <X size={14} />
             </button>
             <p className="text-[10px] font-bold text-primary uppercase">Search Result</p>
             {searchResults.map((u) => (
               <div key={u.uid} className="flex items-center gap-3">
                 <Avatar className="h-8 w-8">
                   <AvatarImage src={u.photoURL} />
                   <AvatarFallback>{u.displayName?.[0]}</AvatarFallback>
                 </Avatar>
                 <div className="flex-1 min-w-0">
                   <p className="text-xs font-bold truncate">{u.displayName}</p>
                   <p className="text-[9px] text-muted-foreground">@{u.username}</p>
                 </div>
                 <Button 
                    size="sm" 
                    variant="ghost" 
                    className="h-7 w-7 rounded-full p-0"
                    onClick={() => handleAddFriend(u.uid, u.displayName)}
                    disabled={friends.includes(u.uid) || u.uid === user?.uid}
                  >
                    {friends.includes(u.uid) ? <Check size={14} className="text-primary" /> : <UserPlus size={14} />}
                  </Button>
               </div>
             ))}
          </Card>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-headline font-bold text-lg">Recommended</h3>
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
                <p className="text-[10px] text-muted-foreground capitalize">@{u.username}</p>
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
        </div>
      </div>
      
      <Card className="bg-primary text-primary-foreground p-5 rounded-3xl mt-auto relative overflow-hidden">
        <div className="relative z-10">
          <p className="font-headline font-bold text-lg mb-1">Spread the Word</p>
          <p className="text-xs opacity-90 mb-4">Rizer is better with friends. Invite yours today!</p>
          <button className="bg-white text-primary px-4 py-2 rounded-xl text-xs font-bold hover:bg-opacity-90 transition-all">
            Share Link
          </button>
        </div>
      </Card>
    </aside>
  );
}
