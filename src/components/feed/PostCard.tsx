
import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import Image from 'next/image';
import React from 'react';

export const PostCard = React.memo(({ post }: { post: any }) => {
  const displayTime = post.timestamp?.toDate 
    ? post.timestamp.toDate().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : post.timestamp || 'Just now';

  return (
    <Card className="overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="p-4 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 ring-2 ring-muted p-0.5">
            <AvatarImage src={post.author?.avatarUrl} />
            <AvatarFallback>{post.author?.username?.[0]}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-bold hover:text-primary transition-colors cursor-pointer">{post.author?.username}</p>
            <p className="text-[10px] text-muted-foreground">{displayTime}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
          <MoreHorizontal size={18} />
        </Button>
      </CardHeader>
      
      <CardContent className="p-4 pt-0 space-y-4">
        <p className="text-sm leading-relaxed">{post.content}</p>
        {post.imageUrl && (
          <div className="rounded-2xl overflow-hidden border relative aspect-video w-full">
            <Image 
              src={post.imageUrl} 
              alt="Post content" 
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 800px"
              loading="lazy"
            />
          </div>
        )}
      </CardContent>
      
      <CardFooter className="p-4 pt-0 flex flex-col gap-4">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-1.5 text-muted-foreground hover:text-red-500 transition-colors group">
              <Heart size={20} className="group-active:scale-150 transition-transform" />
              <span className="text-xs font-semibold">{post.likes}</span>
            </button>
            <button className="flex items-center gap-1.5 text-muted-foreground hover:text-primary transition-colors">
              <MessageCircle size={20} />
              <span className="text-xs font-semibold">{post.comments?.length || 0}</span>
            </button>
            <button className="flex items-center gap-1.5 text-muted-foreground hover:text-accent transition-colors">
              <Share2 size={20} />
            </button>
          </div>
          <button className="text-muted-foreground hover:text-foreground transition-colors">
            <Bookmark size={20} />
          </button>
        </div>
        
        {post.comments?.length > 0 && (
          <div className="bg-muted/30 p-3 rounded-xl w-full">
            <div className="flex items-start gap-2">
              <span className="text-xs font-bold text-primary">{post.comments[0].authorName}</span>
              <p className="text-xs text-muted-foreground flex-1">{post.comments[0].text}</p>
            </div>
            <button className="text-[10px] font-bold text-muted-foreground mt-2 hover:underline">
              View all {post.comments.length} comments
            </button>
          </div>
        )}
      </CardFooter>
    </Card>
  );
});

PostCard.displayName = 'PostCard';
