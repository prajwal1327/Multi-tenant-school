import { useState, useMemo, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Save, FileText, TrendingUp } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/useToast'
import { getExams, getExamSubjects, saveMarks, getMarksForExamSubject, getStudentReport, calculateGrade } from '@/services/exams'

// ─────────────────────────────────────────────────────────────
// Grade badge
// ─────────────────────────────────────────────────────────────

const GRADE_COLORS: Record<string, string> = {
  'A+': 'bg-emerald-100 text-emerald-800',
  'A': 'bg-green-100 text-green-800',
  'B+': 'bg-teal-100 text-teal-800',
  'B': 'bg-blue-100 text-blue-800',
  'C': 'bg-yellow-100 text-yellow-800',
  'D': 'bg-orange-100 text-orange-800',
  'F': 'bg-red-100 text-red-800',
}

function GradeBadge({ grade }: { grade: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold', GRADE_COLORS[grade] ?? 'bg-gray-100 text-gray-700')}>
      {grade}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────
// Teacher: Enter Marks
// ─────────────────────────────────────────────────────────────

function TeacherMarksEntry() {
  const { schoolId, profile } = useAuth()
  const { data: academicYear } = useCurrentAcademicYear()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const [selectedExamId, setSelectedExamId] = useState<string | null>(null)
  const [selectedExamSubjectId, setSelectedExamSubjectId] = useState<string | null>(null)
  const [marksState, setMarksState] = useState<Record<string, { marks: string; remarks: string }>>({})

  // Teacher's assignments → which subjects they can mark
  const { data: assignments = [] } = useQuery({
    queryKey: ['teacher-assignments', schoolId, profile?.id, academicYear?.id],
    queryFn: async () => {
      const { data: teacher } = await supabase
        .from('teachers')
        .select('id')
        .eq('school_id', schoolId!)
        .eq('user_id', profile!.id)
        .single()
      if (!teacher) return []
      const { data, error } = await supabase
        .from('teacher_assignments')
        .select('id, class_id, section_id, subject_id, classes(name), sections(name), subjects(name)')
        .eq('school_id', schoolId!)
        .eq('academic_year_id', academicYear!.id)
        .eq('teacher_id', teacher.id)
      if (error) throw error
      return data ?? []
    },
    enabled: !!schoolId && !!profile?.id && !!academicYear?.id,
  })

  const { data: exams = [] } = useQuery({
    queryKey: ['exams', schoolId, academicYear?.id],
    queryFn: () => getExams(schoolId!, academicYear!.id),
    enabled: !!schoolId && !!academicYear?.id,
  })

  const { data: examSubjects = [] } = useQuery({
    queryKey: ['exam-subjects', selectedExamId],
    queryFn: () => getExamSubjects(selectedExamId!),
    enabled: !!selectedExamId,
  })

  // Filter exam subjects to those assigned to this teacher
  const assignedSubjectIds = new Set(assignments.map((a: any) => a.subject_id))
  const assignedClassIds = new Set(assignments.map((a: any) => a.class_id))
  const filteredExamSubjects = examSubjects.filter(
    (es: any) => assignedSubjectIds.has(es.subject_id) && assignedClassIds.has(es.class_id)
  )

  const selectedExamSubject = filteredExamSubjects.find((es: any) => es.id === selectedExamSubjectId)

  // Students for the selected exam subject
  const { data: students = [] } = useQuery({
    queryKey: ['students-for-marks', schoolId, selectedExamSubject?.class_id, academicYear?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_enrollments')
        .select('student_id, roll_number, students(id, first_name, last_name)')
        .eq('school_id', schoolId!)
        .eq('class_id', selectedExamSubject!.class_id)
        .eq('academic_year_id', academicYear!.id)
        .eq('status', 'ACTIVE')
        .order('roll_number')
      if (error) throw error
      return data ?? []
    },
    enabled: !!schoolId && !!selectedExamSubject?.class_id && !!academicYear?.id,
  })

  // Existing marks
  const { data: existingMarks = [] } = useQuery({
    queryKey: ['marks', selectedExamId, selectedExamSubjectId, schoolId],
    queryFn: () => getMarksForExamSubject(selectedExamId!, selectedExamSubjectId!, schoolId!),
    enabled: !!selectedExamId && !!selectedExamSubjectId && !!schoolId,
  })

  useEffect(() => {
    if (existingMarks.length > 0) {
      const state: Record<string, { marks: string; remarks: string }> = {}
      existingMarks.forEach((m: any) => {
        state[m.student_id] = { marks: m.marks !== null ? String(m.marks) : '', remarks: m.remarks ?? '' }
      })
      setMarksState(state)
    }
  }, [existingMarks])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const maxMarks = selectedExamSubject?.max_marks ?? 100
      const records = students.map((enrollment: any) => {
        const s = marksState[enrollment.student_id]
        const marksVal = s?.marks !== '' && s?.marks !== undefined ? Number(s.marks) : null
        return {
          school_id: schoolId!,
          exam_id: selectedExamId!,
          exam_subject_id: selectedExamSubjectId!,
          student_id: enrollment.student_id,
          marks: marksVal,
          grade: marksVal !== null ? calculateGrade(marksVal, maxMarks) : null,
          remarks: s?.remarks ?? null,
          entered_by: profile?.id ?? null,
        }
      })
      return saveMarks(records)
    },
    onSuccess: () => {
      toast({ title: 'Marks saved successfully' })
      queryClient.invalidateQueries({ queryKey: ['marks', selectedExamId, selectedExamSubjectId] })
    },
    onError: (err: Error) => {
      toast({ title: 'Error saving marks', description: err.message, variant: 'destructive' })
    },
  })

  function setStudentMarks(studentId: string, field: 'marks' | 'remarks', value: string) {
    setMarksState((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] ?? { marks: '', remarks: '' }), [field]: value },
    }))
  }

  const maxMarks = selectedExamSubject?.max_marks ?? 100

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium mb-1 block">Select Exam</label>
          <Select value={selectedExamId ?? ''} onValueChange={(v) => { setSelectedExamId(v); setSelectedExamSubjectId(null); setMarksState({}) }}>
            <SelectTrigger><SelectValue placeholder="Choose exam" /></SelectTrigger>
            <SelectContent>{exams.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Select Subject</label>
          <Select value={selectedExamSubjectId ?? ''} onValueChange={(v) => { setSelectedExamSubjectId(v); setMarksState({}) }} disabled={!selectedExamId}>
            <SelectTrigger><SelectValue placeholder="Choose subject" /></SelectTrigger>
            <SelectContent>
              {filteredExamSubjects.map((es: any) => (
                <SelectItem key={es.id} value={es.id}>
                  {es.subjects?.name} — {es.classes?.name} (Max: {es.max_marks})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedExamSubjectId && selectedExamSubject && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Max Marks: <strong>{selectedExamSubject.max_marks}</strong> &nbsp;|&nbsp; Passing: <strong>{selectedExamSubject.passing_marks}</strong>
            </p>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} size="sm">
              <Save className="mr-2 h-4 w-4" />
              {saveMutation.isPending ? 'Saving…' : 'Save All Marks'}
            </Button>
          </div>

          {students.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">No students found.</div>
          ) : (
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium">Roll No</th>
                    <th className="text-left px-4 py-2 font-medium">Student Name</th>
                    <th className="text-center px-4 py-2 font-medium">Marks (/ {maxMarks})</th>
                    <th className="text-center px-4 py-2 font-medium">Grade</th>
                    <th className="text-left px-4 py-2 font-medium">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((enrollment: any) => {
                    const student = Array.isArray(enrollment.students) ? enrollment.students[0] : enrollment.students
                    const current = marksState[enrollment.student_id] ?? { marks: '', remarks: '' }
                    const marksNum = current.marks !== '' ? Number(current.marks) : null
                    const grade = marksNum !== null ? calculateGrade(marksNum, maxMarks) : null
                    const isInvalid = marksNum !== null && (marksNum < 0 || marksNum > maxMarks)

                    return (
                      <tr key={enrollment.student_id} className="border-t hover:bg-muted/20">
                        <td className="px-4 py-2 text-muted-foreground">{enrollment.roll_number ?? '—'}</td>
                        <td className="px-4 py-2 font-medium">
                          {student?.first_name} {student?.last_name}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <Input
                            type="number"
                            min={0}
                            max={maxMarks}
                            value={current.marks}
                            onChange={(e) => setStudentMarks(enrollment.student_id, 'marks', e.target.value)}
                            className={cn('h-8 w-24 text-center mx-auto', isInvalid && 'border-red-500 focus-visible:ring-red-500')}
                            placeholder="—"
                          />
                          {isInvalid && <p className="text-xs text-red-600 mt-1">0–{maxMarks}</p>}
                        </td>
                        <td className="px-4 py-2 text-center">
                          {grade ? <GradeBadge grade={grade} /> : <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="px-4 py-2">
                          <Input
                            value={current.remarks}
                            onChange={(e) => setStudentMarks(enrollment.student_id, 'remarks', e.target.value)}
                            className="h-8 text-sm"
                            placeholder="Optional remarks"
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Admin: Marks Overview with Analytics
// ─────────────────────────────────────────────────────────────

function AdminMarksView() {
  const { schoolId } = useAuth()
  const { data: academicYear } = useCurrentAcademicYear()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const [selectedExamId, setSelectedExamId] = useState<string | null>(null)
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null)
  const [selectedExamSubjectId, setSelectedExamSubjectId] = useState<string | null>(null)

  const { data: exams = [] } = useQuery({
    queryKey: ['exams', schoolId, academicYear?.id],
    queryFn: () => getExams(schoolId!, academicYear!.id),
    enabled: !!schoolId && !!academicYear?.id,
  })

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId, academicYear?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('classes').select('id, name, display_order').eq('school_id', schoolId!).eq('academic_year_id', academicYear!.id).order('display_order')
      if (error) throw error
      return data ?? []
    },
    enabled: !!schoolId && !!academicYear?.id,
  })

  const { data: examSubjects = [] } = useQuery({
    queryKey: ['exam-subjects', selectedExamId],
    queryFn: () => getExamSubjects(selectedExamId!),
    enabled: !!selectedExamId,
  })

  const filteredExamSubjects = examSubjects.filter((es: any) => !selectedClassId || es.class_id === selectedClassId)

  const selectedES = filteredExamSubjects.find((es: any) => es.id === selectedExamSubjectId)

  const { data: students = [] } = useQuery({
    queryKey: ['students-for-marks', schoolId, selectedES?.class_id, academicYear?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('student_enrollments')
        .select('student_id, roll_number, students(id, first_name, last_name)')
        .eq('school_id', schoolId!)
        .eq('class_id', selectedES!.class_id)
        .eq('academic_year_id', academicYear!.id)
        .eq('status', 'ACTIVE')
        .order('roll_number')
      return data ?? []
    },
    enabled: !!schoolId && !!selectedES?.class_id && !!academicYear?.id,
  })

  const { data: existingMarks = [] } = useQuery({
    queryKey: ['marks', selectedExamId, selectedExamSubjectId, schoolId],
    queryFn: () => getMarksForExamSubject(selectedExamId!, selectedExamSubjectId!, schoolId!),
    enabled: !!selectedExamId && !!selectedExamSubjectId && !!schoolId,
  })

  const marksMap = useMemo(() => {
    const map: Record<string, any> = {}
    existingMarks.forEach((m: any) => { map[m.student_id] = m })
    return map
  }, [existingMarks])

  const analytics = useMemo(() => {
    if (!existingMarks.length || !selectedES) return null
    const valid = existingMarks.filter((m: any) => m.marks !== null).map((m: any) => m.marks as number)
    if (!valid.length) return null
    const avg = valid.reduce((a, b) => a + b, 0) / valid.length
    const highest = Math.max(...valid)
    const lowest = Math.min(...valid)
    const passing = valid.filter((m) => m >= selectedES.passing_marks).length
    const passPct = Math.round((passing / valid.length) * 100)
    const maxMarks = selectedES.max_marks
    const distribution = [
      { range: '0-35', count: valid.filter((m) => m < 0.35 * maxMarks).length },
      { range: '35-50', count: valid.filter((m) => m >= 0.35 * maxMarks && m < 0.5 * maxMarks).length },
      { range: '50-65', count: valid.filter((m) => m >= 0.5 * maxMarks && m < 0.65 * maxMarks).length },
      { range: '65-80', count: valid.filter((m) => m >= 0.65 * maxMarks && m < 0.8 * maxMarks).length },
      { range: '80-100', count: valid.filter((m) => m >= 0.8 * maxMarks).length },
    ]
    return { avg: avg.toFixed(1), highest, lowest, passPct, distribution }
  }, [existingMarks, selectedES])

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Select value={selectedExamId ?? ''} onValueChange={(v) => { setSelectedExamId(v); setSelectedExamSubjectId(null) }}>
          <SelectTrigger><SelectValue placeholder="Select exam" /></SelectTrigger>
          <SelectContent>{exams.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={selectedClassId ?? ''} onValueChange={(v) => { setSelectedClassId(v === 'all' ? null : v); setSelectedExamSubjectId(null) }}>
          <SelectTrigger><SelectValue placeholder="All classes" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={selectedExamSubjectId ?? ''} onValueChange={setSelectedExamSubjectId} disabled={!selectedExamId}>
          <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
          <SelectContent>
            {filteredExamSubjects.map((es: any) => (
              <SelectItem key={es.id} value={es.id}>
                {es.subjects?.name} — {es.classes?.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Class Average</p><p className="text-2xl font-bold">{analytics.avg}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Highest</p><p className="text-2xl font-bold text-green-600">{analytics.highest}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Lowest</p><p className="text-2xl font-bold text-red-600">{analytics.lowest}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Pass %</p><p className={cn('text-2xl font-bold', analytics.passPct >= 60 ? 'text-green-600' : 'text-red-600')}>{analytics.passPct}%</p></CardContent></Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">Marks Distribution</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={analytics.distribution} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} name="Students" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </>
      )}

      {selectedExamSubjectId && selectedES && students.length > 0 && (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Roll</th>
                <th className="text-left px-4 py-2 font-medium">Student</th>
                <th className="text-center px-4 py-2 font-medium">Marks / {selectedES.max_marks}</th>
                <th className="text-center px-4 py-2 font-medium">%</th>
                <th className="text-center px-4 py-2 font-medium">Grade</th>
                <th className="text-left px-4 py-2 font-medium">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {students.map((enrollment: any) => {
                const student = Array.isArray(enrollment.students) ? enrollment.students[0] : enrollment.students
                const mark = marksMap[enrollment.student_id]
                const pct = mark?.marks != null ? Math.round((mark.marks / selectedES.max_marks) * 100) : null
                return (
                  <tr key={enrollment.student_id} className="border-t hover:bg-muted/20">
                    <td className="px-4 py-2 text-muted-foreground">{enrollment.roll_number ?? '—'}</td>
                    <td className="px-4 py-2 font-medium">{student?.first_name} {student?.last_name}</td>
                    <td className="px-4 py-2 text-center">
                      {mark?.marks != null ? mark.marks : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {pct !== null ? <span className={pct >= 35 ? 'text-green-600' : 'text-red-600'}>{pct}%</span> : '—'}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {mark?.grade ? <GradeBadge grade={mark.grade} /> : '—'}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground text-xs">{mark?.remarks ?? '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Student: View own marks
// ─────────────────────────────────────────────────────────────

function StudentMarksView() {
  const { schoolId, profile } = useAuth()
  const { data: academicYear } = useCurrentAcademicYear()
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null)

  const { data: studentRecord } = useQuery({
    queryKey: ['student-by-user', profile?.id, schoolId],
    queryFn: async () => {
      const { data } = await supabase
        .from('students')
        .select('id, first_name, last_name, admission_number')
        .eq('school_id', schoolId!)
        .limit(1)
        .single()
      return data
    },
    enabled: !!schoolId && !!profile?.id,
  })

  const { data: exams = [] } = useQuery({
    queryKey: ['exams', schoolId, academicYear?.id],
    queryFn: () => getExams(schoolId!, academicYear!.id),
    enabled: !!schoolId && !!academicYear?.id,
  })

  const { data: report = [] } = useQuery({
    queryKey: ['student-report', studentRecord?.id, selectedExamId, schoolId],
    queryFn: () => getStudentReport(studentRecord!.id, selectedExamId!, schoolId!),
    enabled: !!studentRecord?.id && !!selectedExamId && !!schoolId,
  })

  const totals = useMemo(() => {
    let maxTotal = 0, obtained = 0
    report.forEach((r: any) => {
      maxTotal += r.exam_subjects?.max_marks ?? 0
      if (r.marks != null) obtained += r.marks
    })
    return { maxTotal, obtained, pct: maxTotal > 0 ? Math.round((obtained / maxTotal) * 100) : 0 }
  }, [report])

  return (
    <div className="space-y-5">
      <div className="max-w-xs">
        <label className="text-sm font-medium mb-1 block">Select Exam</label>
        <Select value={selectedExamId ?? ''} onValueChange={setSelectedExamId}>
          <SelectTrigger><SelectValue placeholder="Choose exam" /></SelectTrigger>
          <SelectContent>{exams.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {selectedExamId && (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Subject</th>
                <th className="text-center px-4 py-2 font-medium">Max Marks</th>
                <th className="text-center px-4 py-2 font-medium">Obtained</th>
                <th className="text-center px-4 py-2 font-medium">%</th>
                <th className="text-center px-4 py-2 font-medium">Grade</th>
                <th className="text-left px-4 py-2 font-medium">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {report.map((r: any) => {
                const maxM = r.exam_subjects?.max_marks ?? 0
                const pct = r.marks != null && maxM > 0 ? Math.round((r.marks / maxM) * 100) : null
                return (
                  <tr key={r.id} className="border-t hover:bg-muted/20">
                    <td className="px-4 py-2 font-medium">{r.exam_subjects?.subjects?.name ?? '—'}</td>
                    <td className="px-4 py-2 text-center">{maxM}</td>
                    <td className="px-4 py-2 text-center font-semibold">{r.marks ?? '—'}</td>
                    <td className="px-4 py-2 text-center">
                      {pct !== null ? <span className={pct >= 35 ? 'text-green-600' : 'text-red-600'}>{pct}%</span> : '—'}
                    </td>
                    <td className="px-4 py-2 text-center">{r.grade ? <GradeBadge grade={r.grade} /> : '—'}</td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{r.remarks ?? '—'}</td>
                  </tr>
                )
              })}
              {report.length > 0 && (
                <tr className="border-t bg-muted/30 font-semibold">
                  <td className="px-4 py-2">Total</td>
                  <td className="px-4 py-2 text-center">{totals.maxTotal}</td>
                  <td className="px-4 py-2 text-center">{totals.obtained}</td>
                  <td className="px-4 py-2 text-center">
                    <span className={totals.pct >= 35 ? 'text-green-600' : 'text-red-600'}>{totals.pct}%</span>
                  </td>
                  <td className="px-4 py-2 text-center"><GradeBadge grade={calculateGrade(totals.obtained, totals.maxTotal)} /></td>
                  <td />
                </tr>
              )}
              {report.length === 0 && (
                <tr><td colSpan={6} className="text-center py-10 text-muted-foreground">No marks available for this exam.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────

export default function MarksPage() {
  const { role } = useAuth()
  const isTeacher = role === 'TEACHER'
  const isStudent = role === 'STUDENT'

  if (isStudent) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2"><FileText className="h-6 w-6" /> My Marks</h1>
          <p className="text-muted-foreground mt-1">View your exam marks and grades</p>
        </div>
        <StudentMarksView />
      </div>
    )
  }

  if (isTeacher) {
    return (
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2"><FileText className="h-6 w-6" /> Enter Marks</h1>
          <p className="text-muted-foreground mt-1">Enter and manage student marks for your assigned subjects</p>
        </div>
        <TeacherMarksEntry />
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2"><TrendingUp className="h-6 w-6" /> Marks & Grades</h1>
        <p className="text-muted-foreground mt-1">View and manage exam marks across all classes</p>
      </div>
      <Tabs defaultValue="overview">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="entry">Marks Entry</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><AdminMarksView /></TabsContent>
        <TabsContent value="entry"><TeacherMarksEntry /></TabsContent>
      </Tabs>
    </div>
  )
}
