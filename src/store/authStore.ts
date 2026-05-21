import { create } from 'zustand';
import { DBProfile } from '@/types';
import { supabaseBrowser } from '@/lib/supabase';

interface AuthState {
  user: DBProfile | null;
  session: any | null;
  loading: boolean;
  setUser: (user: DBProfile | null) => void;
  setSession: (session: any | null) => void;
  initialize: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  loading: true,
  setUser: (user) => set({ user }),
  setSession: (session) => set({ session }),
  initialize: async () => {
    try {
      set({ loading: true });
      const { data: { session }, error: sessionError } = await supabaseBrowser.auth.getSession();
      
      if (sessionError) throw sessionError;

      if (session) {
        // Fetch user profile
        const { data: profile, error: profileError } = await supabaseBrowser
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profileError) {
          // If profile table hasn't triggered, use basic session info
          set({
            session,
            user: {
              id: session.user.id,
              role: session.user.email === 'admin@upscprep.com' ? 'admin' : 'user',
              full_name: session.user.email ?? null,
              avatar_url: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            loading: false,
          });
          return;
        }

        set({ user: profile as DBProfile, session, loading: false });
      } else {
        set({ user: null, session: null, loading: false });
      }
    } catch (err) {
      console.error('Auth initialization failed:', err);
      set({ user: null, session: null, loading: false });
    }
  },
  signOut: async () => {
    await supabaseBrowser.auth.signOut();
    set({ user: null, session: null });
  },
}));
