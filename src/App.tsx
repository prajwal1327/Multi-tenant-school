import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth'
import { router } from '@/routes'
import { Toaster } from '@/components/ui/toaster'

function FullPageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-muted-foreground text-sm">Loading...</p>
      </div>
    </div>
  )
}

export default function App() {
  const { setUser, setSession, setProfile, setSchool, setIsLoading, isLoading } =
    useAuthStore()

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session)
      setUser(session?.user ?? null)

      if (session?.user) {
        // Fetch profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()

        setProfile(profile ? { ...profile, role: (profile.role as string).toUpperCase() as typeof profile.role } : null)

        // Fetch school if profile has school_id
        if (profile?.school_id) {
          const { data: school } = await supabase
            .from('schools')
            .select('*')
            .eq('id', profile.school_id)
            .single()

          setSchool(school)

          // Apply dynamic CSS variables for school branding
          if (school) {
            const settings = school.settings as Record<string, string> | null
            if (settings?.primaryColor) {
              document.documentElement.style.setProperty(
                '--school-primary',
                settings.primaryColor
              )
            }
            if (settings?.secondaryColor) {
              document.documentElement.style.setProperty(
                '--school-secondary',
                settings.secondaryColor
              )
            }
          }
        } else {
          setSchool(null)
        }
      } else {
        setProfile(null)
        setSchool(null)
        // Clear branding variables on logout
        document.documentElement.style.removeProperty('--school-primary')
        document.documentElement.style.removeProperty('--school-secondary')
      }

      setIsLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [setUser, setSession, setProfile, setSchool, setIsLoading])

  if (isLoading) {
    return <FullPageSpinner />
  }

  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  )
}
