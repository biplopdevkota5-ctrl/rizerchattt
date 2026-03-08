export type UserStatus = 'online' | 'offline' | 'away' | 'busy';

export interface User {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  bio?: string;
  status: UserStatus;
  followers: number;
  friends: string[];
  joinDate: string;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
  read: boolean;
  type: 'text' | 'image' | 'video' | 'file' | 'voice';
  fileUrl?: string;
  translatedText?: string;
  reactions?: Record<string, number>;
}

export interface Chat {
  id: string;
  participants: string[];
  lastMessage?: Message;
  type: 'private' | 'group';
  name?: string;
}

export interface Post {
  id: string;
  authorId: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  likes: number;
  comments: Comment[];
  timestamp: string;
  author: {
    username: string;
    avatarUrl: string;
  };
}

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  timestamp: string;
}

export interface Story {
  id: string;
  userId: string;
  username: string;
  avatarUrl: string;
  contentUrl: string;
  type: 'image' | 'video';
  timestamp: string;
}

export interface Community {
  id: string;
  name: string;
  icon: string;
  banner: string;
  description: string;
  ownerId: string;
  membersCount: number;
  channels: CommunityChannel[];
}

export interface CommunityChannel {
  id: string;
  name: string;
  type: 'text' | 'voice';
}

export interface Notification {
  id: string;
  type: 'message' | 'friend_request' | 'like' | 'comment' | 'mention';
  fromUserId: string;
  fromUserName: string;
  content: string;
  timestamp: string;
  read: boolean;
}
