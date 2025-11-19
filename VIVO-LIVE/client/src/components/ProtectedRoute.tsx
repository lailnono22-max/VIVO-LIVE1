import { ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { Crown, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, supabaseUser, loading, signOut } = useAuth();
  const [, setLocation] = useLocation();
  const [showLogout, setShowLogout] = useState(false);

  useEffect(() => {
    if (!loading) {
      // Not logged in at all - redirect to login
      if (!supabaseUser) {
        console.log('No supabase user, redirecting to /login');
        setLocation('/login');
        return;
      }

      // Logged in but no profile - redirect to avatar selection
      if (supabaseUser && !user) {
        console.log('Supabase user exists but no profile, redirecting to /avatar-selection');
        setLocation('/avatar-selection');
        return;
      }
    }
  }, [loading, supabaseUser, user, setLocation]);

  useEffect(() => {
    // Show logout button after 3 seconds if still loading
    const timer = setTimeout(() => {
      if (loading) {
        setShowLogout(true);
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [loading]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-900 via-gray-900 to-black">
        <div className="glass-card rounded-2xl p-8">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <Crown className="h-12 w-12 text-primary" />
            <p className="text-white">جاري التحميل...</p>
            {showLogout && (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  console.log('User clicked logout during loading');
                  await signOut();
                  setLocation('/login');
                }}
                className="mt-4"
              >
                <LogOut className="ml-2 h-4 w-4" />
                تسجيل الخروج
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // User is logged in and has profile - show content
  if (supabaseUser && user) {
    return <>{children}</>;
  }

  // Fallback - show nothing while redirecting
  return null;
}
