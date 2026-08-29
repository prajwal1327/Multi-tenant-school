import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, School, Loader2, AlertCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import type { UserRole } from '@/types/database'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
})

type LoginFormValues = z.infer<typeof loginSchema>

const roleRedirectMap: Record<UserRole, string> = {
  SUPER_ADMIN: '/super-admin',
  SCHOOL_ADMIN: '/dashboard',
  PRINCIPAL: '/dashboard',
  TEACHER: '/dashboard',
  ACCOUNTANT: '/fees',
  STAFF: '/dashboard',
  STUDENT: '/student',
  PARENT: '/parent',
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [schoolInfo, setSchoolInfo] = useState<{
    name: string
    logoUrl: string | null
    primaryColor: string
  } | null>(null)

  const navigate = useNavigate()
  const location = useLocation()
  const { setUser, setSession, setProfile, setSchool } = useAuthStore()

  const from =
    (location.state as { from?: { pathname: string } } | null)?.from?.pathname ??
    '/dashboard'

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  })

  // Load school info from query param or domain
  useEffect(() => {
    const loadSchoolInfo = async () => {
      const params = new URLSearchParams(window.location.search)
      const slug = params.get('school') ?? params.get('slug')
      const hostname = window.location.hostname

      let schoolData = null

      if (slug) {
        const { data } = await supabase
          .from('schools')
          .select('name, logo_url, settings')
          .eq('slug', slug)
          .single()
        schoolData = data
      } else if (hostname !== 'localhost' && !hostname.startsWith('127.')) {
        const { data: domainData } = await supabase
          .from('school_domains')
          .select('school_id')
          .eq('domain', hostname)
          .single()

        if (domainData?.school_id) {
          const { data } = await supabase
            .from('schools')
            .select('name, logo_url, settings')
            .eq('id', domainData.school_id)
            .single()
          schoolData = data
        }
      }

      if (schoolData) {
        const settings = schoolData.settings as Record<string, string> | null
        setSchoolInfo({
          name: schoolData.name,
          logoUrl: schoolData.logo_url,
          primaryColor: settings?.primaryColor ?? '#2563EB',
        })
        if (settings?.primaryColor) {
          document.documentElement.style.setProperty(
            '--school-primary',
            settings.primaryColor
          )
        }
      }
    }

    loadSchoolInfo()
  }, [])

  const onSubmit = async (values: LoginFormValues) => {
    setIsLoading(true)
    setAuthError(null)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      })

      if (error) {
        setAuthError(
          error.message === 'Invalid login credentials'
            ? 'Incorrect email or password. Please try again.'
            : error.message
        )
        return
      }

      if (!data.user || !data.session) {
        setAuthError('Login failed. Please try again.')
        return
      }

      setUser(data.user)
      setSession(data.session)

      // Fetch profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single()

      if (profileError || !profile) {
        setAuthError('Could not load your profile. Please contact support.')
        await supabase.auth.signOut()
        return
      }

      setProfile({ ...profile, role: (profile.role as string).toUpperCase() as typeof profile.role })

      // Fetch school if applicable
      if (profile.school_id) {
        const { data: school } = await supabase
          .from('schools')
          .select('*')
          .eq('id', profile.school_id)
          .single()

        if (school) {
          setSchool(school)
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
      }

      // Redirect based on role
      const redirectTo =
        roleRedirectMap[profile.role as UserRole] ?? '/dashboard'
      navigate(redirectTo, { replace: true })
    } catch {
      setAuthError('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const primaryColor = schoolInfo?.primaryColor ?? '#2563EB'

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header with school branding */}
          <div
            className="px-8 py-8 text-center"
            style={{ backgroundColor: primaryColor }}
          >
            {schoolInfo?.logoUrl ? (
              <img
                src={schoolInfo.logoUrl}
                alt={schoolInfo.name}
                className="h-16 w-16 rounded-xl object-cover mx-auto mb-3 shadow-md"
              />
            ) : (
              <div className="h-16 w-16 rounded-xl bg-white/20 flex items-center justify-center mx-auto mb-3 shadow-md">
                <School className="h-9 w-9 text-white" />
              </div>
            )}
            <h1 className="text-xl font-bold text-white">
              {schoolInfo?.name ?? 'School Portal'}
            </h1>
            <p className="text-white/80 text-sm mt-1">
              Sign in to your account
            </p>
          </div>

          {/* Form */}
          <div className="px-8 py-8">
            {authError && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 mb-6">
                <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{authError}</p>
              </div>
            )}

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-5"
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email address</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="you@school.edu"
                          autoComplete="email"
                          disabled={isLoading}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between">
                        <FormLabel>Password</FormLabel>
                        <Link
                          to="/forgot-password"
                          className="text-xs text-primary hover:underline"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <FormControl>
                        <div className="relative">
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            autoComplete="current-password"
                            disabled={isLoading}
                            className="pr-10"
                            {...field}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                            tabIndex={-1}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="rememberMe"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="rememberMe"
                          checked={field.value}
                          onChange={field.onChange}
                          disabled={isLoading}
                          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                        />
                        <Label
                          htmlFor="rememberMe"
                          className="text-sm font-normal cursor-pointer"
                        >
                          Remember me for 30 days
                        </Label>
                      </div>
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full font-semibold"
                  disabled={isLoading}
                  style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    'Sign in'
                  )}
                </Button>
              </form>
            </Form>

            <div className="mt-6 text-center">
              <p className="text-xs text-muted-foreground">
                Having trouble?{' '}
                <a
                  href="mailto:support@schoolos.app"
                  className="text-primary hover:underline"
                >
                  Contact support
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          Powered by{' '}
          <span className="font-semibold text-foreground">SchoolOS</span>
        </p>
      </div>
    </div>
  )
}
