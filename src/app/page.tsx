
"use client";
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AuthPage } from '@/components/auth/AuthPage';
import { Navbar } from '@/components/layout/Navbar';
import { LeftSidebar } from '@/components/layout/LeftSidebar';
import { RightSidebar } from '@/components/layout/RightSidebar';
import { Stories } from '@/components/feed/Stories';
import { PostCard } from '@/components/feed/PostCard';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { TicTacToe } from '@/components/games/TicTacToe';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Image as ImageIcon, Video, Loader2, User as UserIcon, MapPin, Globe, Save } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { db } from '@/firebase/config';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, limit } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';

export default function RizerDashboard() {
  const [activeTab, setActiveTab] = useState('home');
  const [postContent, setPostContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ displayName: '', bio: '', status: '' });
  
  const { user, profile, loading } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;
    // Optimized: Added limit(20) to fetch only recent posts
    const q = query(collection(db, 'posts'), orderBy('timestamp', 'desc'), limit(20));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedPosts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(fetchedPosts);
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (profile) {
      setEditForm({
        displayName: profile.displayName || '',
        bio: profile.bio || '',
        status: profile.status || 'online'
      });
    }
  }, [profile]);

  const handleCreatePost = useCallback(async () => {
    if (!postContent.trim() || !user) return;
    setIsPosting(true);
    try {
      addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        author: {
           username: profile?.displayName || 'Anonymous',
           avatarUrl: profile?.photoURL || `https://picsum.photos/seed/${user.uid}/100/100`
        },
        content: postContent,
        likes: 0,
        comments: [],
        timestamp: serverTimestamp(),
      });
      setPostContent('');
    } catch (error) {
      console.error("Error creating post:", error);
    } finally {
      setIsPosting(false);
    }
  }, [postContent, user, profile]);

  const handleUpdateProfile = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...editForm,
        updatedAt: serverTimestamp()
      });
      setIsEditing(false);
      toast({
        title: "Profile Updated",
        description: "Your changes have been saved successfully.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update profile.",
      });
    }
  };

  const memoizedPosts = useMemo(() => posts.map((post) => (
    <PostCard key={post.id} post={post} />
  )), [posts]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="animate-spin text-primary h-12 w-12" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen flex flex-col font-body bg-background selection:bg-primary/20">
      <Navbar />
      
      <div className="flex-1 flex w-full max-w-[1920px] mx-auto overflow-hidden">
        <LeftSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        
        <main className="flex-1 flex flex-col h-[calc(100vh-64px)] overflow-hidden">
          <ScrollArea className="flex-1">
            <div className="max-w-3xl mx-auto w-full p-4 md:p-6 space-y-8">
              
              {activeTab === 'home' && (
                <>
                  <Card className="p-4 border-none shadow-sm space-y-4">
                    <div className="flex gap-4">
                      <div className="h-10 w-10 rounded-full overflow-hidden shrink-0 relative">
                        <Image 
                          src={profile?.photoURL || `https://picsum.photos/seed/${user.uid}/100/100`} 
                          alt="Me" 
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      </div>
                      <div className="flex-1">
                        <textarea 
                          value={postContent}
                          onChange={(e) => setPostContent(e.target.value)}
                          className="w-full bg-muted/50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 outline-none resize-none transition-all"
                          placeholder={`What's happening, ${profile?.displayName?.split(' ')[0] || 'there'}?`}
                          rows={2}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t pt-4">
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" className="rounded-full text-primary hover:bg-primary/10 gap-2"><ImageIcon size={18} /> Photo</Button>
                        <Button variant="ghost" size="sm" className="rounded-full text-accent hover:bg-accent/10 gap-2"><Video size={18} /> Video</Button>
                      </div>
                      <Button 
                        onClick={handleCreatePost}
                        disabled={isPosting || !postContent.trim()}
                        className="rounded-xl px-6 bg-primary shadow-lg shadow-primary/30"
                      >
                        {isPosting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Post'}
                      </Button>
                    </div>
                  </Card>

                  <div className="space-y-4">
                    <h2 className="font-headline font-bold text-xl px-1">Stories</h2>
                    <Stories />
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="font-headline font-bold text-xl">Recent Activity</h2>
                      <Tabs defaultValue="all" className="w-auto">
                        <TabsList className="bg-muted/50 rounded-lg">
                          <TabsTrigger value="all" className="text-xs">All Posts</TabsTrigger>
                          <TabsTrigger value="following" className="text-xs">Following</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>
                    {posts.length > 0 ? (
                      <div className="space-y-6">
                        {memoizedPosts}
                      </div>
                    ) : (
                      <div className="text-center py-20 bg-muted/20 rounded-3xl border border-dashed">
                        <p className="text-muted-foreground">No posts yet. Be the first to share something!</p>
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeTab === 'messages' && (
                <div className="max-w-full">
                   <ChatWindow chatId="global" />
                </div>
              )}

              {activeTab === 'games' && (
                <div className="py-12 flex flex-col items-center gap-12">
                   <TicTacToe />
                </div>
              )}

              {activeTab === 'profile' && (
                <div className="space-y-8">
                   <Card className="overflow-hidden border-none shadow-xl">
                      <div className="h-48 bg-gradient-to-r from-primary to-accent relative">
                        <Image 
                          src="https://picsum.photos/seed/banner/1200/400" 
                          alt="Profile Banner"
                          fill
                          className="object-cover opacity-50"
                          priority
                        />
                        <div className="absolute -bottom-12 left-8 flex items-end gap-6">
                           <div className="h-32 w-32 rounded-3xl bg-card border-4 border-card shadow-2xl overflow-hidden ring-4 ring-primary/20 relative">
                              <Image 
                                src={profile?.photoURL || "https://picsum.photos/seed/me/200/200"} 
                                alt="Profile Avatar"
                                fill
                                className="object-cover"
                                sizes="128px"
                              />
                           </div>
                        </div>
                      </div>
                      <div className="pt-16 pb-8 px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                         <div className="flex-1 space-y-4">
                            {!isEditing ? (
                              <>
                                <div>
                                  <h2 className="font-headline font-bold text-3xl">{profile?.displayName}</h2>
                                  <p className="text-muted-foreground font-medium">{profile?.email}</p>
                                </div>
                                <p className="text-sm max-w-lg italic">"{profile?.bio || 'No bio yet...'}"</p>
                                <div className="flex gap-4 text-xs text-muted-foreground">
                                   <span className="flex items-center gap-1"><MapPin size={14} /> Earth</span>
                                   <span className="flex items-center gap-1"><Globe size={14} /> rizer.chat/{profile?.displayName?.toLowerCase().replace(/\s/g, '_')}</span>
                                </div>
                                <Button onClick={() => setIsEditing(true)} variant="outline" className="rounded-xl">Edit Profile</Button>
                              </>
                            ) : (
                              <div className="space-y-4 max-w-md">
                                <div className="space-y-2">
                                  <label className="text-xs font-bold uppercase text-muted-foreground">Display Name</label>
                                  <Input 
                                    value={editForm.displayName} 
                                    onChange={(e) => setEditForm({...editForm, displayName: e.target.value})}
                                    className="rounded-xl"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-xs font-bold uppercase text-muted-foreground">Bio</label>
                                  <Textarea 
                                    value={editForm.bio} 
                                    onChange={(e) => setEditForm({...editForm, bio: e.target.value})}
                                    className="rounded-xl h-24"
                                    placeholder="Tell the world about yourself..."
                                  />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-xs font-bold uppercase text-muted-foreground">Status</label>
                                  <select 
                                    className="w-full h-10 px-3 rounded-xl border bg-background"
                                    value={editForm.status}
                                    onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                                  >
                                    <option value="online">Online</option>
                                    <option value="away">Away</option>
                                    <option value="busy">Busy</option>
                                    <option value="offline">Offline</option>
                                  </select>
                                </div>
                                <div className="flex gap-2">
                                  <Button onClick={handleUpdateProfile} className="rounded-xl gap-2"><Save size={16} /> Save Changes</Button>
                                  <Button onClick={() => setIsEditing(false)} variant="ghost" className="rounded-xl">Cancel</Button>
                                </div>
                              </div>
                            )}
                         </div>
                      </div>
                   </Card>

                   <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <Card className="p-6 rounded-3xl border-none shadow-sm text-center">
                         <p className="text-3xl font-headline font-bold text-primary">124</p>
                         <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold mt-1">Posts</p>
                      </Card>
                      <Card className="p-6 rounded-3xl border-none shadow-sm text-center">
                         <p className="text-3xl font-headline font-bold text-accent">2.4k</p>
                         <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold mt-1">Friends</p>
                      </Card>
                      <Card className="p-6 rounded-3xl border-none shadow-sm text-center">
                         <p className="text-3xl font-headline font-bold text-orange-500">42</p>
                         <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold mt-1">Stories</p>
                      </Card>
                   </div>
                </div>
              )}

            </div>
          </ScrollArea>
        </main>
        
        <RightSidebar />
      </div>
    </div>
  );
}
