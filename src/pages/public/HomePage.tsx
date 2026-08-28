import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  GraduationCap,
  Users,
  Award,
  BookOpen,
  Microscope,
  School,
  Dumbbell,
  Monitor,
  Heart,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ChevronRight,
  Star,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { School as SchoolType, Announcement } from '@/types/database'

// ── Animated counter hook ────────────────────────────────────────────────────

function useCountUp(target: number, duration = 1800, start = false) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!start || target === 0) return
    let startTime: number | null = null
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      setCount(Math.floor(progress * target))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration, start])
  return count
}

// ── Features data ─────────────────────────────────────────────────────────────

const features = [
  {
    icon: BookOpen,
    title: 'Academic Excellence',
    description: 'Rigorous curriculum designed to build critical thinking and a love for learning.',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    icon: Microscope,
    title: 'Modern Facilities',
    description: 'State-of-the-art labs, libraries, and classrooms equipped for 21st-century learning.',
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    icon: Users,
    title: 'Experienced Faculty',
    description: 'Dedicated educators with advanced qualifications and a passion for teaching.',
    color: 'bg-purple-50 text-purple-600',
  },
  {
    icon: Dumbbell,
    title: 'Sports & Activities',
    description: 'Comprehensive sports programs and extracurricular activities for every student.',
    color: 'bg-green-50 text-green-600',
  },
  {
    icon: Monitor,
    title: 'Technology Integration',
    description: 'Digital-first classrooms with smart boards, e-learning platforms, and coding labs.',
    color: 'bg-cyan-50 text-cyan-600',
  },
  {
    icon: Heart,
    title: 'Holistic Development',
    description: 'Nurturing the mind, body, and character of every student through balanced education.',
    color: 'bg-rose-50 text-rose-600',
  },
]

// ── Stat Card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: number
  suffix?: string
  icon: React.ElementType
  started: boolean
}

function StatCard({ label, value, suffix = '+', icon: Icon, started }: StatCardProps) {
  const count = useCountUp(value, 1800, started)
  return (
    <div className="flex flex-col items-center p-6 bg-white rounded-2xl shadow-sm border border-blue-100">
      <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-3">
        <Icon className="h-6 w-6 text-blue-600" />
      </div>
      <p className="text-3xl font-extrabold text-gray-900">
        {count.toLocaleString()}{suffix}
      </p>
      <p className="text-sm text-gray-500 mt-1 text-center">{label}</p>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function HomePage() {
  const { school } = useOutletContext<{ school: SchoolType | null }>()
  const statsRef = useRef<HTMLDivElement>(null)
  const [statsVisible, setStatsVisible] = useState(false)

  const settings = school?.settings as Record<string, string> | null
  const tagline = settings?.tagline ?? 'Empowering Minds, Shaping Futures'
  const studentCount = parseInt(settings?.studentCount ?? '1200', 10)
  const teacherCount = parseInt(settings?.teacherCount ?? '80', 10)
  const achievementCount = parseInt(settings?.achievementCount ?? '150', 10)
  const establishedYear = school?.established_year ?? 2000
  const yearsOfExcellence = new Date().getFullYear() - establishedYear

  // Intersection observer for stats animation
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setStatsVisible(true) },
      { threshold: 0.3 }
    )
    if (statsRef.current) observer.observe(statsRef.current)
    return () => observer.disconnect()
  }, [])

  // Announcements query
  const { data: announcements, isLoading: announcementsLoading } = useQuery<Announcement[]>({
    queryKey: ['public-announcements', school?.id],
    queryFn: async () => {
      if (!school?.id) return []
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .eq('school_id', school.id)
        .eq('published', true)
        .in('audience', ['ALL'])
        .order('created_at', { ascending: false })
        .limit(3)
      if (error) throw error
      return data ?? []
    },
    enabled: !!school?.id,
  })

  return (
    <div className="bg-white">
      {/* ── Hero Section ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 min-h-[600px] flex items-center">
        {/* Animated floating shapes */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-16 -left-16 w-64 h-64 bg-white/5 rounded-full animate-float" />
          <div className="absolute top-1/4 right-10 w-40 h-40 bg-white/5 rounded-full animate-float" style={{ animationDelay: '1s', animationDuration: '8s' }} />
          <div className="absolute bottom-10 left-1/3 w-56 h-56 bg-indigo-500/20 rounded-full animate-float" style={{ animationDelay: '2s', animationDuration: '7s' }} />
          <div className="absolute -bottom-10 right-1/4 w-80 h-80 bg-blue-500/10 rounded-full animate-float" style={{ animationDelay: '0.5s', animationDuration: '9s' }} />
          <div className="absolute top-10 left-1/2 w-3 h-3 bg-white/30 rounded-full animate-float" style={{ animationDuration: '4s' }} />
          <div className="absolute top-1/2 right-1/3 w-2 h-2 bg-white/40 rounded-full animate-float" style={{ animationDelay: '1.5s', animationDuration: '5s' }} />
        </div>

        <div className="relative container mx-auto px-4 py-20 md:py-28 text-center text-white">
          {/* Logo */}
          <div className="flex justify-center mb-6">
            {school?.logo_url ? (
              <img
                src={school.logo_url}
                alt={school.name}
                className="h-24 w-24 rounded-2xl object-cover shadow-xl border-4 border-white/20"
              />
            ) : (
              <div className="h-24 w-24 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shadow-xl border-4 border-white/20">
                <GraduationCap className="h-12 w-12 text-white" />
              </div>
            )}
          </div>

          {school?.board && (
            <Badge className="mb-4 bg-white/20 text-white border-white/30 hover:bg-white/30">
              {school.board} Affiliated
            </Badge>
          )}

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight mb-4 drop-shadow-sm">
            {school?.name ?? 'Welcome to Our School'}
          </h1>

          <p className="text-xl md:text-2xl text-blue-100 max-w-2xl mx-auto mb-8 font-light">
            {tagline}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              asChild
              size="lg"
              className="bg-white text-blue-700 hover:bg-blue-50 font-semibold text-base shadow-lg"
            >
              <Link to="/admissions">
                Apply for Admission
                <ChevronRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/50 text-white hover:bg-white/10 font-semibold text-base"
            >
              <Link to="/login">Login to Portal</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ────────────────────────────────────────────────────────── */}
      <section ref={statsRef} className="py-16 bg-gradient-to-b from-blue-50 to-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatCard
              label="Years of Excellence"
              value={yearsOfExcellence}
              suffix=""
              icon={Star}
              started={statsVisible}
            />
            <StatCard
              label="Students Enrolled"
              value={studentCount}
              icon={Users}
              started={statsVisible}
            />
            <StatCard
              label="Qualified Faculty"
              value={teacherCount}
              icon={GraduationCap}
              started={statsVisible}
            />
            <StatCard
              label="Achievements"
              value={achievementCount}
              icon={Award}
              started={statsVisible}
            />
          </div>
        </div>
      </section>

      {/* ── About Section ─────────────────────────────────────────────────────── */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left: text */}
            <div>
              <Badge className="mb-4 bg-blue-100 text-blue-700 border-0">About Us</Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                {settings?.aboutHeadline ?? 'Nurturing Excellence Since ' + establishedYear}
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed mb-6">
                {settings?.description ??
                  'We are committed to providing a world-class education that develops the intellectual, physical, and moral faculties of every student. Our holistic approach ensures that graduates are well-prepared to face the challenges of a rapidly changing world.'}
              </p>
              {school?.principal_name && (
                <blockquote className="border-l-4 border-blue-500 pl-5 py-2 bg-blue-50 rounded-r-lg">
                  <p className="text-gray-700 italic text-base leading-relaxed">
                    {settings?.principalQuote ??
                      '"Our mission is to inspire a lifelong love of learning in every student who walks through our doors."'}
                  </p>
                  <footer className="mt-2 text-sm font-semibold text-blue-700">
                    — {school.principal_name}, Principal
                  </footer>
                </blockquote>
              )}
              <div className="mt-8">
                <Button asChild variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
                  <Link to="/about">Learn More About Us</Link>
                </Button>
              </div>
            </div>

            {/* Right: illustration */}
            <div className="relative">
              <div className="aspect-[4/3] rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-200 flex items-center justify-center shadow-xl overflow-hidden">
                <GraduationCap className="h-32 w-32 text-blue-300" />
                <div className="absolute inset-0 bg-gradient-to-t from-blue-800/20 to-transparent" />
              </div>
              {school?.established_year && (
                <div className="absolute -bottom-4 -left-4 bg-white rounded-xl shadow-lg px-5 py-3 border border-blue-100">
                  <p className="text-xs text-gray-500">Established</p>
                  <p className="text-xl font-bold text-blue-700">{school.established_year}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features Section ──────────────────────────────────────────────────── */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-indigo-100 text-indigo-700 border-0">Why Choose Us</Badge>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              A Complete Educational Experience
            </h2>
            <p className="mt-4 text-gray-500 text-lg max-w-xl mx-auto">
              We offer a nurturing environment where every child can discover their potential and thrive.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <Card key={f.title} className="border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center mb-4', f.color)}>
                    <f.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{f.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{f.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── Announcements Section ─────────────────────────────────────────────── */}
      {(announcementsLoading || (announcements && announcements.length > 0)) && (
        <section className="py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <Badge className="mb-4 bg-green-100 text-green-700 border-0">Latest News</Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
                Announcements
              </h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {announcementsLoading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <Card key={i} className="border border-gray-100">
                      <CardContent className="p-6 space-y-3">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                      </CardContent>
                    </Card>
                  ))
                : announcements?.map((ann) => (
                    <Card
                      key={ann.id}
                      className="border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(ann.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-2 line-clamp-2">
                          {ann.title}
                        </h3>
                        <p className="text-sm text-gray-500 line-clamp-3 leading-relaxed">
                          {ann.content}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Admission CTA ─────────────────────────────────────────────────────── */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-700">
        <div className="container mx-auto px-4 text-center text-white">
          <Badge className="mb-4 bg-white/20 text-white border-white/30">Enroll Now</Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Admissions Open for 2026-27
          </h2>
          <p className="text-blue-100 text-lg max-w-xl mx-auto mb-8">
            Secure your child's future with a world-class education. Limited seats available — apply today and take the first step toward excellence.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              asChild
              size="lg"
              className="bg-white text-blue-700 hover:bg-blue-50 font-semibold shadow-lg"
            >
              <Link to="/admissions">
                Apply Now
                <ChevronRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/50 text-white hover:bg-white/10 font-semibold"
            >
              <Link to="/contact">Contact Admissions</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Contact Section ───────────────────────────────────────────────────── */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-blue-100 text-blue-700 border-0">Get In Touch</Badge>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Contact Us</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-10 max-w-4xl mx-auto">
            {/* Contact details */}
            <div className="space-y-6">
              {school?.address && (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <MapPin className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 mb-0.5">Address</p>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {school.address}
                      {school.city && `, ${school.city}`}
                      {school.state && `, ${school.state}`}
                      {school.postal_code && ` - ${school.postal_code}`}
                    </p>
                  </div>
                </div>
              )}
              {school?.phone && (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Phone className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 mb-0.5">Phone</p>
                    <a
                      href={`tel:${school.phone}`}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      {school.phone}
                    </a>
                  </div>
                </div>
              )}
              {school?.email && (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Mail className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 mb-0.5">Email</p>
                    <a
                      href={`mailto:${school.email}`}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      {school.email}
                    </a>
                  </div>
                </div>
              )}

              {!school && (
                <div className="text-gray-400 text-sm">
                  Contact information will be displayed here once a school is selected.
                </div>
              )}
            </div>

            {/* Map placeholder */}
            <div className="rounded-2xl bg-gray-100 border border-gray-200 flex items-center justify-center min-h-[260px] overflow-hidden relative">
              <div className="text-center text-gray-400">
                <MapPin className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm font-medium">Map Placeholder</p>
                <p className="text-xs mt-1">Google Maps integration coming soon</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
