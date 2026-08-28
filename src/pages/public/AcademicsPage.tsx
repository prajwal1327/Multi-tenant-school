import { useOutletContext } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  GraduationCap,
  ClipboardList,
  BarChart2,
  Layers,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { School as SchoolType, Class, Subject } from '@/types/database'

const examInfo = [
  { label: 'Unit Tests', detail: 'Conducted monthly, 20 marks each', color: 'bg-blue-50 border-blue-200 text-blue-700' },
  { label: 'Mid-Term Exam', detail: 'Held in September, 80 marks', color: 'bg-indigo-50 border-indigo-200 text-indigo-700' },
  { label: 'Final Exam', detail: 'Held in March, 80 marks', color: 'bg-purple-50 border-purple-200 text-purple-700' },
  { label: 'Practicals', detail: 'Laboratory-based assessments for Science subjects', color: 'bg-green-50 border-green-200 text-green-700' },
  { label: 'Internal Assessment', detail: 'Projects, assignments, and activities', color: 'bg-yellow-50 border-yellow-200 text-yellow-700' },
  { label: 'Co-Curricular', detail: 'Sports day, science fair, cultural events', color: 'bg-rose-50 border-rose-200 text-rose-700' },
]

const curriculumFeatures = [
  'Comprehensive core academic program aligned to board standards',
  'Elective subjects from Grade 9 onwards based on interest',
  'Bilingual instruction with strong emphasis on English',
  'STEM integration across all grade levels',
  'Co-curricular activities built into the weekly schedule',
  'Regular parent-teacher interactions and progress reports',
]

export default function AcademicsPage() {
  const { school } = useOutletContext<{ school: SchoolType | null }>()

  // Fetch current academic year for the school
  const { data: currentYear } = useQuery({
    queryKey: ['current-academic-year', school?.id],
    queryFn: async () => {
      if (!school?.id) return null
      const { data } = await supabase
        .from('academic_years')
        .select('*')
        .eq('school_id', school.id)
        .eq('is_current', true)
        .single()
      return data
    },
    enabled: !!school?.id,
  })

  // Fetch classes
  const { data: classes, isLoading: classesLoading } = useQuery<Class[]>({
    queryKey: ['public-classes', school?.id, currentYear?.id],
    queryFn: async () => {
      if (!school?.id || !currentYear?.id) return []
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('school_id', school.id)
        .eq('academic_year_id', currentYear.id)
        .order('display_order', { ascending: true })
      if (error) throw error
      return data ?? []
    },
    enabled: !!school?.id && !!currentYear?.id,
  })

  // Fetch subjects
  const { data: subjects, isLoading: subjectsLoading } = useQuery<Subject[]>({
    queryKey: ['public-subjects', school?.id],
    queryFn: async () => {
      if (!school?.id) return []
      const { data, error } = await supabase
        .from('subjects')
        .select('*')
        .eq('school_id', school.id)
        .order('name', { ascending: true })
      if (error) throw error
      return data ?? []
    },
    enabled: !!school?.id,
  })

  const subjectsByType = subjects?.reduce<Record<string, Subject[]>>((acc, s) => {
    const type = s.subject_type
    if (!acc[type]) acc[type] = []
    acc[type].push(s)
    return acc
  }, {})

  const subjectTypeLabel: Record<string, string> = {
    CORE: 'Core Subjects',
    ELECTIVE: 'Elective Subjects',
    LANGUAGE: 'Languages',
    ACTIVITY: 'Activities',
    CO_CURRICULAR: 'Co-Curricular',
  }

  const subjectTypeColor: Record<string, string> = {
    CORE: 'bg-blue-50 border-blue-200',
    ELECTIVE: 'bg-purple-50 border-purple-200',
    LANGUAGE: 'bg-green-50 border-green-200',
    ACTIVITY: 'bg-yellow-50 border-yellow-200',
    CO_CURRICULAR: 'bg-rose-50 border-rose-200',
  }

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 to-blue-700 py-20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-16 -right-16 w-72 h-72 bg-white/5 rounded-full" />
          <div className="absolute bottom-0 left-8 w-48 h-48 bg-blue-500/20 rounded-full" />
        </div>
        <div className="relative container mx-auto px-4 text-center text-white">
          <Badge className="mb-4 bg-white/20 text-white border-white/30">Our Academics</Badge>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Academic Programs</h1>
          <p className="text-blue-100 text-lg max-w-2xl mx-auto">
            A rigorous, broad-based curriculum that challenges students to grow intellectually and develop a passion for lifelong learning.
          </p>
        </div>
      </section>

      {/* Curriculum Overview */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-start max-w-5xl mx-auto">
            <div>
              <Badge className="mb-4 bg-blue-100 text-blue-700 border-0">Curriculum</Badge>
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-5">
                Curriculum Overview
              </h2>
              <p className="text-gray-600 leading-relaxed mb-6">
                Our curriculum is carefully designed to meet and exceed
                {school?.board ? ` ${school.board}` : ' national'} standards while incorporating modern pedagogical approaches. We believe in balanced education that combines strong academics with character development.
              </p>
              <ul className="space-y-3">
                {curriculumFeatures.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700 text-sm">{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <Card className="border border-blue-100 bg-blue-50">
                <CardContent className="p-6 flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-lg bg-blue-200 flex items-center justify-center flex-shrink-0">
                    <GraduationCap className="h-5 w-5 text-blue-700" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 mb-1">Board Affiliation</p>
                    <p className="text-sm text-gray-600">
                      {school?.board
                        ? `Affiliated to ${school.board}. All examinations and assessments conform to ${school.board} guidelines.`
                        : 'Our school follows a nationally recognized board curriculum.'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-indigo-100 bg-indigo-50">
                <CardContent className="p-6 flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-lg bg-indigo-200 flex items-center justify-center flex-shrink-0">
                    <Layers className="h-5 w-5 text-indigo-700" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 mb-1">Grade Structure</p>
                    <p className="text-sm text-gray-600">
                      {currentYear
                        ? `Academic Year ${currentYear.name}: ${new Date(currentYear.start_date).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} to ${new Date(currentYear.end_date).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`
                        : 'Pre-primary through Grade 10 with structured progression.'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-green-100 bg-green-50">
                <CardContent className="p-6 flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-lg bg-green-200 flex items-center justify-center flex-shrink-0">
                    <BarChart2 className="h-5 w-5 text-green-700" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 mb-1">Assessment System</p>
                    <p className="text-sm text-gray-600">
                      Continuous and Comprehensive Evaluation (CCE) with regular formative and summative assessments throughout the year.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Classes Offered */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-indigo-100 text-indigo-700 border-0">Grades</Badge>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Classes Offered</h2>
            {currentYear && (
              <p className="mt-2 text-gray-500">Academic Year {currentYear.name}</p>
            )}
          </div>

          {!school?.id ? (
            <div className="text-center text-gray-400 py-12">
              <BookOpen className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>Class information will be displayed once a school is selected.</p>
            </div>
          ) : classesLoading ? (
            <div className="grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-w-4xl mx-auto">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          ) : classes && classes.length > 0 ? (
            <div className="grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-w-4xl mx-auto">
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-center hover:shadow-md hover:border-blue-200 transition-all"
                >
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-3">
                    <GraduationCap className="h-5 w-5 text-blue-600" />
                  </div>
                  <p className="font-semibold text-gray-900 text-sm">{cls.name}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-400 py-12">
              <BookOpen className="h-10 w-10 mx-auto mb-3 text-gray-300" />
              <p>No classes found for the current academic year.</p>
            </div>
          )}
        </div>
      </section>

      {/* Subjects */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-green-100 text-green-700 border-0">Curriculum</Badge>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Subjects Taught</h2>
            <p className="mt-4 text-gray-500 max-w-lg mx-auto">
              A comprehensive range of subjects ensuring well-rounded development.
            </p>
          </div>

          {!school?.id ? (
            <div className="text-center text-gray-400 py-8">
              Subject information will be displayed once a school is selected.
            </div>
          ) : subjectsLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-36 rounded-xl" />
              ))}
            </div>
          ) : subjectsByType && Object.keys(subjectsByType).length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {Object.entries(subjectsByType).map(([type, subs]) => (
                <Card
                  key={type}
                  className={cn('border', subjectTypeColor[type] ?? 'bg-gray-50 border-gray-200')}
                >
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold text-gray-900">
                      {subjectTypeLabel[type] ?? type}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1.5">
                      {subs.map((s) => (
                        <li key={s.id} className="flex items-center gap-2 text-sm text-gray-700">
                          <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
                          {s.name}
                          {s.code && (
                            <span className="text-xs text-gray-400 ml-auto">({s.code})</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-400 py-8">
              <ClipboardList className="h-10 w-10 mx-auto mb-3 text-gray-300" />
              <p>Subject information not yet available.</p>
            </div>
          )}
        </div>
      </section>

      {/* Examination System */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-purple-100 text-purple-700 border-0">Assessment</Badge>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Examination System</h2>
            <p className="mt-4 text-gray-500 max-w-lg mx-auto">
              Our assessment framework is designed to evaluate students comprehensively, beyond just written examinations.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {examInfo.map((e) => (
              <div
                key={e.label}
                className={cn('rounded-xl border p-5', e.color)}
              >
                <p className="font-semibold mb-1">{e.label}</p>
                <p className="text-sm opacity-80">{e.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
