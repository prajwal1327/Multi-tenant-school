import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { School, Menu, X, Phone, Mail, MapPin } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { School as SchoolType } from '@/types/database'

const publicNavLinks = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  { label: 'Academics', href: '/academics' },
  { label: 'Admissions', href: '/admissions' },
  { label: 'Contact', href: '/contact' },
]

export default function PublicLayout() {
  const [school, setSchool] = useState<SchoolType | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchParams] = useSearchParams()
  const location = useLocation()

  useEffect(() => {
    const loadSchool = async () => {
      // Try to get school from query param or URL slug
      const slug = searchParams.get('school') ?? searchParams.get('slug')
      const hostname = window.location.hostname

      if (slug) {
        const { data } = await supabase
          .from('schools')
          .select('*')
          .eq('slug', slug)
          .single()
        if (data) setSchool(data)
        return
      }

      // Try domain-based lookup (skip localhost)
      if (hostname !== 'localhost' && !hostname.startsWith('127.')) {
        const { data: domainData } = await supabase
          .from('school_domains')
          .select('school_id')
          .eq('domain', hostname)
          .single()

        if (domainData?.school_id) {
          const { data: schoolData } = await supabase
            .from('schools')
            .select('*')
            .eq('id', domainData.school_id)
            .single()
          if (schoolData) setSchool(schoolData)
        }
      }
    }

    loadSchool()
  }, [searchParams])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  // Apply school branding
  useEffect(() => {
    if (school) {
      const settings = school.settings as Record<string, string> | null
      if (settings?.primaryColor) {
        document.documentElement.style.setProperty('--school-primary', settings.primaryColor)
      }
      if (settings?.secondaryColor) {
        document.documentElement.style.setProperty('--school-secondary', settings.secondaryColor)
      }
    }
  }, [school])

  const schoolSettings = school?.settings as Record<string, string> | null
  const primaryColor = schoolSettings?.primaryColor ?? '#2563EB'

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          {/* Logo and school name */}
          <Link to="/" className="flex items-center gap-3">
            {school?.logo_url ? (
              <img
                src={school.logo_url}
                alt={school.name}
                className="h-10 w-10 rounded-lg object-cover"
              />
            ) : (
              <div
                className="flex h-10 w-10 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: primaryColor }}
              >
                <School className="h-6 w-6" />
              </div>
            )}
            <div>
              <p className="font-bold text-foreground leading-tight">
                {school?.name ?? 'School Portal'}
              </p>
              {school?.board && (
                <p className="text-xs text-muted-foreground">{school.board}</p>
              )}
            </div>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {publicNavLinks.map((link) => (
              <NavLink
                key={link.href}
                to={link.href}
                end={link.href === '/'}
                className={({ isActive }) =>
                  cn(
                    'text-sm font-medium transition-colors',
                    isActive
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Login button */}
          <div className="hidden md:flex items-center gap-2">
            <Button asChild>
              <Link to="/login">Login</Link>
            </Button>
          </div>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* Mobile navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-background px-4 py-4 space-y-2">
            {publicNavLinks.map((link) => (
              <NavLink
                key={link.href}
                to={link.href}
                end={link.href === '/'}
                className={({ isActive }) =>
                  cn(
                    'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="pt-2">
              <Button asChild className="w-full">
                <Link to="/login">Login</Link>
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="flex-1">
        <Outlet context={{ school }} />
      </main>

      {/* Footer */}
      <footer className="border-t bg-muted/30 py-8">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {/* School info */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                {school?.logo_url ? (
                  <img
                    src={school.logo_url}
                    alt={school.name}
                    className="h-8 w-8 rounded object-cover"
                  />
                ) : (
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded text-white text-xs"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <School className="h-4 w-4" />
                  </div>
                )}
                <span className="font-semibold text-sm">
                  {school?.name ?? 'School Portal'}
                </span>
              </div>
              {school?.address && (
                <p className="text-xs text-muted-foreground">
                  {school.address}
                  {school.city && `, ${school.city}`}
                  {school.state && `, ${school.state}`}
                </p>
              )}
            </div>

            {/* Contact info */}
            {school && (
              <div>
                <h4 className="font-semibold text-sm mb-3">Contact</h4>
                <div className="space-y-2">
                  {school.phone && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      {school.phone}
                    </div>
                  )}
                  {school.email && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Mail className="h-3 w-3" />
                      {school.email}
                    </div>
                  )}
                  {school.city && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      {[school.city, school.state, school.country]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Quick links */}
            <div>
              <h4 className="font-semibold text-sm mb-3">Quick Links</h4>
              <div className="space-y-1">
                {publicNavLinks.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    className="block text-xs text-muted-foreground hover:text-foreground transition-colors py-0.5"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/login"
                  className="block text-xs text-muted-foreground hover:text-foreground transition-colors py-0.5"
                >
                  Login
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t pt-6 text-center">
            <p className="text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()}{' '}
              {school?.name ?? 'School Portal'}. All rights reserved. Powered
              by{' '}
              <span className="font-medium text-foreground">SchoolOS</span>.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
