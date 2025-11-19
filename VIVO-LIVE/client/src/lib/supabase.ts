import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce'
  }
});

// Auth helpers
export async function signUp(email: string, password: string, username: string, displayName: string) {
  console.log('Starting signup process...');
  
  // Validate username and display name
  if (!username || username.trim().length < 3) {
    throw new Error('اسم المستخدم يجب أن يكون 3 أحرف على الأقل');
  }
  
  if (!displayName || displayName.trim().length < 2) {
    throw new Error('الاسم الظاهر يجب أن يكون حرفين على الأقل');
  }
  
  // Trim the values to remove extra spaces
  const trimmedUsername = username.trim();
  const trimmedDisplayName = displayName.trim();
  
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username: trimmedUsername,
        display_name: trimmedDisplayName
      }
    }
  });
  
  if (error) {
    console.error('Signup auth error:', error);
    throw error;
  }
  
  console.log('Supabase auth signup successful, user:', data.user?.id);
  
  // Create user profile
  if (data.user) {
    try {
      // Get next user_id
      const { count, error: countError } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });
      
      if (countError) {
        console.error('Error counting users:', countError);
      }
      
      const userId = 100000 + (count || 0) + 1;
      console.log('Creating profile with user_id:', userId);
      
      // Create user profile with all required fields
      const now = new Date().toISOString();
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: data.user.id,
          user_id: userId,
          email: email,
          username: trimmedUsername,
          display_name: trimmedDisplayName,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${trimmedUsername}`,
          cover_image: '',
          bio: '',
          coins: 1000,
          diamonds: 0,
          followers_count: 0,
          following_count: 0,
          total_views: 0,
          is_live: false,
          is_verified: false,
          agency_name: null,
          level: 1,
          created_at: now,
          updated_at: now
        });
      
      if (profileError) {
        console.error('Profile creation error:', profileError);
        throw new Error(`خطأ في إنشاء الملف الشخصي: ${profileError.message}`);
      }
      
      console.log('Profile created successfully');
    } catch (profileErr: any) {
      console.error('Profile creation failed:', profileErr);
      throw new Error(`فشل إنشاء الملف الشخصي: ${profileErr.message}`);
    }
  }
  
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getUserProfile(userId: string) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (error) throw error;
  return data;
}

export async function updateUserProfile(userId: string, updates: any) {
  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  
  if (error) throw error;
  return data;
}
