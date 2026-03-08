
"use client";
import { useEffect, useState } from 'react';
import { db } from '@/firebase/config';
import { collection, query, limit, onSnapshot, where, doc, setDoc, addDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, UserPlus, Check, Loader2, X, Users, Clock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

export function RightSidebar() {
  const [onlineUsers, setOnlineUsers] = useState<any[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [pendingRequests, setPendingRequests] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const { user, profile } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;
    
    const q = query(
      collection(db, 'users'), 
      where('uid', '!=', user.uid),
      limit(10)
    );
    
    const unsubscribeUsers = onSnapshot(q, (snapshot) => {
      const users = snapshot.docs
        .map(doc => doc.data())
        .filter(u => u.username && !u.username.includes('test')); 
      setOnlineUsers(users);
    });

    const friendsRef = collection(db, 'users', user.uid, 'friends');
    const unsubscribeFriends = onSnapshot(friendsRef, (snapshot) => {
      setFriends(snapshot.docs.map(doc => doc.id));
    });

    // Track requests sent by user to show "Pending"
    const reqQuery = query(collection(db, 'notifications'), where('senderId', '==', user.uid), where('type', '==', 'friend_request'));
    const unsubscribeReqs = onSnapshot(reqQuery, (snapshot) => {
      setPendingRequests(snapshot.docs.map(doc => doc.data().recipientId));
    });

    return () => {
      unsubscribeUsers();
      unsubscribeFriends();
      unsubscribeReqs();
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
        toast({ title: "No one found", variant: "destructive" });
      }
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendRequest = async (friendId: string, friendName: string) => {
    if (!user || !profile) return;
    try {
      await addDoc(collection(db, 'notifications'), {
        recipientId: friendId,
        senderId: user.uid,
        senderName: profile.displayName || profile.username,
        senderPhoto: profile.photoURL || '',
        type: 'friend_request',
        content: `sent you a friend request!`,
        read: false,
        timestamp: serverTimestamp()
      });
      toast({ title: "Request Sent", description: `We notified ${friendName}.` });
    } catch (error) {
      toast({ variant: "destructive", title: "Error sending request" });
    }
  };

  return (
    <aside className="w-80 border-l bg-card hidden xl:flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar p-6 sticky top-16 gap-8">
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
            className="pr-10 rounded-2xl bg-muted/50 border-none h-11"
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
             <button onClick={() => setSearchResults([])} className="absolute top-3 right-3 text-muted-foreground">
               <X size={14} />
             </button>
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
                 {friends.includes(u.uid) ? (
                   <Badge variant="secondary" className="bg-green-100 text-green-700 border-none">Friends</Badge>
                 ) : pendingRequests.includes(u.uid) ? (
                   <Badge variant="outline" className="gap-1"><Clock size={10} /> Pending</Badge>
                 ) : (
                   <Button 
                      size="sm" 
                      className="h-8 w-8 rounded-full p-0 shadow-lg"
                      onClick={() => handleSendRequest(u.uid, u.displayName)}
                    >
                      <UserPlus size={16} />
                    </Button>
                 )}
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
            <div key={u.uid} className="flex items-center gap-3 group animate-in slide-in-from-right-4">
              <div className="relative">
                <Avatar className="h-12 w-12 rounded-2xl overflow-hidden ring-2 ring-transparent group-hover:ring-primary/20">
                  <AvatarImage src={u.photoURL} className="object-cover" />
                  <AvatarFallback>{u.displayName?.[0]}</AvatarFallback>
                </Avatar>
                <span className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-4 border-card ${u.status === 'online' ? 'bg-green-500' : 'bg-muted-foreground'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate group-hover:text-primary">{u.displayName || u.username}</p>
                <p className="text-[10px] text-muted-foreground">@{u.username}</p>
              </div>
              {friends.includes(u.uid) ? (
                <div className="text-primary bg-primary/10 p-2 rounded-xl"><Check size={16} /></div>
              ) : pendingRequests.includes(u.uid) ? (
                <div className="text-muted-foreground bg-muted p-2 rounded-xl"><Clock size={16} /></div>
              ) : (
                <Button 
                  onClick={() => handleSendRequest(u.uid, u.displayName || u.username)}
                  variant="ghost" 
                  size="icon" 
                  className="h-10 w-10 rounded-xl hover:text-primary hover:bg-primary/10"
                >
                  <UserPlus size={20} />
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>
      
      <Card className="bg-gradient-to-br from-primary to-blue-600 text-white p-6 rounded-[2rem] mt-auto relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 p-4 opacity-10"><Users size={80} /></div>
        <div className="relative z-10 space-y-4">
          <p className="font-headline font-bold text-xl">Invite Friends</p>
          <Button className="w-full bg-white text-primary hover:bg-white/90 rounded-2xl font-bold text-xs h-10">
            Copy Invite Link
          </Button>
        </div>
      </Card>
    </aside>
  );
}
