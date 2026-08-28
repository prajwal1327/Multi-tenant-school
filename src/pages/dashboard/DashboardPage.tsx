import { useQuery } from '@tanstack/react-query'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import {
  GraduationCap,
  Users,
  BookOpen,
  CheckCircle,
  XCircle,
  DollarSign,
  AlertCircle,
  UserPlus,
  Megaphone,
  Clock,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { StatCard } from '@/components/DashboardStats'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDate } from '@/lib/utils'

const PIE_COLORS = ['#22c55e', '#f59e0b', '#ef4444']

// ── Admin / Principal dashboard ──────────────────────────────────────────────

function AdminDashboard({ schoolId, academicYearId }: { schoolId: string; academicYearId: string }) {
  const today = new Date().toISOString().split('T')[0]
  const firstOfMonth = `${today.slice(0, 7)}-01`

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats', schoolId, academicYearId, today],
    queryFn: async () => {
      const [
        { count: totalStudents },
        { count: totalTeachers },
        { count: totalClasses },
        { count: presentToday },
        { count: absentToday },
        { data: feesCollected },
        { data: feesPending },
        { count: newAdmissions },
      ] = await Promise.all([
        supabase
          .from('student_enrollments')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', schoolId)
          .eq('academic_year_id', academicYearId)
          .eq('status', 'ACTIVE'),
        supabase
          .from('teachers')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', schoolId)
          .eq('status', 'ACTIVE'),
        supabase
          .from('classes')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', schoolId)
          .eq('academic_year_id', academicYearId),
        supabase
          .from('attendance')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', schoolId)
          .eq('attendance_date', today)
          .eq('status', 'PRESENT'),
        supabase
          .from('attendance')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', schoolId)
          .eq('attendance_date', today)
          .eq('status', 'ABSENT'),
        supabase
          .from('fee_payments')
          .select('amount')
          .eq('school_id', schoolId)
          .gte('payment_date', firstOfMonth)
          .lte('payment_date', today),
        supabase
          .from('student_fee_assignments')
          .select('final_amount')
          .eq('school_id', schoolId)
          .in('status', ['PENDING', 'OVERDUE']),
        supabase
          .from('admissions')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', schoolId)
          .gte('created_at', firstOfMonth),
      ])

      const collectedTotal = (feesCollected ?? []).reduce((s, r) => s + (r.amount ?? 0), 0)
      const pendingTotal = (feesPending ?? []).reduce((s, r) => s + (r.final_amount ?? 0), 0)

      return {
        totalStudents: totalStudents ?? 0,
        totalTeachers: totalTeachers ?? 0,
        totalClasses: totalClasses ?? 0,
        presentToday: presentToday ?? 0,
        absentToday: absentToday ?? 0,
        feesCollected: collectedTotal,
        feesPending: pendingTotal,
        newAdmissions: newAdmissions ?? 0,
      }
    },
    staleTime: 5 * 60 * 1000,
  })

  const { data: chartData, isLoading: chartsLoading } = useQuery({
    queryKey: ['dashboard-charts', schoolId, academicYearId],
    queryFn: async () => {
      // Students by class
      const { data: enrollments } = await supabase
        .from('student_enrollments')
        .select('class_id, classes(name)')
        .eq('school_id', schoolId)
        .eq('academic_year_id', academicYearId)
        .eq('status', 'ACTIVE')

      const classCounts: Record<string, { name: string; students: number }> = {}
      for (const e of enrollments ?? []) {
        const classData = e.classes as unknown as { name: string } | null
        if (classData) {
          const key = e.class_id
          classCounts[key] = {
            name: classData.name,
            students: (classCounts[key]?.students ?? 0) + 1,
          }
        }
      }
      const studentsByClass = Object.values(classCounts).sort((a, b) => a.name.localeCompare(b.name))

      // Attendance trend last 7 days
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date()
        d.setDate(d.getDate() - (6 - i))
        return d.toISOString().split('T')[0]
      })
      const { data: attData } = await supabase
        .from('attendance')
        .select('attendance_date, status')
        .eq('school_id', schoolId)
        .in('attendance_date', days)

      const attTrend = days.map((day) => {
        const dayRecords = (attData ?? []).filter((r) => r.attendance_date === day)
        return {
          date: day.slice(5), // MM-DD
          Present: dayRecords.filter((r) => r.status === 'PRESENT').length,
          Absent: dayRecords.filter((r) => r.status === 'ABSENT').length,
        }
      })

      // Fee status pie
      const { data: feeData } = await supabase
        .from('student_fee_assignments')
        .select('status, final_amount')
        .eq('school_id', schoolId)

      const feePie = [
        { name: 'Paid', value: 0 },
        { name: 'Pending', value: 0 },
        { name: 'Overdue', value: 0 },
      ]
      for (const f of feeData ?? []) {
        if (f.status === 'PAID') feePie[0].value += f.final_amount ?? 0
        else if (f.status === 'PENDING') feePie[1].value += f.final_amount ?? 0
        else if (f.status === 'OVERDUE') feePie[2].value += f.final_amount ?? 0
      }

      return { studentsByClass, attTrend, feePie }
    },
    staleTime: 5 * 60 * 1000,
  })

  const { data: recent, isLoading: recentLoading } = useQuery({
    queryKey: ['dashboard-recent', schoolId],
    queryFn: async () => {
      const [
        { data: admissions },
        { data: payments },
        { data: announcements },
      ] = await Promise.all([
        supabase
          .from('admissions')
          .select('id, student_name, status, created_at, applying_class_id')
          .eq('school_id', schoolId)
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('fee_payments')
          .select('id, receipt_number, amount, payment_date, payment_method, student_id')
          .eq('school_id', schoolId)
          .order('payment_date', { ascending: false })
          .limit(5),
        supabase
          .from('announcements')
          .select('id, title, audience, created_at')
          .eq('school_id', schoolId)
          .eq('published', true)
          .order('created_at', { ascending: false })
          .limit(3),
      ])
      return { admissions: admissions ?? [], payments: payments ?? [], announcements: announcements ?? [] }
    },
    staleTime: 5 * 60 * 1000,
  })

  return (
    <div className="space-y-6">
      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Students" value={stats?.totalStudents ?? 0} icon={<GraduationCap className="h-5 w-5" />} color="blue" isLoading={statsLoading} />
        <StatCard title="Total Teachers" value={stats?.totalTeachers ?? 0} icon={<Users className="h-5 w-5" />} color="indigo" isLoading={statsLoading} />
        <StatCard title="Total Classes" value={stats?.totalClasses ?? 0} icon={<BookOpen className="h-5 w-5" />} color="purple" isLoading={statsLoading} />
        <StatCard title="Present Today" value={stats?.presentToday ?? 0} icon={<CheckCircle className="h-5 w-5" />} color="green" isLoading={statsLoading} />
        <StatCard title="Absent Today" value={stats?.absentToday ?? 0} icon={<XCircle className="h-5 w-5" />} color="red" isLoading={statsLoading} />
        <StatCard title="Fees Collected (Month)" value={formatCurrency(stats?.feesCollected ?? 0)} icon={<DollarSign className="h-5 w-5" />} color="teal" isLoading={statsLoading} />
        <StatCard title="Fees Pending" value={formatCurrency(stats?.feesPending ?? 0)} icon={<AlertCircle className="h-5 w-5" />} color="yellow" isLoading={statsLoading} />
        <StatCard title="New Admissions (Month)" value={stats?.newAdmissions ?? 0} icon={<UserPlus className="h-5 w-5" />} color="orange" isLoading={statsLoading} />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Students by Class</CardTitle></CardHeader>
          <CardContent>
            {chartsLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData?.studentsByClass ?? []} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="students" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Attendance Trend (7 Days)</CardTitle></CardHeader>
          <CardContent>
            {chartsLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData?.attTrend ?? []} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="Present" stroke="#22c55e" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="Absent" stroke="#ef4444" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Fee Collection Status</CardTitle></CardHeader>
          <CardContent>
            {chartsLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={chartData?.feePie ?? []}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {(chartData?.feePie ?? []).map((_, i) => (
                      <Cell key={`cell-${i}`} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent admissions */}
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Admissions</CardTitle></CardHeader>
          <CardContent>
            {recentLoading ? (
              <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : recent?.admissions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent admissions</p>
            ) : (
              <div className="space-y-3">
                {recent?.admissions.map((a) => (
                  <div key={a.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{a.student_name}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
                    </div>
                    <Badge variant={
                      a.status === 'APPROVED' ? 'success' :
                      a.status === 'REJECTED' ? 'destructive' :
                      'secondary'
                    }>
                      {a.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent payments */}
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Payments</CardTitle></CardHeader>
          <CardContent>
            {recentLoading ? (
              <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : recent?.payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent payments</p>
            ) : (
              <div className="space-y-3">
                {recent?.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">#{p.receipt_number}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(p.payment_date)} · {p.payment_method}</p>
                    </div>
                    <span className="text-sm font-semibold text-green-600">{formatCurrency(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Announcements */}
        <Card>
          <CardHeader><CardTitle className="text-base">Announcements</CardTitle></CardHeader>
          <CardContent>
            {recentLoading ? (
              <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
            ) : recent?.announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No announcements</p>
            ) : (
              <div className="space-y-3">
                {recent?.announcements.map((a) => (
                  <div key={a.id} className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-snug">{a.title}</p>
                      <Badge variant="outline" className="text-xs shrink-0">{a.audience}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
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

// ── Teacher dashboard ─────────────────────────────────────────────────────────

function TeacherDashboard({ schoolId, academicYearId }: { schoolId: string; academicYearId: string }) {
  const { profile } = useAuth()

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-dashboard', schoolId, academicYearId, profile?.id],
    queryFn: async () => {
      const { data: teacher } = await supabase
        .from('teachers')
        .select('id')
        .eq('school_id', schoolId)
        .eq('user_id', profile!.id)
        .maybeSingle()

      if (!teacher) return null

      const today = new Date().toISOString().split('T')[0]
      const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase() as string

      const [{ data: assignments }, { data: timetable }, { data: announcements }] = await Promise.all([
        supabase
          .from('teacher_assignments')
          .select('id, classes(name), sections(name), subjects(name)')
          .eq('teacher_id', teacher.id)
          .eq('academic_year_id', academicYearId),
        supabase
          .from('timetables')
          .select('id, start_time, end_time, room, classes(name), sections(name), subjects(name)')
          .eq('teacher_id', teacher.id)
          .eq('school_id', schoolId)
          .eq('day_of_week', dayOfWeek)
          .order('start_time'),
        supabase
          .from('announcements')
          .select('id, title, content, created_at, audience')
          .eq('school_id', schoolId)
          .eq('published', true)
          .in('audience', ['ALL', 'TEACHERS'])
          .order('created_at', { ascending: false })
          .limit(5),
      ])

      return {
        teacher,
        assignedClasses: assignments ?? [],
        todayTimetable: timetable ?? [],
        announcements: announcements ?? [],
      }
    },
    enabled: !!profile?.id,
  })

  if (isLoading) {
    return <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Assigned Classes" value={data?.assignedClasses.length ?? 0} icon={<BookOpen className="h-5 w-5" />} color="blue" />
        <StatCard title="Today's Periods" value={data?.todayTimetable.length ?? 0} icon={<Clock className="h-5 w-5" />} color="indigo" />
        <StatCard title="Subjects" value={new Set(data?.assignedClasses.map((a) => (a.subjects as unknown as {name:string}|null)?.name)).size} icon={<GraduationCap className="h-5 w-5" />} color="purple" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Today's Timetable</CardTitle></CardHeader>
          <CardContent>
            {data?.todayTimetable.length === 0 ? (
              <p className="text-sm text-muted-foreground">No classes scheduled today</p>
            ) : (
              <div className="space-y-2">
                {data?.todayTimetable.map((t) => {
                  const cls = t.classes as unknown as {name:string}|null
                  const sec = t.sections as unknown as {name:string}|null
                  const sub = t.subjects as unknown as {name:string}|null
                  return (
                    <div key={t.id} className="flex items-center justify-between rounded-md border p-3">
                      <div>
                        <p className="text-sm font-medium">{sub?.name}</p>
                        <p className="text-xs text-muted-foreground">{cls?.name} – {sec?.name}{t.room ? ` · ${t.room}` : ''}</p>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground">{t.start_time} – {t.end_time}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Announcements</CardTitle></CardHeader>
          <CardContent>
            {data?.announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No announcements</p>
            ) : (
              <div className="space-y-3">
                {data?.announcements.map((a) => (
                  <div key={a.id} className="space-y-1">
                    <p className="text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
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

// ── Student dashboard ─────────────────────────────────────────────────────────

function StudentDashboard({ schoolId }: { schoolId: string }) {
  const { profile } = useAuth()
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  const firstOfMonth = `${year}-${String(month).padStart(2, '0')}-01`
  const today = now.toISOString().split('T')[0]

  const { data, isLoading } = useQuery({
    queryKey: ['student-dashboard', schoolId, profile?.id, month, year],
    queryFn: async () => {
      const { data: student } = await supabase
        .from('students')
        .select('id')
        .eq('school_id', schoolId)
        .eq('email', profile!.email)
        .maybeSingle()

      if (!student) return null

      const [{ data: attData }, { data: marks }, { data: announcements }] = await Promise.all([
        supabase
          .from('attendance')
          .select('status')
          .eq('student_id', student.id)
          .gte('attendance_date', firstOfMonth)
          .lte('attendance_date', today),
        supabase
          .from('marks')
          .select('marks, grade, exam_subjects(max_marks, subjects(name)), exams(name)')
          .eq('student_id', student.id)
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('announcements')
          .select('id, title, created_at')
          .eq('school_id', schoolId)
          .eq('published', true)
          .in('audience', ['ALL', 'STUDENTS'])
          .order('created_at', { ascending: false })
          .limit(5),
      ])

      const att = attData ?? []
      const present = att.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length
      const pct = att.length > 0 ? Math.round((present / att.length) * 100) : 0

      return { attendancePct: pct, attendanceTotal: att.length, marks: marks ?? [], announcements: announcements ?? [] }
    },
    enabled: !!profile?.id,
  })

  if (isLoading) {
    return <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title="Attendance This Month"
          value={`${data?.attendancePct ?? 0}%`}
          icon={<CheckCircle className="h-5 w-5" />}
          color={data?.attendancePct && data.attendancePct >= 75 ? 'green' : 'red'}
        />
        <StatCard
          title="Total Days"
          value={data?.attendanceTotal ?? 0}
          icon={<Clock className="h-5 w-5" />}
          color="blue"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Marks</CardTitle></CardHeader>
          <CardContent>
            {data?.marks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No results yet</p>
            ) : (
              <div className="space-y-2">
                {data?.marks.map((m, i) => {
                  const es = m.exam_subjects as unknown as {max_marks:number; subjects:{name:string}}|null
                  const ex = m.exams as unknown as {name:string}|null
                  return (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <div>
                        <p className="font-medium">{es?.subjects?.name}</p>
                        <p className="text-xs text-muted-foreground">{ex?.name}</p>
                      </div>
                      <span className="font-semibold">{m.marks ?? '—'}/{es?.max_marks} {m.grade && <span className="text-muted-foreground">({m.grade})</span>}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Announcements</CardTitle></CardHeader>
          <CardContent>
            {data?.announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No announcements</p>
            ) : (
              <div className="space-y-2">
                {data?.announcements.map((a) => (
                  <div key={a.id}>
                    <p className="text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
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

// ── Parent dashboard ──────────────────────────────────────────────────────────

function ParentDashboard({ schoolId }: { schoolId: string }) {
  const { profile } = useAuth()
  const now = new Date()
  const firstOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const today = now.toISOString().split('T')[0]

  const { data, isLoading } = useQuery({
    queryKey: ['parent-dashboard', schoolId, profile?.id],
    queryFn: async () => {
      const { data: parent } = await supabase
        .from('parents')
        .select('id')
        .eq('school_id', schoolId)
        .eq('user_id', profile!.id)
        .maybeSingle()

      if (!parent) return null

      const { data: studentParents } = await supabase
        .from('student_parents')
        .select('student_id, students(id, first_name, last_name, admission_number)')
        .eq('parent_id', parent.id)

      const students = (studentParents ?? []).map((sp) => {
        const s = sp.students as unknown as {id:string; first_name:string; last_name:string; admission_number:string}|null
        return s
      }).filter(Boolean)

      const attSummaries = await Promise.all(
        students.map(async (s) => {
          const { data: att } = await supabase
            .from('attendance')
            .select('status')
            .eq('student_id', s!.id)
            .gte('attendance_date', firstOfMonth)
            .lte('attendance_date', today)
          const records = att ?? []
          const present = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length
          return {
            student: s!,
            total: records.length,
            present,
            pct: records.length > 0 ? Math.round((present / records.length) * 100) : 0,
          }
        })
      )

      const { data: announcements } = await supabase
        .from('announcements')
        .select('id, title, created_at')
        .eq('school_id', schoolId)
        .eq('published', true)
        .in('audience', ['ALL', 'PARENTS'])
        .order('created_at', { ascending: false })
        .limit(5)

      return { attSummaries, announcements: announcements ?? [] }
    },
    enabled: !!profile?.id,
  })

  if (isLoading) {
    return <div className="space-y-4">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-base">Children's Attendance (This Month)</CardTitle></CardHeader>
        <CardContent>
          {data?.attSummaries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No children linked to your account</p>
          ) : (
            <div className="space-y-3">
              {data?.attSummaries.map((s, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{s.student.first_name} {s.student.last_name}</p>
                    <p className="text-xs text-muted-foreground">#{s.student.admission_number} · {s.present}/{s.total} days</p>
                  </div>
                  <Badge variant={s.pct >= 75 ? 'success' : 'destructive'}>{s.pct}%</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Megaphone className="h-4 w-4" /> Announcements</CardTitle></CardHeader>
        <CardContent>
          {data?.announcements.length === 0 ? (
            <p className="text-sm text-muted-foreground">No announcements</p>
          ) : (
            <div className="space-y-2">
              {data?.announcements.map((a) => (
                <div key={a.id}>
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ── Root ──────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { profile, school, schoolId, role } = useAuth()
  const { data: currentYear, isLoading: yearLoading } = useCurrentAcademicYear()

  const isAdminRole = role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL'
  const isTeacher = role === 'TEACHER'
  const isStudent = role === 'STUDENT'
  const isParent = role === 'PARENT'

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Welcome back, {profile?.full_name ?? 'User'}
          {school?.name ? ` — ${school.name}` : ''}
        </p>
      </div>

      {yearLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
      ) : !schoolId ? (
        <Card><CardContent className="p-6 text-center text-muted-foreground">No school context available.</CardContent></Card>
      ) : isAdminRole && currentYear ? (
        <AdminDashboard schoolId={schoolId} academicYearId={currentYear.id} />
      ) : isTeacher && currentYear ? (
        <TeacherDashboard schoolId={schoolId} academicYearId={currentYear.id} />
      ) : isStudent ? (
        <StudentDashboard schoolId={schoolId} />
      ) : isParent ? (
        <ParentDashboard schoolId={schoolId} />
      ) : (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Dashboard view not available for your role ({role}).
          </CardContent>
        </Card>
      )}
    </div>
  )
}
