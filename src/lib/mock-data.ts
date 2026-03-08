import { User, Post, Story, Community, Notification, Chat } from '@/types';

export const currentUser: User = {
  id: 'me',
  username: 'biplop_dev',
  email: 'biplop@rizer.chat',
  displayName: 'Biplop Devkota',
  avatarUrl: 'https://picsum.photos/seed/me/150/150',
  bio: 'Lead Developer of Rizer Chat. Passionate about real-time web tech.',
  status: 'online',
  followers: 1240,
  friends: ['u1', 'u2', 'u3'],
  joinDate: 'Jan 2024',
};

export const mockFriends: User[] = [
  { id: 'u1', username: 'alex_j', email: 'alex@rizer.chat', displayName: 'Alex Johnson', avatarUrl: 'https://picsum.photos/seed/u1/150/150', status: 'online', followers: 450, friends: ['me'], joinDate: 'Feb 2024' },
  { id: 'u2', username: 'sarah_w', email: 'sarah@rizer.chat', displayName: 'Sarah Wilson', avatarUrl: 'https://picsum.photos/seed/u2/150/150', status: 'away', followers: 890, friends: ['me'], joinDate: 'Mar 2024' },
  { id: 'u3', username: 'mike_t', email: 'mike@rizer.chat', displayName: 'Mike Thompson', avatarUrl: 'https://picsum.photos/seed/u3/150/150', status: 'offline', followers: 120, friends: ['me'], joinDate: 'Jan 2024' },
  { id: 'u4', username: 'emma_b', email: 'emma@rizer.chat', displayName: 'Emma Brown', avatarUrl: 'https://picsum.photos/seed/u4/150/150', status: 'online', followers: 2300, friends: [], joinDate: 'May 2024' },
];

export const mockPosts: Post[] = [
  {
    id: 'p1',
    authorId: 'u1',
    content: 'Just launched our new product today! So excited for everyone to see it. #innovation #tech',
    imageUrl: 'https://picsum.photos/seed/p1/800/600',
    likes: 42,
    timestamp: '2 hours ago',
    author: { username: 'alex_j', avatarUrl: 'https://picsum.photos/seed/u1/150/150' },
    comments: [{ id: 'c1', authorId: 'u2', authorName: 'Sarah', text: 'Looks amazing!', timestamp: '1 hour ago' }]
  },
  {
    id: 'p2',
    authorId: 'me',
    content: 'Exploring the new UI components in Rizer Chat. The Space Grotesk font really makes it pop! 🚀',
    likes: 128,
    timestamp: '5 hours ago',
    author: { username: 'biplop_dev', avatarUrl: 'https://picsum.photos/seed/me/150/150' },
    comments: []
  },
];

export const mockStories: Story[] = [
  { id: 's1', userId: 'u1', username: 'alex_j', avatarUrl: 'https://picsum.photos/seed/u1/150/150', contentUrl: 'https://picsum.photos/seed/s1/400/700', type: 'image', timestamp: '10:00 AM' },
  { id: 's2', userId: 'u2', username: 'sarah_w', avatarUrl: 'https://picsum.photos/seed/u2/150/150', contentUrl: 'https://picsum.photos/seed/s2/400/700', type: 'image', timestamp: '11:30 AM' },
  { id: 's3', userId: 'u4', username: 'emma_b', avatarUrl: 'https://picsum.photos/seed/u4/150/150', contentUrl: 'https://picsum.photos/seed/s3/400/700', type: 'image', timestamp: 'Yesterday' },
];

export const mockCommunities: Community[] = [
  {
    id: 'com1',
    name: 'Gamerz Hub',
    icon: 'https://picsum.photos/seed/com1/100/100',
    banner: 'https://picsum.photos/seed/com1b/1200/400',
    description: 'The ultimate place for competitive gamers.',
    ownerId: 'u1',
    membersCount: 15400,
    channels: [
      { id: 'ch1', name: 'general', type: 'text' },
      { id: 'ch2', name: 'tournaments', type: 'text' },
      { id: 'ch3', name: 'voice-lobby', type: 'voice' },
    ]
  },
  {
    id: 'com2',
    name: 'Designers Network',
    icon: 'https://picsum.photos/seed/com2/100/100',
    banner: 'https://picsum.photos/seed/com2b/1200/400',
    description: 'Share your UI/UX masterpieces.',
    ownerId: 'me',
    membersCount: 3200,
    channels: [
      { id: 'ch4', name: 'showcase', type: 'text' },
      { id: 'ch5', name: 'feedback', type: 'text' },
    ]
  }
];

export const mockChats: Chat[] = [
  {
    id: 'chat1',
    type: 'private',
    participants: ['me', 'u1'],
    lastMessage: { id: 'm1', senderId: 'u1', text: 'Hey, are we still meeting today?', timestamp: '10:15 AM', read: false, type: 'text' }
  },
  {
    id: 'chat2',
    type: 'private',
    participants: ['me', 'u2'],
    lastMessage: { id: 'm2', senderId: 'me', text: 'Sent you the files!', timestamp: 'Yesterday', read: true, type: 'text' }
  }
];

export const mockNotifications: Notification[] = [
  { id: 'n1', type: 'message', fromUserId: 'u1', fromUserName: 'Alex Johnson', content: 'Sent you a private message', timestamp: '5m ago', read: false },
  { id: 'n2', type: 'like', fromUserId: 'u2', fromUserName: 'Sarah Wilson', content: 'Liked your post', timestamp: '20m ago', read: false },
];
