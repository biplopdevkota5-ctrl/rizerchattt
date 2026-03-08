import { UserStatus } from '@/types';
import { mockFriends } from '@/lib/mock-data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Users2 } from 'lucide-react';

const statusColors: Record<UserStatus, string> = {
  online: 'bg-green-500',
  offline: 'bg-muted',
  away: 'bg-yellow-500',
  busy: 'bg-red-500',
};

export function RightSidebar() {
  return (
    <aside className="w-80 border-l bg-card hidden xl:flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar p-6 sticky top-16 gap-8">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-headline font-bold text-lg">Online Friends</h3>
          <Badge variant="secondary" className="font-mono">{mockFriends.filter(f => f.status === 'online').length}</Badge>
        </div>
        <div className="space-y-4">
          {mockFriends.map((friend) => (
            <div key={friend.id} className="flex items-center gap-3 group cursor-pointer">
              <div className="relative">
                <Avatar className="h-10 w-10 ring-2 ring-transparent group-hover:ring-primary/50 transition-all">
                  <AvatarImage src={friend.avatarUrl} />
                  <AvatarFallback>{friend.displayName[0]}</AvatarFallback>
                </Avatar>
                <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card ${statusColors[friend.status]}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate group-hover:text-primary transition-colors">{friend.displayName}</p>
                <p className="text-xs text-muted-foreground capitalize">{friend.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-headline font-bold text-lg">Suggested Communities</h3>
          <Users2 size={18} className="text-muted-foreground" />
        </div>
        <Card className="p-4 border-dashed border-2 hover:bg-muted/50 transition-colors cursor-pointer group">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-lg text-primary group-hover:scale-110 transition-transform">
              <Plus size={20} />
            </div>
            <div>
              <p className="text-sm font-bold">Discover More</p>
              <p className="text-xs text-muted-foreground">Find groups you love</p>
            </div>
          </div>
        </Card>
        
        {[1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 hover:bg-muted/50 p-2 rounded-xl transition-colors cursor-pointer">
            <img 
              src={`https://picsum.photos/seed/sug${i}/100/100`} 
              alt="Community" 
              className="h-12 w-12 rounded-xl object-cover" 
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">Tech Explorers {i}</p>
              <p className="text-[10px] text-muted-foreground">2.4k members &bull; Active now</p>
            </div>
          </div>
        ))}
      </div>
      
      <Card className="bg-primary text-primary-foreground p-5 rounded-3xl mt-4 relative overflow-hidden">
        <div className="relative z-10">
          <p className="font-headline font-bold text-lg mb-1">Invite Friends</p>
          <p className="text-xs opacity-90 mb-4">Share Rizer Chat with your friends and get rewarded.</p>
          <button className="bg-white text-primary px-4 py-2 rounded-xl text-xs font-bold hover:bg-opacity-90 transition-all">
            Share Link
          </button>
        </div>
        <div className="absolute -right-4 -bottom-4 bg-white/10 w-24 h-24 rounded-full blur-2xl" />
      </Card>
    </aside>
  );
}