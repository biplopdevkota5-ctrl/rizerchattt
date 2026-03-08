import { mockStories } from '@/lib/mock-data';
import { Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function Stories() {
  const { profile, user } = useAuth();
  
  return (
    <div className="flex gap-4 overflow-x-auto custom-scrollbar pb-4 -mx-1 px-1">
      <div className="flex-shrink-0 flex flex-col items-center gap-2 group cursor-pointer">
        <div className="relative h-20 w-20 rounded-3xl overflow-hidden ring-2 ring-primary ring-offset-2 ring-offset-background">
          <img src={profile?.photoURL || `https://picsum.photos/seed/${user?.uid}/150/150`} alt="Your story" className="w-full h-full object-cover brightness-75 group-hover:scale-110 transition-transform duration-500" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-primary text-white p-1 rounded-full border-2 border-white shadow-lg">
              <Plus size={16} />
            </div>
          </div>
        </div>
        <span className="text-xs font-medium text-muted-foreground">You</span>
      </div>

      {mockStories.map((story) => (
        <div key={story.id} className="flex-shrink-0 flex flex-col items-center gap-2 group cursor-pointer">
          <div className="h-20 w-20 rounded-3xl p-[2px] bg-gradient-to-tr from-primary to-accent group-hover:rotate-6 transition-transform">
            <div className="h-full w-full rounded-[22px] overflow-hidden bg-card border-2 border-card">
              <img src={story.contentUrl} alt={story.username} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
            </div>
          </div>
          <span className="text-xs font-medium text-muted-foreground truncate w-16 text-center">{story.username}</span>
        </div>
      ))}
    </div>
  );
}