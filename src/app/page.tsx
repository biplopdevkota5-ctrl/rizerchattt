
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
import { Skeleton } from '@/components/ui/skeleton';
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
  PlusCircle,
  TrendingUp,
  Zap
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
  const [postImage, setPostImage] = useState<string | null>(null);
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
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const [editForm, setEditForm] = useState({ 
    displayName: '', 
    username: '', 
    bio: '', 
    status: '', 
    photoURL: '' 
  });
  
  const { user, profile, loading } = useAuth();
  const { toast } = useToast();
  const profileFileInputRef = useRef<HTMLInputElement>(null);
  const postImageInputRef = useRef<HTMLInputElement>(null);

  // Real-time Posts Feed with performance optimization
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'posts'), orderBy('timestamp', 'desc'), limit(25));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedPosts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(fetchedPosts);
      setIsInitialLoad(false);
    });
    return () => unsubscribe();
  }, [user]);

  // Real-time Communities
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'communities'), orderBy('createdAt', 'desc'), limit(12));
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

  const handlePostImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPostImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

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
      imageUrl: postImage,
      likes: 0,
      likedBy: [],
      comments: [],
      timestamp: serverTimestamp(),
    }).then(() => {
      setPostContent('');
      setPostImage(null);
      setIsPosting(false);
      toast({ title: "Post shared!" });
    }).catch(err => {
      console.error("Post error:", err);
      setIsPosting(false);
      toast({ variant: "destructive", title: "Failed to post" });
    });
  }, [postContent, postImage, user, profile, toast]);

  const handleCreateCommunity = async () => {
    if (!newCommunity.name.trim() || !user) return;
    setIsCreatingCommunity(true);
    try {
      const communityRef = await addDoc(collection(db, 'communities'), {
        name: newCommunity.name,
        description: newCommunity.description,
        ownerId: user.uid,
        memberCount: 1,
        members: [user.uid],
        icon: `https://picsum.photos/seed/${Math.random()}/200/200`,
        banner: `https://picsum.photos/seed/${Math.random()}/1200/400`,
        createdAt: serverTimestamp()
      });

      await addDoc(collection(db, 'communities', communityRef.id, 'channels'), {
        name: 'general',
        type: 'text',
        createdAt: serverTimestamp()
      });

      setNewCommunity({ name: '', description: '' });
      setIsDialogOpen(false);
      toast({ title: "Community Created!" });
    } catch (error) {
      toast({ variant: "destructive", title: "Creation Failed" });
    } finally {
      setIsCreatingCommunity(false);
    }
  };

  const handleProfileFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1.5 * 1024 * 1024) {
        toast({ variant: "destructive", title: "Image too large" });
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
    
    updateDoc(doc(db, 'users', user.uid), {
      displayName: editForm.displayName,
      username: editForm.username.toLowerCase().replace(/\s/g, ''),
      bio: editForm.bio,
      status: editForm.status,
      photoURL: editForm.photoURL,
      updatedAt: serverTimestamp()
    })
      .then(() => {
        setIsEditing(false);
        toast({ title: "Changes Saved" });
      })
      .catch((error) => {
        toast({ variant: "destructive", title: "Update Failed" });
      });
  };

  const memoizedPosts = useMemo(() => posts.map((post) => (
    <PostCard key={post.id} post={post} />
  )), [posts]);

  if (!user && !loading) return <AuthPage />;

  if (loading || (user && isInitialLoad)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-8">
        <div className="relative">
          <div className="h-24 w-24 rounded-[2.5rem] bg-primary flex items-center justify-center animate-pulse shadow-2xl shadow-primary/40">
            <Zap size={48} className="text-white animate-bounce" />
          </div>
          <div className="absolute -inset-4 bg-primary/20 rounded-full animate-ping blur-2xl" />
        </div>
        <div className="text-center space-y-2">
          <p className="font-headline font-bold text-2xl tracking-tight">RizerChat</p>
          <div className="flex gap-1 justify-center">
            <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
            <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
            <span className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" />
          </div>
        </div>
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
                  <Card className="p-5 border-none shadow-sm space-y-4 rounded-[2rem] bg-card/50 backdrop-blur-md">
                    <div className="flex gap-4">
                      <div className="h-12 w-12 rounded-2xl overflow-hidden shrink-0 relative border-2 border-primary/10 shadow-inner">
                        <Image 
                          src={profile?.photoURL || `https://picsum.photos/seed/${user?.uid}/100/100`} 
                          alt="Me" 
                          fill
                          className="object-cover"
                          sizes="48px"
                        />
                      </div>
                      <div className="flex-1">
                        <textarea 
                          value={postContent}
                          onChange={(e) => setPostContent(e.target.value)}
                          className="w-full bg-muted/40 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 outline-none resize-none transition-all placeholder:font-medium"
                          placeholder={`Share your thoughts, ${profile?.displayName?.split(' ')[0] || 'User'}...`}
                          rows={2}
                        />
                        {postImage && (
                          <div className="mt-3 relative h-40 w-full rounded-2xl overflow-hidden group">
                            <Image src={postImage} alt="Post preview" fill className="object-cover" />
                            <button 
                              onClick={() => setPostImage(null)}
                              className="absolute top-2 right-2 bg-black/50 p-1 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t pt-4">
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => postImageInputRef.current?.click()}
                          variant="ghost" 
                          size="sm" 
                          className="rounded-xl text-primary hover:bg-primary/10 gap-2 font-bold px-4"
                        >
                          <ImageIcon size={18} /> Media
                        </Button>
                        <input type="file" ref={postImageInputRef} onChange={handlePostImageChange} className="hidden" accept="image/*" />
                        <Button variant="ghost" size="sm" className="rounded-xl text-accent hover:bg-accent/10 gap-2 font-bold px-4"><TrendingUp size={18} /> Trend</Button>
                      </div>
                      <Button 
                        onClick={handleCreatePost}
                        disabled={isPosting || !postContent.trim()}
                        className="rounded-xl px-8 bg-primary shadow-xl shadow-primary/30 hover:scale-105 active:scale-95 transition-all font-bold h-11"
                      >
                        {isPosting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Post Now'}
                      </Button>
                    </div>
                  </Card>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="font-headline font-bold text-xl tracking-tight">Recent Stories</h2>
                      <span className="text-[10px] font-bold text-primary uppercase tracking-widest bg-primary/10 px-2 py-0.5 rounded-full">Live Now</span>
                    </div>
                    <Stories />
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="font-headline font-bold text-xl tracking-tight">Community Feed</h2>
                      <div className="flex items-center gap-2 text-muted-foreground text-xs font-bold">
                        <TrendingUp size={14} /> Newest First
                      </div>
                    </div>
                    {posts.length > 0 ? (
                      <div className="space-y-6">
                        {memoizedPosts}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {[1, 2, 3].map((i) => (
                          <Card key={i} className="p-6 border-none shadow-sm rounded-[2rem] space-y-4">
                            <div className="flex items-center gap-4">
                              <Skeleton className="h-12 w-12 rounded-2xl" />
                              <div className="space-y-2">
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-3 w-16" />
                              </div>
                            </div>
                            <Skeleton className="h-20 w-full rounded-2xl" />
                            <div className="flex gap-4">
                              <Skeleton className="h-8 w-16 rounded-xl" />
                              <Skeleton className="h-8 w-16 rounded-xl" />
                            </div>
                          </Card>
                        ))}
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
                <div className="space-y-12 py-6 px-2">
                   <div className="text-center space-y-6 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 p-12 rounded-[3rem] border border-white/20 shadow-inner">
                      <h1 className="text-5xl font-headline font-bold tracking-tight">Explore the Verse</h1>
                      <p className="text-muted-foreground text-lg max-w-lg mx-auto font-medium">Connect with global communities that match your passions and start collaborating instantly.</p>
                      
                      <div className="pt-4 flex justify-center gap-4">
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                          <DialogTrigger asChild>
                            <Button className="rounded-2xl h-14 px-10 bg-primary shadow-2xl shadow-primary/20 gap-3 text-lg font-bold hover:scale-105 active:scale-95 transition-all">
                              <PlusCircle size={24} /> Start Community
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="rounded-[2.5rem] p-8 max-w-md border-none shadow-2xl">
                            <DialogHeader>
                              <DialogTitle className="text-2xl font-headline font-bold">New Community</DialogTitle>
                              <DialogDescription>Create a collaborative hub for your team, hobby, or project.</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-6 py-6">
                              <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Community Name</label>
                                <Input 
                                  value={newCommunity.name}
                                  onChange={(e) => setNewCommunity({ ...newCommunity, name: e.target.value })}
                                  placeholder="e.g. Creative Sandbox" 
                                  className="rounded-2xl h-14 bg-muted/30 border-none px-5 font-bold" 
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">About</label>
                                <Textarea 
                                  value={newCommunity.description}
                                  onChange={(e) => setNewCommunity({ ...newCommunity, description: e.target.value })}
                                  placeholder="Describe the goals of this group..." 
                                  className="rounded-[2rem] min-h-[120px] bg-muted/30 border-none p-5" 
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button 
                                onClick={handleCreateCommunity}
                                disabled={isCreatingCommunity || !newCommunity.name}
                                className="w-full h-14 rounded-2xl text-lg font-bold shadow-xl shadow-primary/20"
                              >
                                {isCreatingCommunity ? <Loader2 className="animate-spin" /> : 'Create Now'}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        <Button variant="outline" className="h-14 px-8 rounded-2xl font-bold border-2 hover:bg-muted/50">Learn More</Button>
                      </div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {communities.length > 0 ? communities.map(comm => (
                        <Card 
                          key={comm.id} 
                          onClick={() => {
                            setSelectedCommunity(comm);
                            setActiveTab('community_detail');
                          }}
                          className="p-8 border-none shadow-lg hover:shadow-2xl rounded-[2.5rem] group overflow-hidden relative cursor-pointer transition-all hover:-translate-y-2 bg-card/60 backdrop-blur-sm"
                        >
                           <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-125 transition-transform duration-1000">
                             <LayoutGrid size={150} />
                           </div>
                           <div className="relative z-10 space-y-6">
                              <div className="h-24 w-24 rounded-[2rem] overflow-hidden relative shadow-2xl ring-4 ring-primary/5">
                                 <Image src={comm.icon} alt={comm.name} fill className="object-cover group-hover:scale-110 transition-transform duration-700" />
                              </div>
                              <div className="space-y-2">
                                <h3 className="text-3xl font-bold font-headline tracking-tight">{comm.name}</h3>
                                <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed font-medium">{comm.description || 'No description provided.'}</p>
                              </div>
                              <div className="flex items-center gap-6 text-[11px] font-bold text-muted-foreground uppercase tracking-widest pt-2">
                                 <span className="flex items-center gap-2"><Users size={16} className="text-primary" /> {comm.memberCount || 1} Members</span>
                                 <span className="flex items-center gap-2"><Flame size={16} className="text-orange-500 animate-pulse" /> Active</span>
                              </div>
                              <Button className="w-full rounded-2xl h-14 text-lg font-bold shadow-lg shadow-primary/10">Enter Space</Button>
                           </div>
                        </Card>
                      )) : (
                        <div className="col-span-full py-24 text-center space-y-4 opacity-40">
                           <LayoutGrid size={64} className="mx-auto text-primary" />
                           <p className="font-bold text-xl">Discovering new spaces...</p>
                        </div>
                      )}
                   </div>
                </div>
              )}

              {activeTab === 'community_detail' && selectedCommunity && (
                <div className="h-full animate-in fade-in slide-in-from-right-4 duration-500">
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
                <div className="py-16 flex flex-col items-center gap-12 animate-in zoom-in-95">
                   <div className="text-center space-y-2">
                     <h2 className="text-4xl font-headline font-bold">Rizer Arcade</h2>
                     <p className="text-muted-foreground font-medium">Play, compete, and climb the global leaderboards.</p>
                   </div>
                   <TicTacToe />
                </div>
              )}

              {(activeTab === 'profile' || activeTab === 'settings') && (
                <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-500">
                   <Card className="overflow-hidden border-none shadow-2xl rounded-[3rem] bg-card/60 backdrop-blur-md">
                      <div className="h-64 bg-gradient-to-r from-primary via-blue-500 to-accent relative">
                        <Image 
                          src="https://picsum.photos/seed/rizer-banner/1200/400" 
                          alt="Profile Banner"
                          fill
                          className="object-cover opacity-60"
                          priority
                        />
                        <div className="absolute -bottom-16 left-12 flex items-end gap-8">
                           <div className="h-40 w-40 rounded-[2.5rem] bg-card border-[10px] border-card shadow-2xl overflow-hidden relative group">
                              <Image 
                                src={editForm.photoURL || profile?.photoURL || "https://picsum.photos/seed/me/200/200"} 
                                alt="Profile Avatar"
                                fill
                                className="object-cover"
                                sizes="160px"
                              />
                              {isEditing && (
                                <div 
                                  onClick={() => profileFileInputRef.current?.click()}
                                  className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm"
                                >
                                  <Camera size={32} />
                                  <span className="text-[10px] font-bold mt-2 uppercase tracking-widest">Upload New</span>
                                </div>
                              )}
                              <input 
                                type="file" 
                                ref={profileFileInputRef} 
                                onChange={handleProfileFileChange} 
                                className="hidden" 
                                accept="image/*"
                              />
                           </div>
                        </div>
                      </div>
                      <div className="pt-24 pb-12 px-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
                         <div className="flex-1 space-y-6">
                            {!isEditing ? (
                              <div className="space-y-6">
                                <div className="space-y-2">
                                  <h2 className="font-headline font-bold text-5xl tracking-tight">{profile?.displayName || 'Rizer User'}</h2>
                                  <div className="flex items-center gap-3">
                                    <p className="text-primary font-bold text-2xl">@{profile?.username || 'user'}</p>
                                    <span className="h-2 w-2 rounded-full bg-muted-foreground/30" />
                                    <p className="text-muted-foreground font-bold text-sm tracking-wide uppercase">{profile?.status || 'Active'}</p>
                                  </div>
                                </div>
                                <p className="text-lg text-muted-foreground max-w-2xl leading-relaxed font-medium">{profile?.bio || 'No bio yet. Tap edit to share your story with the verse!'}</p>
                                <div className="flex flex-wrap gap-4 text-sm font-bold text-muted-foreground pt-2">
                                   <span className="flex items-center gap-2 px-5 py-2.5 bg-muted/50 rounded-2xl"><MapPin size={16} className="text-primary" /> Web3 Native</span>
                                   <span className="flex items-center gap-2 px-5 py-2.5 bg-muted/50 rounded-2xl"><Globe size={16} className="text-accent" /> rizer.chat/{profile?.username}</span>
                                </div>
                                <div className="flex flex-wrap gap-4 pt-6">
                                  <Button onClick={() => setIsEditing(true)} className="rounded-2xl h-14 px-10 bg-primary hover:scale-105 active:scale-95 shadow-2xl shadow-primary/20 text-lg font-bold">Edit Profile</Button>
                                  <Button variant="secondary" onClick={() => {
                                     navigator.clipboard.writeText(profileUrl);
                                     toast({ title: "Link Copied!" });
                                  }} className="rounded-2xl h-14 px-8 gap-3 font-bold"><Share2 size={20} /> Share</Button>
                                  <Button variant="ghost" onClick={() => setShowQr(!showQr)} className="rounded-2xl h-14 w-14 p-0"><QrCode size={24} /></Button>
                                </div>

                                {showQr && (
                                  <div className="pt-8 animate-in zoom-in-95 fade-in duration-500">
                                    <Card className="p-8 bg-white w-fit flex flex-col items-center gap-6 rounded-[2.5rem] shadow-2xl border-none">
                                       <div className="relative h-56 w-56">
                                          <Image src={qrCodeUrl} alt="QR" fill className="object-contain" />
                                       </div>
                                       <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em]">Scan to connect</p>
                                    </Card>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-8 max-w-2xl animate-in fade-in zoom-in-95 duration-300">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                  <div className="space-y-3">
                                    <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest ml-1">Public Name</label>
                                    <Input 
                                      value={editForm.displayName} 
                                      onChange={(e) => setEditForm({...editForm, displayName: e.target.value})}
                                      className="rounded-2xl h-14 bg-muted/40 border-none px-5 font-bold text-lg"
                                    />
                                  </div>
                                  <div className="space-y-3">
                                    <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest ml-1">Unique Username</label>
                                    <Input 
                                      value={editForm.username} 
                                      onChange={(e) => setEditForm({...editForm, username: e.target.value.toLowerCase()})}
                                      className="rounded-2xl h-14 bg-muted/40 border-none px-5 font-bold text-lg text-primary"
                                    />
                                  </div>
                                </div>
                                <div className="space-y-3">
                                  <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest ml-1">About You</label>
                                  <Textarea 
                                    value={editForm.bio} 
                                    onChange={(e) => setEditForm({...editForm, bio: e.target.value})}
                                    className="rounded-[2rem] min-h-[160px] bg-muted/40 border-none p-6 font-medium leading-relaxed"
                                    placeholder="Tell the community who you are..."
                                  />
                                </div>
                                <div className="flex gap-4 pt-4">
                                  <Button onClick={handleUpdateProfile} className="rounded-2xl h-14 px-12 bg-primary shadow-2xl shadow-primary/20 gap-3 font-bold text-lg"><Save size={20} /> Save Changes</Button>
                                  <Button onClick={() => setIsEditing(false)} variant="ghost" className="rounded-2xl h-14 px-10 font-bold">Cancel</Button>
                                </div>
                              </div>
                            )}
                         </div>
                      </div>
                   </Card>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-12">
                      <Card className="p-10 space-y-8 border-none shadow-xl rounded-[3rem] bg-card/50">
                         <div className="flex items-center gap-5">
                            <div className="bg-primary/10 p-4 rounded-[1.5rem] text-primary shadow-inner"><Shield size={28} /></div>
                            <div>
                              <h3 className="font-headline font-bold text-2xl">Security Center</h3>
                              <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Protect your presence</p>
                            </div>
                         </div>
                         <div className="space-y-6">
                            {[
                              { label: 'Public Discovery', sub: 'Others can find you via search' },
                              { label: 'Private Messages', sub: 'Allow only friends to DM you' },
                              { label: 'Live Status', sub: 'Show friends when you are active' }
                            ].map((item, idx) => (
                              <div key={idx} className="flex items-center justify-between p-5 bg-muted/20 rounded-[1.75rem] border border-white/10">
                                 <div>
                                    <p className="text-sm font-bold">{item.label}</p>
                                    <p className="text-[10px] text-muted-foreground font-medium">{item.sub}</p>
                                 </div>
                                 <Switch defaultChecked />
                              </div>
                            ))}
                         </div>
                      </Card>

                      <Card className="p-10 space-y-8 border-none shadow-xl rounded-[3rem] bg-card/50">
                         <div className="flex items-center gap-5">
                            <div className="bg-accent/10 p-4 rounded-[1.5rem] text-accent shadow-inner"><Bell size={28} /></div>
                            <div>
                              <h3 className="font-headline font-bold text-2xl">Smart Alerts</h3>
                              <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Stay in the loop</p>
                            </div>
                         </div>
                         <div className="space-y-6">
                            {[
                              { label: 'Direct Mentions', sub: 'Notify when you are tagged' },
                              { label: 'Friend Updates', sub: 'New posts from your circle' },
                              { label: 'Community Buzz', sub: 'Alerts from joined spaces' }
                            ].map((item, idx) => (
                              <div key={idx} className="flex items-center justify-between p-5 bg-muted/20 rounded-[1.75rem] border border-white/10">
                                 <div>
                                    <p className="text-sm font-bold">{item.label}</p>
                                    <p className="text-[10px] text-muted-foreground font-medium">{item.sub}</p>
                                 </div>
                                 <Switch defaultChecked />
                              </div>
                            ))}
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
