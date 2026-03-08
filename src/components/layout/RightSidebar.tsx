
"use client";
import { useEffect, useState } from 'react';
import { db } from '@/firebase/config';
import { 
  collection, 
  query, 
  limit, 
  onSnapshot, 
  where, 
  doc, 
  setDoc, 
  addDoc, 
  serverTimestamp, 
  getDocs 
} from 'firebase/firestore';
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
  const [isSending, setIsSending] = useState<string | null>(null);
  
  const { user, profile } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;
    
    // Fetch real people (excluding yourself and generic test users)
    const q = query(
      collection(db, 'users'), 
      where('uid', '!=', user.uid),
      limit(20)
    );
    
    const unsubscribeUsers = onSnapshot(q, (snapshot) => {
      const users = snapshot.docs
        .map(doc => doc.data())
        .filter(u => u.username && !u.username.toLowerCase().includes('test')); 
      setOnlineUsers(users);
    });

    // Listen for accepted friends
    const friendsRef = collection(db, 'users', user.uid, 'friends');
    const unsubscribeFriends = onSnapshot(friendsRef, (snapshot) => {
      setFriends(snapshot.docs.map(doc => doc.id));
    });

    // Track requests sent by current user to show "Pending" status
    const reqQuery = query(
      collection(db, 'notifications'), 
      where('senderId', '==', user.uid), 
      where('type', '==', 'friend_request')
    );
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
    const term = searchQuery.toLowerCase().trim().replace('@', '');
    if (!term || !user) return;
    
    setIsSearching(true);
    try {
      const q = query(
        collection(db, 'users'), 
        where('username', '==', term),
        limit(5)
      );
      const querySnapshot = await getDocs(q);
      const results = querySnapshot.docs.map(doc => doc.data());
      setSearchResults(results.filter(r => r.uid !== user.uid));
      
      if (results.length === 0) {
        toast({ title: "No user found", description: "Try another username.", variant: "destructive" });
      }
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendRequest = async (friendId: string, friendName: string) => {
    if (!user || !profile || isSending) return;
    setIsSending(friendId);
    try {
      // Send a friend request notification to the target user
      await addDoc(collection(db, 'notifications'), {
        recipientId: friendId,
        senderId: user.uid,
        senderName: profile.displayName || profile.username || 'User',
        senderPhoto: profile.photoURL || '',
        type: 'friend_request',
        content: `sent you a friend request!`,
        read: false,
        timestamp: serverTimestamp()
      });
      toast({ title: "Request Sent", description: `We notified ${friendName}.` });
    } catch (error) {
      console.error("Request error:", error);
      toast({ variant: "destructive", title: "Could not send request" });
    } finally {
      setIsSending(null);
    }
  };

  return (
    <aside className="w-80 border-l bg-card hidden xl:flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar p-6 sticky top-16 gap-8">
      {/* Search Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
           <Users size={18} className="text-primary" />
           <h3 className="font-headline font-bold text-lg">Find People</h3>
        </div>
        <div className="relative group">
          <Input 
            placeholder="Search @username..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="pr-10 rounded-2xl bg-muted/50 border-none h-11 focus:ring-2 focus:ring-primary/20 transition-all"
          />
          <button 
            onClick={handleSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
          >
            {isSearching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </button>
        </div>

        {searchResults.length > 0 && (
          <Card className="p-4 space-y-3 bg-primary/5 border-primary/10 relative animate-in zoom-in-95 duration-200 rounded-2xl shadow-xl">
             <button onClick={() => setSearchResults([])} className="absolute top-3 right-3 text-muted-foreground hover:text-foreground">
               <X size={14} />
             </button>
             {searchResults.map((u) => (
               <div key={u.uid} className="flex items-center gap-3">
                 <Avatar className="h-10 w-10 border-2 border-white shadow-sm rounded-xl">
                   <AvatarImage src={u.photoURL} className="object-cover" />
                   <AvatarFallback className="bg-muted text-xs">{u.displayName?.[0]}</AvatarFallback>
                 </Avatar>
                 <div className="flex-1 min-w-0">
                   <p className="text-sm font-bold truncate">{u.displayName}</p>
                   <p className="text-[10px] text-muted-foreground">@{u.username}</p>
                 </div>
                 {friends.includes(u.uid) ? (
                   <Badge variant="secondary" className="bg-green-100 text-green-700 border-none px-3 font-bold text-[9px] rounded-full uppercase">Friends</Badge>
                 ) : pendingRequests.includes(u.uid) ? (
                   <Badge variant="outline" className="gap-1 text-[9px] font-bold uppercase rounded-full border-muted text-muted-foreground"><Clock size={10} /> Pending</Badge>
                 ) : (
                   <Button 
                      size="sm" 
                      className="h-8 w-8 rounded-full p-0 shadow-lg shadow-primary/20"
                      onClick={() => handleSendRequest(u.uid, u.displayName || u.username)}
                      disabled={isSending === u.uid}
                    >
                      {isSending === u.uid ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={16} />}
                    </Button>
                 )}
               </div>
             ))}
          </Card>
        )}
      </div>

      {/* Discovery Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-headline font-bold text-lg">Real People</h3>
          <Badge variant="secondary" className="font-mono bg-primary/5 text-primary border-none text-[10px] px-2">{onlineUsers.length}</Badge>
        </div>
        <div className="space-y-5">
          {onlineUsers.length > 0 ? onlineUsers.map((u) => (
            <div key={u.uid} className="flex items-center gap-3 group animate-in slide-in-from-right-4 duration-500">
              <div className="relative">
                <Avatar className="h-12 w-12 rounded-2xl overflow-hidden ring-2 ring-transparent group-hover:ring-primary/20 transition-all duration-300">
                  <AvatarImage src={u.photoURL} className="object-cover" />
                  <AvatarFallback className="bg-muted">{u.displayName?.[0]}</AvatarFallback>
                </Avatar>
                <span className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-4 border-card ${u.status === 'online' ? 'bg-green-500' : 'bg-muted-foreground'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate group-hover:text-primary transition-colors">{u.displayName || u.username}</p>
                <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter">@{u.username}</p>
              </div>
              {friends.includes(u.uid) ? (
                <div className="text-primary bg-primary/10 p-2.5 rounded-xl shadow-inner"><Check size={16} /></div>
              ) : pendingRequests.includes(u.uid) ? (
                <div className="text-muted-foreground bg-muted/50 p-2.5 rounded-xl"><Clock size={16} /></div>
              ) : (
                <Button 
                  onClick={() => handleSendRequest(u.uid, u.displayName || u.username)}
                  variant="ghost" 
                  size="icon" 
                  className="h-10 w-10 rounded-xl hover:text-primary hover:bg-primary/10 active:scale-90 transition-all"
                  disabled={isSending === u.uid}
                >
                  {isSending === u.uid ? <Loader2 size={18} className="animate-spin text-primary" /> : <UserPlus size={20} />}
                </Button>
              )}
            </div>
          )) : (
            <div className="py-12 text-center text-muted-foreground opacity-50 space-y-2">
              <Users size={32} className="mx-auto" />
              <p className="text-xs font-bold uppercase tracking-widest">Finding users...</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Invite Section */}
      <Card className="bg-gradient-to-br from-primary to-blue-600 text-white p-6 rounded-[2.5rem] mt-auto relative overflow-hidden shadow-2xl shadow-primary/20">
        <div className="absolute top-0 right-0 p-4 opacity-10 rotate-12 scale-150 transition-transform hover:scale-110"><Users size={80} /></div>
        <div className="relative z-10 space-y-4">
          <p className="font-headline font-bold text-xl leading-tight">Bring your friends to RizerChat</p>
          <Button 
            onClick={() => {
              const url = window.location.origin;
              navigator.clipboard.writeText(url);
              toast({ title: "Link Copied!", description: "Invite your friends now!" });
            }}
            className="w-full bg-white text-primary hover:bg-white/90 rounded-2xl font-bold text-[10px] uppercase tracking-widest h-11 border-none shadow-xl"
          >
            Copy Invite Link
          </Button>
        </div>
      </Card>
    </aside>
  );
}
