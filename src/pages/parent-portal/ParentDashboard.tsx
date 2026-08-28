import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns'
import { User, AlertCircle, Bell, BookOpen, CalendarDays, DollarSign, GraduationCap } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// ─── mini circular progress ───────────────────────────────────────────────────

function MiniProgress({ pct }: { pct: number }) {
  const r = 22
  const circumference = 2 * Math.PI * r
  const offset = circumference - (pct / 100) * circumference
  const color = pct >= 85 ? '#22c55e' : pct >= 75 ? '#f59e0b' : '#ef4444'
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="56" height="56" className="-rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#e5e7eb" strokeWidth="5" />
        <circle cx="28" cy="28" r={r} fill="none" stroke={color} strokeWidth="5"
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          className="transition-all duration-700" />
      </svg>
      <span className="absolute text-xs font-bold" style={{ color }}>{pct}%</span>
    </div>
  )
}

// ─── per-child card ───────────────────────────────────────────────────────────

interface ChildCardProps {
  studentId: string
  schoolId: string
  academicYearId: string
}

function ChildCard({ studentId, schoolId, academicYearId }: ChildCardProps) {
  const now = new Date()
  const monthStart = format(startOfMonth(now), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd')

  const { data: enrollment } = useQuery({
    queryKey: ['child-enrollment', studentId, academicYearId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_enrollments')
        .select(`
          roll_number,
          classes(name),
          sections(name),
          students(first_name, last_name, admission_number, photo_url)
        `)
        .eq('student_id', studentId)
        .eq('academic_year_id', academicYearId)
        .eq('school_id', schoolId)
        .maybeSingle()
      if (error) return null
      return data
    },
  })

  const { data: attData } = useQuery({
    queryKey: ['child-att', studentId, monthStart, monthEnd, academicYearId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance')
        .select('status')
        .eq('school_id', schoolId)
        .eq('academic_year_id', academicYearId)
        .eq('student_id', studentId)
        .gte('attendance_date', monthStart)
        .lte('attendance_date', monthEnd)
      if (error) return null
      return data
    },
  })

  const { data: marks = [] } = useQuery({
    queryKey: ['child-marks', studentId, schoolId, academicYearId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('marks')
        .select(`
          marks, grade,
          exam_subjects(max_marks, subjects(name), exams(name))
        `)
        .eq('school_id', schoolId)
        .eq('student_id', studentId)
        .order('created_at', { ascending: false })
        .limit(4)
      if (error) return []
      return data ?? []
    },
  })

  const { data: pendingFees = [] } = useQuery({
    queryKey: ['child-fees', studentId, schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_fee_assignments')
        .select('final_amount, status, fee_structures(name, due_date)')
        .eq('school_id', schoolId)
        .eq('student_id', studentId)
        .in('status', ['PENDING', 'OVERDUE', 'PARTIAL'])
      if (error) return []
      return data ?? []
    },
  })

  const attendancePct = useMemo(() => {
    if (!attData || attData.length === 0) return 0
    const present = attData.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length
    return Math.round((present / attData.length) * 100)
  }, [attData])

  const totalPending = pendingFees.reduce((s, f) => s + (f.final_amount ?? 0), 0)

  const student = enrollment?.students as unknown as { first_name: string; last_name: string; admission_number: string; photo_url: string | null } | null
  const className = (enrollment?.classes as unknown as { name: string } | null)?.name
  const sectionName = (enrollment?.sections as unknown as { name: string } | null)?.name

  if (!enrollment || !student) return null

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          {student.photo_url ? (
            <img src={student.photo_url} alt={student.first_name}
              className="h-12 w-12 rounded-full object-cover border-2 border-muted" />
          ) : (
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center border-2 border-muted">
              <User className="h-6 w-6 text-primary/60" />
            </div>
          )}
          <div>
            <CardTitle className="text-base">{student.first_name} {student.last_name}</CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {className} — Sec {sectionName} · Adm# {student.admission_number}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Attendance + marks */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col items-center gap-1 rounded-lg bg-muted/40 p-3">
            <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              Attendance
            </p>
            <MiniProgress pct={attendancePct} />
            <p className="text-xs text-muted-foreground">This month</p>
          </div>

          <div className="rounded-lg bg-muted/40 p-3">
            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" />
              Recent Marks
            </p>
            {marks.length === 0 ? (
              <p className="text-xs text-muted-foreground">No marks yet</p>
            ) : (
              <div className="space-y-1">
                {marks.slice(0, 3).map((m, i) => {
                  const es = m.exam_subjects as unknown as { max_marks: number; subjects: { name: string } | null } | null
                  const pct = es?.max_marks ? Math.round(((m.marks ?? 0) / es.max_marks) * 100) : null
                  return (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="truncate text-muted-foreground">{es?.subjects?.name ?? '—'}</span>
                      <span className={cn('font-semibold ml-1 shrink-0', pct != null ? (pct >= 75 ? 'text-green-600' : pct >= 50 ? 'text-yellow-600' : 'text-red-600') : '')}>
                        {m.marks ?? '—'}{es?.max_marks ? `/${es.max_marks}` : ''}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Fee alert */}
        {pendingFees.length > 0 && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <div className="text-xs">
              <p className="font-medium">
                ₹{totalPending.toLocaleString('en-IN')} pending
              </p>
              <p className="text-red-600/70">
                {pendingFees.length} fee{pendingFees.length !== 1 ? 's' : ''} due
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function ParentDashboard() {
  const { profile, schoolId } = useAuth()
  const { data: currentAY } = useCurrentAcademicYear()

  // find parent record
  const { data: parentRecord } = useQuery({
    queryKey: ['parent-record', profile?.id, schoolId],
    queryFn: async () => {
      if (!profile?.id || !schoolId) return null
      const { data, error } = await supabase
        .from('parents')
        .select('id, father_name, mother_name')
        .eq('school_id', schoolId)
        .eq('user_id', profile.id)
        .maybeSingle()
      if (error) return null
      return data
    },
    enabled: !!profile?.id && !!schoolId,
  })

  // find linked children
  const { data: linkedStudents = [], isLoading } = useQuery({
    queryKey: ['parent-children', parentRecord?.id],
    queryFn: async () => {
      if (!parentRecord?.id) return []
      const { data, error } = await supabase
        .from('student_parents')
        .select('student_id, relationship')
        .eq('parent_id', parentRecord.id)
      if (error) return []
      return data ?? []
    },
    enabled: !!parentRecord?.id,
  })

  // announcements for parents
  const { data: announcements = [] } = useQuery({
    queryKey: ['parent-announcements', schoolId],
    queryFn: async () => {
      if (!schoolId) return []
      const { data, error } = await supabase
        .from('announcements')
        .select('id, title, content, publish_date, created_at, audience')
        .eq('school_id', schoolId)
        .in('audience', ['ALL', 'PARENTS'])
        .eq('published', true)
        .order('created_at', { ascending: false })
        .limit(5)
      if (error) return []
      return data ?? []
    },
    enabled: !!schoolId,
  })

  const displayName =
    parentRecord?.father_name ?? parentRecord?.mother_name ?? profile?.full_name ?? 'Parent'

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid sm:grid-cols-2 gap-4">
          <Skeleton className="h-52 rounded-xl" />
          <Skeleton className="h-52 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Welcome, {displayName}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {currentAY ? `Academic Year ${currentAY.name}` : 'Parent Portal'}
        </p>
      </div>

      {/* Summary stats */}
      {linkedStudents.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-xs text-muted-foreground">Children</p>
                  <p className="text-2xl font-bold">{linkedStudents.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-purple-600" />
                <div>
                  <p className="text-xs text-muted-foreground">Announcements</p>
                  <p className="text-2xl font-bold">{announcements.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Children cards */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <User className="h-5 w-5 text-muted-foreground" />
          Your Children
        </h2>
        {linkedStudents.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <GraduationCap className="h-12 w-12 mx-auto mb-4 opacity-20" />
              <p>No children linked to your account.</p>
              <p className="text-sm mt-1">Please contact the school administration.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {linkedStudents.map((link) => (
              <ChildCard
                key={link.student_id}
                studentId={link.student_id}
                schoolId={schoolId ?? ''}
                academicYearId={currentAY?.id ?? ''}
              />
            ))}
          </div>
        )}
      </div>

      {/* Announcements */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Bell className="h-5 w-5 text-muted-foreground" />
          Recent Announcements
        </h2>
        {announcements.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground text-sm">
              No announcements at this time.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {announcements.map((ann) => (
              <Card key={ann.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-sm leading-snug">{ann.title}</h3>
                        <Badge className={cn(
                          'text-xs shrink-0',
                          ann.audience === 'ALL'
                            ? 'bg-blue-100 text-blue-700 border-blue-200'
                            : 'bg-orange-100 text-orange-700 border-orange-200'
                        )}>
                          {ann.audience === 'ALL' ? 'Everyone' : 'Parents'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-1">
                        {ann.content}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(parseISO(ann.publish_date ?? ann.created_at), 'dd MMM yyyy, hh:mm a')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
