import { useState, useMemo, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isWeekend, parseISO } from 'date-fns'
import { CheckCircle2, XCircle, Clock, FileText, Users, BarChart3, CalendarDays } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/useToast'
import { upsertAttendance, getAttendanceForDate, getStudentAttendanceSummary, getAttendanceDateRange } from '@/services/attendance'
import type { AttendanceStatus } from '@/types/database'

const TODAY = format(new Date(), 'yyyy-MM-dd')

const STATUS_CONFIG: Record<AttendanceStatus, { label: string; color: string; bg: string }> = {
  PRESENT: { label: 'Present', color: 'text-green-700', bg: 'bg-green-100 hover:bg-green-200' },
  ABSENT: { label: 'Absent', color: 'text-red-700', bg: 'bg-red-100 hover:bg-red-200' },
  LATE: { label: 'Late', color: 'text-yellow-700', bg: 'bg-yellow-100 hover:bg-yellow-200' },
  EXCUSED: { label: 'Excused', color: 'text-blue-700', bg: 'bg-blue-100 hover:bg-blue-200' },
}

const DAY_STATUS_COLORS: Record<AttendanceStatus | 'WEEKEND' | 'NONE', string> = {
  PRESENT: 'bg-green-500 text-white',
  ABSENT: 'bg-red-500 text-white',
  LATE: 'bg-yellow-400 text-white',
  EXCUSED: 'bg-blue-400 text-white',
  WEEKEND: 'bg-gray-100 text-gray-400',
  NONE: 'bg-gray-50 text-gray-300',
}

// ─────────────────────────────────────────────────────────────
// Shared hooks
// ─────────────────────────────────────────────────────────────

function useClasses(schoolId: string | null | undefined, academicYearId: string | null | undefined) {
  return useQuery({
    queryKey: ['classes', schoolId, academicYearId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('id, name, display_order')
        .eq('school_id', schoolId!)
        .eq('academic_year_id', academicYearId!)
        .order('display_order')
      if (error) throw error
      return data ?? []
    },
    enabled: !!schoolId && !!academicYearId,
  })
}

function useSections(schoolId: string | null | undefined, classId: string | null) {
  return useQuery({
    queryKey: ['sections', schoolId, classId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sections')
        .select('id, name')
        .eq('school_id', schoolId!)
        .eq('class_id', classId!)
        .order('name')
      if (error) throw error
      return data ?? []
    },
    enabled: !!schoolId && !!classId,
  })
}

function useStudentsForSection(schoolId: string | null | undefined, sectionId: string | null, academicYearId: string | null | undefined) {
  return useQuery({
    queryKey: ['students-section', schoolId, sectionId, academicYearId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_enrollments')
        .select('student_id, roll_number, students(id, first_name, last_name, photo_url)')
        .eq('school_id', schoolId!)
        .eq('section_id', sectionId!)
        .eq('academic_year_id', academicYearId!)
        .eq('status', 'ACTIVE')
        .order('roll_number')
      if (error) throw error
      return data ?? []
    },
    enabled: !!schoolId && !!sectionId && !!academicYearId,
  })
}

// ─────────────────────────────────────────────────────────────
// Teacher: Mark Attendance
// ─────────────────────────────────────────────────────────────

function MarkAttendanceView() {
  const { schoolId, profile } = useAuth()
  const { data: academicYear } = useCurrentAcademicYear()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const [selectedClassId, setSelectedClassId] = useState<string | null>(null)
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState(TODAY)
  const [statusMap, setStatusMap] = useState<Record<string, AttendanceStatus>>({})

  const { data: classes = [] } = useClasses(schoolId, academicYear?.id)
  const { data: sections = [] } = useSections(schoolId, selectedClassId)
  const { data: students = [], isLoading: studentsLoading } = useStudentsForSection(
    schoolId, selectedSectionId, academicYear?.id
  )

  const { data: existingAttendance } = useQuery({
    queryKey: ['attendance-date', schoolId, selectedClassId, selectedSectionId, selectedDate, academicYear?.id],
    queryFn: async () => {
      const records = await getAttendanceForDate(
        schoolId!, selectedClassId!, selectedSectionId!, selectedDate, academicYear!.id
      )
      const map: Record<string, AttendanceStatus> = {}
      records.forEach((r) => { map[r.student_id] = r.status })
      return map
    },
    enabled: !!schoolId && !!selectedClassId && !!selectedSectionId && !!selectedDate && !!academicYear?.id,
  })

  useEffect(() => {
    if (existingAttendance) {
      setStatusMap(existingAttendance)
    }
  }, [existingAttendance])

  const mutation = useMutation({
    mutationFn: async () => {
      const records = students.map((enrollment) => {
        const student = Array.isArray(enrollment.students) ? enrollment.students[0] : enrollment.students
        return {
          school_id: schoolId!,
          academic_year_id: academicYear!.id,
          student_id: enrollment.student_id,
          class_id: selectedClassId!,
          section_id: selectedSectionId!,
          attendance_date: selectedDate,
          status: statusMap[enrollment.student_id] ?? 'PRESENT',
          marked_by: profile?.id ?? null,
        }
      })
      return upsertAttendance(records)
    },
    onSuccess: () => {
      toast({ title: 'Attendance saved successfully' })
      queryClient.invalidateQueries({ queryKey: ['attendance-date'] })
    },
    onError: (err: Error) => {
      toast({ title: 'Error saving attendance', description: err.message, variant: 'destructive' })
    },
  })

  const isFutureDate = selectedDate > TODAY

  function markAllPresent() {
    const map: Record<string, AttendanceStatus> = {}
    students.forEach((e) => { map[e.student_id] = 'PRESENT' })
    setStatusMap(map)
  }

  function setStudentStatus(studentId: string, status: AttendanceStatus) {
    setStatusMap((prev) => ({ ...prev, [studentId]: status }))
  }

  const counts = useMemo(() => {
    const c = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 }
    Object.values(statusMap).forEach((s) => { c[s] = (c[s] ?? 0) + 1 })
    return c
  }, [statusMap])

  return (
    <div className="space-y-6">
      {/* Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="text-sm font-medium mb-1 block">Class</label>
          <Select
            value={selectedClassId ?? ''}
            onValueChange={(v) => { setSelectedClassId(v); setSelectedSectionId(null); setStatusMap({}) }}
          >
            <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
            <SelectContent>
              {classes.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Section</label>
          <Select
            value={selectedSectionId ?? ''}
            onValueChange={(v) => { setSelectedSectionId(v); setStatusMap({}) }}
            disabled={!selectedClassId}
          >
            <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
            <SelectContent>
              {sections.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Date</label>
          <input
            type="date"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={selectedDate}
            max={TODAY}
            onChange={(e) => { setSelectedDate(e.target.value); setStatusMap({}) }}
          />
        </div>
      </div>

      {isFutureDate && (
        <div className="rounded-md bg-yellow-50 border border-yellow-200 p-3 text-sm text-yellow-800">
          Cannot mark attendance for a future date.
        </div>
      )}

      {selectedClassId && selectedSectionId && !isFutureDate && (
        <>
          {/* Summary + Mark All */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-3 flex-wrap">
              {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as AttendanceStatus[]).map((s) => (
                <span key={s} className={cn('text-sm font-medium px-2 py-1 rounded', STATUS_CONFIG[s].bg, STATUS_CONFIG[s].color)}>
                  {STATUS_CONFIG[s].label}: {counts[s]}
                </span>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={markAllPresent} disabled={studentsLoading}>
              <CheckCircle2 className="mr-2 h-4 w-4" /> Mark All Present
            </Button>
          </div>

          {/* Student list */}
          {studentsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : students.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No active students found in this section.</div>
          ) : (
            <div className="space-y-2">
              {students.map((enrollment) => {
                const student = Array.isArray(enrollment.students) ? enrollment.students[0] : enrollment.students
                const currentStatus = statusMap[enrollment.student_id] ?? 'PRESENT'
                return (
                  <div
                    key={enrollment.student_id}
                    className="flex items-center gap-4 p-3 rounded-lg border bg-card"
                  >
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage src={student?.photo_url ?? undefined} />
                      <AvatarFallback>
                        {student?.first_name?.[0]}{student?.last_name?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {student?.first_name} {student?.last_name}
                      </p>
                      <p className="text-xs text-muted-foreground">Roll: {enrollment.roll_number ?? '—'}</p>
                    </div>
                    <div className="flex gap-1 flex-wrap justify-end">
                      {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as AttendanceStatus[]).map((s) => (
                        <button
                          key={s}
                          onClick={() => setStudentStatus(enrollment.student_id, s)}
                          className={cn(
                            'px-2 py-1 rounded text-xs font-medium transition-all border',
                            currentStatus === s
                              ? cn(STATUS_CONFIG[s].bg, STATUS_CONFIG[s].color, 'ring-2 ring-offset-1 border-transparent')
                              : 'border-input bg-background text-muted-foreground hover:bg-accent'
                          )}
                        >
                          {STATUS_CONFIG[s].label}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {students.length > 0 && (
            <div className="flex justify-end pt-2">
              <Button
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending}
                className="min-w-[140px]"
              >
                {mutation.isPending ? 'Saving…' : 'Submit Attendance'}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Teacher/Admin: View Attendance
// ─────────────────────────────────────────────────────────────

function ViewAttendanceGrid() {
  const { schoolId } = useAuth()
  const { data: academicYear } = useCurrentAcademicYear()

  const [selectedClassId, setSelectedClassId] = useState<string | null>(null)
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)
  const [fromDate, setFromDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'))
  const [toDate, setToDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'))

  const { data: classes = [] } = useClasses(schoolId, academicYear?.id)
  const { data: sections = [] } = useSections(schoolId, selectedClassId)
  const { data: students = [] } = useStudentsForSection(schoolId, selectedSectionId, academicYear?.id)

  const { data: attendanceData = [] } = useQuery({
    queryKey: ['attendance-range', schoolId, selectedClassId, selectedSectionId, fromDate, toDate, academicYear?.id],
    queryFn: () =>
      getAttendanceDateRange(
        schoolId!, selectedClassId!, selectedSectionId!, fromDate, toDate, academicYear!.id
      ),
    enabled: !!schoolId && !!selectedClassId && !!selectedSectionId && !!academicYear?.id,
  })

  const dates = useMemo(() => {
    try {
      return eachDayOfInterval({ start: parseISO(fromDate), end: parseISO(toDate) })
    } catch {
      return []
    }
  }, [fromDate, toDate])

  const attendanceMap = useMemo(() => {
    const map: Record<string, Record<string, AttendanceStatus>> = {}
    attendanceData.forEach((r) => {
      if (!map[r.student_id]) map[r.student_id] = {}
      map[r.student_id][r.attendance_date] = r.status
    })
    return map
  }, [attendanceData])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select value={selectedClassId ?? ''} onValueChange={(v) => { setSelectedClassId(v); setSelectedSectionId(null) }}>
          <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
          <SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={selectedSectionId ?? ''} onValueChange={setSelectedSectionId} disabled={!selectedClassId}>
          <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
          <SelectContent>{sections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
        </Select>
        <input type="date" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        <input type="date" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={toDate} onChange={(e) => setToDate(e.target.value)} />
      </div>

      {selectedSectionId && students.length > 0 && (
        <div className="overflow-x-auto rounded-lg border">
          <table className="text-sm w-full">
            <thead>
              <tr className="bg-muted/50">
                <th className="sticky left-0 bg-muted/50 text-left px-3 py-2 font-medium min-w-[160px]">Student</th>
                {dates.map((d) => (
                  <th key={d.toISOString()} className={cn('px-2 py-2 font-medium text-center min-w-[40px]', isWeekend(d) && 'text-muted-foreground')}>
                    <div className="text-xs">{format(d, 'EEE')}</div>
                    <div>{format(d, 'd')}</div>
                  </th>
                ))}
                <th className="px-3 py-2 font-medium text-center">P</th>
                <th className="px-3 py-2 font-medium text-center">A</th>
                <th className="px-3 py-2 font-medium text-center">L</th>
                <th className="px-3 py-2 font-medium text-center">E</th>
                <th className="px-3 py-2 font-medium text-center">%</th>
              </tr>
            </thead>
            <tbody>
              {students.map((enrollment) => {
                const student = Array.isArray(enrollment.students) ? enrollment.students[0] : enrollment.students
                const studentMap = attendanceMap[enrollment.student_id] ?? {}
                const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 }
                let workingDays = 0
                dates.forEach((d) => {
                  if (!isWeekend(d)) {
                    workingDays++
                    const dateStr = format(d, 'yyyy-MM-dd')
                    const s = studentMap[dateStr]
                    if (s) counts[s]++
                  }
                })
                const pct = workingDays > 0 ? Math.round(((counts.PRESENT + counts.LATE) / workingDays) * 100) : 0

                return (
                  <tr key={enrollment.student_id} className="border-t hover:bg-muted/30">
                    <td className="sticky left-0 bg-background px-3 py-2 font-medium">
                      {student?.first_name} {student?.last_name}
                      <div className="text-xs text-muted-foreground">Roll: {enrollment.roll_number ?? '—'}</div>
                    </td>
                    {dates.map((d) => {
                      const dateStr = format(d, 'yyyy-MM-dd')
                      const status: string = isWeekend(d) ? 'WEEKEND' : (studentMap[dateStr] ?? 'NONE')
                      return (
                        <td key={d.toISOString()} className="px-1 py-2 text-center">
                          <span className={cn('inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium', DAY_STATUS_COLORS[status as keyof typeof DAY_STATUS_COLORS])}>
                            {status === 'WEEKEND' ? '—' : status === 'NONE' ? '?' : (status as string)[0]}
                          </span>
                        </td>
                      )
                    })}
                    <td className="px-3 py-2 text-center text-green-700 font-medium">{counts.PRESENT}</td>
                    <td className="px-3 py-2 text-center text-red-600 font-medium">{counts.ABSENT}</td>
                    <td className="px-3 py-2 text-center text-yellow-600 font-medium">{counts.LATE}</td>
                    <td className="px-3 py-2 text-center text-blue-600 font-medium">{counts.EXCUSED}</td>
                    <td className={cn('px-3 py-2 text-center font-semibold', pct >= 75 ? 'text-green-600' : 'text-red-600')}>{pct}%</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedSectionId && students.length === 0 && (
        <div className="text-center py-10 text-muted-foreground">No students found in this section.</div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Admin/Principal: Summary & Chart
// ─────────────────────────────────────────────────────────────

function AdminSummaryView() {
  const { schoolId } = useAuth()
  const { data: academicYear } = useCurrentAcademicYear()

  const { data: todayStats } = useQuery({
    queryKey: ['attendance-today-stats', schoolId, academicYear?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance')
        .select('status, class_id')
        .eq('school_id', schoolId!)
        .eq('attendance_date', TODAY)
        .eq('academic_year_id', academicYear!.id)
      if (error) throw error
      const counts = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 }
      const classMap: Record<string, typeof counts> = {};
      (data ?? []).forEach((r) => {
        counts[r.status as unknown as AttendanceStatus]++
        if (!classMap[r.class_id]) classMap[r.class_id] = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 }
        classMap[r.class_id][r.status as unknown as AttendanceStatus]++
      })
      return { counts, classMap, total: (data ?? []).length }
    },
    enabled: !!schoolId && !!academicYear?.id,
  })

  const { data: classes = [] } = useClasses(schoolId, academicYear?.id)

  const chartData = useMemo(() => {
    if (!todayStats || !classes.length) return []
    return classes.map((c) => {
      const s = todayStats.classMap[c.id] ?? { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 }
      return { name: c.name, Present: s.PRESENT, Absent: s.ABSENT, Late: s.LATE, Excused: s.EXCUSED }
    }).filter((d) => d.Present + d.Absent + d.Late + d.Excused > 0)
  }, [todayStats, classes])

  const total = todayStats?.total ?? 0
  const present = todayStats?.counts.PRESENT ?? 0
  const pct = total > 0 ? Math.round((present / total) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Today's Total", value: total, color: 'text-blue-600' },
          { label: 'Present', value: todayStats?.counts.PRESENT ?? 0, color: 'text-green-600' },
          { label: 'Absent', value: todayStats?.counts.ABSENT ?? 0, color: 'text-red-600' },
          { label: 'Attendance %', value: `${pct}%`, color: pct >= 75 ? 'text-green-600' : 'text-red-600' },
        ].map((card) => (
          <Card key={card.label}>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{card.label}</p>
              <p className={cn('text-3xl font-bold mt-1', card.color)}>{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Today's Class-wise Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Present" fill="#22c55e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Absent" fill="#ef4444" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Late" fill="#eab308" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <ViewAttendanceGrid />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Student: Own Attendance Calendar
// ─────────────────────────────────────────────────────────────

function StudentAttendanceView() {
  const { schoolId, profile } = useAuth()
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'))

  const monthStart = `${month}-01`
  const monthEnd = format(endOfMonth(new Date(monthStart)), 'yyyy-MM-dd')

  const { data: studentRecord } = useQuery({
    queryKey: ['student-by-user', profile?.id, schoolId],
    queryFn: async () => {
      const { data } = await supabase
        .from('students')
        .select('id')
        .eq('school_id', schoolId!)
        .limit(1)
        .single()
      return data
    },
    enabled: !!schoolId && !!profile?.id,
  })

  const studentId = studentRecord?.id

  const { data: records = [] } = useQuery({
    queryKey: ['student-attendance', studentId, schoolId, monthStart, monthEnd],
    queryFn: () => getStudentAttendanceSummary(studentId!, schoolId!, monthStart, monthEnd),
    enabled: !!studentId && !!schoolId,
  })

  const statusByDate = useMemo(() => {
    const map: Record<string, AttendanceStatus> = {}
    records.forEach((r) => { map[r.attendance_date] = r.status })
    return map
  }, [records])

  const days = useMemo(() => {
    try {
      return eachDayOfInterval({ start: parseISO(monthStart), end: parseISO(monthEnd) })
    } catch { return [] }
  }, [monthStart, monthEnd])

  const counts = useMemo(() => {
    const c = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0, total: 0 }
    records.forEach((r) => {
      c[r.status as keyof typeof c]++
      c.total++
    })
    return c
  }, [records])

  const pct = counts.total > 0 ? Math.round(((counts.PRESENT + counts.LATE) / counts.total) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Present</p><p className="text-2xl font-bold text-green-600">{counts.PRESENT}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Absent</p><p className="text-2xl font-bold text-red-600">{counts.ABSENT}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Late</p><p className="text-2xl font-bold text-yellow-600">{counts.LATE}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Attendance %</p><p className={cn('text-2xl font-bold', pct >= 75 ? 'text-green-600' : 'text-red-600')}>{pct}%</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base">Monthly Calendar</CardTitle>
          <input
            type="month"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-xs font-medium text-center text-muted-foreground py-1">{d}</div>
            ))}
          </div>
          {/* Empty cells for first week */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: days[0]?.getDay() ?? 0 }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {days.map((d) => {
              const dateStr = format(d, 'yyyy-MM-dd')
              const status = isWeekend(d) ? 'WEEKEND' : (statusByDate[dateStr] ?? 'NONE')
              return (
                <div
                  key={dateStr}
                  className={cn(
                    'aspect-square rounded-md flex items-center justify-center text-xs font-medium',
                    DAY_STATUS_COLORS[status as keyof typeof DAY_STATUS_COLORS]
                  )}
                  title={status}
                >
                  {format(d, 'd')}
                </div>
              )
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 mt-4">
            {[
              { status: 'PRESENT', label: 'Present' },
              { status: 'ABSENT', label: 'Absent' },
              { status: 'LATE', label: 'Late' },
              { status: 'EXCUSED', label: 'Excused' },
              { status: 'WEEKEND', label: 'Weekend' },
            ].map(({ status, label }) => (
              <div key={status} className="flex items-center gap-1.5">
                <div className={cn('w-4 h-4 rounded', DAY_STATUS_COLORS[status as keyof typeof DAY_STATUS_COLORS])} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────

export default function AttendancePage() {
  const { role } = useAuth()
  const isTeacher = role === 'TEACHER'
  const isStudent = role === 'STUDENT'
  const isAdmin = role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL'

  if (isStudent) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarDays className="h-6 w-6" /> My Attendance
          </h1>
          <p className="text-muted-foreground mt-1">Track your attendance record</p>
        </div>
        <StudentAttendanceView />
      </div>
    )
  }

  if (isTeacher) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6" /> Attendance
          </h1>
          <p className="text-muted-foreground mt-1">Mark and view student attendance</p>
        </div>
        <Tabs defaultValue="mark">
          <TabsList className="mb-4">
            <TabsTrigger value="mark">
              <CheckCircle2 className="mr-2 h-4 w-4" /> Mark Attendance
            </TabsTrigger>
            <TabsTrigger value="view">
              <FileText className="mr-2 h-4 w-4" /> View Attendance
            </TabsTrigger>
          </TabsList>
          <TabsContent value="mark"><MarkAttendanceView /></TabsContent>
          <TabsContent value="view"><ViewAttendanceGrid /></TabsContent>
        </Tabs>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="h-6 w-6" /> Attendance
        </h1>
        <p className="text-muted-foreground mt-1">Monitor and manage school attendance</p>
      </div>
      <Tabs defaultValue="summary">
        <TabsList className="mb-4">
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="mark">Mark Attendance</TabsTrigger>
          <TabsTrigger value="view">View by Class</TabsTrigger>
        </TabsList>
        <TabsContent value="summary"><AdminSummaryView /></TabsContent>
        <TabsContent value="mark"><MarkAttendanceView /></TabsContent>
        <TabsContent value="view"><ViewAttendanceGrid /></TabsContent>
      </Tabs>
    </div>
  )
}
