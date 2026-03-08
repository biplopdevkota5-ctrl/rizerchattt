
"use client";
import { useState, useEffect, useRef } from 'react';
import { 
  Hash, 
  Volume2, 
  Users, 
  Settings, 
  ChevronLeft, 
  Send, 
  Mic, 
  Video, 
  Monitor, 
  PhoneOff,
  Phone,
  LayoutGrid,
  MoreVertical,
  Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/firebase/config';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  addDoc, 
  serverTimestamp, 
  limit 
} from 'firebase/firestore';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface CommunityViewProps {
  community: any;
  onBack: () => void;
}

export function CommunityView({ community, onBack }: CommunityViewProps) {
  const { user, profile } = useAuth();
  const [channels, setChannels] = useState<any[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!community.id) return;
    const q = query(collection(db, 'communities', community.id, 'channels'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChannels(fetched);
      if (fetched.length > 0 && !selectedChannel) {
        setSelectedChannel(fetched[0]);
      }
    });
    return () => unsubscribe();
  }, [community.id]);

  useEffect(() => {
    if (!community.id || !selectedChannel || selectedChannel.type !== 'text') {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'communities', community.id, 'channels', selectedChannel.id, 'messages'),
      orderBy('timestamp', 'asc'),
      limit(100)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, [community.id, selectedChannel]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || !user || !selectedChannel) return;
    const text = input;
    setInput('');
    try {
      await addDoc(collection(db, 'communities', community.id, 'channels', selectedChannel.id, 'messages'), {
        senderId: user.uid,
        senderName: profile?.displayName || 'User',
        senderPhoto: profile?.photoURL || '',
        text,
        timestamp: serverTimestamp()
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex h-full bg-background overflow-hidden animate-in fade-in duration-500">
      {/* Community Sidebar */}
      <aside className="w-64 bg-card border-r flex flex-col h-full shrink-0">
        <div className="h-20 border-b flex items-center px-4 gap-3">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-xl shrink-0">
            <ChevronLeft size={20} />
          </Button>
          <div className="flex items-center gap-2 min-w-0">
             <div className="h-8 w-8 rounded-lg overflow-hidden relative shrink-0">
               <Image src={community.icon} alt={community.name} fill className="object-cover" />
             </div>
             <p className="font-bold truncate text-sm">{community.name}</p>
          </div>
        </div>

        <ScrollArea className="flex-1 px-3 py-6">
          <div className="space-y-8">
            <div className="space-y-1">
              <p className="px-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Text Channels</p>
              {channels.filter(c => c.type === 'text').map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedChannel(c)}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all font-medium text-sm",
                    selectedChannel?.id === c.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Hash size={18} className={selectedChannel?.id === c.id ? "text-primary" : "text-muted-foreground/50"} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <p className="px-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Voice Channels</p>
              {channels.filter(c => c.type === 'voice').map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedChannel(c)}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all font-medium text-sm",
                    selectedChannel?.id === c.id ? "bg-accent/10 text-accent" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Volume2 size={18} className={selectedChannel?.id === c.id ? "text-accent" : "text-muted-foreground/50"} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        </ScrollArea>

        <div className="p-4 border-t bg-muted/20">
           <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 rounded-xl border-2 border-primary/20">
                <AvatarImage src={profile?.photoURL} />
                <AvatarFallback>{profile?.displayName?.[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                 <p className="text-xs font-bold truncate">{profile?.displayName}</p>
                 <p className="text-[10px] text-muted-foreground truncate uppercase tracking-tighter">@{profile?.username}</p>
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg"><Settings size={16} /></Button>
           </div>
        </div>
      </aside>

      {/* Main Channel View */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-20 border-b bg-background/50 backdrop-blur-xl flex items-center justify-between px-6 z-10">
           <div className="flex items-center gap-3">
              {selectedChannel?.type === 'text' ? <Hash size={24} className="text-muted-foreground" /> : <Volume2 size={24} className="text-accent" />}
              <div>
                <h3 className="font-bold text-lg">{selectedChannel?.name || 'Loading...'}</h3>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                  {selectedChannel?.type === 'text' ? 'Public Chat' : 'Voice/Video Active'}
                </p>
              </div>
           </div>
           <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground"><Users size={20} /></Button>
              <Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground"><LayoutGrid size={20} /></Button>
              <Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground"><MoreVertical size={20} /></Button>
           </div>
        </header>

        {selectedChannel?.type === 'text' ? (
          <>
            <ScrollArea className="flex-1 p-6">
               <div className="flex flex-col gap-6 max-w-4xl mx-auto">
                  <div className="py-12 text-center border-b border-dashed mb-6">
                     <div className="h-20 w-20 bg-primary/5 rounded-[2rem] flex items-center justify-center text-primary mx-auto mb-4">
                        <Hash size={40} />
                     </div>
                     <h2 className="text-3xl font-bold font-headline">Welcome to #{selectedChannel.name}!</h2>
                     <p className="text-muted-foreground mt-2">This is the start of the #{selectedChannel.name} channel.</p>
                  </div>
                  {messages.map((m, idx) => (
                    <div key={m.id || idx} className="flex gap-4 group hover:bg-muted/30 p-2 rounded-2xl transition-all">
                       <Avatar className="h-11 w-11 rounded-2xl border-2 border-primary/5 shrink-0">
                          <AvatarImage src={m.senderPhoto} className="object-cover" />
                          <AvatarFallback>{m.senderName?.[0]}</AvatarFallback>
                       </Avatar>
                       <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2 mb-1">
                             <span className="font-bold text-sm text-primary hover:underline cursor-pointer">{m.senderName}</span>
                             <span className="text-[10px] font-bold text-muted-foreground/60 uppercase">
                                {m.timestamp?.toDate ? m.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                             </span>
                          </div>
                          <p className="text-sm leading-relaxed text-foreground/90">{m.text}</p>
                       </div>
                    </div>
                  ))}
                  <div ref={scrollRef} className="h-4" />
               </div>
            </ScrollArea>
            <div className="p-6 border-t bg-background/80 backdrop-blur-2xl">
              <div className="flex items-end gap-3 bg-muted/40 p-2 rounded-[1.5rem] border border-muted/50 max-w-4xl mx-auto">
                <Button variant="ghost" size="icon" className="h-12 w-12 text-muted-foreground hover:text-primary rounded-xl shrink-0"><Plus size={22} /></Button>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
                  placeholder={`Message #${selectedChannel.name}`}
                  className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 px-2 text-sm max-h-40 min-h-[48px] outline-none font-medium"
                />
                <Button 
                  onClick={handleSendMessage}
                  disabled={!input.trim()}
                  className="h-12 w-12 rounded-xl bg-primary text-primary-foreground hover:brightness-110 shadow-lg shadow-primary/20 shrink-0"
                >
                  <Send size={20} />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-950 relative overflow-hidden">
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
             
             {!isCalling ? (
                <div className="relative z-10 text-center space-y-8 animate-in zoom-in-95 duration-500">
                   <div className="h-40 w-40 bg-accent/20 rounded-full flex items-center justify-center text-accent mx-auto border-4 border-accent/20 shadow-[0_0_50px_rgba(29,172,201,0.2)]">
                      <Volume2 size={80} />
                   </div>
                   <div className="space-y-4">
                      <h2 className="text-4xl font-headline font-bold text-white">Ready to join?</h2>
                      <p className="text-slate-400 text-lg">Others in {community.name} are waiting for you.</p>
                   </div>
                   <div className="flex gap-4 justify-center">
                      <Button 
                        onClick={() => setIsCalling(true)}
                        className="h-16 px-10 rounded-2xl bg-accent hover:bg-accent/90 text-white text-xl font-bold gap-3 shadow-2xl shadow-accent/40"
                      >
                        <Phone size={24} /> Join Channel
                      </Button>
                      <Button variant="outline" className="h-16 w-16 rounded-2xl border-slate-800 bg-slate-900 text-slate-400">
                        <Settings size={28} />
                      </Button>
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col relative z-10 animate-in fade-in duration-500">
                   <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
                      <div className="bg-slate-900 rounded-3xl border border-slate-800 relative overflow-hidden flex flex-col items-center justify-center group shadow-2xl">
                         <div className="absolute top-4 left-4 z-20">
                            <Badge className="bg-slate-800/80 backdrop-blur-md text-white border-slate-700">You</Badge>
                         </div>
                         <div className="h-32 w-32 rounded-full overflow-hidden border-4 border-primary/20 relative">
                            <Image src={profile?.photoURL} alt="Me" fill className="object-cover" />
                         </div>
                         <p className="mt-4 font-bold text-white text-lg">Biplop Devkota</p>
                         <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>

                      <div className="bg-slate-900 rounded-3xl border border-slate-800 relative overflow-hidden flex flex-col items-center justify-center group shadow-2xl">
                         <div className="absolute top-4 left-4 z-20">
                            <Badge className="bg-red-500/80 backdrop-blur-md text-white border-none animate-pulse">Live</Badge>
                         </div>
                         {isScreenSharing ? (
                            <div className="w-full h-full bg-slate-800 flex flex-col items-center justify-center gap-4">
                               <Monitor size={80} className="text-primary animate-pulse" />
                               <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Screen Sharing Active</p>
                            </div>
                         ) : (
                            <>
                               <div className="h-32 w-32 rounded-full overflow-hidden border-4 border-accent/20 relative">
                                  <Image src="https://picsum.photos/seed/friend-call/200/200" alt="Friend" fill className="object-cover" />
                               </div>
                               <p className="mt-4 font-bold text-white text-lg">Alex Johnson</p>
                            </>
                         )}
                         <div className="absolute bottom-4 right-4 h-8 w-8 bg-green-500 rounded-full border-4 border-slate-950" />
                      </div>
                   </div>

                   <div className="h-28 flex items-center justify-center gap-6 pb-6">
                      <Button variant="outline" className="h-14 w-14 rounded-2xl bg-slate-900 border-slate-800 text-white hover:bg-slate-800"><Mic size={24} /></Button>
                      <Button variant="outline" className="h-14 w-14 rounded-2xl bg-slate-900 border-slate-800 text-white hover:bg-slate-800"><Video size={24} /></Button>
                      <Button 
                        onClick={() => setIsScreenSharing(!isScreenSharing)}
                        className={cn(
                          "h-14 w-14 rounded-2xl transition-all",
                          isScreenSharing ? "bg-primary text-white" : "bg-slate-900 border-slate-800 text-white hover:bg-slate-800 border"
                        )}
                      >
                        <Monitor size={24} />
                      </Button>
                      <Button 
                        onClick={() => { setIsCalling(false); setIsScreenSharing(false); }}
                        className="h-14 px-8 rounded-2xl bg-destructive hover:bg-destructive/90 text-white font-bold gap-2 shadow-2xl shadow-destructive/40"
                      >
                        <PhoneOff size={24} /> Leave
                      </Button>
                   </div>
                </div>
             )}
          </div>
        )}
      </main>
    </div>
  );
}
