import { useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Printer, ArrowLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { calculateGrade, getStudentReport } from '@/services/exams'
import { getStudentAttendanceSummary } from '@/services/attendance'

const GRADE_COLORS: Record<string, string> = {
  'A+': 'text-emerald-700',
  'A': 'text-green-700',
  'B+': 'text-teal-700',
  'B': 'text-blue-700',
  'C': 'text-yellow-700',
  'D': 'text-orange-700',
  'F': 'text-red-700',
}

interface ReportCardProps {
  studentId: string
  examId: string
  schoolId: string
}

function ReportCardContent({ studentId, examId, schoolId }: ReportCardProps) {
  const { data: student } = useQuery({
    queryKey: ['student', studentId, schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select(`
          id, first_name, last_name, admission_number, date_of_birth, photo_url,
          student_enrollments(
            roll_number,
            classes(name),
            sections(name),
            academic_years(name)
          )
        `)
        .eq('id', studentId)
        .eq('school_id', schoolId)
        .single()
      if (error) throw error
      return data
    },
  })

  const { data: exam } = useQuery({
    queryKey: ['exam', examId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exams')
        .select('*, academic_years(name)')
        .eq('id', examId)
        .eq('school_id', schoolId)
        .single()
      if (error) throw error
      return data
    },
  })

  const { data: school } = useQuery({
    queryKey: ['school', schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schools')
        .select('name, logo_url, address, phone, email, board')
        .eq('id', schoolId)
        .single()
      if (error) throw error
      return data
    },
  })

  const { data: marks = [] } = useQuery({
    queryKey: ['student-report', studentId, examId, schoolId],
    queryFn: () => getStudentReport(studentId, examId, schoolId),
    enabled: !!studentId && !!examId && !!schoolId,
  })

  // Attendance summary — current month as proxy
  const currentYear = new Date().getFullYear()
  const fromDate = `${currentYear}-04-01`
  const toDate = format(new Date(), 'yyyy-MM-dd')

  const { data: attendanceRecords = [] } = useQuery({
    queryKey: ['student-attendance-summary', studentId, schoolId, fromDate, toDate],
    queryFn: () => getStudentAttendanceSummary(studentId, schoolId, fromDate, toDate),
    enabled: !!studentId && !!schoolId,
  })

  const enrollment = student?.student_enrollments?.[0]

  // Totals
  const totals = marks.reduce(
    (acc: { max: number; obtained: number }, m: any) => ({
      max: acc.max + (m.exam_subjects?.max_marks ?? 0),
      obtained: acc.obtained + (m.marks ?? 0),
    }),
    { max: 0, obtained: 0 }
  )
  const overallPct = totals.max > 0 ? Math.round((totals.obtained / totals.max) * 100) : 0
  const overallGrade = totals.max > 0 ? calculateGrade(totals.obtained, totals.max) : 'N/A'

  const attCounts = attendanceRecords.reduce(
    (acc: Record<string, number>, r: any) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc },
    {} as Record<string, number>
  )
  const totalDays = attendanceRecords.length
  const presentDays = (attCounts['PRESENT'] ?? 0) + (attCounts['LATE'] ?? 0)
  const attPct = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0

  const isLoading = !student || !exam || !school

  if (isLoading) {
    return (
      <div className="space-y-4 p-8">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    )
  }

  return (
    <div className="report-card bg-white p-8 max-w-[800px] mx-auto text-sm text-gray-900 print:p-4 print:max-w-none">
      {/* School Header */}
      <div className="school-header text-center border-b-2 border-gray-800 pb-4 mb-4">
        {school.logo_url && (
          <img src={school.logo_url} alt={school.name} className="h-16 mx-auto mb-2 object-contain" />
        )}
        <h1 className="text-2xl font-bold uppercase tracking-wide">{school.name}</h1>
        {school.address && <p className="text-xs text-gray-600 mt-1">{school.address}</p>}
        <div className="flex items-center justify-center gap-4 text-xs text-gray-500 mt-1">
          {school.phone && <span>Ph: {school.phone}</span>}
          {school.email && <span>Email: {school.email}</span>}
          {school.board && <span>Board: {school.board}</span>}
        </div>
      </div>

      {/* Report Card Title */}
      <div className="text-center mb-5">
        <h2 className="text-lg font-bold border border-gray-400 inline-block px-6 py-1 rounded">
          REPORT CARD — {exam.name?.toUpperCase()}
        </h2>
        {exam.academic_years?.name && (
          <p className="text-xs text-gray-500 mt-1">Academic Year: {exam.academic_years.name}</p>
        )}
      </div>

      {/* Student Info */}
      <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 border border-gray-300 rounded p-4 mb-5 text-sm">
        <div className="flex gap-2">
          <span className="text-gray-500 w-28 shrink-0">Student Name:</span>
          <span className="font-semibold">{student.first_name} {student.last_name}</span>
        </div>
        <div className="flex gap-2">
          <span className="text-gray-500 w-28 shrink-0">Admission No.:</span>
          <span className="font-semibold">{student.admission_number}</span>
        </div>
        <div className="flex gap-2">
          <span className="text-gray-500 w-28 shrink-0">Class:</span>
          <span className="font-semibold">{(enrollment?.classes as unknown as { name: string } | null)?.name ?? '—'}</span>
        </div>
        <div className="flex gap-2">
          <span className="text-gray-500 w-28 shrink-0">Section:</span>
          <span className="font-semibold">{(enrollment?.sections as unknown as { name: string } | null)?.name ?? '—'}</span>
        </div>
        <div className="flex gap-2">
          <span className="text-gray-500 w-28 shrink-0">Roll Number:</span>
          <span className="font-semibold">{enrollment?.roll_number ?? '—'}</span>
        </div>
        {student.date_of_birth && (
          <div className="flex gap-2">
            <span className="text-gray-500 w-28 shrink-0">Date of Birth:</span>
            <span className="font-semibold">{format(new Date(student.date_of_birth), 'dd MMM yyyy')}</span>
          </div>
        )}
        {exam.start_date && (
          <div className="flex gap-2">
            <span className="text-gray-500 w-28 shrink-0">Exam Period:</span>
            <span className="font-semibold">
              {format(new Date(exam.start_date), 'dd MMM')}
              {exam.end_date ? ` – ${format(new Date(exam.end_date), 'dd MMM yyyy')}` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Marks Table */}
      <table className="w-full border-collapse text-sm mb-5">
        <thead>
          <tr className="bg-gray-100">
            <th className="border border-gray-300 px-3 py-2 text-left font-semibold">Subject</th>
            <th className="border border-gray-300 px-3 py-2 text-center font-semibold w-24">Max Marks</th>
            <th className="border border-gray-300 px-3 py-2 text-center font-semibold w-24">Obtained</th>
            <th className="border border-gray-300 px-3 py-2 text-center font-semibold w-16">%</th>
            <th className="border border-gray-300 px-3 py-2 text-center font-semibold w-16">Grade</th>
            <th className="border border-gray-300 px-3 py-2 text-left font-semibold">Remarks</th>
          </tr>
        </thead>
        <tbody>
          {marks.map((m: any) => {
            const maxM = m.exam_subjects?.max_marks ?? 0
            const obtained = m.marks ?? null
            const pct = obtained !== null && maxM > 0 ? Math.round((obtained / maxM) * 100) : null
            const grade = m.grade ?? (obtained !== null ? calculateGrade(obtained, maxM) : null)
            const isPassing = obtained !== null && obtained >= (m.exam_subjects?.passing_marks ?? 0)
            return (
              <tr key={m.id} className={cn(!isPassing && obtained !== null && 'bg-red-50')}>
                <td className="border border-gray-300 px-3 py-1.5 font-medium">
                  {m.exam_subjects?.subjects?.name ?? '—'}
                </td>
                <td className="border border-gray-300 px-3 py-1.5 text-center">{maxM}</td>
                <td className={cn('border border-gray-300 px-3 py-1.5 text-center font-semibold', !isPassing && obtained !== null ? 'text-red-600' : '')}>
                  {obtained ?? '—'}
                </td>
                <td className="border border-gray-300 px-3 py-1.5 text-center text-xs">
                  {pct !== null ? `${pct}%` : '—'}
                </td>
                <td className="border border-gray-300 px-3 py-1.5 text-center">
                  {grade ? (
                    <span className={cn('font-bold', GRADE_COLORS[grade] ?? 'text-gray-700')}>{grade}</span>
                  ) : '—'}
                </td>
                <td className="border border-gray-300 px-3 py-1.5 text-gray-600 text-xs">{m.remarks ?? ''}</td>
              </tr>
            )
          })}
          {marks.length === 0 && (
            <tr>
              <td colSpan={6} className="border border-gray-300 px-3 py-4 text-center text-gray-400">
                No marks available
              </td>
            </tr>
          )}
          {/* Total Row */}
          {marks.length > 0 && (
            <tr className="bg-gray-50 font-semibold">
              <td className="border border-gray-300 px-3 py-2">TOTAL</td>
              <td className="border border-gray-300 px-3 py-2 text-center">{totals.max}</td>
              <td className="border border-gray-300 px-3 py-2 text-center">{totals.obtained}</td>
              <td className="border border-gray-300 px-3 py-2 text-center">{overallPct}%</td>
              <td className="border border-gray-300 px-3 py-2 text-center">
                <span className={cn('font-bold', GRADE_COLORS[overallGrade] ?? 'text-gray-700')}>{overallGrade}</span>
              </td>
              <td className="border border-gray-300 px-3 py-2" />
            </tr>
          )}
        </tbody>
      </table>

      {/* Attendance Summary */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="border border-gray-300 rounded p-3">
          <h3 className="font-semibold text-sm mb-2 border-b pb-1">Attendance Summary</h3>
          <div className="grid grid-cols-2 gap-1 text-xs">
            <span className="text-gray-500">Total School Days</span><span className="font-medium">{totalDays}</span>
            <span className="text-gray-500">Days Present</span><span className="font-medium text-green-700">{presentDays}</span>
            <span className="text-gray-500">Days Absent</span><span className="font-medium text-red-600">{attCounts['ABSENT'] ?? 0}</span>
            <span className="text-gray-500">Attendance %</span><span className={cn('font-bold', attPct >= 75 ? 'text-green-700' : 'text-red-600')}>{attPct}%</span>
          </div>
        </div>
        <div className="border border-gray-300 rounded p-3">
          <h3 className="font-semibold text-sm mb-2 border-b pb-1">Result Summary</h3>
          <div className="grid grid-cols-2 gap-1 text-xs">
            <span className="text-gray-500">Total Marks</span><span className="font-medium">{totals.obtained} / {totals.max}</span>
            <span className="text-gray-500">Percentage</span><span className={cn('font-bold', overallPct >= 35 ? 'text-green-700' : 'text-red-600')}>{overallPct}%</span>
            <span className="text-gray-500">Grade</span><span className={cn('font-bold', GRADE_COLORS[overallGrade] ?? '')}>{overallGrade}</span>
            <span className="text-gray-500">Result</span>
            <span className={cn('font-bold', overallPct >= 35 ? 'text-green-700' : 'text-red-600')}>
              {overallPct >= 35 ? 'PASS' : 'FAIL'}
            </span>
          </div>
        </div>
      </div>

      {/* Signatures */}
      <div className="flex justify-between mt-10 pt-4 border-t border-gray-300">
        <div className="text-center">
          <div className="border-t border-gray-400 w-36 mx-auto pt-1">
            <p className="text-xs text-gray-500">Class Teacher</p>
          </div>
        </div>
        <div className="text-center">
          <div className="border-t border-gray-400 w-36 mx-auto pt-1">
            <p className="text-xs text-gray-500">Examinations Head</p>
          </div>
        </div>
        <div className="text-center">
          <div className="border-t border-gray-400 w-36 mx-auto pt-1">
            <p className="text-xs text-gray-500">Principal</p>
          </div>
        </div>
        <div className="text-center">
          <div className="border-t border-gray-400 w-36 mx-auto pt-1">
            <p className="text-xs text-gray-500">Parent/Guardian</p>
          </div>
        </div>
      </div>

      {/* Print date */}
      <p className="text-center text-xs text-gray-400 mt-4 print:block">
        Generated on {format(new Date(), 'dd MMM yyyy')}
      </p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Page Wrapper (route: /report-card/:studentId/:examId)
// ─────────────────────────────────────────────────────────────

export default function ReportCardPage() {
  const { studentId, examId } = useParams<{ studentId: string; examId: string }>()
  const navigate = useNavigate()
  const { schoolId } = useAuth()

  function handlePrint() {
    window.print()
  }

  if (!studentId || !examId || !schoolId) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Invalid report card URL — missing student or exam ID.
      </div>
    )
  }

  return (
    <>
      {/* Control bar — hidden when printing */}
      <div className="print:hidden flex items-center gap-3 p-4 border-b bg-background sticky top-0 z-10">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <div className="flex-1" />
        <Button onClick={handlePrint}>
          <Printer className="mr-2 h-4 w-4" /> Print Report Card
        </Button>
      </div>

      {/* Print styles */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .report-card, .report-card * { visibility: visible; }
          .report-card { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      <div className="bg-gray-50 min-h-screen py-8 print:bg-white print:py-0">
        <ReportCardContent studentId={studentId} examId={examId} schoolId={schoolId} />
      </div>
    </>
  )
}

// ─────────────────────────────────────────────────────────────
// Embeddable variant (used from MarksPage student view)
// ─────────────────────────────────────────────────────────────

export function ReportCardDialog({
  open,
  onClose,
  studentId,
  examId,
  schoolId,
}: {
  open: boolean
  onClose: () => void
  studentId: string
  examId: string
  schoolId: string
}) {
  const printRef = useRef<HTMLDivElement>(null)

  function handlePrint() {
    const content = printRef.current
    if (!content) return
    const w = window.open('', '_blank', 'width=850,height=1100')
    if (!w) return
    w.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Report Card</title>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: Arial, sans-serif; font-size: 13px; color: #111; }
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #ccc; padding: 6px 10px; }
            th { background: #f5f5f5; font-weight: 600; }
          </style>
        </head>
        <body>${content.innerHTML}</body>
      </html>
    `)
    w.document.close()
    w.focus()
    w.print()
    w.close()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Report Card</DialogTitle>
        </DialogHeader>
        <div ref={printRef}>
          <ReportCardContent studentId={studentId} examId={examId} schoolId={schoolId} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> Print</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
