import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from './useAuth'

export function useSchool() {
  const { schoolId, isSuperAdmin } = useAuth()

  return useQuery({
    queryKey: ['school', schoolId],
    queryFn: async () => {
      if (!schoolId) return null
      const { data, error } = await supabase
        .from('schools')
        .select('*')
        .eq('id', schoolId)
        .single()
      if (error) throw error
      return data
    },
    enabled: !!schoolId && !isSuperAdmin,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCurrentAcademicYear() {
  const { schoolId } = useAuth()

  return useQuery({
    queryKey: ['academic-year-current', schoolId],
    queryFn: async () => {
      if (!schoolId) return null
      const { data, error } = await supabase
        .from('academic_years')
        .select('*')
        .eq('school_id', schoolId)
        .eq('is_current', true)
        .single()
      if (error) throw error
      return data
    },
    enabled: !!schoolId,
    staleTime: 5 * 60 * 1000,
  })
}

export function useSchoolTheme() {
  const { school } = useAuth()
  const settings = (school?.settings as Record<string, string> | null) ?? {}

  return {
    primaryColor: settings.primaryColor ?? '#2563EB',
    secondaryColor: settings.secondaryColor ?? '#0EA5E9',
    tagline: settings.tagline ?? '',
  }
}
