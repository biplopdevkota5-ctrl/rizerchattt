
"use client";
import { Home, Globe, MessageSquare, LayoutGrid, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const navItems = [
  { id: 'home', icon: Home, label: 'Feed' },
  { id: 'explore', icon: Globe, label: 'Explore' },
  { id: 'messages', icon: MessageSquare, label: 'Chat' },
  { id: 'communities', icon: LayoutGrid, label: 'Spaces' },
  { id: 'profile', icon: User, label: 'Profile' },
];

export function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-card border-t flex items-center justify-around px-2 lg:hidden z-[100] backdrop-blur-xl">
      {navItems.map((item) => (
        <button
          key={item.id}
          onClick={() => setActiveTab(item.id)}
          className={cn(
            "flex flex-col items-center justify-center flex-1 gap-1 transition-all duration-300",
            activeTab === item.id ? "text-primary scale-110" : "text-muted-foreground"
          )}
        >
          <div className={cn(
            "p-1.5 rounded-xl transition-colors",
            activeTab === item.id ? "bg-primary/10" : "bg-transparent"
          )}>
            <item.icon size={20} strokeWidth={activeTab === item.id ? 2.5 : 2} />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-tighter">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
