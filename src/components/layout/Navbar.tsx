
"use client";
import { useState, useEffect } from 'react';
import { Bell, Search, MessageCircle, Menu, LogOut, Check, X, UserPlus, Heart, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/firebase/config';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  limit, 
  doc, 
  updateDoc, 
  deleteDoc, 
  setDoc, 
  addDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';

export function Navbar() {
  const { profile, user, logout } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    // Listen for notifications for the current user
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(20)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(notes);
      setUnreadCount(notes.filter(n => !n.read).length);
    }, (error) => {
      console.warn("Notification stream error:", error);
    });
    return () => unsubscribe();
  }, [user]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (e) {
      console.error("Error marking as read:", e);
    }
  };

  const handleAcceptRequest = async (note: any) => {
    if (!user || isProcessing === note.id) return;
    setIsProcessing(note.id);
    try {
      // Mutual friendship: Add to each other's friends subcollection
      await setDoc(doc(db, 'users', user.uid, 'friends', note.senderId), {
        uid: note.senderId,
        addedAt: serverTimestamp()
      });
      await setDoc(doc(db, 'users', note.senderId, 'friends', user.uid), {
        uid: user.uid,
        addedAt: serverTimestamp()
      });
      
      // Notify the sender that the request was accepted
      await addDoc(collection(db, 'notifications'), {
        recipientId: note.senderId,
        senderId: user.uid,
        senderName: profile?.displayName || profile?.username || 'User',
        senderPhoto: profile?.photoURL || '',
        type: 'accepted_request',
        content: `accepted your friend request!`,
        read: false,
        timestamp: serverTimestamp()
      });

      // Cleanup the friend request notification
      await deleteDoc(doc(db, 'notifications', note.id));
      toast({ title: "Connected!", description: `You and ${note.senderName} are now friends.` });
    } catch (e) {
      console.error("Accept error:", e);
      toast({ variant: "destructive", title: "Error accepting request" });
    } finally {
      setIsProcessing(null);
    }
  };

  const handleDeclineRequest = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (e) {
      console.error("Decline error:", e);
    }
  };

  return (
    <nav className="h-16 bg-card border-b flex items-center justify-between px-4 md:px-6 sticky top-0 z-50">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 group cursor-pointer" onClick={() => window.location.href = '/'}>
          <div className="bg-primary p-2 rounded-xl text-white group-hover:rotate-12 transition-transform shadow-lg shadow-primary/20">
            <MessageCircle size={24} fill="currentColor" />
          </div>
          <span className="font-headline font-bold text-2xl tracking-tight hidden sm:block">Rizer<span className="text-primary">Chat</span></span>
        </div>
      </div>

      <div className="flex-1 max-w-xl px-4 hidden md:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input 
            className="pl-10 bg-muted/50 border-none focus-visible:ring-primary h-10 rounded-full" 
            placeholder="Search friends, posts, communities..." 
          />
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="relative cursor-pointer hover:bg-muted p-2 rounded-full transition-colors">
              <Bell size={22} className="text-muted-foreground" />
              {unreadCount > 0 && (
                <Badge className="absolute top-1 right-1 h-4 w-4 flex items-center justify-center p-0 border-2 border-card bg-primary animate-pulse">
                  {unreadCount}
                </Badge>
              )}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 rounded-2xl p-0 overflow-hidden shadow-2xl">
            <DropdownMenuLabel className="p-4 font-headline font-bold flex justify-between items-center bg-muted/30">
              Notifications
              <span className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-full uppercase tracking-widest">{notifications.length} Total</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="m-0" />
            <ScrollArea className="max-h-[400px]">
              {notifications.length > 0 ? (
                notifications.map((n) => (
                  <div 
                    key={n.id} 
                    className={`p-4 flex gap-3 hover:bg-muted/50 transition-colors cursor-pointer border-b last:border-0 ${!n.read ? 'bg-primary/5' : ''}`}
                    onClick={() => handleMarkAsRead(n.id)}
                  >
                    <Avatar className="h-10 w-10 shrink-0 rounded-xl border-2 border-background shadow-sm">
                      <AvatarImage src={n.senderPhoto} className="object-cover" />
                      <AvatarFallback className="bg-muted text-[10px]">{n.senderName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs leading-normal">
                        <span className="font-bold text-foreground">@{n.senderName}</span> {n.content}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1 font-bold uppercase tracking-tighter">
                        <Check size={8} /> {n.timestamp?.toDate ? n.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                      </p>
                      {n.type === 'friend_request' && (
                        <div className="flex gap-2 mt-3">
                          <Button 
                            size="sm" 
                            className="h-8 rounded-lg px-3 bg-primary text-[10px] font-bold" 
                            onClick={(e) => { e.stopPropagation(); handleAcceptRequest(n); }}
                            disabled={isProcessing === n.id}
                          >
                            {isProcessing === n.id ? <Loader2 size={12} className="animate-spin" /> : 'Accept'}
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-8 rounded-lg px-3 text-[10px] font-bold" 
                            onClick={(e) => { e.stopPropagation(); handleDeclineRequest(n.id); }}
                            disabled={isProcessing === n.id}
                          >
                            Decline
                          </Button>
                        </div>
                      )}
                    </div>
                    {!n.read && <div className="h-2 w-2 rounded-full bg-primary mt-2 shrink-0" />}
                  </div>
                ))
              ) : (
                <div className="p-12 text-center text-muted-foreground flex flex-col items-center gap-2">
                  <Bell size={24} className="opacity-20" />
                  <p className="text-xs font-bold uppercase tracking-widest opacity-40 italic">No new alerts</p>
                </div>
              )}
            </ScrollArea>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-primary cursor-pointer hover:opacity-80 transition-opacity relative shadow-lg shadow-primary/20">
              <Image 
                src={profile?.photoURL || "https://picsum.photos/seed/me/100/100"} 
                alt="Profile" 
                fill
                className="object-cover"
                sizes="40px"
              />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-2xl p-2 shadow-2xl">
            <DropdownMenuLabel className="font-headline font-bold px-3 py-2">Account</DropdownMenuLabel>
            <DropdownMenuSeparator className="mx-2" />
            <DropdownMenuItem className="rounded-xl cursor-pointer py-2 px-3 font-medium">Profile Settings</DropdownMenuItem>
            <DropdownMenuItem className="rounded-xl cursor-pointer py-2 px-3 font-medium">Privacy & Safety</DropdownMenuItem>
            <DropdownMenuSeparator className="mx-2" />
            <DropdownMenuItem 
              className="rounded-xl cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive font-bold gap-2 py-2 px-3"
              onClick={logout}
            >
              <LogOut size={16} /> Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="ghost" size="icon" className="md:hidden rounded-xl">
          <Menu size={24} />
        </Button>
      </div>
    </nav>
  );
}
