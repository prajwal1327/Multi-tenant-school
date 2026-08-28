import { create } from 'zustand'
import type { User, Session } from '@supabase/supabase-js'
import type { Profile, School, UserRole } from '@/types/database'

interface AuthState {
  user: User | null
  session: Session | null
  profile: Profile | null
  school: School | null
  isLoading: boolean

  setUser: (user: User | null) => void
  setSession: (session: Session | null) => void
  setProfile: (profile: Profile | null) => void
  setSchool: (school: School | null) => void
  setIsLoading: (loading: boolean) => void
  reset: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  profile: null,
  school: null,
  isLoading: true,

  setUser: (user) => set({ user }),
  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setSchool: (school) => set({ school }),
  setIsLoading: (isLoading) => set({ isLoading }),
  reset: () => set({ user: null, session: null, profile: null, school: null }),
}))

// Derived selectors
export const selectRole = (state: AuthState): UserRole | null => state.profile?.role ?? null
export const selectSchoolId = (state: AuthState): string | null => state.profile?.school_id ?? null
export const selectIsSuperAdmin = (state: AuthState): boolean => state.profile?.role === 'SUPER_ADMIN'
export const selectIsAdmin = (state: AuthState): boolean =>
  state.profile?.role === 'SCHOOL_ADMIN' || state.profile?.role === 'PRINCIPAL'
export const selectCanManageStudents = (state: AuthState): boolean =>
  ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STAFF'].includes(state.profile?.role ?? '')
