
"use client";

import { useState, useEffect } from 'react';
import { auth, db } from '@/firebase/config';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { MessageCircle, Loader2, AlertCircle, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hostname, setHostname] = useState('');
  const [unauthorizedError, setUnauthorizedError] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setHostname(window.location.hostname);
    }
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setUnauthorizedError(false);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName });
        
        const userData = {
          uid: userCredential.user.uid,
          displayName,
          email,
          photoURL: `https://picsum.photos/seed/${userCredential.user.uid}/150/150`,
          status: 'online',
          createdAt: new Date().toISOString(),
        };

        await setDoc(doc(db, 'users', userCredential.user.uid), userData).catch(err => {
          console.warn("Could not save profile to Firestore (likely offline):", err);
        });
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(hostname);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: 'Copied!',
      description: 'Domain copied to clipboard.',
    });
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setUnauthorizedError(false);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      const userRef = doc(db, 'users', user.uid);
      
      // Attempt to check for existing profile, but don't block if Firestore is offline
      const userSnap = await getDoc(userRef).catch(() => null);
      
      if (!userSnap || !userSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          displayName: user.displayName || 'Anonymous User',
          email: user.email,
          photoURL: user.photoURL || `https://picsum.photos/seed/${user.uid}/150/150`,
          status: 'online',
          createdAt: new Date().toISOString(),
        }).catch(() => {});
      }
    } catch (error: any) {
      if (error.code === 'auth/unauthorized-domain') {
        setUnauthorizedError(true);
      }
      toast({
        variant: 'destructive',
        title: 'Google Sign-In Error',
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background">
      <Card className="w-full max-w-md border-none shadow-2xl overflow-hidden rounded-3xl">
        <div className="bg-primary p-8 text-white text-center space-y-2">
          <div className="inline-flex bg-white/20 p-3 rounded-2xl backdrop-blur-md mb-2">
            <MessageCircle size={32} />
          </div>
          <h1 className="text-3xl font-headline font-bold">RizerChat</h1>
          <p className="text-white/80 text-sm">Join the next generation of social connectivity</p>
        </div>
        
        <CardHeader className="pt-8 text-center">
          <CardTitle className="text-2xl font-bold">{isLogin ? 'Welcome Back' : 'Create Account'}</CardTitle>
          <CardDescription>
            {isLogin ? 'Enter your credentials to access your chat' : 'Fill in the details to start your journey'}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {unauthorizedError && (
            <Alert variant="destructive" className="rounded-xl border-2 bg-destructive/5">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle className="font-bold">Domain Not Authorized</AlertTitle>
              <AlertDescription className="text-xs space-y-3">
                <p>To fix this, go to your <strong>Firebase Console</strong> and add this domain to "Authorized Domains" under Authentication settings.</p>
                <div className="flex items-center gap-2 bg-white/50 p-2 rounded-lg border">
                  <code className="flex-1 font-mono text-[10px] break-all">{hostname}</code>
                  <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={copyToClipboard}>
                    {copied ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3" />}
                  </Button>
                </div>
                <Button 
                  asChild 
                  variant="outline" 
                  size="sm" 
                  className="w-full h-8 text-[10px] font-bold border-destructive/20 hover:bg-destructive/10"
                >
                  <a href={`https://console.firebase.google.com/project/chatwithrizer/authentication/settings`} target="_blank">
                    Open Firebase Settings
                  </a>
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input 
                  id="name" 
                  placeholder="John Doe" 
                  value={displayName} 
                  onChange={(e) => setDisplayName(e.target.value)} 
                  required 
                  className="rounded-xl h-12"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="name@example.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                className="rounded-xl h-12"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                className="rounded-xl h-12"
              />
            </div>
            <Button type="submit" className="w-full h-12 rounded-xl text-lg font-bold shadow-lg shadow-primary/30" disabled={isLoading}>
              {isLoading ? <Loader2 className="animate-spin" /> : (isLogin ? 'Sign In' : 'Sign Up')}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <Separator />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          <Button 
            variant="outline" 
            className="w-full h-12 rounded-xl border-2 hover:bg-muted/50 gap-3 font-semibold" 
            onClick={handleGoogleSignIn}
            disabled={isLoading}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Sign in with Google
          </Button>
        </CardContent>
        
        <CardFooter className="flex flex-col space-y-4 pb-8">
          <div className="text-sm text-center text-muted-foreground">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button 
              onClick={() => setIsLogin(!isLogin)} 
              className="text-primary font-bold ml-1 hover:underline"
            >
              {isLogin ? 'Register now' : 'Log in here'}
            </button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
