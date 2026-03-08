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
  ChevronLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { translateMessage } from '@/ai/flows/translate-message';
import { voiceToText } from '@/ai/flows/voice-to-text-message';
import { Message, User } from '@/types';
import { currentUser, mockFriends } from '@/lib/mock-data';
import { cn } from '@/lib/utils';

export function ChatWindow({ chatId, onBack }: { chatId: string, onBack?: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', senderId: 'u1', text: 'Hey there! How is Rizer Chat coming along?', timestamp: '10:00 AM', read: true, type: 'text' },
    { id: '2', senderId: 'me', text: 'Going great! Just implemented the AI translation feature.', timestamp: '10:05 AM', read: true, type: 'text' },
  ]);
  const [input, setInput] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const activeFriend = mockFriends[0];

  const handleSend = () => {
    if (!input.trim()) return;
    const newMessage: Message = {
      id: Date.now().toString(),
      senderId: 'me',
      text: input,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
      type: 'text'
    };
    setMessages([...messages, newMessage]);
    setInput('');
  };

  const handleTranslate = async (message: Message, targetLang: string) => {
    setIsTranslating(true);
    try {
      const result = await translateMessage({ message: message.text, targetLanguage: targetLang });
      setMessages(prev => prev.map(m => m.id === message.id ? { ...m, translatedText: result.translatedMessage } : m));
    } finally {
      setIsTranslating(false);
    }
  };

  const handleVoiceInput = async () => {
    // In a real app, record audio and convert to data URI
    // For now, we simulate the transcription flow with a toast or status
    setIsListening(true);
    setTimeout(() => {
      setInput(prev => prev + " Voice input simulated text...");
      setIsListening(false);
    }, 2000);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-card border rounded-none md:rounded-3xl overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="h-16 border-b flex items-center justify-between px-4 bg-background/50 backdrop-blur-sm z-10">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={onBack}>
            <ChevronLeft size={20} />
          </Button>
          <div className="relative">
            <Avatar className="h-10 w-10 border-2 border-primary/20">
              <AvatarImage src={activeFriend.avatarUrl} />
              <AvatarFallback>{activeFriend.displayName[0]}</AvatarFallback>
            </Avatar>
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-green-500 rounded-full border-2 border-background" />
          </div>
          <div>
            <p className="text-sm font-bold">{activeFriend.displayName}</p>
            <p className="text-[10px] text-muted-foreground animate-pulse-subtle">Online</p>
          </div>
        </div>
        <div className="flex items-center gap-1 md:gap-3">
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary"><Phone size={20} /></Button>
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary"><Video size={20} /></Button>
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary"><MoreVertical size={20} /></Button>
        </div>
      </div>

      {/* Messages Area */}
      <ScrollArea className="flex-1 p-4 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed opacity-90">
        <div className="flex flex-col gap-4">
          <div className="text-center my-4">
            <span className="text-[10px] bg-muted/50 text-muted-foreground px-3 py-1 rounded-full uppercase tracking-widest font-bold">Today</span>
          </div>
          
          {messages.map((m) => (
            <div key={m.id} className={cn("flex flex-col max-w-[80%]", m.senderId === 'me' ? "ml-auto items-end" : "items-start")}>
              <div className={cn(
                "p-3 rounded-2xl text-sm shadow-sm relative group",
                m.senderId === 'me' ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-white text-foreground rounded-tl-none"
              )}>
                <p>{m.text}</p>
                {m.translatedText && (
                  <div className="mt-2 pt-2 border-t border-white/20 italic opacity-90 text-[11px]">
                    <Languages size={10} className="inline mr-1" /> {m.translatedText}
                  </div>
                )}
                
                <button 
                  onClick={() => handleTranslate(m, 'Spanish')}
                  className="absolute -left-10 top-0 opacity-0 group-hover:opacity-100 p-1 hover:bg-muted rounded text-muted-foreground transition-all"
                >
                  <Languages size={14} />
                </button>
              </div>
              <span className="text-[10px] text-muted-foreground mt-1 px-1">{m.timestamp}</span>
            </div>
          ))}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="p-4 border-t bg-background/50 backdrop-blur-md">
        <div className="flex items-end gap-2 bg-muted/30 p-2 rounded-2xl border border-muted">
          <Button variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground hover:text-primary shrink-0"><Paperclip size={20} /></Button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            placeholder="Type your message..."
            className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-2 text-sm max-h-32 min-h-[40px] outline-none"
          />
          <div className="flex items-center gap-1 shrink-0">
            <Button variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground hover:text-primary"><Smile size={20} /></Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className={cn("h-10 w-10 transition-all", isListening ? "text-red-500 animate-pulse" : "text-muted-foreground hover:text-primary")}
              onClick={handleVoiceInput}
            >
              <Mic size={20} />
            </Button>
            <Button 
              onClick={handleSend}
              disabled={!input.trim()}
              className="h-10 w-10 rounded-xl bg-primary text-primary-foreground hover:brightness-110 shadow-lg shadow-primary/30 shrink-0"
            >
              <Send size={18} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
