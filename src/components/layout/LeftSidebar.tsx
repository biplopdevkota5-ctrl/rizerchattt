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
  Flame
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const navItems = [
  { id: 'home', icon: Home, label: 'Home', color: 'text-primary' },
  { id: 'messages', icon: MessageSquare, label: 'Messages', badge: 12 },
  { id: 'friends', icon: Users, label: 'Friends' },
  { id: 'communities', icon: LayoutGrid, label: 'Communities' },
  { id: 'stories', icon: Flame, label: 'Stories', color: 'text-orange-500' },
  { id: 'explore', icon: Globe, label: 'Explore' },
  { id: 'games', icon: Gamepad2, label: 'Games' },
  { id: 'videos', icon: Video, label: 'Live' },
  { id: 'profile', icon: UserIcon, label: 'Profile' },
  { id: 'settings', icon: Settings, label: 'Settings' },
];

interface LeftSidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function LeftSidebar({ activeTab, setActiveTab }: LeftSidebarProps) {
  return (
    <aside className="w-64 bg-card border-r hidden lg:flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar p-4 gap-6 sticky top-16">
      <div className="space-y-1">
        <p className="px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Navigation</p>
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={cn(
              "w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all group",
              activeTab === item.id 
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <div className="flex items-center gap-3">
              <item.icon size={20} className={cn(activeTab !== item.id && item.color)} />
              <span className="font-medium">{item.label}</span>
            </div>
            {item.badge && activeTab !== item.id && (
              <span className="bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-auto border-t pt-6">
        <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-2xl p-4 border border-primary/10">
          <p className="text-sm font-semibold mb-1">Go Premium</p>
          <p className="text-xs text-muted-foreground mb-3">Unlock exclusive themes and unlimited storage.</p>
          <button className="w-full py-2 bg-primary text-white text-xs font-bold rounded-lg hover:brightness-110 transition-all">
            Upgrade Now
          </button>
        </div>
      </div>
      
      <div className="text-[10px] text-muted-foreground text-center mt-4 pb-4">
        Developed by Biplop Devkota<br/>
        &copy; 2024 Rizer Chat v1.0.4
      </div>
    </aside>
  );
}
