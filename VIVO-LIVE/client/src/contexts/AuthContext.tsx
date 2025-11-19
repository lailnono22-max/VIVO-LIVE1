import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase, getCurrentUser, signOut as supabaseSignOut } from '@/lib/supabase';
import type { User } from '@shared/schema';

interface AuthContextType {
  user: User | null;
  supabaseUser: SupabaseUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = async (userId: string): Promise<User | null> => {
    try {
      console.log('Fetching user profile for:', userId);
      
      // Add timeout to prevent hanging forever (5 seconds)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', userId)
          .abortSignal(controller.signal)
          .single();

        clearTimeout(timeoutId);

        if (error) {
          console.error('Error fetching user profile:', error);
          // If table doesn't exist or profile not found, return null
          return null;
        }

        console.log('User profile fetched successfully:', data ? 'yes' : 'no');
        return data;
      } catch (abortErr) {
        clearTimeout(timeoutId);
        console.error('Profile fetch aborted or timed out:', abortErr);
        return null;
      }
    } catch (err) {
      console.error('Exception fetching user profile:', err);
      return null;
    }
  };

  const refreshUser = async () => {
    const currentUser = await getCurrentUser();
    if (currentUser) {
      setSupabaseUser(currentUser);
      const profile = await fetchUserProfile(currentUser.id);
      setUser(profile);
    } else {
      setSupabaseUser(null);
      setUser(null);
    }
  };

  useEffect(() => {
    let mounted = true;
    
    // Check active sessions and sets the user
    const initializeAuth = async () => {
      try {
        console.log('Initializing auth...');
        const { data: { session } } = await supabase.auth.getSession();
        console.log('Session:', session ? 'exists' : 'not found');
        
        if (session?.user && mounted) {
          console.log('User found in session:', session.user.id);
          setSupabaseUser(session.user);
          try {
            const profile = await fetchUserProfile(session.user.id);
            if (mounted) {
              console.log('Profile fetched:', profile ? 'success' : 'not found');
              setUser(profile);
            }
          } catch (profileError) {
            console.error('Profile fetch failed:', profileError);
            if (mounted) {
              setUser(null);
            }
          }
        } else if (mounted) {
          console.log('No session found');
          setSupabaseUser(null);
          setUser(null);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        if (mounted) {
          console.log('Setting loading=false');
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Listen for changes on auth state
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event);
      
      if (!mounted) return;
      
      try {
        if (session?.user) {
          setSupabaseUser(session.user);
          try {
            const profile = await fetchUserProfile(session.user.id);
            if (mounted) {
              setUser(profile);
            }
          } catch (profileError) {
            console.error('Profile fetch failed in auth change:', profileError);
            if (mounted) {
              setUser(null);
            }
          }
        } else {
          setSupabaseUser(null);
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabaseSignOut();
    setUser(null);
    setSupabaseUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, supabaseUser, loading, signOut: handleSignOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
