"use client";
import { useState, useEffect } from 'react';
import { Bell, Search, MessageCircle, Menu, LogOut, Check, X, UserPlus, Heart, Loader2, Zap, Shield, Settings as SettingsIcon } from 'lucide-react';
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

interface NavbarProps {
  onSettingsClick?: () => void;
}

export function Navbar({ onSettingsClick }: NavbarProps) {
  const { profile, user, logout } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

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
      toast({ title: "Connected!", description: `You and ${note.senderName} are friends.` });
    } catch (e) {
      toast({ variant: "destructive", title: "Error" });
    } finally {
      setIsProcessing(null);
    }
  };

  return (
    <nav className="h-14 md:h-16 bg-card/80 backdrop-blur-2xl border-b flex items-center justify-between px-4 md:px-8 sticky top-0 z-[100] shadow-sm">
      <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.location.href = '/'}>
        <div className="bg-primary p-2 rounded-xl text-white shadow-lg">
          <Zap size={18} fill="currentColor" />
        </div>
        <span className="font-headline font-bold text-xl tracking-tight">Rizer<span className="text-primary">Chat</span></span>
      </div>

      <div className="flex-1 max-w-lg px-4 hidden md:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input className="pl-10 bg-muted/40 border-none h-10 rounded-xl text-sm" placeholder="Search..." />
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="relative cursor-pointer p-2 rounded-xl hover:bg-muted/50 transition-colors">
              <Bell size={20} className="text-muted-foreground" />
              {unreadCount > 0 && (
                <Badge className="absolute top-1 right-1 h-4 w-4 flex items-center justify-center p-0 bg-primary text-[8px] font-bold">
                  {unreadCount}
                </Badge>
              )}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 rounded-[1.5rem] p-0 overflow-hidden shadow-2xl border-none mt-2">
            <DropdownMenuLabel className="p-4 font-headline font-bold flex justify-between items-center bg-muted/30">
              Activity
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="m-0" />
            <ScrollArea className="max-h-[350px]">
              {notifications.length > 0 ? (
                notifications.map((n) => (
                  <div key={n.id} className={`p-4 flex gap-3 hover:bg-muted/50 border-b last:border-0 ${!n.read ? 'bg-primary/5' : ''}`} onClick={() => handleMarkAsRead(n.id)}>
                    <Avatar className="h-10 w-10 rounded-xl overflow-hidden">
                      <AvatarImage src={n.senderPhoto} className="object-cover" />
                      <AvatarFallback>{n.senderName?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs">
                        <span className="font-bold">@{n.senderName}</span> {n.content}
                      </p>
                      {n.type === 'friend_request' && (
                        <div className="flex gap-2 mt-3">
                          <Button size="sm" className="h-8 rounded-lg px-4 bg-primary text-[10px] font-bold" onClick={(e) => { e.stopPropagation(); handleAcceptRequest(n); }}>Confirm</Button>
                          <Button size="sm" variant="ghost" className="h-8 rounded-lg px-4 text-[10px] font-bold" onClick={(e) => { e.stopPropagation(); deleteDoc(doc(db, 'notifications', n.id)); }}>Ignore</Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-muted-foreground text-xs font-bold uppercase tracking-widest opacity-30">No notifications</div>
              )}
            </ScrollArea>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="h-9 w-9 md:h-10 md:w-10 rounded-xl overflow-hidden border border-primary/20 cursor-pointer shadow-md relative">
              <Image 
                src={profile?.photoURL || "https://picsum.photos/seed/me/100/100"} 
                alt="Profile" 
                fill
                className="object-cover"
                sizes="40px"
              />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64 rounded-[1.5rem] p-2 mt-2">
            <DropdownMenuLabel className="font-headline font-bold px-4 py-2">Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={onSettingsClick}
              className="rounded-xl cursor-pointer py-2.5 px-4 font-bold text-sm gap-3"
            >
              <SettingsIcon size={16} /> Settings
            </DropdownMenuItem>
            <DropdownMenuItem className="rounded-xl cursor-pointer py-2.5 px-4 font-bold text-sm gap-3"><Shield size={16} /> Privacy</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="rounded-xl cursor-pointer text-destructive focus:bg-destructive/10 font-bold gap-3 py-2.5 px-4 text-sm" onClick={logout}>
              <LogOut size={16} /> Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}
