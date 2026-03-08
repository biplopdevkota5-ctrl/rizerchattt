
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
  Plus,
  Zap,
  ShieldCheck,
  UserPlus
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
  limit, 
  doc, 
  updateDoc, 
  arrayUnion 
} from 'firebase/firestore';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';

interface CommunityViewProps {
  community: any;
  onBack: () => void;
}

export function CommunityView({ community, onBack }: CommunityViewProps) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [channels, setChannels] = useState<any[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isMember = community.members?.includes(user?.uid);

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

  const handleJoinCommunity = async () => {
    if (!user || isJoining) return;
    setIsJoining(true);
    try {
      await updateDoc(doc(db, 'communities', community.id), {
        members: arrayUnion(user.uid),
        memberCount: (community.memberCount || 0) + 1
      });
      toast({ title: "Joined!", description: `Welcome to ${community.name}!` });
    } catch (e) {
      toast({ variant: "destructive", title: "Failed to join" });
    } finally {
      setIsJoining(false);
    }
  };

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
      <aside className="w-72 bg-card/60 backdrop-blur-3xl border-r flex flex-col h-full shrink-0">
        <div className="h-20 border-b flex items-center px-6 gap-4">
          <Button variant="ghost" size="icon" onClick={onBack} className="rounded-2xl shrink-0 hover:bg-primary/10 hover:text-primary transition-all">
            <ChevronLeft size={22} />
          </Button>
          <div className="flex items-center gap-3 min-w-0">
             <div className="h-10 w-10 rounded-[1.25rem] overflow-hidden relative shrink-0 shadow-lg ring-2 ring-primary/5">
               <Image src={community.icon} alt={community.name} fill className="object-cover" />
             </div>
             <div>
                <p className="font-bold truncate text-sm tracking-tight">{community.name}</p>
                <div className="flex items-center gap-1.5">
                   <ShieldCheck size={10} className="text-primary" />
                   <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Verified Space</p>
                </div>
             </div>
          </div>
        </div>

        <ScrollArea className="flex-1 px-4 py-8">
          <div className="space-y-10">
            {!isMember && (
               <div className="p-5 bg-primary/10 rounded-[2rem] border border-primary/20 space-y-4 mb-4">
                  <div className="flex items-center gap-3 text-primary">
                    <Zap size={20} className="animate-pulse" />
                    <span className="font-bold text-sm tracking-tight">Join to Interact</span>
                  </div>
                  <Button 
                    onClick={handleJoinCommunity}
                    disabled={isJoining}
                    className="w-full h-11 rounded-[1.25rem] bg-primary shadow-xl shadow-primary/20 font-bold text-xs"
                  >
                    {isJoining ? <Loader2 className="animate-spin" /> : 'Confirm Membership'}
                  </Button>
               </div>
            )}

            <div className="space-y-2">
              <p className="px-4 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] mb-3">Text Channels</p>
              {channels.filter(c => c.type === 'text').map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedChannel(c)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all font-bold text-sm group",
                    selectedChannel?.id === c.id 
                      ? "bg-primary text-primary-foreground shadow-xl shadow-primary/20" 
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  )}
                >
                  <Hash size={18} className={cn("transition-colors", selectedChannel?.id === c.id ? "text-white" : "text-muted-foreground/50 group-hover:text-primary")} />
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <p className="px-4 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] mb-3">Lounge & Voice</p>
              {channels.filter(c => c.type === 'voice').map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedChannel(c)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all font-bold text-sm group",
                    selectedChannel?.id === c.id 
                      ? "bg-accent text-accent-foreground shadow-xl shadow-accent/20" 
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  )}
                >
                  <Volume2 size={18} className={cn("transition-colors", selectedChannel?.id === c.id ? "text-white" : "text-muted-foreground/50 group-hover:text-accent")} />
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        </ScrollArea>

        <div className="p-5 border-t bg-muted/20">
           <div className="flex items-center gap-4">
              <Avatar className="h-11 w-11 rounded-2xl border-2 border-primary/20 shadow-lg">
                <AvatarImage src={profile?.photoURL} className="object-cover" />
                <AvatarFallback className="bg-muted text-[10px]">{profile?.displayName?.[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                 <p className="text-sm font-bold truncate leading-tight">{profile?.displayName}</p>
                 <p className="text-[10px] text-muted-foreground font-bold truncate uppercase tracking-tighter">@{profile?.username}</p>
              </div>
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-primary/10 hover:text-primary"><Settings size={18} /></Button>
           </div>
        </div>
      </aside>

      {/* Main Channel View */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-20 border-b bg-background/50 backdrop-blur-2xl flex items-center justify-between px-8 z-10 shadow-sm">
           <div className="flex items-center gap-4">
              <div className={cn(
                "p-3 rounded-2xl",
                selectedChannel?.type === 'text' ? "bg-primary/10 text-primary" : "bg-accent/10 text-accent"
              )}>
                {selectedChannel?.type === 'text' ? <Hash size={22} /> : <Volume2 size={22} />}
              </div>
              <div>
                <h3 className="font-bold text-xl tracking-tight">{selectedChannel?.name || 'Loading Space...'}</h3>
                <div className="flex items-center gap-1.5">
                   <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                   <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
                    {selectedChannel?.type === 'text' ? 'Public Chat' : 'Active Voice Node'}
                   </p>
                </div>
              </div>
           </div>
           <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="h-11 w-11 rounded-[1.25rem] text-muted-foreground hover:text-primary hover:bg-muted"><Users size={22} /></Button>
              <Button variant="ghost" size="icon" className="h-11 w-11 rounded-[1.25rem] text-muted-foreground hover:text-primary hover:bg-muted"><LayoutGrid size={22} /></Button>
              <Button variant="ghost" size="icon" className="h-11 w-11 rounded-[1.25rem] text-muted-foreground hover:text-primary hover:bg-muted"><MoreVertical size={22} /></Button>
           </div>
        </header>

        {selectedChannel?.type === 'text' ? (
          <>
            <ScrollArea className="flex-1 p-8">
               <div className="flex flex-col gap-8 max-w-5xl mx-auto">
                  <div className="py-16 text-center border-b-2 border-dashed mb-8 bg-muted/10 rounded-[3rem] p-10 border-white/5 shadow-inner">
                     <div className="h-24 w-24 bg-primary/10 rounded-[2.5rem] flex items-center justify-center text-primary mx-auto mb-6 shadow-2xl ring-4 ring-primary/5">
                        <Hash size={48} />
                     </div>
                     <h2 className="text-4xl font-bold font-headline tracking-tight">Node #{selectedChannel.name}</h2>
                     <p className="text-muted-foreground mt-3 text-lg font-medium max-w-md mx-auto">Start the conversation in the {community.name} collective.</p>
                  </div>
                  {messages.map((m, idx) => (
                    <div key={m.id || idx} className="flex gap-5 group hover:bg-muted/20 p-4 rounded-[2rem] transition-all animate-in fade-in slide-in-from-bottom-2 duration-300">
                       <Avatar className="h-12 w-12 rounded-[1.25rem] border-2 border-white/5 shadow-lg shrink-0 overflow-hidden">
                          <AvatarImage src={m.senderPhoto} className="object-cover" />
                          <AvatarFallback className="bg-muted text-[10px]">{m.senderName?.[0]}</AvatarFallback>
                       </Avatar>
                       <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-3 mb-1.5">
                             <span className="font-bold text-base text-primary hover:underline cursor-pointer">@{m.senderName}</span>
                             <span className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest">
                                {m.timestamp?.toDate ? m.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Syncing...'}
                             </span>
                          </div>
                          <p className="text-sm leading-relaxed text-foreground/90 font-medium">{m.text}</p>
                       </div>
                    </div>
                  ))}
                  <div ref={scrollRef} className="h-6" />
               </div>
            </ScrollArea>
            <div className="p-8 border-t bg-background/80 backdrop-blur-2xl">
              <div className="flex items-end gap-4 bg-muted/40 p-3 rounded-[2rem] border border-white/5 max-w-5xl mx-auto shadow-inner transition-all focus-within:ring-2 focus-within:ring-primary/20">
                <Button variant="ghost" size="icon" className="h-12 w-12 text-muted-foreground hover:text-primary rounded-2xl shrink-0"><Plus size={24} /></Button>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
                  disabled={!isMember}
                  placeholder={isMember ? `Message #${selectedChannel.name}...` : "Join community to chat"}
                  className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 px-2 text-sm max-h-40 min-h-[52px] outline-none font-bold"
                />
                <Button 
                  onClick={handleSendMessage}
                  disabled={!input.trim() || !isMember}
                  className="h-12 w-12 rounded-2xl bg-primary text-primary-foreground hover:brightness-110 shadow-xl shadow-primary/30 shrink-0 transition-all active:scale-90"
                >
                  <Send size={22} />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 bg-slate-950 relative overflow-hidden">
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent opacity-40" />
             <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none" />
             
             {!isCalling ? (
                <div className="relative z-10 text-center space-y-10 animate-in zoom-in-95 duration-700">
                   <div className="h-48 w-48 bg-accent/20 rounded-[3rem] flex items-center justify-center text-accent mx-auto border-4 border-accent/20 shadow-[0_0_70px_rgba(29,172,201,0.25)] relative group overflow-hidden">
                      <Volume2 size={100} className="group-hover:scale-110 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-accent/5 animate-pulse" />
                   </div>
                   <div className="space-y-4">
                      <h2 className="text-5xl font-headline font-bold text-white tracking-tight">Collective Audio</h2>
                      <p className="text-slate-400 text-xl font-medium max-w-md mx-auto">Step into the frequency. Connect with members in real-time node communication.</p>
                   </div>
                   <div className="flex gap-5 justify-center pt-4">
                      <Button 
                        onClick={() => {
                          if(!isMember) {
                            toast({ variant: "destructive", title: "Access Denied", description: "You must join this community first." });
                            return;
                          }
                          setIsCalling(true);
                        }}
                        className="h-18 px-12 rounded-[1.75rem] bg-accent hover:bg-accent/90 text-white text-2xl font-bold gap-4 shadow-[0_20px_40px_rgba(29,172,201,0.3)] transition-all active:scale-95"
                      >
                        <Zap size={28} /> Join Node
                      </Button>
                      <Button variant="outline" className="h-18 w-18 rounded-[1.75rem] border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition-all">
                        <Settings size={32} />
                      </Button>
                   </div>
                </div>
             ) : (
                <div className="w-full h-full flex flex-col relative z-10 animate-in fade-in duration-700 p-6">
                   <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-2">
                      <div className="bg-slate-900/50 backdrop-blur-xl rounded-[2.5rem] border border-white/5 relative overflow-hidden flex flex-col items-center justify-center group shadow-2xl">
                         <div className="absolute top-6 left-6 z-20">
                            <Badge className="bg-primary/80 backdrop-blur-md text-white border-none px-4 py-1.5 rounded-full font-bold uppercase tracking-widest text-[9px]">Master Node</Badge>
                         </div>
                         <div className="h-40 w-40 rounded-[2.5rem] overflow-hidden border-8 border-primary/20 relative shadow-2xl transition-all group-hover:scale-105 duration-500">
                            <Image src={profile?.photoURL} alt="Me" fill className="object-cover" />
                         </div>
                         <p className="mt-6 font-bold text-white text-xl tracking-tight">{profile?.displayName}</p>
                         <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      </div>

                      {[1, 2].map((i) => (
                        <div key={i} className="bg-slate-900/50 backdrop-blur-xl rounded-[2.5rem] border border-white/5 relative overflow-hidden flex flex-col items-center justify-center group shadow-2xl">
                          <div className="absolute top-6 left-6 z-20">
                              <Badge className="bg-red-500/80 backdrop-blur-md text-white border-none px-4 py-1.5 rounded-full font-bold uppercase tracking-widest text-[9px] animate-pulse">Live Link</Badge>
                          </div>
                          {isScreenSharing && i === 1 ? (
                              <div className="w-full h-full bg-slate-800/50 flex flex-col items-center justify-center gap-6">
                                <div className="p-8 bg-primary/10 rounded-full animate-pulse shadow-2xl shadow-primary/20">
                                  <Monitor size={100} className="text-primary" />
                                </div>
                                <p className="text-primary font-bold uppercase tracking-[0.3em] text-xs">Transmitting Stream...</p>
                              </div>
                          ) : (
                              <>
                                <div className="h-40 w-40 rounded-[2.5rem] overflow-hidden border-8 border-white/5 relative shadow-2xl grayscale group-hover:grayscale-0 transition-all duration-700">
                                    <Image src={`https://picsum.photos/seed/node-${i}/400/400`} alt="Peer" fill className="object-cover" />
                                </div>
                                <p className="mt-6 font-bold text-slate-300 text-xl tracking-tight">Active Participant {i}</p>
                                <div className="absolute bottom-6 right-6 h-4 w-4 bg-green-500 rounded-full border-4 border-slate-950 shadow-lg" />
                              </>
                          )}
                        </div>
                      ))}
                   </div>

                   <div className="h-32 flex items-center justify-center gap-8 pb-4">
                      <Button variant="outline" className="h-16 w-16 rounded-[1.5rem] bg-slate-900 border-white/5 text-white hover:bg-slate-800 shadow-xl"><Mic size={28} /></Button>
                      <Button variant="outline" className="h-16 w-16 rounded-[1.5rem] bg-slate-900 border-white/5 text-white hover:bg-slate-800 shadow-xl"><Video size={28} /></Button>
                      <Button 
                        onClick={() => setIsScreenSharing(!isScreenSharing)}
                        className={cn(
                          "h-16 w-16 rounded-[1.5rem] transition-all shadow-2xl",
                          isScreenSharing ? "bg-primary text-white shadow-primary/20" : "bg-slate-900 border-white/5 text-white hover:bg-slate-800 border"
                        )}
                      >
                        <Monitor size={28} />
                      </Button>
                      <Button 
                        onClick={() => { setIsCalling(false); setIsScreenSharing(false); }}
                        className="h-16 px-10 rounded-[1.5rem] bg-destructive hover:bg-destructive/90 text-white font-bold gap-3 shadow-[0_20px_40px_rgba(239,68,68,0.3)] transition-all active:scale-95"
                      >
                        <PhoneOff size={28} /> Shutdown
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

function Loader2(props: any) {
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
      className={cn("animate-spin", props.className)}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  )
}
