
"use client";
import { Bell, Search, MessageCircle, Menu, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/AuthContext';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import Image from 'next/image';

export function Navbar() {
  const { profile, logout } = useAuth();

  return (
    <nav className="h-16 bg-card border-b flex items-center justify-between px-4 md:px-6 sticky top-0 z-50">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 group cursor-pointer">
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
        <div className="relative cursor-pointer hover:bg-muted p-2 rounded-full transition-colors">
          <Bell size={22} className="text-muted-foreground" />
          <Badge className="absolute top-1 right-1 h-4 w-4 flex items-center justify-center p-0 border-2 border-card bg-primary">
            2
          </Badge>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-primary cursor-pointer hover:opacity-80 transition-opacity relative">
              <Image 
                src={profile?.photoURL || "https://picsum.photos/seed/me/100/100"} 
                alt="Profile" 
                fill
                className="object-cover"
                sizes="40px"
              />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-2xl p-2">
            <DropdownMenuLabel className="font-headline font-bold">My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="rounded-xl cursor-pointer">Profile</DropdownMenuItem>
            <DropdownMenuItem className="rounded-xl cursor-pointer">Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="rounded-xl cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive font-bold gap-2"
              onClick={logout}
            >
              <LogOut size={16} /> Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu size={24} />
        </Button>
      </div>
    </nav>
  );
}
