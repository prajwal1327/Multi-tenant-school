import { useOutletContext } from 'react-router-dom'
import {
  GraduationCap,
  Target,
  Eye,
  Heart,
  Shield,
  Lightbulb,
  Users,
  Globe,
  Award,
  BookOpen,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import type { School as SchoolType } from '@/types/database'

const coreValues = [
  {
    icon: Lightbulb,
    title: 'Innovation',
    description: 'Embracing new ideas and approaches to prepare students for a dynamic world.',
    color: 'bg-yellow-50 text-yellow-600',
  },
  {
    icon: Shield,
    title: 'Integrity',
    description: 'Building character through honesty, ethics, and respect for all.',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    icon: Heart,
    title: 'Compassion',
    description: 'Fostering empathy, kindness, and a commitment to serving others.',
    color: 'bg-rose-50 text-rose-600',
  },
  {
    icon: Users,
    title: 'Community',
    description: 'Creating an inclusive environment where every student feels valued and belonging.',
    color: 'bg-green-50 text-green-600',
  },
  {
    icon: Globe,
    title: 'Global Mindset',
    description: 'Preparing students to be responsible and engaged global citizens.',
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    icon: Award,
    title: 'Excellence',
    description: 'Striving for the highest standards in academics, arts, and athletics.',
    color: 'bg-purple-50 text-purple-600',
  },
]

const boardMembers = [
  { name: 'Dr. Ramesh Sharma', role: 'Chairman' },
  { name: 'Mrs. Priya Mehta', role: 'Vice Chairperson' },
  { name: 'Mr. Anil Kumar', role: 'Secretary' },
  { name: 'Dr. Sunita Patel', role: 'Treasurer' },
  { name: 'Mr. Vikram Singh', role: 'Board Member' },
  { name: 'Ms. Kavitha Nair', role: 'Board Member' },
]

export default function AboutPage() {
  const { school } = useOutletContext<{ school: SchoolType | null }>()
  const settings = school?.settings as Record<string, string> | null
  const establishedYear = school?.established_year ?? 2000

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-indigo-700 py-20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-white/5 rounded-full" />
          <div className="absolute bottom-0 left-10 w-56 h-56 bg-indigo-500/20 rounded-full" />
        </div>
        <div className="relative container mx-auto px-4 text-center text-white">
          <Badge className="mb-4 bg-white/20 text-white border-white/30">Our Story</Badge>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4">
            About {school?.name ?? 'Our School'}
          </h1>
          <p className="text-blue-100 text-lg max-w-2xl mx-auto">
            {settings?.tagline ?? 'A legacy of excellence in education, shaping bright futures since ' + establishedYear + '.'}
          </p>
        </div>
      </section>

      {/* History & Mission */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-start max-w-5xl mx-auto">
            <div>
              <Badge className="mb-4 bg-blue-100 text-blue-700 border-0">Our History</Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-5">
                A Journey of Educational Excellence
              </h2>
              <div className="space-y-4 text-gray-600 text-base leading-relaxed">
                <p>
                  {settings?.historyParagraph1 ??
                    `Founded in ${establishedYear}, ${school?.name ?? 'our school'} began with a vision to create an institution that combines academic rigor with holistic development. What started as a modest institution with a handful of classrooms has grown into one of the most respected schools in the region.`}
                </p>
                <p>
                  {settings?.historyParagraph2 ??
                    'Over the decades, we have consistently evolved our curriculum, facilities, and teaching methodologies to keep pace with the changing educational landscape. Today, we stand proud as an institution that has produced thousands of graduates who have gone on to distinguished careers in every field.'}
                </p>
                <p>
                  {settings?.historyParagraph3 ??
                    'Our commitment to quality education, combined with state-of-the-art infrastructure, has earned us recognition from national educational bodies and the unwavering trust of parents across the community.'}
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Principal's Message */}
              <Card className="border border-blue-100 bg-blue-50">
                <CardContent className="p-6">
                  <Badge className="mb-3 bg-blue-200 text-blue-800 border-0">Principal's Message</Badge>
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-full bg-blue-200 flex items-center justify-center flex-shrink-0">
                      <GraduationCap className="h-8 w-8 text-blue-700" />
                    </div>
                    <div>
                      <blockquote className="text-gray-700 italic text-sm leading-relaxed mb-3">
                        {settings?.principalQuote ??
                          '"Education is not the filling of a pail, but the lighting of a fire. At our school, we ignite that spark in every child, helping them discover their true potential and develop the skills they need to succeed in life."'}
                      </blockquote>
                      <p className="font-semibold text-blue-800 text-sm">
                        {school?.principal_name ?? 'The Principal'}
                      </p>
                      <p className="text-xs text-gray-500">Principal & Director</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Affiliations */}
              <Card className="border border-gray-100">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-blue-600" />
                    Board & Affiliations
                  </h3>
                  <div className="space-y-2">
                    {school?.board && (
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-blue-500 rounded-full" />
                        <span className="text-sm text-gray-700">{school.board} Affiliated</span>
                      </div>
                    )}
                    {school?.school_type && (
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-indigo-500 rounded-full" />
                        <span className="text-sm text-gray-700">{school.school_type} Institution</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full" />
                      <span className="text-sm text-gray-700">ISO 9001:2015 Certified</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-purple-500 rounded-full" />
                      <span className="text-sm text-gray-700">Ministry of Education Recognized</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <Separator />

      {/* Vision & Mission */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-indigo-100 text-indigo-700 border-0">Our Purpose</Badge>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Vision & Mission</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <Card className="border-0 shadow-md">
              <CardContent className="p-8">
                <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center mb-5">
                  <Eye className="h-7 w-7 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Our Vision</h3>
                <p className="text-gray-600 leading-relaxed">
                  {settings?.vision ??
                    'To be a globally recognized center of learning that nurtures compassionate leaders, innovative thinkers, and responsible citizens who contribute meaningfully to society and the world.'}
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardContent className="p-8">
                <div className="w-14 h-14 rounded-2xl bg-indigo-100 flex items-center justify-center mb-5">
                  <Target className="h-7 w-7 text-indigo-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Our Mission</h3>
                <p className="text-gray-600 leading-relaxed">
                  {settings?.mission ??
                    'To provide a stimulating, inclusive, and supportive learning environment where every student develops intellectual curiosity, moral integrity, and the skills needed to thrive in the 21st century.'}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-green-100 text-green-700 border-0">What We Stand For</Badge>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Our Core Values</h2>
            <p className="mt-4 text-gray-500 max-w-lg mx-auto">
              These values guide every decision we make and every interaction we have within our school community.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {coreValues.map((v) => (
              <Card key={v.title} className="border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center mb-4', v.color)}>
                    <v.icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900 mb-2">{v.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{v.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* School Board */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-purple-100 text-purple-700 border-0">Leadership</Badge>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">School Board</h2>
            <p className="mt-4 text-gray-500 max-w-lg mx-auto">
              Our experienced board of governors provides strategic direction and oversight.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {boardMembers.map((m) => (
              <div
                key={m.name}
                className="flex items-center gap-4 bg-white rounded-xl border border-gray-100 shadow-sm p-4"
              >
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{m.name}</p>
                  <p className="text-xs text-gray-500">{m.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
