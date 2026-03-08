
"use client";
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
import { 
  Image as ImageIcon, 
  Video, 
  Loader2, 
  MapPin, 
  Globe, 
  Save, 
  Camera,
  Settings as SettingsIcon,
  Shield,
  Bell,
  Palette
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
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
  const [editForm, setEditForm] = useState({ 
    displayName: '', 
    username: '', 
    bio: '', 
    status: '', 
    photoURL: '' 
  });
  
  const { user, profile, loading } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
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
        username: profile.username || '',
        bio: profile.bio || '',
        status: profile.status || 'online',
        photoURL: profile.photoURL || ''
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
           username: profile?.username || 'user',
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditForm(prev => ({ ...prev, photoURL: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...editForm,
        username: editForm.username.toLowerCase().replace(/\s/g, ''),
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
        description: "Failed to update profile. Username might be taken.",
      });
    }
  };

  const memoizedPosts = useMemo(() => posts.map((post) => (
    <PostCard key={post.id} post={post} />
  )), [posts]);

  if (!user && !loading) return <AuthPage />;

  if (!user && loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
        <div className="bg-primary p-4 rounded-3xl text-white animate-bounce shadow-2xl">
          <Loader2 className="animate-spin h-10 w-10" />
        </div>
        <p className="font-headline font-bold text-lg animate-pulse">Initializing RizerChat...</p>
      </div>
    );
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
                          src={profile?.photoURL || `https://picsum.photos/seed/${user?.uid}/100/100`} 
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
                    </div>
                    {posts.length > 0 ? (
                      <div className="space-y-6">
                        {memoizedPosts}
                      </div>
                    ) : (
                      <div className="text-center py-20 bg-muted/20 rounded-3xl border border-dashed">
                        {loading ? <Loader2 className="animate-spin mx-auto h-8 w-8 text-primary/40" /> : <p className="text-muted-foreground">No posts yet. Be the first to share something!</p>}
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

              {(activeTab === 'profile' || activeTab === 'settings') && (
                <div className="space-y-8">
                   <Card className="overflow-hidden border-none shadow-xl">
                      <div className="h-48 bg-gradient-to-r from-primary to-accent relative">
                        <Image 
                          src="https://picsum.photos/seed/banner/1200/400" 
                          alt="Profile Banner"
                          fill
                          className="object-cover opacity-50"
                        />
                        <div className="absolute -bottom-12 left-8 flex items-end gap-6">
                           <div className="h-32 w-32 rounded-3xl bg-card border-4 border-card shadow-2xl overflow-hidden ring-4 ring-primary/20 relative group">
                              <Image 
                                src={editForm.photoURL || profile?.photoURL || "https://picsum.photos/seed/me/200/200"} 
                                alt="Profile Avatar"
                                fill
                                className="object-cover"
                                sizes="128px"
                              />
                              {isEditing && (
                                <div 
                                  onClick={() => fileInputRef.current?.click()}
                                  className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Camera size={24} />
                                  <span className="text-[10px] font-bold mt-1">Change</span>
                                </div>
                              )}
                              <input 
                                type="file" 
                                ref={fileInputRef} 
                                onChange={handleFileChange} 
                                className="hidden" 
                                accept="image/*"
                              />
                           </div>
                        </div>
                      </div>
                      <div className="pt-16 pb-8 px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                         <div className="flex-1 space-y-4">
                            {!isEditing ? (
                              <>
                                <div>
                                  <h2 className="font-headline font-bold text-3xl">{profile?.displayName || 'Unknown User'}</h2>
                                  <p className="text-primary font-bold">@{profile?.username || 'user'}</p>
                                  <p className="text-muted-foreground font-medium text-sm">{profile?.email}</p>
                                </div>
                                <p className="text-sm max-w-lg italic">"{profile?.bio || 'No bio yet...'}"</p>
                                <div className="flex gap-4 text-xs text-muted-foreground">
                                   <span className="flex items-center gap-1"><MapPin size={14} /> Earth</span>
                                   <span className="flex items-center gap-1"><Globe size={14} /> rizer.chat/{profile?.username}</span>
                                </div>
                                <div className="flex gap-2">
                                  <Button onClick={() => setIsEditing(true)} variant="outline" className="rounded-xl">Edit Profile</Button>
                                  <Button variant="ghost" className="rounded-xl gap-2"><SettingsIcon size={16} /> Advanced Settings</Button>
                                </div>
                              </>
                            ) : (
                              <div className="space-y-6 max-w-md">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase text-muted-foreground">Display Name</label>
                                    <Input 
                                      value={editForm.displayName} 
                                      onChange={(e) => setEditForm({...editForm, displayName: e.target.value})}
                                      className="rounded-xl"
                                      placeholder="John Doe"
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase text-muted-foreground">Username</label>
                                    <Input 
                                      value={editForm.username} 
                                      onChange={(e) => setEditForm({...editForm, username: e.target.value.toLowerCase()})}
                                      className="rounded-xl"
                                      placeholder="johndoe"
                                    />
                                  </div>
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
                                  <label className="text-xs font-bold uppercase text-muted-foreground">Status Message</label>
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
                                  <Button onClick={handleUpdateProfile} className="rounded-xl gap-2 shadow-lg shadow-primary/20"><Save size={16} /> Save Profile</Button>
                                  <Button onClick={() => setIsEditing(false)} variant="ghost" className="rounded-xl">Cancel</Button>
                                </div>
                              </div>
                            )}
                         </div>
                      </div>
                   </Card>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card className="p-6 space-y-4 border-none shadow-lg rounded-3xl">
                         <div className="flex items-center gap-3 mb-2">
                            <div className="bg-primary/10 p-2 rounded-xl text-primary"><Shield size={20} /></div>
                            <h3 className="font-headline font-bold text-lg">Privacy & Safety</h3>
                         </div>
                         <div className="space-y-4">
                            <div className="flex items-center justify-between">
                               <div>
                                  <p className="text-sm font-bold">Public Profile</p>
                                  <p className="text-[10px] text-muted-foreground">Allow anyone to view your feed</p>
                               </div>
                               <Switch defaultChecked />
                            </div>
                            <div className="flex items-center justify-between">
                               <div>
                                  <p className="text-sm font-bold">Direct Messages</p>
                                  <p className="text-[10px] text-muted-foreground">Accept messages from non-friends</p>
                               </div>
                               <Switch />
                            </div>
                            <div className="flex items-center justify-between">
                               <div>
                                  <p className="text-sm font-bold">Online Status</p>
                                  <p className="text-[10px] text-muted-foreground">Show when you are active</p>
                               </div>
                               <Switch defaultChecked />
                            </div>
                         </div>
                      </Card>

                      <Card className="p-6 space-y-4 border-none shadow-lg rounded-3xl">
                         <div className="flex items-center gap-3 mb-2">
                            <div className="bg-accent/10 p-2 rounded-xl text-accent"><Bell size={20} /></div>
                            <h3 className="font-headline font-bold text-lg">Notifications</h3>
                         </div>
                         <div className="space-y-4">
                            <div className="flex items-center justify-between">
                               <div>
                                  <p className="text-sm font-bold">Push Notifications</p>
                                  <p className="text-[10px] text-muted-foreground">Get alerted on desktop</p>
                               </div>
                               <Switch defaultChecked />
                            </div>
                            <div className="flex items-center justify-between">
                               <div>
                                  <p className="text-sm font-bold">Email Digest</p>
                                  <p className="text-[10px] text-muted-foreground">Weekly activity summaries</p>
                               </div>
                               <Switch defaultChecked />
                            </div>
                            <div className="flex items-center justify-between">
                               <div>
                                  <p className="text-sm font-bold">Friend Activity</p>
                                  <p className="text-[10px] text-muted-foreground">Alerts when friends post stories</p>
                               </div>
                               <Switch />
                            </div>
                         </div>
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
