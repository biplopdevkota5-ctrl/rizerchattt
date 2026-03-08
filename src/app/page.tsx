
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
import { ChatList } from '@/components/chat/ChatList';
import { TicTacToe } from '@/components/games/TicTacToe';
import { CommunityView } from '@/components/communities/CommunityView';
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
  X,
  MessageCircle,
  Share2,
  Copy,
  QrCode,
  Flame,
  LayoutGrid,
  Users,
  Plus,
  PlusCircle
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { db } from '@/firebase/config';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, limit, getDocs } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';

export default function RizerDashboard() {
  const [activeTab, setActiveTab] = useState('home');
  const [postContent, setPostContent] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [communities, setCommunities] = useState<any[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState<any | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedChat, setSelectedChat] = useState<{id: string, name: string, photo: string} | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [newCommunity, setNewCommunity] = useState({ name: '', description: '' });
  const [isCreatingCommunity, setIsCreatingCommunity] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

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

  // Real-time Posts Feed
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'posts'), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedPosts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(fetchedPosts);
    });
    return () => unsubscribe();
  }, [user]);

  // Real-time Communities
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'communities'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCommunities(fetched);
    });
    return () => unsubscribe();
  }, [user]);

  // Sync edit form with profile data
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

  const handleCreatePost = useCallback(() => {
    if (!postContent.trim() || !user) return;
    setIsPosting(true);
    
    addDoc(collection(db, 'posts'), {
      authorId: user.uid,
      author: {
         username: profile?.username || 'user',
         avatarUrl: profile?.photoURL || `https://picsum.photos/seed/${user.uid}/100/100`
      },
      content: postContent,
      likes: 0,
      likedBy: [],
      comments: [],
      timestamp: serverTimestamp(),
    }).catch(err => {
      console.error("Post error:", err);
      toast({ variant: "destructive", title: "Failed to post" });
    });

    setPostContent('');
    setIsPosting(false);
    toast({ title: "Post shared!" });
  }, [postContent, user, profile, toast]);

  const handleCreateCommunity = async () => {
    if (!newCommunity.name.trim() || !user) return;
    setIsCreatingCommunity(true);
    try {
      const communityRef = await addDoc(collection(db, 'communities'), {
        name: newCommunity.name,
        description: newCommunity.description,
        ownerId: user.uid,
        memberCount: 1,
        icon: `https://picsum.photos/seed/${Math.random()}/200/200`,
        banner: `https://picsum.photos/seed/${Math.random()}/1200/400`,
        createdAt: serverTimestamp()
      });

      // Create a default general channel
      await addDoc(collection(db, 'communities', communityRef.id, 'channels'), {
        name: 'general',
        type: 'text',
        createdAt: serverTimestamp()
      });

      // Create a default voice channel
      await addDoc(collection(db, 'communities', communityRef.id, 'channels'), {
        name: 'Voice Lounge',
        type: 'voice',
        createdAt: serverTimestamp()
      });

      setNewCommunity({ name: '', description: '' });
      setIsDialogOpen(false);
      toast({ title: "Community Created!", description: `${newCommunity.name} is now live.` });
    } catch (error) {
      toast({ variant: "destructive", title: "Creation Failed" });
    } finally {
      setIsCreatingCommunity(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast({ variant: "destructive", title: "File too large", description: "Please pick an image smaller than 2MB." });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditForm(prev => ({ ...prev, photoURL: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateProfile = () => {
    if (!user) return;
    
    const updateData = {
      displayName: editForm.displayName,
      username: editForm.username.toLowerCase().replace(/\s/g, ''),
      bio: editForm.bio,
      status: editForm.status,
      photoURL: editForm.photoURL,
      updatedAt: serverTimestamp()
    };

    updateDoc(doc(db, 'users', user.uid), updateData)
      .then(() => {
        setIsEditing(false);
        toast({
          title: "Changes Saved",
          description: "Your profile has been updated successfully.",
        });
      })
      .catch((error) => {
        console.error("Profile update failed:", error);
        toast({
          variant: "destructive",
          title: "Update Failed",
          description: error.message || "Could not save your changes.",
        });
      });
  };

  const handleCopyProfileLink = () => {
    if (!profile?.username) return;
    const url = `${window.location.origin}/u/${profile.username}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Link Copied!", description: "Share your profile anywhere!" });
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
        <p className="font-headline font-bold text-lg animate-pulse">Connecting to RizerChat...</p>
      </div>
    );
  }

  const profileUrl = profile?.username ? `${window.location.origin}/u/${profile.username}` : '';
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(profileUrl)}`;

  return (
    <div className="min-h-screen flex flex-col font-body bg-background selection:bg-primary/20">
      <Navbar />
      
      <div className="flex-1 flex w-full max-w-[1920px] mx-auto overflow-hidden">
        <LeftSidebar activeTab={activeTab} setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'messages') setSelectedChat(null);
          if (tab !== 'communities' && tab !== 'community_detail') setSelectedCommunity(null);
        }} />
        
        <main className="flex-1 flex flex-col h-[calc(100vh-64px)] overflow-hidden">
          <ScrollArea className="flex-1">
            <div className={(activeTab === 'messages' || activeTab === 'community_detail') ? "h-full" : "max-w-3xl mx-auto w-full p-4 md:p-6 space-y-8"}>
              
              {activeTab === 'home' && (
                <>
                  <Card className="p-4 border-none shadow-sm space-y-4">
                    <div className="flex gap-4">
                      <div className="h-10 w-10 rounded-full overflow-hidden shrink-0 relative border-2 border-primary/10">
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
                          placeholder={`What's on your mind, ${profile?.displayName?.split(' ')[0] || 'friend'}?`}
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
                        className="rounded-xl px-6 bg-primary shadow-lg shadow-primary/30 hover:brightness-110"
                      >
                        {isPosting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Share Post'}
                      </Button>
                    </div>
                  </Card>

                  <div className="space-y-4">
                    <h2 className="font-headline font-bold text-xl px-1">Recent Stories</h2>
                    <Stories />
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="font-headline font-bold text-xl">Community Feed</h2>
                    </div>
                    {posts.length > 0 ? (
                      <div className="space-y-6">
                        {memoizedPosts}
                      </div>
                    ) : (
                      <div className="text-center py-20 bg-muted/20 rounded-3xl border border-dashed flex flex-col items-center gap-4">
                        <Loader2 className="animate-spin h-8 w-8 text-primary/40" />
                        <p className="text-muted-foreground">Looking for updates...</p>
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeTab === 'messages' && (
                <div className="flex h-full animate-in fade-in duration-300">
                  {!selectedChat ? (
                    <ChatList onSelectChat={setSelectedChat} />
                  ) : (
                    <div className="flex-1">
                      <ChatWindow 
                        chatId={selectedChat.id} 
                        chatName={selectedChat.name}
                        chatPhoto={selectedChat.photo}
                        onBack={() => setSelectedChat(null)} 
                      />
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'explore' && (
                <div className="space-y-12 py-12 px-4">
                   <div className="text-center space-y-4">
                      <h1 className="text-5xl font-headline font-bold tracking-tight">Discover Communities</h1>
                      <p className="text-muted-foreground text-lg">Join groups that match your interests and start chatting instantly.</p>
                      
                      <div className="pt-6">
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                          <DialogTrigger asChild>
                            <Button className="rounded-2xl h-14 px-8 bg-primary shadow-2xl shadow-primary/20 gap-2 text-lg font-bold">
                              <PlusCircle size={24} /> Create a Community
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="rounded-[2rem] p-8 max-w-md">
                            <DialogHeader>
                              <DialogTitle className="text-2xl font-headline font-bold">Start a Community</DialogTitle>
                              <DialogDescription>Create a place for your friends, team, or hobbyists to hang out.</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-6 py-6">
                              <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Name</label>
                                <Input 
                                  value={newCommunity.name}
                                  onChange={(e) => setNewCommunity({ ...newCommunity, name: e.target.value })}
                                  placeholder="e.g. Pixel Artists" 
                                  className="rounded-2xl h-12 bg-muted/30 border-none" 
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">About</label>
                                <Textarea 
                                  value={newCommunity.description}
                                  onChange={(e) => setNewCommunity({ ...newCommunity, description: e.target.value })}
                                  placeholder="Tell people what this group is for..." 
                                  className="rounded-2xl min-h-[100px] bg-muted/30 border-none" 
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button 
                                onClick={handleCreateCommunity}
                                disabled={isCreatingCommunity || !newCommunity.name}
                                className="w-full h-14 rounded-2xl text-lg font-bold"
                              >
                                {isCreatingCommunity ? <Loader2 className="animate-spin" /> : 'Launch Community'}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {communities.length > 0 ? communities.map(comm => (
                        <Card 
                          key={comm.id} 
                          onClick={() => {
                            setSelectedCommunity(comm);
                            setActiveTab('community_detail');
                          }}
                          className="p-6 border-none shadow-xl rounded-[2rem] group overflow-hidden relative cursor-pointer hover:shadow-2xl transition-all hover:-translate-y-1"
                        >
                           <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-150 transition-transform duration-700">
                             <LayoutGrid size={120} />
                           </div>
                           <div className="relative z-10 space-y-4">
                              <div className="h-20 w-20 rounded-3xl overflow-hidden relative shadow-lg">
                                 <Image src={comm.icon} alt={comm.name} fill className="object-cover" />
                              </div>
                              <div>
                                <h3 className="text-2xl font-bold font-headline">{comm.name}</h3>
                                <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{comm.description || 'No description provided.'}</p>
                              </div>
                              <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground">
                                 <span className="flex items-center gap-1.5"><Users size={14} className="text-primary" /> {comm.memberCount || 1} Members</span>
                                 <span className="flex items-center gap-1.5"><Flame size={14} className="text-orange-500" /> Active Now</span>
                              </div>
                              <Button className="w-full rounded-2xl h-12">Enter Community</Button>
                           </div>
                        </Card>
                      )) : (
                        <div className="col-span-full py-20 text-center space-y-4 opacity-50">
                           <LayoutGrid size={48} className="mx-auto" />
                           <p className="font-bold">No communities yet. Be the first to start one!</p>
                        </div>
                      )}
                   </div>
                </div>
              )}

              {activeTab === 'community_detail' && selectedCommunity && (
                <div className="h-full animate-in fade-in zoom-in-95 duration-300">
                   <CommunityView 
                    community={selectedCommunity} 
                    onBack={() => {
                      setActiveTab('explore');
                      setSelectedCommunity(null);
                    }} 
                   />
                </div>
              )}

              {activeTab === 'games' && (
                <div className="py-12 flex flex-col items-center gap-12">
                   <TicTacToe />
                </div>
              )}

              {(activeTab === 'profile' || activeTab === 'settings') && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                   <Card className="overflow-hidden border-none shadow-xl rounded-[2rem]">
                      <div className="h-48 bg-gradient-to-r from-primary via-blue-500 to-accent relative">
                        <Image 
                          src="https://picsum.photos/seed/rizer-banner/1200/400" 
                          alt="Profile Banner"
                          fill
                          className="object-cover opacity-60"
                          priority
                          data-ai-hint="abstract background"
                        />
                        <div className="absolute -bottom-12 left-8 flex items-end gap-6">
                           <div className="h-32 w-32 rounded-[2rem] bg-card border-4 border-card shadow-2xl overflow-hidden ring-4 ring-primary/10 relative group">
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
                                  className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
                                >
                                  <Camera size={28} />
                                  <span className="text-[10px] font-bold mt-1 uppercase tracking-widest">Change</span>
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
                      <div className="pt-16 pb-10 px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                         <div className="flex-1 space-y-4">
                            {!isEditing ? (
                              <div className="space-y-4">
                                <div className="space-y-1">
                                  <h2 className="font-headline font-bold text-4xl tracking-tight">{profile?.displayName || 'Welcome to Rizer'}</h2>
                                  <div className="flex items-center gap-2">
                                    <p className="text-primary font-bold text-lg">@{profile?.username || 'user'}</p>
                                    <span className="h-1 w-1 rounded-full bg-muted-foreground/30" />
                                    <p className="text-muted-foreground font-medium text-sm">{profile?.email}</p>
                                  </div>
                                </div>
                                <p className="text-base text-muted-foreground max-w-lg leading-relaxed">{profile?.bio || 'You haven\'t added a bio yet. Tell us who you are!'}</p>
                                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground pt-2">
                                   <span className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/50 rounded-full"><MapPin size={14} className="text-primary" /> Earth</span>
                                   <span className="flex items-center gap-1.5 px-3 py-1.5 bg-muted/50 rounded-full"><Globe size={14} className="text-accent" /> rizer.chat/{profile?.username}</span>
                                </div>
                                <div className="flex flex-wrap gap-3 pt-4">
                                  <Button onClick={() => setIsEditing(true)} className="rounded-2xl px-8 bg-primary hover:brightness-110 shadow-lg shadow-primary/20">Edit Profile</Button>
                                  <Button variant="secondary" onClick={handleCopyProfileLink} className="rounded-2xl gap-2"><Share2 size={16} /> Share Profile</Button>
                                  <Button variant="ghost" onClick={() => setShowQr(!showQr)} className="rounded-2xl gap-2"><QrCode size={16} /> QR Code</Button>
                                </div>

                                {showQr && (
                                  <div className="pt-6 animate-in zoom-in-95 fade-in duration-300">
                                    <Card className="p-6 bg-white w-fit flex flex-col items-center gap-4 rounded-3xl shadow-2xl">
                                       <div className="relative h-48 w-48">
                                          <Image src={qrCodeUrl} alt="Profile QR Code" fill className="object-contain" />
                                       </div>
                                       <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Scan to see my profile</p>
                                    </Card>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-6 max-w-xl animate-in fade-in zoom-in-95 duration-200">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Display Name</label>
                                    <Input 
                                      value={editForm.displayName} 
                                      onChange={(e) => setEditForm({...editForm, displayName: e.target.value})}
                                      className="rounded-2xl h-12 bg-muted/30 border-none"
                                      placeholder="How others see you"
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Username</label>
                                    <Input 
                                      value={editForm.username} 
                                      onChange={(e) => setEditForm({...editForm, username: e.target.value.toLowerCase()})}
                                      className="rounded-2xl h-12 bg-muted/30 border-none"
                                      placeholder="Unique username"
                                    />
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-widest">About You (Bio)</label>
                                  <Textarea 
                                    value={editForm.bio} 
                                    onChange={(e) => setEditForm({...editForm, bio: e.target.value})}
                                    className="rounded-2xl min-h-[120px] bg-muted/30 border-none p-4"
                                    placeholder="Write a little something about yourself..."
                                  />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Activity Status</label>
                                  <select 
                                    className="w-full h-12 px-4 rounded-2xl border-none bg-muted/30 appearance-none cursor-pointer"
                                    value={editForm.status}
                                    onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                                  >
                                    <option value="online">🟢 Online</option>
                                    <option value="away">🟡 Away</option>
                                    <option value="busy">🔴 Busy</option>
                                    <option value="offline">⚪ Offline</option>
                                  </select>
                                </div>
                                <div className="flex gap-3 pt-4">
                                  <Button onClick={handleUpdateProfile} className="rounded-2xl px-10 bg-primary shadow-xl shadow-primary/20 gap-2"><Save size={18} /> Save Changes</Button>
                                  <Button onClick={() => setIsEditing(false)} variant="ghost" className="rounded-2xl px-8">Discard</Button>
                                </div>
                              </div>
                            )}
                         </div>
                      </div>
                   </Card>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card className="p-8 space-y-6 border-none shadow-xl rounded-[2.5rem]">
                         <div className="flex items-center gap-4 mb-2">
                            <div className="bg-primary/10 p-3 rounded-2xl text-primary"><Shield size={24} /></div>
                            <div>
                              <h3 className="font-headline font-bold text-xl">Privacy & Safety</h3>
                              <p className="text-xs text-muted-foreground">Manage your visibility and interactions</p>
                            </div>
                         </div>
                         <div className="space-y-5">
                            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl">
                               <div>
                                  <p className="text-sm font-bold">Public Discoverability</p>
                                  <p className="text-[10px] text-muted-foreground">Allow others to find you via search</p>
                               </div>
                               <Switch defaultChecked />
                            </div>
                            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl">
                               <div>
                                  <p className="text-sm font-bold">Direct Message Requests</p>
                                  <p className="text-[10px] text-muted-foreground">Filter messages from unknown users</p>
                               </div>
                               <Switch defaultChecked />
                            </div>
                            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl">
                               <div>
                                  <p className="text-sm font-bold">Show Online Status</p>
                                  <p className="text-[10px] text-muted-foreground">Let friends see when you're active</p>
                               </div>
                               <Switch defaultChecked />
                            </div>
                         </div>
                      </Card>

                      <Card className="p-8 space-y-6 border-none shadow-xl rounded-[2.5rem]">
                         <div className="flex items-center gap-4 mb-2">
                            <div className="bg-accent/10 p-3 rounded-2xl text-accent"><Bell size={24} /></div>
                            <div>
                              <h3 className="font-headline font-bold text-xl">Live Alerts</h3>
                              <p className="text-xs text-muted-foreground">Stay updated with instant notifications</p>
                            </div>
                         </div>
                         <div className="space-y-5">
                            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl">
                               <div>
                                  <p className="text-sm font-bold">New Message Alerts</p>
                                  <p className="text-[10px] text-muted-foreground">Vibrate and show popups for new chats</p>
                               </div>
                               <Switch defaultChecked />
                            </div>
                            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl">
                               <div>
                                  <p className="text-sm font-bold">Feed Interactions</p>
                                  <p className="text-[10px] text-muted-foreground">Notify when someone likes your posts</p>
                               </div>
                               <Switch defaultChecked />
                            </div>
                            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl">
                               <div>
                                  <p className="text-sm font-bold">Friend Activity</p>
                                  <p className="text-[10px] text-muted-foreground">Get alerted when friends post stories</p>
                               </div>
                               <Switch defaultChecked />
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
