import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, User, BookOpen, Clock, Users } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { getTeacherById, getTeacherAssignments, getTeacherTimetable } from '@/services/teachers'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { supabase } from '@/lib/supabase'
import { getInitials, formatDate } from '@/lib/utils'
import type { DayOfWeek } from '@/types/database'

const DAY_ORDER: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']

type TimetableRow = {
  id: string
  day_of_week: DayOfWeek
  start_time: string
  end_time: string
  room: string | null
  classes: { id: string; name: string } | null
  sections: { id: string; name: string } | null
  subjects: { id: string; name: string; code: string } | null
}

type AssignmentRow = {
  id: string
  created_at: string
  classes: { id: string; name: string } | null
  sections: { id: string; name: string } | null
  subjects: { id: string; name: string; code: string; subject_type: string } | null
  academic_years: { id: string; name: string } | null
}

export default function TeacherDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { schoolId } = useAuth()
  const { data: currentYear } = useCurrentAcademicYear()

  const { data: teacher, isLoading } = useQuery({
    queryKey: ['teacher', id],
    queryFn: () => getTeacherById(id!),
    enabled: !!id,
  })

  const { data: assignments = [], isLoading: assignmentsLoading } = useQuery({
    queryKey: ['teacher-assignments', id, currentYear?.id],
    queryFn: () => getTeacherAssignments(id!, currentYear!.id),
    enabled: !!id && !!currentYear?.id,
  })

  const { data: timetable = [], isLoading: timetableLoading } = useQuery({
    queryKey: ['teacher-timetable', id, schoolId, currentYear?.id],
    queryFn: () => getTeacherTimetable(id!, schoolId!, currentYear!.id),
    enabled: !!id && !!schoolId && !!currentYear?.id,
  })

  // Students in teacher's classes
  const { data: enrollments = [], isLoading: studentsLoading } = useQuery({
    queryKey: ['teacher-students', id, schoolId, currentYear?.id],
    queryFn: async () => {
      const assignmentRows = assignments as unknown as AssignmentRow[]
      if (!assignmentRows.length || !schoolId || !currentYear?.id) return []

      // Get unique class/section pairs
      const pairs = assignmentRows.map((a) => ({
        class_id: a.classes?.id,
        section_id: a.sections?.id,
      })).filter((p) => p.class_id && p.section_id)

      if (!pairs.length) return []

      const { data, error } = await supabase
        .from('student_enrollments')
        .select(`
          id, roll_number, class_id, section_id,
          students ( id, admission_number, first_name, last_name, gender, photo_url ),
          classes ( id, name ),
          sections ( id, name )
        `)
        .eq('school_id', schoolId)
        .eq('academic_year_id', currentYear.id)
        .eq('status', 'ACTIVE')

      if (error) throw error

      return (data ?? []).filter((e) =>
        pairs.some((p) => p.class_id === (e as { class_id: string }).class_id && p.section_id === (e as { section_id: string }).section_id)
      )
    },
    enabled: (assignments as unknown as AssignmentRow[]).length > 0 && !!schoolId && !!currentYear?.id,
  })

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!teacher) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Teacher not found.</p>
        <Button variant="ghost" className="mt-4" onClick={() => navigate('/teachers')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Teachers
        </Button>
      </div>
    )
  }

  const profile = teacher.profiles as unknown as { full_name: string; email: string; phone: string | null; avatar_url: string | null } | null
  const name = profile?.full_name ?? teacher.employee_id

  // Group timetable by day
  const timetableByDay: Partial<Record<DayOfWeek, TimetableRow[]>> = {}
  for (const entry of (timetable as unknown as TimetableRow[])) {
    if (!timetableByDay[entry.day_of_week]) timetableByDay[entry.day_of_week] = []
    timetableByDay[entry.day_of_week]!.push(entry)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/teachers')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-4 flex-1">
          <Avatar className="h-14 w-14">
            <AvatarImage src={profile?.avatar_url ?? undefined} />
            <AvatarFallback className="text-lg">{getInitials(name)}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-xl font-bold">{name}</h1>
            <p className="text-sm text-muted-foreground">{teacher.employee_id} · {teacher.department ?? 'No Department'}</p>
          </div>
          <Badge variant={teacher.status === 'ACTIVE' ? 'success' : 'secondary'} className="ml-auto">
            {teacher.status}
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile"><User className="mr-1.5 h-3.5 w-3.5" />Profile</TabsTrigger>
          <TabsTrigger value="assignments"><BookOpen className="mr-1.5 h-3.5 w-3.5" />Classes & Subjects</TabsTrigger>
          <TabsTrigger value="timetable"><Clock className="mr-1.5 h-3.5 w-3.5" />Timetable</TabsTrigger>
          <TabsTrigger value="students"><Users className="mr-1.5 h-3.5 w-3.5" />Students</TabsTrigger>
        </TabsList>

        {/* ── Profile ── */}
        <TabsContent value="profile">
          <Card>
            <CardHeader><CardTitle className="text-base">Professional Details</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                {[
                  { label: 'Employee ID', value: teacher.employee_id },
                  { label: 'Designation', value: teacher.designation ?? '—' },
                  { label: 'Department', value: teacher.department ?? '—' },
                  { label: 'Qualification', value: teacher.qualification ?? '—' },
                  { label: 'Joining Date', value: teacher.joining_date ? formatDate(teacher.joining_date) : '—' },
                  { label: 'Email', value: profile?.email ?? '—' },
                  { label: 'Phone', value: profile?.phone ?? '—' },
                  { label: 'Status', value: teacher.status },
                ].map((item) => (
                  <div key={item.label}>
                    <dt className="text-xs text-muted-foreground">{item.label}</dt>
                    <dd className="text-sm font-medium mt-0.5">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Assignments ── */}
        <TabsContent value="assignments">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Assigned Classes &amp; Subjects — {currentYear?.name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {assignmentsLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : (assignments as unknown as AssignmentRow[]).length === 0 ? (
                <p className="text-sm text-muted-foreground">No assignments for this academic year.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Class</TableHead>
                      <TableHead>Section</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Type</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(assignments as unknown as AssignmentRow[]).map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.classes?.name ?? '—'}</TableCell>
                        <TableCell>{a.sections?.name ?? '—'}</TableCell>
                        <TableCell>
                          <span className="font-medium">{a.subjects?.name}</span>
                          <span className="ml-1.5 text-xs text-muted-foreground">({a.subjects?.code})</span>
                        </TableCell>
                        <TableCell>
                          {a.subjects?.subject_type && (
                            <Badge variant="outline" className="text-xs">{a.subjects.subject_type}</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Timetable ── */}
        <TabsContent value="timetable">
          <Card>
            <CardHeader><CardTitle className="text-base">Weekly Timetable — {currentYear?.name}</CardTitle></CardHeader>
            <CardContent>
              {timetableLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : (timetable as unknown as TimetableRow[]).length === 0 ? (
                <p className="text-sm text-muted-foreground">No timetable entries found.</p>
              ) : (
                <div className="space-y-4">
                  {DAY_ORDER.filter((day) => timetableByDay[day]?.length).map((day) => (
                    <div key={day}>
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">{day}</h4>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {timetableByDay[day]!.map((entry) => (
                          <div key={entry.id} className="rounded-md border p-3 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">{entry.subjects?.name}</span>
                              <span className="text-xs font-mono text-muted-foreground">{entry.start_time}–{entry.end_time}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {entry.classes?.name} – {entry.sections?.name}
                              {entry.room ? ` · Room ${entry.room}` : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Students ── */}
        <TabsContent value="students">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Students in Assigned Classes — {currentYear?.name}</CardTitle>
            </CardHeader>
            <CardContent>
              {studentsLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : enrollments.length === 0 ? (
                <p className="text-sm text-muted-foreground">No students found in assigned classes.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Admission No.</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Section</TableHead>
                      <TableHead>Roll No.</TableHead>
                      <TableHead>Gender</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {enrollments.slice(0, 100).map((e, i) => {
                      const s = (e as unknown as { students: { id: string; admission_number: string; first_name: string; last_name: string; gender: string | null; photo_url: string | null } | null }).students
                      const cls = (e as unknown as { classes: { name: string } | null }).classes
                      const sec = (e as unknown as { sections: { name: string } | null }).sections
                      const roll = (e as unknown as { roll_number: string | null }).roll_number
                      if (!s) return null
                      const name = `${s.first_name} ${s.last_name}`
                      return (
                        <TableRow key={i}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-7 w-7">
                                <AvatarImage src={s.photo_url ?? undefined} />
                                <AvatarFallback className="text-xs">{getInitials(name)}</AvatarFallback>
                              </Avatar>
                              <span className="text-sm font-medium">{name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{s.admission_number}</TableCell>
                          <TableCell>{cls?.name ?? '—'}</TableCell>
                          <TableCell>{sec?.name ?? '—'}</TableCell>
                          <TableCell>{roll ?? '—'}</TableCell>
                          <TableCell className="text-sm capitalize">{s.gender?.toLowerCase() ?? '—'}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
              {enrollments.length > 100 && (
                <p className="text-xs text-muted-foreground mt-3">Showing first 100 of {enrollments.length} students.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
