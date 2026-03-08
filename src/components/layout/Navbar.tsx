import { Bell, Search, MessageCircle, Menu, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export function Navbar() {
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
        <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-primary cursor-pointer hover:opacity-80 transition-opacity">
          <img src="https://picsum.photos/seed/me/100/100" alt="Profile" className="w-full h-full object-cover" />
        </div>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu size={24} />
        </Button>
      </div>
    </nav>
  );
}
