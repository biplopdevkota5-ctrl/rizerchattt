
"use client";
import { useState, useEffect } from 'react';
import { Bell, Search, MessageCircle, Menu, LogOut, Check, X, UserPlus, Heart, Loader2, Zap, Shield } from 'lucide-react';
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
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(15)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(notes);
      setUnreadCount(notes.filter(n => !n.read).length);
    }, (error) => {
      console.warn("Notification sync delayed:", error);
    });
    return () => unsubscribe();
  }, [user]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (e) {
      console.error(e);
    }
  };

  const handleAcceptRequest = async (note: any) => {
    if (!user || isProcessing === note.id) return;
    setIsProcessing(note.id);
    try {
      await setDoc(doc(db, 'users', user.uid, 'friends', note.senderId), {
        uid: note.senderId,
        addedAt: serverTimestamp()
      });
      await setDoc(doc(db, 'users', note.senderId, 'friends', user.uid), {
        uid: user.uid,
        addedAt: serverTimestamp()
      });
      
      await addDoc(collection(db, 'notifications'), {
        recipientId: note.senderId,
        senderId: user.uid,
        senderName: profile?.displayName || 'User',
        senderPhoto: profile?.photoURL || '',
        type: 'accepted_request',
        content: `is now your friend!`,
        read: false,
        timestamp: serverTimestamp()
      });

      await deleteDoc(doc(db, 'notifications', note.id));
      toast({ title: "Connected!", description: `You and ${note.senderName} are friends now.` });
    } catch (e) {
      toast({ variant: "destructive", title: "Error" });
    } finally {
      setIsProcessing(null);
    }
  };

  return (
    <nav className="h-16 bg-card/80 backdrop-blur-2xl border-b flex items-center justify-between px-4 md:px-8 sticky top-0 z-[100] shadow-sm">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.location.href = '/'}>
          <div className="bg-primary p-2.5 rounded-[1.25rem] text-white group-hover:rotate-[15deg] transition-all duration-500 shadow-xl shadow-primary/30">
            <Zap size={22} fill="currentColor" />
          </div>
          <span className="font-headline font-bold text-2xl tracking-tighter hidden sm:block">Rizer<span className="text-primary">Chat</span></span>
        </div>
      </div>

      <div className="flex-1 max-w-lg px-8 hidden md:block">
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
          <Input 
            className="pl-12 bg-muted/40 border-none focus-visible:ring-2 focus-visible:ring-primary/20 h-11 rounded-2xl transition-all placeholder:font-medium text-sm" 
            placeholder="Search the Verse..." 
          />
        </div>
      </div>

      <div className="flex items-center gap-1 md:gap-5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="relative cursor-pointer hover:bg-muted/50 p-3 rounded-2xl transition-all group active:scale-95">
              <Bell size={22} className="text-muted-foreground group-hover:text-primary transition-colors" />
              {unreadCount > 0 && (
                <Badge className="absolute top-2 right-2 h-4.5 w-4.5 flex items-center justify-center p-0 border-3 border-card bg-primary animate-pulse text-[9px] font-bold">
                  {unreadCount}
                </Badge>
              )}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 rounded-[2rem] p-0 overflow-hidden shadow-2xl border-none">
            <DropdownMenuLabel className="p-6 font-headline font-bold flex justify-between items-center bg-muted/30">
              Activity
              <span className="text-[10px] bg-primary text-white px-3 py-1 rounded-full uppercase tracking-widest">{notifications.length} Alerts</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="m-0 opacity-50" />
            <ScrollArea className="max-h-[420px]">
              {notifications.length > 0 ? (
                notifications.map((n) => (
                  <div 
                    key={n.id} 
                    className={`p-5 flex gap-4 hover:bg-muted/50 transition-all cursor-pointer border-b border-muted/30 last:border-0 ${!n.read ? 'bg-primary/5' : ''}`}
                    onClick={() => handleMarkAsRead(n.id)}
                  >
                    <Avatar className="h-11 w-11 shrink-0 rounded-2xl border-2 border-background shadow-sm overflow-hidden">
                      <AvatarImage src={n.senderPhoto} className="object-cover" />
                      <AvatarFallback className="bg-muted text-[10px]">{n.senderName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs leading-relaxed font-medium">
                        <span className="font-bold text-foreground">@{n.senderName}</span> {n.content}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-1.5 font-bold uppercase tracking-widest">
                        <Check size={10} className="text-primary" /> {n.timestamp?.toDate ? n.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                      </p>
                      {n.type === 'friend_request' && (
                        <div className="flex gap-2 mt-4">
                          <Button 
                            size="sm" 
                            className="h-9 rounded-xl px-4 bg-primary text-[10px] font-bold shadow-lg shadow-primary/10" 
                            onClick={(e) => { e.stopPropagation(); handleAcceptRequest(n); }}
                            disabled={isProcessing === n.id}
                          >
                            {isProcessing === n.id ? <Loader2 size={12} className="animate-spin" /> : 'Confirm'}
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="h-9 rounded-xl px-4 text-[10px] font-bold bg-muted/30" 
                            onClick={(e) => { e.stopPropagation(); deleteDoc(doc(db, 'notifications', n.id)); }}
                            disabled={isProcessing === n.id}
                          >
                            Ignore
                          </Button>
                        </div>
                      )}
                    </div>
                    {!n.read && <div className="h-2 w-2 rounded-full bg-primary mt-3 shrink-0" />}
                  </div>
                ))
              ) : (
                <div className="p-16 text-center text-muted-foreground flex flex-col items-center gap-4">
                  <Bell size={48} className="opacity-5 animate-pulse" />
                  <p className="text-xs font-bold uppercase tracking-[0.2em] opacity-30 italic">No activity yet</p>
                </div>
              )}
            </ScrollArea>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="h-11 w-11 rounded-[1.25rem] overflow-hidden border-2 border-primary/20 cursor-pointer hover:scale-105 active:scale-95 transition-all relative shadow-xl shadow-primary/5">
              <Image 
                src={profile?.photoURL || "https://picsum.photos/seed/me/100/100"} 
                alt="Me" 
                fill
                className="object-cover"
                sizes="44px"
              />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64 rounded-[2rem] p-3 shadow-2xl border-none">
            <DropdownMenuLabel className="font-headline font-bold px-4 py-3 text-lg">My Portal</DropdownMenuLabel>
            <DropdownMenuSeparator className="mx-3 opacity-50" />
            <DropdownMenuItem className="rounded-xl cursor-pointer py-3 px-4 font-bold text-sm gap-3"><SettingsIcon size={18} /> Console Settings</DropdownMenuItem>
            <DropdownMenuItem className="rounded-xl cursor-pointer py-3 px-4 font-bold text-sm gap-3"><Shield size={18} /> Privacy Vault</DropdownMenuItem>
            <DropdownMenuSeparator className="mx-3 opacity-50" />
            <DropdownMenuItem 
              className="rounded-xl cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive font-bold gap-3 py-3 px-4 text-sm mt-1"
              onClick={logout}
            >
              <LogOut size={18} /> Shutdown Session
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="ghost" size="icon" className="md:hidden rounded-2xl bg-muted/40 h-11 w-11" onClick={() => setSearchOpen(!searchOpen)}>
          <Menu size={24} />
        </Button>
      </div>
    </nav>
  );
}

function SettingsIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}
