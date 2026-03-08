"use client";
import { 
  Home, 
  MessageSquare, 
  Users, 
  Globe, 
  Gamepad2, 
  LayoutGrid, 
  Video, 
  User as UserIcon, 
  Settings,
  Flame,
  Search,
  PlusSquare
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { id: 'home', icon: Home, label: 'Feed', color: 'text-primary' },
  { id: 'explore', icon: Globe, label: 'Explore', color: 'text-accent' },
  { id: 'messages', icon: MessageSquare, label: 'Chats', badge: 12 },
  { id: 'communities', icon: LayoutGrid, label: 'Communities' },
  { id: 'games', icon: Gamepad2, label: 'Games' },
  { id: 'profile', icon: UserIcon, label: 'My Profile' },
  { id: 'settings', icon: Settings, label: 'Settings' },
];

interface LeftSidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function LeftSidebar({ activeTab, setActiveTab }: LeftSidebarProps) {
  return (
    <aside className="w-72 bg-card border-r hidden lg:flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar p-6 gap-8 sticky top-16">
      <div className="space-y-2">
        <p className="px-4 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] mb-4">Main Menu</p>
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={cn(
              "w-full flex items-center justify-between px-5 py-4 rounded-[1.25rem] transition-all group duration-300",
              activeTab === item.id 
                ? "bg-primary text-primary-foreground shadow-2xl shadow-primary/30 scale-105" 
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
          >
            <div className="flex items-center gap-4">
              <item.icon size={22} className={cn(activeTab !== item.id && item.color)} />
              <span className="font-bold tracking-tight">{item.label}</span>
            </div>
            {item.badge && activeTab !== item.id && (
              <span className="bg-primary text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-lg">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="space-y-4 pt-4">
         <p className="px-4 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em]">Quick Actions</p>
         <button className="w-full flex items-center gap-4 px-5 py-3 rounded-2xl bg-accent/10 text-accent hover:bg-accent/20 transition-all font-bold text-sm">
            <PlusSquare size={18} />
            <span>Create Space</span>
         </button>
         <button className="w-full flex items-center gap-4 px-5 py-3 rounded-2xl bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 transition-all font-bold text-sm">
            <Flame size={18} />
            <span>Go Live</span>
         </button>
      </div>

      <div className="mt-auto border-t border-muted/50 pt-8 text-[11px] text-muted-foreground/60 text-center pb-4 space-y-1">
        <p className="font-bold">RIZER CHAT SUPER-APP</p>
        <p>Built with ❤️ by Biplop Devkota</p>
        <p className="opacity-40">&copy; 2025 v2.0.0 Alpha</p>
      </div>
    </aside>
  );
}
