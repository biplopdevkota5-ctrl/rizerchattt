import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import Image from 'next/image';
import React, { useState } from 'react';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export const PostCard = React.memo(({ post }: { post: any }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLiking, setIsLiking] = useState(false);
  
  const isLiked = post.likedBy?.includes(user?.uid);
  const displayTime = post.timestamp?.toDate 
    ? post.timestamp.toDate().toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : 'Just now';

  const handleLike = async () => {
    if (!user || isLiking) return;
    setIsLiking(true);
    
    const postRef = doc(db, 'posts', post.id);
    try {
      await updateDoc(postRef, {
        likedBy: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
        likes: isLiked ? (post.likes - 1) : (post.likes + 1)
      });
    } catch (error) {
      console.error("Error liking post:", error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(`${window.location.origin}/p/${post.id}`);
    toast({ title: "Link Copied", description: "Post link copied to clipboard!" });
  };

  return (
    <Card className="overflow-hidden border-none shadow-sm hover:shadow-xl transition-all duration-300 rounded-[2rem] bg-card/50 backdrop-blur-sm">
      <CardHeader className="p-5 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12 ring-2 ring-primary/10 p-1 rounded-2xl">
            <AvatarImage src={post.author?.avatarUrl} className="object-cover rounded-xl" />
            <AvatarFallback>{post.author?.username?.[0]}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-bold hover:text-primary transition-colors cursor-pointer">{post.author?.username}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">{displayTime}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-2xl hover:bg-muted">
          <MoreHorizontal size={20} />
        </Button>
      </CardHeader>
      
      <CardContent className="p-5 pt-0 space-y-4">
        <p className="text-base leading-relaxed whitespace-pre-wrap">{post.content}</p>
        {post.imageUrl && (
          <div className="rounded-[2.5rem] overflow-hidden border-4 border-muted/20 relative aspect-video w-full group">
            <Image 
              src={post.imageUrl} 
              alt="Post content" 
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-700"
              sizes="(max-width: 768px) 100vw, 800px"
              loading="lazy"
            />
          </div>
        )}
      </CardContent>
      
      <CardFooter className="p-5 pt-0 flex flex-col gap-5">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-6">
            <button 
              onClick={handleLike}
              disabled={isLiking}
              className={cn(
                "flex items-center gap-2 transition-all group active:scale-125",
                isLiked ? "text-red-500 scale-110" : "text-muted-foreground hover:text-red-500"
              )}
            >
              {isLiking ? <Loader2 size={22} className="animate-spin" /> : <Heart size={22} fill={isLiked ? "currentColor" : "none"} />}
              <span className="text-sm font-bold">{post.likes || 0}</span>
            </button>
            <button className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-all">
              <MessageCircle size={22} />
              <span className="text-sm font-bold">{post.comments?.length || 0}</span>
            </button>
            <button onClick={handleShare} className="flex items-center gap-2 text-muted-foreground hover:text-accent transition-all">
              <Share2 size={22} />
            </button>
          </div>
          <button className="text-muted-foreground hover:text-primary transition-all">
            <Bookmark size={22} />
          </button>
        </div>
        
        {post.comments?.length > 0 && (
          <div className="bg-muted/30 p-4 rounded-3xl w-full border border-muted/50">
            <div className="flex items-start gap-3">
              <span className="text-xs font-bold text-primary">@{post.comments[0].authorName}</span>
              <p className="text-xs text-muted-foreground flex-1">{post.comments[0].text}</p>
            </div>
            <button className="text-[10px] font-bold text-muted-foreground mt-3 hover:text-primary transition-colors uppercase tracking-widest">
              View all {post.comments.length} comments
            </button>
          </div>
        )}
      </CardFooter>
    </Card>
  );
});

PostCard.displayName = 'PostCard';
