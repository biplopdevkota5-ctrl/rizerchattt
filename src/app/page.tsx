"use client";
import { useState } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { LeftSidebar } from '@/components/layout/LeftSidebar';
import { RightSidebar } from '@/components/layout/RightSidebar';
import { Stories } from '@/components/feed/Stories';
import { PostCard } from '@/components/feed/PostCard';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { TicTacToe } from '@/components/games/TicTacToe';
import { mockPosts } from '@/lib/mock-data';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Image as ImageIcon, Video, FileText, Send } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function RizerDashboard() {
  const [activeTab, setActiveTab] = useState('home');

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
                  {/* Create Post */}
                  <Card className="p-4 border-none shadow-sm space-y-4">
                    <div className="flex gap-4">
                      <div className="h-10 w-10 rounded-full overflow-hidden shrink-0">
                        <img src="https://picsum.photos/seed/me/100/100" alt="Me" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <textarea 
                          className="w-full bg-muted/50 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 outline-none resize-none transition-all"
                          placeholder="What's happening, Biplop?"
                          rows={2}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t pt-4">
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" className="rounded-full text-primary hover:bg-primary/10 gap-2"><ImageIcon size={18} /> Photo</Button>
                        <Button variant="ghost" size="sm" className="rounded-full text-accent hover:bg-accent/10 gap-2"><Video size={18} /> Video</Button>
                        <Button variant="ghost" size="sm" className="rounded-full text-orange-500 hover:bg-orange-500/10 gap-2"><FileText size={18} /> File</Button>
                      </div>
                      <Button className="rounded-xl px-6 bg-primary shadow-lg shadow-primary/30">Post</Button>
                    </div>
                  </Card>

                  {/* Stories */}
                  <div className="space-y-4">
                    <h2 className="font-headline font-bold text-xl px-1">Stories</h2>
                    <Stories />
                  </div>

                  {/* Feed */}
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
                    {mockPosts.map((post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                    <div className="py-10 text-center">
                      <p className="text-muted-foreground text-sm font-medium">You've reached the end of the feed!</p>
                      <Button variant="link" className="text-primary mt-2">Find more people to follow</Button>
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'messages' && (
                <div className="max-w-full">
                   <ChatWindow chatId="1" />
                </div>
              )}

              {activeTab === 'games' && (
                <div className="py-12 flex flex-col items-center gap-12">
                   <TicTacToe />
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                      <Card className="p-8 text-center bg-gradient-to-br from-green-400 to-emerald-600 text-white border-none cursor-not-allowed opacity-75">
                         <h4 className="font-headline font-bold text-2xl mb-2">Snake Game</h4>
                         <p className="text-sm opacity-90">Coming Soon to Rizer Chat!</p>
                      </Card>
                      <Card className="p-8 text-center bg-gradient-to-br from-purple-400 to-indigo-600 text-white border-none cursor-not-allowed opacity-75">
                         <h4 className="font-headline font-bold text-2xl mb-2">Memory Match</h4>
                         <p className="text-sm opacity-90">Coming Soon to Rizer Chat!</p>
                      </Card>
                   </div>
                </div>
              )}

              {activeTab === 'communities' && (
                <div className="space-y-8 py-4">
                   <div className="bg-card p-8 rounded-3xl text-center space-y-4 border">
                      <h2 className="font-headline font-bold text-3xl">Community Hub</h2>
                      <p className="text-muted-foreground max-w-md mx-auto">Create or join massive communities with dedicated text and voice channels.</p>
                      <div className="flex gap-4 justify-center">
                         <Button className="h-12 px-8 rounded-xl font-bold">Create Community</Button>
                         <Button variant="outline" className="h-12 px-8 rounded-xl font-bold">Browse Public</Button>
                      </div>
                   </div>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {[1, 2, 3, 4].map((i) => (
                        <Card key={i} className="overflow-hidden group cursor-pointer hover:border-primary transition-all">
                           <div className="h-32 bg-muted relative">
                              <img src={`https://picsum.photos/seed/comm${i}/800/400`} alt="Banner" className="w-full h-full object-cover" />
                              <div className="absolute -bottom-6 left-6 h-16 w-16 rounded-2xl bg-card border-4 border-card shadow-lg overflow-hidden">
                                 <img src={`https://picsum.photos/seed/icon${i}/100/100`} alt="Icon" />
                              </div>
                           </div>
                           <div className="p-6 pt-10">
                              <h4 className="font-headline font-bold text-lg group-hover:text-primary">Design Collective {i}</h4>
                              <p className="text-xs text-muted-foreground mt-1 mb-4">Discuss, share and learn design with the world's best creatives.</p>
                              <div className="flex items-center justify-between">
                                 <span className="text-[10px] bg-muted px-2 py-1 rounded-full font-bold">3.2K Members</span>
                                 <Button size="sm" variant="secondary" className="text-xs rounded-lg">Join</Button>
                              </div>
                           </div>
                        </Card>
                      ))}
                   </div>
                </div>
              )}

              {activeTab === 'profile' && (
                <div className="space-y-8">
                   <Card className="overflow-hidden border-none shadow-xl">
                      <div className="h-48 bg-gradient-to-r from-primary to-accent relative">
                        <img src="https://picsum.photos/seed/banner/1200/400" className="w-full h-full object-cover opacity-50" />
                        <div className="absolute -bottom-12 left-8 flex items-end gap-6">
                           <div className="h-32 w-32 rounded-3xl bg-card border-4 border-card shadow-2xl overflow-hidden ring-4 ring-primary/20">
                              <img src="https://picsum.photos/seed/me/200/200" className="w-full h-full object-cover" />
                           </div>
                        </div>
                      </div>
                      <div className="pt-16 pb-8 px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                         <div>
                            <h2 className="font-headline font-bold text-3xl">Biplop Devkota</h2>
                            <p className="text-muted-foreground font-medium">@biplop_dev</p>
                            <p className="mt-4 text-sm max-w-lg">Full-stack engineer building the future of social communication. Coffee lover & Tech enthusiast.</p>
                         </div>
                         <div className="flex gap-3">
                            <Button variant="outline" className="rounded-xl px-6 h-11 font-bold">Edit Profile</Button>
                            <Button className="rounded-xl px-6 h-11 font-bold shadow-lg shadow-primary/20">Share Profile</Button>
                         </div>
                      </div>
                      <div className="px-8 pb-8 flex gap-8 border-t pt-6 mt-4">
                         <div className="text-center">
                            <p className="text-xl font-bold">1.2K</p>
                            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Followers</p>
                         </div>
                         <div className="text-center border-x px-8">
                            <p className="text-xl font-bold">840</p>
                            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Following</p>
                         </div>
                         <div className="text-center">
                            <p className="text-xl font-bold">152</p>
                            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Posts</p>
                         </div>
                      </div>
                   </Card>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {mockPosts.filter(p => p.authorId === 'me').map(post => <PostCard key={post.id} post={post} />)}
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
