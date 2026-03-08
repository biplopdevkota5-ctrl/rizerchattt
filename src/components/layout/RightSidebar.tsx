"use client";
import { useEffect, useState } from 'react';
import { db } from '@/firebase/config';
import { collection, query, limit, onSnapshot, where, doc, setDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, UserPlus, Check, Loader2, X, Users } from 'lucide-react';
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
    
    // Fetch real users, avoiding testing/placeholder users by filtering for non-empty displayNames
    // Also limit results and exclude current user
    const q = query(
      collection(db, 'users'), 
      where('uid', '!=', user.uid),
      limit(10)
    );
    
    const unsubscribeUsers = onSnapshot(q, (snapshot) => {
      const users = snapshot.docs
        .map(doc => doc.data())
        .filter(u => u.username && !u.username.includes('test')); // Basic filter to avoid test users
      setOnlineUsers(users);
    });

    // Track friends list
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
      const cleanQuery = searchQuery.toLowerCase().trim().replace('@', '');
      const q = query(
        collection(db, 'users'), 
        where('username', '==', cleanQuery),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      const results = querySnapshot.docs.map(doc => doc.data());
      setSearchResults(results);
      if (results.length === 0) {
        toast({
          title: "No one found",
          description: `We couldn't find anyone with the username @${cleanQuery}`,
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
        displayName: friendName,
        uid: friendId
      });
      toast({
        title: "Friend Added!",
        description: `You are now connected with ${friendName}.`,
      });
      setSearchResults([]);
      setSearchQuery('');
    } catch (error) {
      console.error("Error adding friend:", error);
      toast({ variant: "destructive", title: "Oops!", description: "Couldn't add friend right now." });
    }
  };

  return (
    <aside className="w-80 border-l bg-card hidden xl:flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar p-6 sticky top-16 gap-8">
      {/* Search Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
           <Users size={18} className="text-primary" />
           <h3 className="font-headline font-bold text-lg">Connect</h3>
        </div>
        <div className="relative group">
          <Input 
            placeholder="Search by username..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="pr-10 rounded-2xl bg-muted/50 border-none focus-visible:ring-primary/30 transition-all"
          />
          <button 
            onClick={handleSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
          >
            {isSearching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </button>
        </div>

        {searchResults.length > 0 && (
          <Card className="p-4 space-y-3 bg-primary/5 border-primary/10 relative animate-in zoom-in-95 duration-200 rounded-2xl">
             <button onClick={() => setSearchResults([])} className="absolute top-3 right-3 text-muted-foreground hover:text-foreground">
               <X size={14} />
             </button>
             <p className="text-[10px] font-bold text-primary uppercase tracking-tighter">New Match</p>
             {searchResults.map((u) => (
               <div key={u.uid} className="flex items-center gap-3">
                 <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                   <AvatarImage src={u.photoURL} />
                   <AvatarFallback>{u.displayName?.[0]}</AvatarFallback>
                 </Avatar>
                 <div className="flex-1 min-w-0">
                   <p className="text-sm font-bold truncate">{u.displayName}</p>
                   <p className="text-[10px] text-muted-foreground">@{u.username}</p>
                 </div>
                 <Button 
                    size="sm" 
                    variant="default" 
                    className="h-8 w-8 rounded-full p-0 shadow-lg shadow-primary/20"
                    onClick={() => handleAddFriend(u.uid, u.displayName)}
                    disabled={friends.includes(u.uid) || u.uid === user?.uid}
                  >
                    {friends.includes(u.uid) ? <Check size={16} /> : <UserPlus size={16} />}
                  </Button>
               </div>
             ))}
          </Card>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-headline font-bold text-lg">Real People</h3>
          <Badge variant="secondary" className="font-mono bg-primary/5 text-primary border-none">{onlineUsers.length}</Badge>
        </div>
        <div className="space-y-5">
          {onlineUsers.map((u, idx) => (
            <div key={u.uid} className="flex items-center gap-3 group animate-in slide-in-from-right-4 duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
              <div className="relative">
                <Avatar className="h-12 w-12 ring-2 ring-transparent group-hover:ring-primary/20 transition-all duration-300 rounded-2xl overflow-hidden">
                  <AvatarImage src={u.photoURL} className="object-cover" />
                  <AvatarFallback>{u.displayName?.[0]}</AvatarFallback>
                </Avatar>
                <span className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-4 border-card ${u.status === 'online' ? 'bg-green-500' : 'bg-muted-foreground'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate group-hover:text-primary transition-colors">{u.displayName || u.username}</p>
                <p className="text-[10px] text-muted-foreground capitalize">@{u.username}</p>
              </div>
              {friends.includes(u.uid) ? (
                <div className="text-primary bg-primary/10 p-2 rounded-xl">
                  <Check size={16} />
                </div>
              ) : (
                <Button 
                  onClick={() => handleAddFriend(u.uid, u.displayName || u.username)}
                  variant="ghost" 
                  size="icon" 
                  className="h-10 w-10 rounded-xl text-muted-foreground hover:text-primary hover:bg-primary/10"
                >
                  <UserPlus size={20} />
                </Button>
              )}
            </div>
          ))}
          {onlineUsers.length === 0 && (
            <div className="text-center py-8">
              <p className="text-xs text-muted-foreground italic">Connect with others to see them here.</p>
            </div>
          )}
        </div>
      </div>
      
      <Card className="bg-gradient-to-br from-primary to-blue-600 text-white p-6 rounded-[2rem] mt-auto relative overflow-hidden shadow-2xl shadow-primary/30 border-none">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Users size={80} />
        </div>
        <div className="relative z-10 space-y-4">
          <div>
            <p className="font-headline font-bold text-xl mb-1">Invite Friends</p>
            <p className="text-xs text-white/80 leading-relaxed">Rizer Chat is more fun with your squad. Send an invite and start connecting!</p>
          </div>
          <Button className="w-full bg-white text-primary hover:bg-white/90 rounded-2xl font-bold text-xs h-10 transition-transform active:scale-95">
            Copy Invite Link
          </Button>
        </div>
      </Card>
    </aside>
  );
}
