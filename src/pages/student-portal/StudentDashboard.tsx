import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns'
import { BookOpen, CalendarDays, DollarSign, AlertCircle, Clock, Bell } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// ─── circular progress ────────────────────────────────────────────────────────

function CircularProgress({ pct }: { pct: number }) {
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (pct / 100) * circumference
  const color = pct >= 85 ? '#22c55e' : pct >= 75 ? '#f59e0b' : '#ef4444'

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="96" height="96" className="-rotate-90">
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="7"
        />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <span
        className="absolute text-lg font-bold"
        style={{ color }}
      >
        {pct}%
      </span>
    </div>
  )
}

// ─── main dashboard ───────────────────────────────────────────────────────────

export default function StudentDashboard() {
  const { profile, schoolId } = useAuth()
  const { data: currentAY } = useCurrentAcademicYear()
  const now = new Date()

  // ── enrollment ──────────────────────────────────────────────────────────────
  const { data: enrollment, isLoading: enrollLoading } = useQuery({
    queryKey: ['student-enrollment-portal', profile?.id, currentAY?.id],
    queryFn: async () => {
      if (!profile?.id || !currentAY?.id) return null
      const { data, error } = await supabase
        .from('student_enrollments')
        .select(`
          roll_number,
          classes(name),
          sections(name),
          students(first_name, last_name, admission_number)
        `)
        .eq('academic_year_id', currentAY.id)
        .order('enrollment_date', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) return null
      return data
    },
    enabled: !!profile?.id && !!currentAY?.id,
  })

  // ── this month attendance ───────────────────────────────────────────────────
  const monthStart = format(startOfMonth(now), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd')

  const { data: attData } = useQuery({
    queryKey: ['student-attendance-portal', profile?.id, monthStart, monthEnd, currentAY?.id],
    queryFn: async () => {
      if (!profile?.id || !currentAY?.id || !schoolId) return null
      // find student by user_id
      const { data: studentLink } = await supabase
        .from('student_enrollments')
        .select('student_id')
        .eq('academic_year_id', currentAY.id)
        .limit(1)
        .maybeSingle()

      if (!studentLink?.student_id) return null

      const { data, error } = await supabase
        .from('attendance')
        .select('status')
        .eq('school_id', schoolId)
        .eq('academic_year_id', currentAY.id)
        .eq('student_id', studentLink.student_id)
        .gte('attendance_date', monthStart)
        .lte('attendance_date', monthEnd)
      if (error) return null
      return data
    },
    enabled: !!profile?.id && !!currentAY?.id && !!schoolId,
  })

  const attendancePct = useMemo(() => {
    if (!attData || attData.length === 0) return 0
    const present = attData.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length
    return Math.round((present / attData.length) * 100)
  }, [attData])

  // ── recent marks ────────────────────────────────────────────────────────────
  const { data: recentMarks = [] } = useQuery({
    queryKey: ['student-marks-portal', profile?.id, currentAY?.id, schoolId],
    queryFn: async () => {
      if (!profile?.id || !currentAY?.id || !schoolId) return []
      const { data: studentEnroll } = await supabase
        .from('student_enrollments')
        .select('student_id')
        .eq('academic_year_id', currentAY.id)
        .limit(1)
        .maybeSingle()
      if (!studentEnroll?.student_id) return []

      const { data, error } = await supabase
        .from('marks')
        .select(`
          marks, grade,
          exam_subjects(
            max_marks,
            subjects(name),
            exams(name, exam_type)
          )
        `)
        .eq('school_id', schoolId)
        .eq('student_id', studentEnroll.student_id)
        .order('created_at', { ascending: false })
        .limit(6)
      if (error) return []
      return data ?? []
    },
    enabled: !!profile?.id && !!currentAY?.id && !!schoolId,
  })

  // ── pending fees ────────────────────────────────────────────────────────────
  const { data: pendingFees = [] } = useQuery({
    queryKey: ['student-pending-fees-portal', profile?.id, schoolId],
    queryFn: async () => {
      if (!profile?.id || !schoolId) return []
      const { data: studentEnroll } = await supabase
        .from('student_enrollments')
        .select('student_id')
        .eq('academic_year_id', currentAY?.id ?? '')
        .limit(1)
        .maybeSingle()
      if (!studentEnroll?.student_id) return []

      const { data, error } = await supabase
        .from('student_fee_assignments')
        .select('final_amount, status, fee_structures(name, due_date)')
        .eq('school_id', schoolId)
        .eq('student_id', studentEnroll.student_id)
        .in('status', ['PENDING', 'OVERDUE', 'PARTIAL'])
      if (error) return []
      return data ?? []
    },
    enabled: !!profile?.id && !!schoolId && !!currentAY?.id,
  })

  // ── today's timetable ───────────────────────────────────────────────────────
  const dayNames: Record<number, string> = {
    0: 'SUNDAY', 1: 'MONDAY', 2: 'TUESDAY', 3: 'WEDNESDAY',
    4: 'THURSDAY', 5: 'FRIDAY', 6: 'SATURDAY',
  }
  const todayDay = dayNames[now.getDay()]

  const { data: todayClasses = [] } = useQuery({
    queryKey: ['student-timetable-today-portal', profile?.id, currentAY?.id, todayDay],
    queryFn: async () => {
      if (!enrollment || !currentAY?.id || !schoolId) return []
      const classId = (enrollment.classes as unknown as { name: string } | null) ? (enrollment as Record<string, unknown>).class_id : null
      const sectionId = (enrollment.sections as unknown as { name: string } | null) ? (enrollment as Record<string, unknown>).section_id : null
      if (!classId || !sectionId) return []
      const { data, error } = await supabase
        .from('timetables')
        .select(`
          start_time, end_time, room,
          subjects(name, code),
          teachers(profiles(full_name))
        `)
        .eq('school_id', schoolId)
        .eq('academic_year_id', currentAY.id)
        .eq('class_id', classId as string)
        .eq('section_id', sectionId as string)
        .eq('day_of_week', todayDay)
        .order('start_time')
      if (error) return []
      return data ?? []
    },
    enabled: !!enrollment && !!currentAY?.id && !!schoolId,
  })

  // ── announcements ───────────────────────────────────────────────────────────
  const { data: announcements = [] } = useQuery({
    queryKey: ['student-announcements-portal', schoolId],
    queryFn: async () => {
      if (!schoolId) return []
      const { data, error } = await supabase
        .from('announcements')
        .select('id, title, content, publish_date, created_at')
        .eq('school_id', schoolId)
        .in('audience', ['ALL', 'STUDENTS'])
        .eq('published', true)
        .order('created_at', { ascending: false })
        .limit(4)
      if (error) return []
      return data ?? []
    },
    enabled: !!schoolId,
  })

  const className = (enrollment?.classes as unknown as { name: string } | null)?.name ?? '—'
  const sectionName = (enrollment?.sections as unknown as { name: string } | null)?.name ?? '—'
  const studentName = (enrollment?.students as unknown as { first_name: string; last_name: string } | null)
  const displayName = studentName
    ? `${studentName.first_name} ${studentName.last_name}`
    : profile?.full_name ?? 'Student'
  const totalPendingAmount = pendingFees.reduce((s, f) => s + (f.final_amount ?? 0), 0)

  if (enrollLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Welcome back, {displayName}</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {className} — Section {sectionName}
          {currentAY ? ` · ${currentAY.name}` : ''}
        </p>
      </div>

      {/* Stats Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Attendance */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Attendance (This Month)
              </CardTitle>
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-center pb-4">
            <CircularProgress pct={attendancePct} />
          </CardContent>
        </Card>

        {/* Recent Exam */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Last Exam Performance
              </CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            {recentMarks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No marks available</p>
            ) : (
              <div className="space-y-1.5">
                {recentMarks.slice(0, 3).map((m, i) => {
                  const es = m.exam_subjects as unknown as { max_marks: number; subjects: { name: string } | null; exams: { name: string } | null } | null
                  const pct = es?.max_marks ? Math.round(((m.marks ?? 0) / es.max_marks) * 100) : null
                  return (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="truncate text-muted-foreground">{es?.subjects?.name ?? '—'}</span>
                      <span className={cn('font-semibold ml-2', pct != null ? (pct >= 75 ? 'text-green-600' : pct >= 50 ? 'text-yellow-600' : 'text-red-600') : '')}>
                        {m.marks ?? '—'}{es?.max_marks ? `/${es.max_marks}` : ''} {m.grade ? `(${m.grade})` : ''}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Fee Status */}
        <Card className={cn(pendingFees.length > 0 && 'border-red-200')}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Fee Status
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            {pendingFees.length === 0 ? (
              <div className="text-center py-2">
                <p className="text-2xl font-bold text-green-600">All Clear</p>
                <p className="text-xs text-muted-foreground mt-1">No pending fees</p>
              </div>
            ) : (
              <div>
                <p className="text-2xl font-bold text-red-600">
                  ₹{totalPendingAmount.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {pendingFees.length} pending{pendingFees.length !== 1 ? 's' : ''}
                </p>
                {pendingFees.slice(0, 2).map((f, i) => {
                  const fs = f.fee_structures as unknown as { name: string; due_date: string | null } | null
                  return (
                    <div key={i} className="mt-1.5 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 text-red-400 shrink-0" />
                      <span className="text-xs text-muted-foreground truncate">{fs?.name}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Today's Classes */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Today's Classes
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </div>
            <CardDescription className="text-xs">{format(now, 'EEEE, dd MMM')}</CardDescription>
          </CardHeader>
          <CardContent>
            {todayClasses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes today</p>
            ) : (
              <div className="space-y-1.5">
                {todayClasses.slice(0, 4).map((c, i) => {
                  const subj = (c as Record<string, unknown>).subjects as unknown as { name: string } | null
                  return (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="font-medium truncate">{subj?.name ?? '—'}</span>
                      <span className="text-muted-foreground ml-2 whitespace-nowrap">
                        {(c as { start_time: string }).start_time}
                      </span>
                    </div>
                  )
                })}
                {todayClasses.length > 4 && (
                  <p className="text-xs text-muted-foreground">+{todayClasses.length - 4} more</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Today's Full Timetable */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Schedule — {format(now, 'EEEE, dd MMM yyyy')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {todayClasses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes scheduled for today.</p>
            ) : (
              <div className="space-y-2">
                {todayClasses.map((c, i) => {
                  const tc = c as unknown as {
                    start_time: string
                    end_time: string
                    room: string | null
                    subjects: { name: string; code: string } | null
                    teachers: { profiles: { full_name: string } | null } | null
                  }
                  const isNow =
                    tc.start_time <= format(now, 'HH:mm') &&
                    tc.end_time >= format(now, 'HH:mm')
                  return (
                    <div
                      key={i}
                      className={cn(
                        'flex items-start gap-3 rounded-lg p-3 border text-sm transition-colors',
                        isNow
                          ? 'border-primary/50 bg-primary/5'
                          : 'border-transparent hover:bg-muted/50'
                      )}
                    >
                      <div className="text-xs text-muted-foreground w-20 shrink-0 pt-0.5 font-mono">
                        {tc.start_time}<br />{tc.end_time}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{tc.subjects?.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {tc.teachers?.profiles?.full_name ?? ''}
                          {tc.room ? ` · ${tc.room}` : ''}
                        </p>
                      </div>
                      {isNow && (
                        <Badge className="bg-primary/20 text-primary border-primary/30 text-xs shrink-0">
                          Now
                        </Badge>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Announcements */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-base">Recent Announcements</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No announcements.</p>
            ) : (
              <div className="space-y-3">
                {announcements.map((ann) => (
                  <div key={ann.id} className="border-b last:border-0 pb-3 last:pb-0">
                    <p className="font-medium text-sm leading-snug">{ann.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{ann.content}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(parseISO(ann.publish_date ?? ann.created_at), 'dd MMM yyyy')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
