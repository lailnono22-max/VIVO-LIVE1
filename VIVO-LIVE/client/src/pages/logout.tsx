import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Crown } from "lucide-react";

export default function Logout() {
  const [, setLocation] = useLocation();
  const { signOut } = useAuth();

  useEffect(() => {
    const performLogout = async () => {
      console.log('Performing logout...');
      
      // Use AuthContext signOut which properly handles Supabase logout
      await signOut();
      
      console.log('Logout complete, redirecting to auth...');
      
      // Redirect to auth page
      setTimeout(() => {
        setLocation('/auth');
      }, 500);
    };

    performLogout();
  }, [setLocation, signOut]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-900 via-gray-900 to-black">
      <div className="glass-card rounded-2xl p-8">
        <div className="flex flex-col items-center gap-4">
          <Crown className="h-12 w-12 text-primary animate-pulse" />
          <p className="text-white text-lg">جاري تسجيل الخروج...</p>
          <p className="text-sm text-gray-400">سيتم تحويلك لصفحة الدخول</p>
        </div>
      </div>
    </div>
  );
}
