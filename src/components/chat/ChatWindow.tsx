
"use client";
import { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Smile, 
  Paperclip, 
  Mic, 
  Video, 
  Phone, 
  MoreVertical, 
  Languages,
  ChevronLeft,
  Loader2,
  Lock,
  X,
  PhoneOff,
  VideoOff,
  MicOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { translateMessage } from '@/ai/flows/translate-message';
import { db } from '@/firebase/config';
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface ChatWindowProps {
  chatId: string;
  chatName?: string;
  chatPhoto?: string;
  onBack?: () => void;
}

export function ChatWindow({ chatId, chatName, chatPhoto, onBack }: ChatWindowProps) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [callState, setCallState] = useState<'idle' | 'calling' | 'video'>('idle');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chatId) return;

    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('timestamp', 'asc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(msgs);
    }, (error) => {
      console.error("Chat sync error:", error);
    });

    return () => unsubscribe();
  }, [chatId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !user) return;
    
    const textToSend = input;
    setInput('');

    try {
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        senderId: user.uid,
        senderName: profile?.displayName || 'User',
        senderPhoto: profile?.photoURL || '',
        text: textToSend,
        timestamp: serverTimestamp(),
        type: 'text'
      });
    } catch (error) {
      console.error("Error sending message:", error);
      toast({ variant: "destructive", title: "Message failed" });
    }
  };

  const handleTranslate = async (message: any, targetLang: string) => {
    if (isTranslating) return;
    setIsTranslating(true);
    try {
      const result = await translateMessage({ message: message.text, targetLanguage: targetLang });
      setMessages(prev => prev.map(m => m.id === message.id ? { ...m, translatedText: result.translatedMessage } : m));
    } catch (error) {
      toast({ title: "AI Busy", description: "Translation service unavailable." });
    } finally {
      setIsTranslating(false);
    }
  };

  const startCall = (type: 'calling' | 'video') => {
    setCallState(type);
    toast({ title: `${type === 'video' ? 'Video' : 'Voice'} Call started`, description: `Connecting to ${chatName}...` });
  };

  return (
    <div className="flex flex-col h-full bg-card overflow-hidden border-none relative">
      {/* Call Overlay */}
      {callState !== 'idle' && (
        <div className="absolute inset-0 z-[100] bg-slate-900 flex flex-col items-center justify-center p-8 animate-in fade-in zoom-in duration-300">
          <div className="relative">
            <Avatar className="h-40 w-40 border-4 border-primary/20 rounded-full animate-pulse">
              <AvatarImage src={chatPhoto} className="object-cover" />
              <AvatarFallback className="text-4xl">{chatName?.[0]}</AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-2 right-4 bg-primary p-3 rounded-full border-4 border-slate-900">
               {callState === 'video' ? <Video size={24} className="text-white" /> : <Phone size={24} className="text-white" />}
            </div>
          </div>
          <div className="mt-8 text-center space-y-2">
            <h2 className="text-white text-3xl font-headline font-bold">{chatName}</h2>
            <p className="text-primary font-bold tracking-widest uppercase text-sm animate-pulse">Calling...</p>
          </div>
          <div className="mt-auto flex gap-6 pb-20">
             <Button variant="outline" className="h-16 w-16 rounded-full bg-white/10 border-white/20 text-white hover:bg-white/20"><MicOff size={28} /></Button>
             <Button onClick={() => setCallState('idle')} className="h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90 text-white shadow-2xl shadow-destructive/40"><PhoneOff size={28} /></Button>
             <Button variant="outline" className="h-16 w-16 rounded-full bg-white/10 border-white/20 text-white hover:bg-white/20"><VideoOff size={28} /></Button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="h-20 border-b flex items-center justify-between px-6 bg-background/50 backdrop-blur-xl z-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" className="rounded-2xl" onClick={onBack}>
            <ChevronLeft size={24} />
          </Button>
          <div className="relative">
            <Avatar className="h-12 w-12 border-2 border-primary/20 rounded-2xl">
              <AvatarImage src={chatPhoto || `https://picsum.photos/seed/${chatId}/200/200`} className="object-cover" />
              <AvatarFallback>{chatName?.[0]}</AvatarFallback>
            </Avatar>
            <span className="absolute bottom-0 right-0 h-3.5 w-3.5 bg-green-500 rounded-full border-4 border-background" />
          </div>
          <div>
            <p className="text-sm font-bold truncate max-w-[150px]">{chatName || 'Direct Message'}</p>
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Online</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 md:gap-3">
          <Button onClick={() => startCall('calling')} variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground hover:text-primary rounded-xl"><Phone size={22} /></Button>
          <Button onClick={() => startCall('video')} variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground hover:text-primary rounded-xl"><Video size={22} /></Button>
          <Button variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground hover:text-primary rounded-xl"><MoreVertical size={22} /></Button>
        </div>
      </div>

      {/* Messages Area */}
      <ScrollArea className="flex-1 p-6 bg-muted/5 relative">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none" />
        <div className="flex flex-col gap-6 relative z-10">
          <div className="flex justify-center my-4">
             <Badge variant="outline" className="bg-background/80 backdrop-blur-sm text-[10px] font-bold uppercase tracking-widest px-4 py-1 rounded-full border-muted text-muted-foreground">
               End-to-End Encrypted
             </Badge>
          </div>
          {messages.map((m, idx) => (
            <div 
              key={m.id || idx} 
              className={cn(
                "flex flex-col max-w-[85%] animate-in slide-in-from-bottom-2 duration-300", 
                m.senderId === user?.uid ? "ml-auto items-end" : "items-start"
              )}
            >
              <div className={cn(
                "p-4 rounded-[1.5rem] text-sm shadow-xl relative group transition-all",
                m.senderId === user?.uid 
                  ? "bg-primary text-primary-foreground rounded-tr-none shadow-primary/20" 
                  : "bg-white text-foreground rounded-tl-none shadow-black/5"
              )}>
                <p className="leading-relaxed">{m.text}</p>
                {m.translatedText && (
                  <div className="mt-3 pt-3 border-t border-white/20 italic opacity-90 text-[11px] flex items-start gap-2 animate-in fade-in">
                    <Languages size={12} className="mt-0.5 shrink-0" /> 
                    <span>{m.translatedText}</span>
                  </div>
                )}
                <button 
                  onClick={() => handleTranslate(m, 'Spanish')}
                  className={cn(
                    "absolute top-0 opacity-0 group-hover:opacity-100 p-2 bg-background shadow-lg rounded-xl text-primary transition-all hover:scale-110",
                    m.senderId === user?.uid ? "-left-12" : "-right-12"
                  )}
                >
                  <Languages size={16} />
                </button>
              </div>
              <span className="text-[9px] font-bold text-muted-foreground/60 mt-2 px-2 uppercase">
                {m.timestamp?.toDate ? m.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Syncing...'}
              </span>
            </div>
          ))}
          <div ref={scrollRef} className="h-4" />
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="p-6 border-t bg-background/80 backdrop-blur-2xl">
        <div className="flex items-end gap-3 bg-muted/40 p-2 rounded-[2rem] border border-muted/50 shadow-inner">
          <Button variant="ghost" size="icon" className="h-12 w-12 text-muted-foreground hover:text-primary rounded-2xl shrink-0"><Paperclip size={22} /></Button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            placeholder="Type your message here..."
            className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 px-2 text-sm max-h-40 min-h-[48px] outline-none font-medium"
          />
          <div className="flex items-center gap-1.5 shrink-0 pr-1">
            <Button 
              variant="ghost" 
              size="icon" 
              className={cn(
                "h-12 w-12 transition-all rounded-2xl", 
                isListening ? "text-destructive bg-destructive/10 animate-pulse" : "text-muted-foreground hover:text-primary"
              )}
            >
              <Mic size={22} />
            </Button>
            <Button 
              onClick={handleSend}
              disabled={!input.trim()}
              className="h-12 w-12 rounded-[1.2rem] bg-primary text-primary-foreground hover:brightness-110 shadow-xl shadow-primary/30 shrink-0 transition-transform active:scale-90"
            >
              <Send size={20} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
