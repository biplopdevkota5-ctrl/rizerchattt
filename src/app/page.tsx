
"use client";
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AuthPage } from '@/components/auth/AuthPage';
import { Navbar } from '@/components/layout/Navbar';
import { LeftSidebar } from '@/components/layout/LeftSidebar';
import { RightSidebar } from '@/components/layout/RightSidebar';
import { BottomNav } from '@/components/layout/BottomNav';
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
  Zap,
  UserPlus,
  Check,
  Search,
  Clock,
  CreditCard,
  Lock,
  DollarSign,
  Key
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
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
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp, 
  doc, 
  updateDoc, 
  limit, 
  getDocs,
  where
} from 'firebase/firestore';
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
  const [showPaymentGate, setShowPaymentGate] = useState(false);

  // Discovery State
  const [discoverySearch, setDiscoverySearch] = useState('');
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [pendingRequests, setPendingRequests] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);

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

  // Real-time Posts Feed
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

  // Real-time Discovery Data
  useEffect(() => {
    if (!user) return;
    
    const q = query(
      collection(db, 'users'), 
      where('uid', '!=', user.uid),
      limit(50)
    );
    
    const unsubscribeUsers = onSnapshot(q, (snapshot) => {
      const users = snapshot.docs
        .map(doc => doc.data())
        .filter(u => {
          const username = (u.username || '').toLowerCase();
          return username && !username.includes('test') && !username.includes('demo');
        }); 
      setAllUsers(users);
    });

    const friendsRef = collection(db, 'users', user.uid, 'friends');
    const unsubscribeFriends = onSnapshot(friendsRef, (snapshot) => {
      setFriends(snapshot.docs.map(doc => doc.id));
    });

    const reqQuery = query(
      collection(db, 'notifications'), 
      where('senderId', '==', user.uid), 
      where('type', '==', 'friend_request')
    );
    const unsubscribeReqs = onSnapshot(reqQuery, (snapshot) => {
      setPendingRequests(snapshot.docs.map(doc => doc.data().recipientId));
    });

    return () => {
      unsubscribeUsers();
      unsubscribeFriends();
      unsubscribeReqs();
    };
  }, [user]);

  const handleGlobalSearch = async () => {
    const term = discoverySearch.toLowerCase().trim().replace('@', '');
    if (!term || !user) return;
    
    setIsSearching(true);
    try {
      const q = query(
        collection(db, 'users'), 
        where('username', '==', term),
        limit(10)
      );
      const querySnapshot = await getDocs(q);
      const results = querySnapshot.docs.map(doc => doc.data());
      setSearchResults(results.filter(r => r.uid !== user.uid));
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendRequest = async (friendId: string, friendName: string) => {
    if (!user || !profile) return;
    try {
      await addDoc(collection(db, 'notifications'), {
        recipientId: friendId,
        senderId: user.uid,
        senderName: profile.displayName || profile.username || 'User',
        senderPhoto: profile.photoURL || '',
        type: 'friend_request',
        content: `sent you a friend request!`,
        read: false,
        timestamp: serverTimestamp()
      });
      toast({ title: "Request Sent", description: `We notified ${friendName}.` });
    } catch (error) {
      toast({ variant: "destructive", title: "Could not send request" });
    }
  };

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

  // Sync edit form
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
      .catch(() => {
        toast({ variant: "destructive", title: "Update Failed" });
      });
  };

  const handleTabChange = (tab: string) => {
    const isAuthorized = user?.email === 'officialhyper993@gmail.com';
    
    if (tab === 'settings' && !isAuthorized) {
      setShowPaymentGate(true);
      return;
    }
    
    setActiveTab(tab);
    if (tab !== 'messages') setSelectedChat(null);
    if (tab !== 'communities' && tab !== 'community_detail') setSelectedCommunity(null);
  };

  const memoizedPosts = useMemo(() => posts.map((post) => (
    <PostCard key={post.id} post={post} />
  )), [posts]);

  if (!user && !loading) return <AuthPage />;

  if (loading || (user && isInitialLoad)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-8">
        <div className="relative">
          <div className="h-20 w-20 rounded-[2rem] bg-primary flex items-center justify-center animate-pulse shadow-2xl shadow-primary/40">
            <Zap size={40} className="text-white animate-bounce" />
          </div>
        </div>
        <p className="font-headline font-bold text-xl">RizerChat</p>
      </div>
    );
  }

  const profileUrl = typeof window !== 'undefined' && profile?.username ? `${window.location.origin}/u/${profile.username}` : '';
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(profileUrl)}`;

  return (
    <div className="min-h-screen flex flex-col font-body bg-background pb-16 lg:pb-0">
      <Navbar onSettingsClick={() => handleTabChange('settings')} />
      
      <div className="flex-1 flex w-full max-w-[1920px] mx-auto overflow-hidden">
        <LeftSidebar activeTab={activeTab} setActiveTab={handleTabChange} />
        
        <main className="flex-1 flex flex-col h-[calc(100vh-64px)] overflow-hidden">
          <ScrollArea className="flex-1">
            <div className={(activeTab === 'messages' || activeTab === 'community_detail') ? "h-full" : "max-w-3xl mx-auto w-full p-4 md:p-6 space-y-6 md:space-y-8"}>
              
              {activeTab === 'home' && (
                <>
                  <Card className="p-4 md:p-5 border-none shadow-sm space-y-4 rounded-[1.5rem] md:rounded-[2rem] bg-card/50 backdrop-blur-md">
                    <div className="flex gap-4">
                      <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl md:rounded-2xl overflow-hidden shrink-0 relative border border-primary/10">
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
                          className="w-full bg-muted/40 border-none rounded-xl md:rounded-2xl p-3 md:p-4 text-sm focus:ring-2 focus:ring-primary/20 outline-none resize-none transition-all placeholder:font-medium"
                          placeholder={`Share your thoughts...`}
                          rows={2}
                        />
                        {postImage && (
                          <div className="mt-3 relative h-40 w-full rounded-xl overflow-hidden group">
                            <Image src={postImage} alt="Post preview" fill className="object-cover" />
                            <button onClick={() => setPostImage(null)} className="absolute top-2 right-2 bg-black/50 p-1 rounded-full text-white"><X size={16} /></button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t pt-4">
                      <div className="flex gap-1 md:gap-2">
                        <Button 
                          onClick={() => postImageInputRef.current?.click()}
                          variant="ghost" 
                          size="sm" 
                          className="rounded-lg md:rounded-xl text-primary hover:bg-primary/10 gap-1 md:gap-2 font-bold px-2 md:px-4 text-xs md:text-sm"
                        >
                          <ImageIcon size={16} /> <span className="hidden xs:inline">Media</span>
                        </Button>
                        <input type="file" ref={postImageInputRef} onChange={handlePostImageChange} className="hidden" accept="image/*" />
                        <Button variant="ghost" size="sm" className="rounded-lg md:rounded-xl text-accent hover:bg-accent/10 gap-1 md:gap-2 font-bold px-2 md:px-4 text-xs md:text-sm">
                          <TrendingUp size={16} /> <span className="hidden xs:inline">Trend</span>
                        </Button>
                      </div>
                      <Button 
                        onClick={handleCreatePost}
                        disabled={isPosting || !postContent.trim()}
                        className="rounded-lg md:rounded-xl px-4 md:px-8 bg-primary shadow-lg shadow-primary/20 font-bold h-9 md:h-11 text-xs md:text-sm"
                      >
                        {isPosting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Post Now'}
                      </Button>
                    </div>
                  </Card>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="font-headline font-bold text-lg md:text-xl tracking-tight">Recent Stories</h2>
                      <span className="text-[9px] md:text-[10px] font-bold text-primary uppercase tracking-widest bg-primary/10 px-2 py-0.5 rounded-full">Live</span>
                    </div>
                    <Stories />
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="font-headline font-bold text-lg md:text-xl tracking-tight">Community Feed</h2>
                    </div>
                    {posts.length > 0 ? (
                      <div className="space-y-6">
                        {memoizedPosts}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {[1, 2].map((i) => (
                          <Card key={i} className="p-6 border-none shadow-sm rounded-[2rem] space-y-4">
                            <div className="flex items-center gap-4">
                              <Skeleton className="h-10 w-10 rounded-xl" />
                              <div className="space-y-2">
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-3 w-16" />
                              </div>
                            </div>
                            <Skeleton className="h-20 w-full rounded-2xl" />
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeTab === 'people' && (
                <div className="space-y-8 py-4 animate-in fade-in slide-in-from-bottom-4">
                  <div className="space-y-4 text-center">
                    <h1 className="text-3xl md:text-4xl font-headline font-bold tracking-tight">Find People</h1>
                    <p className="text-muted-foreground text-sm max-w-md mx-auto font-medium">Search for real users on RizerChat and connect instantly.</p>
                    
                    <div className="max-w-md mx-auto relative group pt-4">
                      <Input 
                        placeholder="Search by @username..." 
                        value={discoverySearch}
                        onChange={(e) => setDiscoverySearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleGlobalSearch()}
                        className="rounded-2xl h-12 md:h-14 pl-12 pr-4 bg-muted/40 border-none shadow-sm font-bold focus:ring-2 focus:ring-primary/20"
                      />
                      <Search className="absolute left-4 top-[calc(50%+8px)] -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={20} />
                      <Button 
                        onClick={handleGlobalSearch}
                        className="absolute right-2 top-[calc(50%+8px)] -translate-y-1/2 h-8 md:h-10 rounded-xl px-4 md:px-6 bg-primary text-xs font-bold"
                      >
                        {isSearching ? <Loader2 className="animate-spin h-4 w-4" /> : 'Search'}
                      </Button>
                    </div>
                  </div>

                  {searchResults.length > 0 && (
                    <div className="space-y-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-primary px-2">Search Results</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {searchResults.map((u) => (
                          <Card key={u.uid} className="p-4 border-none shadow-md rounded-[1.5rem] bg-card/60 flex items-center justify-between group hover:bg-card hover:shadow-xl transition-all">
                             <div className="flex items-center gap-4">
                                <Avatar className="h-14 w-14 rounded-2xl border-2 border-primary/10">
                                  <AvatarImage src={u.photoURL} className="object-cover" />
                                  <AvatarFallback>{u.displayName?.[0]}</AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                   <p className="font-bold text-sm truncate">{u.displayName}</p>
                                   <p className="text-[10px] text-muted-foreground font-bold">@{u.username}</p>
                                </div>
                             </div>
                             {friends.includes(u.uid) ? (
                               <Badge variant="secondary" className="bg-green-100 text-green-700 border-none px-4 py-1.5 rounded-full font-bold text-[9px]">Connected</Badge>
                             ) : pendingRequests.includes(u.uid) ? (
                               <Badge variant="outline" className="gap-1 text-[9px] font-bold uppercase rounded-full border-muted text-muted-foreground"><Clock size={10} /> Pending</Badge>
                             ) : (
                               <Button onClick={() => handleSendRequest(u.uid, u.displayName)} size="sm" className="rounded-xl h-10 px-6 gap-2 font-bold shadow-lg shadow-primary/20">
                                 <UserPlus size={16} /> <span className="hidden xs:inline">Add</span>
                               </Button>
                             )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2">Global Directory</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {allUsers.map((u) => (
                        <Card key={u.uid} className="p-4 border-none shadow-md rounded-[1.5rem] bg-card/60 flex flex-col items-center text-center gap-4 group hover:bg-card hover:shadow-xl transition-all relative overflow-hidden">
                           <div className="absolute top-0 left-0 w-full h-1 bg-primary/20" />
                           <Avatar className="h-20 w-20 rounded-[1.5rem] border-4 border-white shadow-lg group-hover:scale-110 transition-transform">
                              <AvatarImage src={u.photoURL} className="object-cover" />
                              <AvatarFallback>{u.displayName?.[0]}</AvatarFallback>
                           </Avatar>
                           <div className="space-y-1">
                              <h3 className="font-bold text-base tracking-tight">{u.displayName}</h3>
                              <p className="text-[10px] text-primary font-bold uppercase tracking-tighter">@{u.username}</p>
                              <p className="text-xs text-muted-foreground line-clamp-1 italic px-4">"{u.bio || 'New member'}"</p>
                           </div>
                           <div className="w-full flex gap-2">
                             <Button 
                               onClick={() => handleSendRequest(u.uid, u.displayName)}
                               disabled={friends.includes(u.uid) || pendingRequests.includes(u.uid)}
                               variant={friends.includes(u.uid) ? "secondary" : "default"}
                               className="flex-1 rounded-xl h-10 font-bold text-xs"
                             >
                               {friends.includes(u.uid) ? 'Connected' : pendingRequests.includes(u.uid) ? 'Pending' : 'Connect'}
                             </Button>
                             <Button variant="outline" className="rounded-xl h-10 w-10 p-0" onClick={() => window.location.href = `/u/${u.username}`}>
                               <Globe size={16} />
                             </Button>
                           </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'messages' && (
                <div className="flex h-full animate-in fade-in duration-300">
                  {!selectedChat ? (
                    <ChatList onSelectChat={setSelectedChat} />
                  ) : (
                    <div className="flex-1 fixed inset-0 z-[110] lg:relative lg:z-0 bg-background">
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
                <div className="space-y-8 md:space-y-12 py-4 md:py-6 px-1 md:px-2">
                   <div className="text-center space-y-4 md:space-y-6 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 p-6 md:p-12 rounded-[2rem] md:rounded-[3rem] border border-white/20">
                      <h1 className="text-3xl md:text-5xl font-headline font-bold tracking-tight">Explore</h1>
                      <p className="text-muted-foreground text-sm md:text-lg max-w-lg mx-auto font-medium">Connect with global communities that match your passions.</p>
                      
                      <div className="pt-2 md:pt-4 flex justify-center gap-2 md:gap-4">
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                          <DialogTrigger asChild>
                            <Button className="rounded-xl md:rounded-2xl h-10 md:h-14 px-4 md:px-10 bg-primary shadow-lg md:shadow-2xl shadow-primary/20 gap-2 md:gap-3 text-sm md:text-lg font-bold">
                              <PlusCircle className="w-5 h-5 md:w-6 md:h-6" /> <span className="hidden xs:inline">New Space</span>
                              <span className="xs:hidden">New</span>
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="rounded-[1.5rem] md:rounded-[2.5rem] p-6 md:p-8 max-w-md border-none shadow-2xl">
                            <DialogHeader>
                              <DialogTitle className="text-xl md:text-2xl font-headline font-bold">New Community</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 md:space-y-6 py-4 md:py-6">
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Name</label>
                                <Input 
                                  value={newCommunity.name}
                                  onChange={(e) => setNewCommunity({ ...newCommunity, name: e.target.value })}
                                  placeholder="e.g. Creative Sandbox" 
                                  className="rounded-xl h-12 bg-muted/30 border-none px-4 font-bold" 
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">About</label>
                                <Textarea 
                                  value={newCommunity.description}
                                  onChange={(e) => setNewCommunity({ ...newCommunity, description: e.target.value })}
                                  placeholder="Describe the goals..." 
                                  className="rounded-xl min-h-[100px] bg-muted/30 border-none p-4" 
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button 
                                onClick={handleCreateCommunity}
                                disabled={isCreatingCommunity || !newCommunity.name}
                                className="w-full h-12 rounded-xl text-lg font-bold"
                              >
                                {isCreatingCommunity ? <Loader2 className="animate-spin" /> : 'Create Now'}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        <Button variant="outline" className="h-10 md:h-14 px-4 md:px-8 rounded-xl md:rounded-2xl font-bold border-2">More</Button>
                      </div>
                   </div>

                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-8">
                      {communities.map(comm => (
                        <Card 
                          key={comm.id} 
                          onClick={() => {
                            setSelectedCommunity(comm);
                            setActiveTab('community_detail');
                          }}
                          className="p-6 md:p-8 border-none shadow-md hover:shadow-xl rounded-[1.5rem] md:rounded-[2.5rem] relative cursor-pointer transition-all hover:-translate-y-1 bg-card/60"
                        >
                           <div className="relative z-10 space-y-4 md:space-y-6">
                              <div className="h-16 w-16 md:h-24 md:w-24 rounded-xl md:rounded-[2rem] overflow-hidden relative shadow-lg">
                                 <Image src={comm.icon} alt={comm.name} fill className="object-cover" />
                              </div>
                              <div className="space-y-1 md:space-y-2">
                                <h3 className="text-xl md:text-3xl font-bold font-headline truncate">{comm.name}</h3>
                                <p className="text-xs md:text-sm text-muted-foreground line-clamp-2 leading-relaxed">{comm.description}</p>
                              </div>
                              <Button className="w-full rounded-xl md:rounded-2xl h-10 md:h-14 font-bold text-sm md:text-lg">Enter Space</Button>
                           </div>
                        </Card>
                      ))}
                   </div>
                </div>
              )}

              {activeTab === 'community_detail' && selectedCommunity && (
                <div className="h-full fixed inset-0 z-[110] lg:relative lg:z-0 bg-background animate-in fade-in duration-500">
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
                <div className="py-8 md:py-16 flex flex-col items-center gap-8 md:gap-12 px-4">
                   <div className="text-center space-y-2">
                     <h2 className="text-2xl md:text-4xl font-headline font-bold">Rizer Arcade</h2>
                     <p className="text-muted-foreground text-sm font-medium">Play and compete globally.</p>
                   </div>
                   <TicTacToe />
                </div>
              )}

              {(activeTab === 'profile' || activeTab === 'settings') && (
                <div className="space-y-6 md:space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                   <Card className="overflow-hidden border-none shadow-xl rounded-[1.5rem] md:rounded-[3rem] bg-card/60">
                      <div className="h-40 md:h-64 bg-gradient-to-r from-primary to-accent relative">
                        <Image src="https://picsum.photos/seed/rizer-banner/1200/400" alt="Banner" fill className="object-cover opacity-60" priority />
                        <div className="absolute -bottom-10 md:-bottom-16 left-6 md:left-12">
                           <div className="h-24 w-24 md:h-40 md:w-40 rounded-xl md:rounded-[2.5rem] bg-card border-[6px] md:border-[10px] border-card shadow-2xl overflow-hidden relative group">
                              <Image src={editForm.photoURL || profile?.photoURL || "https://picsum.photos/seed/me/200/200"} alt="Avatar" fill className="object-cover" />
                              {isEditing && (
                                <div onClick={() => profileFileInputRef.current?.click()} className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm">
                                  <Camera className="w-6 h-6 md:w-8 md:h-8" />
                                </div>
                              )}
                              <input type="file" ref={profileFileInputRef} onChange={handleProfileFileChange} className="hidden" accept="image/*" />
                           </div>
                        </div>
                      </div>
                      <div className="pt-14 md:pt-24 pb-8 md:pb-12 px-6 md:px-12 flex flex-col gap-6">
                         {activeTab === 'settings' && user?.email === 'officialhyper993@gmail.com' && (
                           <div className="p-6 bg-primary/10 rounded-[2rem] border border-primary/20 space-y-4 mb-4">
                             <div className="flex items-center gap-3 text-primary">
                               <Key size={24} className="animate-pulse" />
                               <h2 className="text-xl font-headline font-bold">Authorized Admin Panel</h2>
                             </div>
                             <p className="text-sm text-muted-foreground font-medium">Welcome back, administrator. You have full bypass access to all system settings.</p>
                             <div className="flex gap-2">
                               <Badge className="bg-primary text-white font-bold uppercase tracking-widest text-[10px] px-3">System Access: Active</Badge>
                               <Badge variant="outline" className="font-bold uppercase tracking-widest text-[10px] px-3 border-primary text-primary">Plan: Permanent Bypass</Badge>
                             </div>
                           </div>
                         )}
                         
                         {!isEditing ? (
                           <div className="space-y-4 md:space-y-6">
                             <div className="space-y-1">
                               <h2 className="font-headline font-bold text-3xl md:text-5xl tracking-tight">{profile?.displayName || 'User'}</h2>
                               <p className="text-primary font-bold text-lg md:text-2xl">@{profile?.username || 'user'}</p>
                             </div>
                             <p className="text-sm md:text-lg text-muted-foreground leading-relaxed">{profile?.bio || 'No bio yet.'}</p>
                             <div className="flex flex-wrap gap-2 md:gap-4 pt-4">
                               <Button onClick={() => setIsEditing(true)} className="rounded-xl md:rounded-2xl h-10 md:h-14 px-6 md:px-10 bg-primary font-bold text-sm md:text-lg">Edit Profile</Button>
                               <Button variant="secondary" onClick={() => setShowQr(!showQr)} className="rounded-xl md:rounded-2xl h-10 md:h-14 w-10 md:w-14 p-0 shadow-lg">
                                 <QrCode className="w-5 h-5 md:w-6 md:h-6" />
                               </Button>
                             </div>
                             {showQr && (
                               <div className="pt-4 flex justify-center animate-in zoom-in duration-300">
                                 <Card className="p-4 bg-white rounded-xl shadow-xl"><Image src={qrCodeUrl} alt="QR" width={200} height={200} /></Card>
                               </div>
                             )}
                           </div>
                         ) : (
                           <div className="space-y-6 max-w-2xl">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <Input value={editForm.displayName} onChange={(e) => setEditForm({...editForm, displayName: e.target.value})} placeholder="Display Name" className="rounded-xl h-12 font-bold" />
                               <Input value={editForm.username} onChange={(e) => setEditForm({...editForm, username: e.target.value})} placeholder="Username" className="rounded-xl h-12 font-bold text-primary" />
                             </div>
                             <Textarea value={editForm.bio} onChange={(e) => setEditForm({...editForm, bio: e.target.value})} className="rounded-xl min-h-[120px]" placeholder="Tell us about you..." />
                             <div className="flex gap-3">
                               <Button onClick={handleUpdateProfile} className="rounded-xl h-12 px-8 bg-primary font-bold">Save</Button>
                               <Button onClick={() => setIsEditing(false)} variant="ghost" className="rounded-xl h-12 px-6 font-bold">Cancel</Button>
                             </div>
                           </div>
                         )}
                      </div>
                   </Card>
                </div>
              )}

            </div>
          </ScrollArea>
        </main>
        
        <RightSidebar />
      </div>

      {/* Payment Gate Modal */}
      <Dialog open={showPaymentGate} onOpenChange={setShowPaymentGate}>
        <DialogContent className="rounded-[2rem] p-0 max-w-md border-none shadow-2xl overflow-hidden bg-white">
          <div className="p-8 space-y-8">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">10 YEAR</h2>
                <p className="text-3xl font-bold text-slate-900 mt-1">$10,000.00 USD</p>
                <p className="text-sm text-muted-foreground mt-2">HI</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowPaymentGate(false)} className="rounded-full h-8 w-8">
                <X size={20} />
              </Button>
            </div>

            <div className="space-y-6 pt-4">
              <div className="flex justify-between items-center border-t border-b py-4">
                <span className="font-bold text-slate-900">Order summary</span>
              </div>
              <div className="flex justify-between items-center text-xl">
                <span className="font-bold text-slate-900">Total</span>
                <span className="font-bold text-slate-900">$10,000.00 USD</span>
              </div>
            </div>

            <div className="space-y-4 pt-4">
              <p className="text-[10px] text-center text-muted-foreground uppercase tracking-widest font-bold">Express checkout options</p>
              <Button 
                onClick={() => window.open('https://www.paypal.com/ncp/payment/2JTX46UU86D98', '_blank', 'width=600,height=800')}
                className="w-full h-14 rounded-xl bg-[#ffc439] hover:bg-[#f2ba32] shadow-md transition-all flex items-center justify-center p-0"
              >
                <Image 
                  src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" 
                  alt="PayPal" 
                  width={100} 
                  height={30}
                  className="h-6"
                />
              </Button>
              <div className="relative flex items-center justify-center">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t"></div></div>
                <span className="relative bg-white px-4 text-[10px] text-muted-foreground font-bold uppercase tracking-widest">or pay with card</span>
              </div>
              <Button 
                variant="outline"
                className="w-full h-14 rounded-xl border-2 border-slate-900 bg-slate-900 text-white hover:bg-slate-800 transition-all flex items-center justify-center gap-3 font-bold text-lg"
              >
                <CreditCard size={24} /> Debit or Credit Card
              </Button>
            </div>

            <p className="text-[10px] text-center text-muted-foreground leading-relaxed px-4">
              This product is offered and sold by the seller and is subject to their policies. Item descriptions, pictures, and info are provided by the seller and not verified or guaranteed by PayPal.
            </p>

            <div className="flex justify-center gap-4 text-[10px] text-primary font-bold uppercase tracking-widest">
              <button className="hover:underline">Report this link</button>
              <button className="hover:underline">Privacy</button>
            </div>
            
            <div className="flex justify-center items-center gap-2 pt-2 opacity-60 grayscale">
              <span className="text-[10px] font-bold">Powered by</span>
              <Image 
                src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" 
                alt="PayPal" 
                width={60} 
                height={20}
                className="h-3"
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      <BottomNav activeTab={activeTab} setActiveTab={handleTabChange} />
    </div>
  );
}
