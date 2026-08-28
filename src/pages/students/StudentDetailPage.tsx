import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  User,
  BookOpen,
  CalendarCheck,
  BarChart2,
  DollarSign,
  FileText,
  Users,
  Upload,
  ExternalLink,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import {
  getStudentById,
  getStudentAttendanceSummary,
  getStudentAttendanceCalendar,
  getStudentMarksByExam,
  getStudentEnrollmentHistory,
  getStudentFees,
  getStudentPayments,
  getStudentDocuments,
  getStudentParents,
} from '@/services/students'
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
import { formatDate, formatCurrency, getInitials, getAttendanceStatusColor, getFeeStatusColor } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { AttendanceStatus } from '@/types/database'

// ── Attendance calendar ───────────────────────────────────────────────────────

function AttendanceCalendar({ studentId, schoolId }: { studentId: string; schoolId: string }) {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())

  const { data: summary, isLoading: sumLoading } = useQuery({
    queryKey: ['student-att-summary', studentId, month, year],
    queryFn: () => getStudentAttendanceSummary(studentId, schoolId, month, year),
  })

  const { data: calendar = [], isLoading: calLoading } = useQuery({
    queryKey: ['student-att-calendar', studentId, month, year],
    queryFn: () => getStudentAttendanceCalendar(studentId, schoolId, month, year),
  })

  const calMap: Record<string, AttendanceStatus> = {}
  for (const r of calendar) {
    calMap[r.attendance_date] = r.status as unknown as AttendanceStatus
  }

  const daysInMonth = new Date(year, month, 0).getDate()
  const firstDay = new Date(year, month - 1, 1).getDay() // 0=Sun

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  const monthName = new Date(year, month - 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })

  const statusColorMap: Record<string, string> = {
    PRESENT: 'bg-green-100 text-green-800 font-medium',
    ABSENT: 'bg-red-100 text-red-800 font-medium',
    LATE: 'bg-yellow-100 text-yellow-800 font-medium',
    EXCUSED: 'bg-blue-100 text-blue-800 font-medium',
  }

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Present', value: summary?.present ?? 0, color: 'text-green-600' },
          { label: 'Absent', value: summary?.absent ?? 0, color: 'text-red-600' },
          { label: 'Late', value: summary?.late ?? 0, color: 'text-yellow-600' },
          { label: 'Percentage', value: `${summary?.percentage ?? 0}%`, color: summary?.percentage && summary.percentage >= 75 ? 'text-green-600' : 'text-red-600' },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className={cn('text-xl font-bold', s.color)}>{sumLoading ? '—' : s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Calendar */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">{monthName}</CardTitle>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={prevMonth}>&lt;</Button>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={nextMonth}>&gt;</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {calLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <div className="grid grid-cols-7 gap-1">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
              ))}
              {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const dayNum = i + 1
                const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
                const status = calMap[dateStr]
                return (
                  <div
                    key={dayNum}
                    title={status ?? ''}
                    className={cn(
                      'rounded-md text-center text-xs py-1.5',
                      status ? statusColorMap[status] : 'text-muted-foreground'
                    )}
                  >
                    {dayNum}
                  </div>
                )
              })}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-3 text-xs">
            {Object.entries({ PRESENT: 'green', ABSENT: 'red', LATE: 'yellow', EXCUSED: 'blue' }).map(([status, color]) => (
              <div key={status} className="flex items-center gap-1">
                <div className={`h-3 w-3 rounded-sm bg-${color}-100`} />
                <span className="text-muted-foreground capitalize">{status.toLowerCase()}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { schoolId } = useAuth()

  const { data: student, isLoading } = useQuery({
    queryKey: ['student', id],
    queryFn: () => getStudentById(id!),
    enabled: !!id,
  })

  const { data: parents = [], isLoading: parentsLoading } = useQuery({
    queryKey: ['student-parents', id],
    queryFn: () => getStudentParents(id!),
    enabled: !!id,
  })

  const { data: history = [], isLoading: histLoading } = useQuery({
    queryKey: ['student-history', id],
    queryFn: () => getStudentEnrollmentHistory(id!),
    enabled: !!id,
  })

  const { data: marks = [], isLoading: marksLoading } = useQuery({
    queryKey: ['student-marks', id],
    queryFn: () => getStudentMarksByExam(id!),
    enabled: !!id,
  })

  const { data: fees = [], isLoading: feesLoading } = useQuery({
    queryKey: ['student-fees', id],
    queryFn: () => getStudentFees(id!),
    enabled: !!id,
  })

  const { data: payments = [], isLoading: paymentsLoading } = useQuery({
    queryKey: ['student-payments', id],
    queryFn: () => getStudentPayments(id!),
    enabled: !!id,
  })

  const { data: documents = [], isLoading: docsLoading } = useQuery({
    queryKey: ['student-docs', id],
    queryFn: () => getStudentDocuments(id!),
    enabled: !!id,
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

  if (!student) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Student not found.</p>
        <Button variant="ghost" className="mt-4" onClick={() => navigate('/students')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Students
        </Button>
      </div>
    )
  }

  const fullName = `${student.first_name}${student.middle_name ? ' ' + student.middle_name : ''} ${student.last_name}`

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/students')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-4 flex-1">
          <Avatar className="h-14 w-14">
            <AvatarImage src={student.photo_url ?? undefined} />
            <AvatarFallback className="text-lg">{getInitials(fullName)}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-xl font-bold">{fullName}</h1>
            <p className="text-sm text-muted-foreground">#{student.admission_number}</p>
          </div>
          <Badge variant={student.status === 'ACTIVE' ? 'success' : 'secondary'} className="ml-auto">
            {student.status}
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="profile">
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile"><User className="mr-1.5 h-3.5 w-3.5" />Profile</TabsTrigger>
          <TabsTrigger value="parents"><Users className="mr-1.5 h-3.5 w-3.5" />Parent Info</TabsTrigger>
          <TabsTrigger value="academic"><BookOpen className="mr-1.5 h-3.5 w-3.5" />Academic</TabsTrigger>
          <TabsTrigger value="attendance"><CalendarCheck className="mr-1.5 h-3.5 w-3.5" />Attendance</TabsTrigger>
          <TabsTrigger value="marks"><BarChart2 className="mr-1.5 h-3.5 w-3.5" />Marks</TabsTrigger>
          <TabsTrigger value="fees"><DollarSign className="mr-1.5 h-3.5 w-3.5" />Fees</TabsTrigger>
          <TabsTrigger value="documents"><FileText className="mr-1.5 h-3.5 w-3.5" />Documents</TabsTrigger>
        </TabsList>

        {/* ── Profile ── */}
        <TabsContent value="profile">
          <Card>
            <CardHeader><CardTitle className="text-base">Personal Information</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                {[
                  { label: 'Date of Birth', value: student.date_of_birth ? formatDate(student.date_of_birth) : '—' },
                  { label: 'Gender', value: student.gender ?? '—' },
                  { label: 'Blood Group', value: student.blood_group ?? '—' },
                  { label: 'Email', value: student.email ?? '—' },
                  { label: 'Phone', value: student.phone ?? '—' },
                  { label: 'Admission Date', value: student.admission_date ? formatDate(student.admission_date) : '—' },
                  { label: 'Address', value: student.address ?? '—' },
                  { label: 'City', value: student.city ?? '—' },
                  { label: 'State', value: student.state ?? '—' },
                  { label: 'Postal Code', value: student.postal_code ?? '—' },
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

        {/* ── Parent Info ── */}
        <TabsContent value="parents">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Parent / Guardian Information</CardTitle>
            </CardHeader>
            <CardContent>
              {parentsLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : parents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No parents linked to this student.</p>
              ) : (
                <div className="space-y-4">
                  {parents.map((sp, i) => {
                    const p = sp.parents as unknown as Record<string, string | null> | null
                    if (!p) return null
                    return (
                      <div key={i} className="rounded-md border p-4 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{sp.relationship}</span>
                          {sp.is_primary && <Badge variant="secondary" className="text-xs">Primary</Badge>}
                        </div>
                        <dl className="grid grid-cols-2 gap-3 text-sm">
                          {p.father_name && <div><dt className="text-xs text-muted-foreground">Father</dt><dd>{p.father_name}</dd></div>}
                          {p.mother_name && <div><dt className="text-xs text-muted-foreground">Mother</dt><dd>{p.mother_name}</dd></div>}
                          {p.guardian_name && <div><dt className="text-xs text-muted-foreground">Guardian</dt><dd>{p.guardian_name}</dd></div>}
                          {p.phone && <div><dt className="text-xs text-muted-foreground">Phone</dt><dd>{p.phone}</dd></div>}
                          {p.email && <div><dt className="text-xs text-muted-foreground">Email</dt><dd>{p.email}</dd></div>}
                          {p.occupation && <div><dt className="text-xs text-muted-foreground">Occupation</dt><dd>{p.occupation}</dd></div>}
                        </dl>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Academic History ── */}
        <TabsContent value="academic">
          <Card>
            <CardHeader><CardTitle className="text-base">Enrollment History</CardTitle></CardHeader>
            <CardContent>
              {histLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : history.length === 0 ? (
                <p className="text-sm text-muted-foreground">No enrollment records.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Academic Year</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Section</TableHead>
                      <TableHead>Roll No.</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Enrolled On</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((e) => {
                      const ay = e.academic_years as unknown as {name:string; is_current:boolean} | null
                      const cls = e.classes as unknown as {name:string} | null
                      const sec = e.sections as unknown as {name:string} | null
                      return (
                        <TableRow key={e.id}>
                          <TableCell>
                            <span className="font-medium">{ay?.name}</span>
                            {ay?.is_current && <Badge variant="success" className="ml-2 text-xs">Current</Badge>}
                          </TableCell>
                          <TableCell>{cls?.name ?? '—'}</TableCell>
                          <TableCell>{sec?.name ?? '—'}</TableCell>
                          <TableCell>{e.roll_number ?? '—'}</TableCell>
                          <TableCell>
                            <Badge variant={e.status === 'ACTIVE' ? 'success' : 'secondary'} className="text-xs">{e.status}</Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{formatDate(e.enrollment_date)}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Attendance ── */}
        <TabsContent value="attendance">
          {schoolId && <AttendanceCalendar studentId={student.id} schoolId={schoolId} />}
        </TabsContent>

        {/* ── Marks ── */}
        <TabsContent value="marks">
          <Card>
            <CardHeader><CardTitle className="text-base">Exam Results</CardTitle></CardHeader>
            <CardContent>
              {marksLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : marks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No exam results yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Exam</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead className="text-right">Max Marks</TableHead>
                      <TableHead className="text-right">Obtained</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {marks.map((m, i) => {
                      const es = m.exam_subjects as unknown as { max_marks: number; subjects: { name: string } | null } | null
                      const ex = m.exams as unknown as { name: string } | null
                      return (
                        <TableRow key={i}>
                          <TableCell className="font-medium">{ex?.name ?? '—'}</TableCell>
                          <TableCell>{es?.subjects?.name ?? '—'}</TableCell>
                          <TableCell className="text-right">{es?.max_marks ?? '—'}</TableCell>
                          <TableCell className="text-right font-semibold">{m.marks ?? '—'}</TableCell>
                          <TableCell>
                            {m.grade ? (
                              <Badge variant="outline" className="text-xs">{m.grade}</Badge>
                            ) : '—'}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{m.remarks ?? '—'}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Fees ── */}
        <TabsContent value="fees">
          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Fee Assignments</CardTitle></CardHeader>
              <CardContent>
                {feesLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : fees.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No fee assignments.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fee Name</TableHead>
                        <TableHead>Frequency</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-right">Discount</TableHead>
                        <TableHead className="text-right">Final</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fees.map((f) => {
                        const fs = f.fee_structures as unknown as { name: string; frequency: string } | null
                        return (
                          <TableRow key={f.id}>
                            <TableCell className="font-medium">{fs?.name ?? '—'}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{fs?.frequency ?? '—'}</TableCell>
                            <TableCell className="text-right">{formatCurrency(f.amount)}</TableCell>
                            <TableCell className="text-right text-green-600">-{formatCurrency(f.discount)}</TableCell>
                            <TableCell className="text-right font-semibold">{formatCurrency(f.final_amount)}</TableCell>
                            <TableCell>
                              <Badge
                                className={cn('text-xs', getFeeStatusColor(f.status))}
                                variant="outline"
                              >
                                {f.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Payment History</CardTitle></CardHeader>
              <CardContent>
                {paymentsLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : payments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No payments recorded.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Receipt No.</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Reference</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-mono text-sm">#{p.receipt_number}</TableCell>
                          <TableCell>{formatDate(p.payment_date)}</TableCell>
                          <TableCell>{p.payment_method}</TableCell>
                          <TableCell className="text-right font-semibold text-green-600">{formatCurrency(p.amount)}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{p.reference_number ?? '—'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Documents ── */}
        <TabsContent value="documents">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Documents</CardTitle>
              <Button size="sm" variant="outline">
                <Upload className="mr-2 h-4 w-4" /> Upload
              </Button>
            </CardHeader>
            <CardContent>
              {docsLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : documents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No documents uploaded.</p>
              ) : (
                <div className="space-y-2">
                  {documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between rounded-md border p-3">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{doc.file_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {doc.document_type} · {formatDate(doc.created_at)}
                            {doc.file_size && ` · ${(doc.file_size / 1024).toFixed(1)} KB`}
                          </p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                        <a href={doc.file_path} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
