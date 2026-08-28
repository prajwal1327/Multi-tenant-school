import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import {
  Users,
  BarChart2,
  CalendarDays,
  BookOpen,
  DollarSign,
  AlertCircle,
  UserPlus,
  Package,
  Briefcase,
  Download,
  FileText,
  Loader2,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

// ─── CSV export utility ───────────────────────────────────────────────────────

function exportToCSV(data: Record<string, unknown>[], filename: string) {
  if (!data.length) return
  const headers = Object.keys(data[0])
  const csv = [
    headers.join(','),
    ...data.map((row) =>
      headers.map((h) => JSON.stringify(row[h] ?? '')).join(',')
    ),
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

// ─── attendance colour helper ─────────────────────────────────────────────────

function attendanceColor(pct: number) {
  if (pct < 75) return 'text-red-600 bg-red-50'
  if (pct < 85) return 'text-yellow-600 bg-yellow-50'
  return 'text-green-600 bg-green-50'
}

// ─── report card definition ───────────────────────────────────────────────────

type ReportId =
  | 'student-list'
  | 'class-strength'
  | 'attendance'
  | 'marks'
  | 'fee-collection'
  | 'outstanding-fees'
  | 'admissions'
  | 'inventory'
  | 'teacher-assignments'

interface ReportCard {
  id: ReportId
  title: string
  description: string
  icon: React.ReactNode
  color: string
}

const REPORT_CARDS: ReportCard[] = [
  {
    id: 'student-list',
    title: 'Student List',
    description: 'Complete list of enrolled students with details',
    icon: <Users className="h-6 w-6" />,
    color: 'text-blue-600 bg-blue-50',
  },
  {
    id: 'class-strength',
    title: 'Class Strength',
    description: 'Enrollment breakdown by class and gender',
    icon: <BarChart2 className="h-6 w-6" />,
    color: 'text-purple-600 bg-purple-50',
  },
  {
    id: 'attendance',
    title: 'Attendance Report',
    description: 'Student attendance summary for a date range',
    icon: <CalendarDays className="h-6 w-6" />,
    color: 'text-green-600 bg-green-50',
  },
  {
    id: 'marks',
    title: 'Marks / Result',
    description: 'Exam marks and grades by class and subject',
    icon: <BookOpen className="h-6 w-6" />,
    color: 'text-orange-600 bg-orange-50',
  },
  {
    id: 'fee-collection',
    title: 'Fee Collection',
    description: 'Payments received within a date range',
    icon: <DollarSign className="h-6 w-6" />,
    color: 'text-teal-600 bg-teal-50',
  },
  {
    id: 'outstanding-fees',
    title: 'Outstanding Fees',
    description: 'Students with pending or overdue fee assignments',
    icon: <AlertCircle className="h-6 w-6" />,
    color: 'text-red-600 bg-red-50',
  },
  {
    id: 'admissions',
    title: 'Admissions',
    description: 'Admission applications and their statuses',
    icon: <UserPlus className="h-6 w-6" />,
    color: 'text-indigo-600 bg-indigo-50',
  },
  {
    id: 'inventory',
    title: 'Inventory',
    description: 'Current stock levels and low-stock alerts',
    icon: <Package className="h-6 w-6" />,
    color: 'text-yellow-600 bg-yellow-50',
  },
  {
    id: 'teacher-assignments',
    title: 'Teacher Assignments',
    description: 'Which teacher teaches which class and subject',
    icon: <Briefcase className="h-6 w-6" />,
    color: 'text-pink-600 bg-pink-50',
  },
]

// ─── individual report dialogs ────────────────────────────────────────────────

// -- Student List --

function StudentListReport({
  schoolId,
  academicYearId,
}: {
  schoolId: string
  academicYearId: string
}) {
  const [filterClass, setFilterClass] = useState('all')
  const [filterSection, setFilterSection] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterGender, setFilterGender] = useState('all')
  const [generated, setGenerated] = useState(false)

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId, academicYearId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('id, name')
        .eq('school_id', schoolId)
        .eq('academic_year_id', academicYearId)
        .order('display_order')
      if (error) throw error
      return data
    },
  })

  const { data: sections = [] } = useQuery({
    queryKey: ['sections', filterClass],
    queryFn: async () => {
      if (!filterClass || filterClass === 'all') return []
      const { data, error } = await supabase
        .from('sections')
        .select('id, name')
        .eq('class_id', filterClass)
        .order('name')
      if (error) throw error
      return data
    },
    enabled: filterClass !== 'all',
  })

  const { data: students = [], isLoading, refetch } = useQuery({
    queryKey: ['report-students', schoolId, academicYearId, filterClass, filterSection, filterStatus, filterGender, generated],
    queryFn: async () => {
      if (!generated) return []
      let q = supabase
        .from('student_enrollments')
        .select(`
          roll_number, status,
          students(
            admission_number, first_name, last_name, gender, date_of_birth, status,
            parents:student_parents(parents(father_name, mother_name, phone))
          ),
          classes(name),
          sections(name)
        `)
        .eq('school_id', schoolId)
        .eq('academic_year_id', academicYearId)

      if (filterClass !== 'all') q = q.eq('class_id', filterClass)
      if (filterSection !== 'all') q = q.eq('section_id', filterSection)

      const { data, error } = await q.order('roll_number')
      if (error) throw error

      return (data ?? []).filter((row) => {
        const s = row.students as unknown as Record<string, unknown> | null
        if (!s) return false
        if (filterStatus !== 'all' && s.status !== filterStatus) return false
        if (filterGender !== 'all' && s.gender !== filterGender) return false
        return true
      })
    },
    enabled: generated,
  })

  const tableData = students.map((row) => {
    const s = row.students as unknown as Record<string, unknown> | null ?? {}
    const parentArr = (s.parents as unknown as { parents: { father_name?: string; mother_name?: string; phone?: string } | null }[] | undefined) ?? []
    const parent = parentArr[0]?.parents
    return {
      'Admission No': String(s.admission_number ?? ''),
      Name: `${s.first_name ?? ''} ${s.last_name ?? ''}`.trim(),
      Class: (row.classes as unknown as { name: string } | null)?.name ?? '',
      Section: (row.sections as unknown as { name: string } | null)?.name ?? '',
      Gender: String(s.gender ?? ''),
      DOB: s.date_of_birth ? format(new Date(s.date_of_birth as string), 'dd/MM/yyyy') : '',
      Parent: parent?.father_name ?? parent?.mother_name ?? '',
      Phone: parent?.phone ?? '',
      Status: String(s.status ?? ''),
    }
  })

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
        <Select value={filterClass} onValueChange={(v) => { setFilterClass(v); setFilterSection('all') }}>
          <SelectTrigger><SelectValue placeholder="All Classes" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterSection} onValueChange={setFilterSection} disabled={filterClass === 'all'}>
          <SelectTrigger><SelectValue placeholder="All Sections" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sections</SelectItem>
            {sections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="INACTIVE">Inactive</SelectItem>
            <SelectItem value="TRANSFERRED">Transferred</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterGender} onValueChange={setFilterGender}>
          <SelectTrigger><SelectValue placeholder="All Genders" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Genders</SelectItem>
            <SelectItem value="MALE">Male</SelectItem>
            <SelectItem value="FEMALE">Female</SelectItem>
            <SelectItem value="OTHER">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => setGenerated(true)}>Generate Report</Button>
        {tableData.length > 0 && (
          <Button variant="outline" onClick={() => exportToCSV(tableData, `student-list-${format(new Date(), 'yyyy-MM-dd')}.csv`)}>
            <Download className="h-4 w-4 mr-2" />Export CSV
          </Button>
        )}
      </div>
      {isLoading && <div className="text-center py-8 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></div>}
      {generated && !isLoading && (
        <div className="overflow-auto max-h-96 rounded border">
          <Table>
            <TableHeader>
              <TableRow>
                {['Admission No', 'Name', 'Class', 'Section', 'Gender', 'DOB', 'Parent', 'Phone', 'Status'].map(h => (
                  <TableHead key={h}>{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableData.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-6 text-muted-foreground">No students found.</TableCell></TableRow>
              ) : tableData.map((row, i) => (
                <TableRow key={i}>
                  <TableCell className="font-mono text-xs">{row['Admission No']}</TableCell>
                  <TableCell className="font-medium">{row.Name}</TableCell>
                  <TableCell>{row.Class}</TableCell>
                  <TableCell>{row.Section}</TableCell>
                  <TableCell>{row.Gender}</TableCell>
                  <TableCell>{row.DOB}</TableCell>
                  <TableCell>{row.Parent}</TableCell>
                  <TableCell>{row.Phone}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{row.Status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {generated && !isLoading && <p className="text-xs text-muted-foreground">{tableData.length} students</p>}
    </div>
  )
}

// -- Class Strength --

function ClassStrengthReport({
  schoolId,
  academicYearId,
}: {
  schoolId: string
  academicYearId: string
}) {
  const [generated, setGenerated] = useState(false)

  const { data: rawData = [], isLoading } = useQuery({
    queryKey: ['report-class-strength', schoolId, academicYearId, generated],
    queryFn: async () => {
      if (!generated) return []
      const { data, error } = await supabase
        .from('student_enrollments')
        .select(`
          class_id, section_id,
          students(gender),
          classes(name),
          sections(name, capacity)
        `)
        .eq('school_id', schoolId)
        .eq('academic_year_id', academicYearId)
        .eq('status', 'ACTIVE')
      if (error) throw error
      return data ?? []
    },
    enabled: generated,
  })

  // aggregate
  const tableData = (() => {
    const map: Record<string, { class: string; section: string; boys: number; girls: number; capacity: number }> = {}
    for (const row of rawData) {
      const key = `${row.class_id}-${row.section_id}`
      if (!map[key]) {
        map[key] = {
          class: (row.classes as unknown as { name: string } | null)?.name ?? '',
          section: (row.sections as unknown as { name: string; capacity: number | null } | null)?.name ?? '',
          boys: 0,
          girls: 0,
          capacity: (row.sections as unknown as { name: string; capacity: number | null } | null)?.capacity ?? 0,
        }
      }
      const gender = (row.students as unknown as { gender: string | null } | null)?.gender
      if (gender === 'MALE') map[key].boys++
      else if (gender === 'FEMALE') map[key].girls++
    }
    return Object.values(map).sort((a, b) => a.class.localeCompare(b.class))
  })()

  const chartData = tableData.map((r) => ({
    name: `${r.class} ${r.section}`,
    Boys: r.boys,
    Girls: r.girls,
  }))

  const csvData = tableData.map((r) => ({
    Class: r.class,
    Section: r.section,
    Boys: r.boys,
    Girls: r.girls,
    Total: r.boys + r.girls,
    Capacity: r.capacity,
    'Utilization %': r.capacity > 0 ? Math.round(((r.boys + r.girls) / r.capacity) * 100) : '—',
  }))

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button onClick={() => setGenerated(true)}>Generate Report</Button>
        {tableData.length > 0 && (
          <Button variant="outline" onClick={() => exportToCSV(csvData, `class-strength-${format(new Date(), 'yyyy-MM-dd')}.csv`)}>
            <Download className="h-4 w-4 mr-2" />Export CSV
          </Button>
        )}
      </div>
      {isLoading && <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></div>}
      {generated && !isLoading && tableData.length > 0 && (
        <>
          <div className="overflow-auto max-h-64 rounded border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Class</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead className="text-right">Boys</TableHead>
                  <TableHead className="text-right">Girls</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Capacity</TableHead>
                  <TableHead className="text-right">Utilization</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableData.map((row, i) => {
                  const total = row.boys + row.girls
                  const pct = row.capacity > 0 ? Math.round((total / row.capacity) * 100) : null
                  return (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{row.class}</TableCell>
                      <TableCell>{row.section}</TableCell>
                      <TableCell className="text-right">{row.boys}</TableCell>
                      <TableCell className="text-right">{row.girls}</TableCell>
                      <TableCell className="text-right font-semibold">{total}</TableCell>
                      <TableCell className="text-right">{row.capacity || '—'}</TableCell>
                      <TableCell className="text-right">
                        {pct != null ? (
                          <span className={cn('px-1.5 py-0.5 rounded text-xs font-medium', pct > 90 ? 'bg-red-50 text-red-700' : pct > 75 ? 'bg-yellow-50 text-yellow-700' : 'bg-green-50 text-green-700')}>
                            {pct}%
                          </span>
                        ) : '—'}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-30} textAnchor="end" height={40} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="Boys" fill="#3B82F6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Girls" fill="#EC4899" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
      {generated && !isLoading && tableData.length === 0 && (
        <p className="text-center py-8 text-muted-foreground">No enrollment data found.</p>
      )}
    </div>
  )
}

// -- Attendance Report --

function AttendanceReport({
  schoolId,
  academicYearId,
}: {
  schoolId: string
  academicYearId: string
}) {
  const today = format(new Date(), 'yyyy-MM-dd')
  const monthStart = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd')
  const [dateFrom, setDateFrom] = useState(monthStart)
  const [dateTo, setDateTo] = useState(today)
  const [filterClass, setFilterClass] = useState('all')
  const [filterSection, setFilterSection] = useState('all')
  const [generated, setGenerated] = useState(false)

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId, academicYearId],
    queryFn: async () => {
      const { data, error } = await supabase.from('classes').select('id, name').eq('school_id', schoolId).eq('academic_year_id', academicYearId).order('display_order')
      if (error) throw error
      return data
    },
  })

  const { data: sections = [] } = useQuery({
    queryKey: ['sections', filterClass],
    queryFn: async () => {
      if (filterClass === 'all') return []
      const { data, error } = await supabase.from('sections').select('id, name').eq('class_id', filterClass).order('name')
      if (error) throw error
      return data
    },
    enabled: filterClass !== 'all',
  })

  const { data: attData = [], isLoading } = useQuery({
    queryKey: ['report-attendance', schoolId, academicYearId, dateFrom, dateTo, filterClass, filterSection, generated],
    queryFn: async () => {
      if (!generated) return []
      let q = supabase
        .from('attendance')
        .select('student_id, status, students(first_name, last_name)')
        .eq('school_id', schoolId)
        .eq('academic_year_id', academicYearId)
        .gte('attendance_date', dateFrom)
        .lte('attendance_date', dateTo)
      if (filterClass !== 'all') q = q.eq('class_id', filterClass)
      if (filterSection !== 'all') q = q.eq('section_id', filterSection)
      const { data, error } = await q
      if (error) throw error
      return data ?? []
    },
    enabled: generated,
  })

  // aggregate per student
  const tableData = (() => {
    const map: Record<string, { name: string; present: number; absent: number; late: number; excused: number }> = {}
    for (const row of attData) {
      const sid = row.student_id
      if (!map[sid]) {
        const s = row.students as unknown as { first_name: string; last_name: string } | null
        map[sid] = { name: s ? `${s.first_name} ${s.last_name}` : sid, present: 0, absent: 0, late: 0, excused: 0 }
      }
      if (row.status === 'PRESENT') map[sid].present++
      else if (row.status === 'ABSENT') map[sid].absent++
      else if (row.status === 'LATE') map[sid].late++
      else if (row.status === 'EXCUSED') map[sid].excused++
    }
    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name))
  })()

  const csvData = tableData.map((r) => {
    const total = r.present + r.absent + r.late + r.excused
    return { Name: r.name, 'Total Days': total, Present: r.present, Absent: r.absent, Late: r.late, Excused: r.excused, '%': total > 0 ? Math.round(((r.present + r.late) / total) * 100) : 0 }
  })

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">From</Label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">To</Label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <Select value={filterClass} onValueChange={(v) => { setFilterClass(v); setFilterSection('all') }}>
          <SelectTrigger><SelectValue placeholder="All Classes" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterSection} onValueChange={setFilterSection} disabled={filterClass === 'all'}>
          <SelectTrigger><SelectValue placeholder="All Sections" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sections</SelectItem>
            {sections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => setGenerated(true)}>Generate</Button>
        {tableData.length > 0 && (
          <Button variant="outline" onClick={() => exportToCSV(csvData, `attendance-${format(new Date(), 'yyyy-MM-dd')}.csv`)}>
            <Download className="h-4 w-4 mr-2" />Export CSV
          </Button>
        )}
      </div>
      {isLoading && <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></div>}
      {generated && !isLoading && (
        <div className="overflow-auto max-h-96 rounded border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Present</TableHead>
                <TableHead className="text-right">Absent</TableHead>
                <TableHead className="text-right">Late</TableHead>
                <TableHead className="text-right">Excused</TableHead>
                <TableHead className="text-right">%</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tableData.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">No data.</TableCell></TableRow>
              ) : tableData.map((row, i) => {
                const total = row.present + row.absent + row.late + row.excused
                const pct = total > 0 ? Math.round(((row.present + row.late) / total) * 100) : 0
                return (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    <TableCell className="text-right">{total}</TableCell>
                    <TableCell className="text-right">{row.present}</TableCell>
                    <TableCell className="text-right">{row.absent}</TableCell>
                    <TableCell className="text-right">{row.late}</TableCell>
                    <TableCell className="text-right">{row.excused}</TableCell>
                    <TableCell className="text-right">
                      <span className={cn('px-1.5 py-0.5 rounded text-xs font-semibold', attendanceColor(pct))}>{pct}%</span>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

// -- Fee Collection --

function FeeCollectionReport({ schoolId }: { schoolId: string }) {
  const thisMonth = format(new Date(), 'yyyy-MM')
  const [dateFrom, setDateFrom] = useState(`${thisMonth}-01`)
  const [dateTo, setDateTo] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [generated, setGenerated] = useState(false)

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['report-fee-collection', schoolId, dateFrom, dateTo, generated],
    queryFn: async () => {
      if (!generated) return []
      const { data, error } = await supabase
        .from('fee_payments')
        .select(`
          receipt_number, amount, payment_date, payment_method, reference_number,
          students(first_name, last_name),
          student_fee_assignments(fee_structures(name, classes(name)))
        `)
        .eq('school_id', schoolId)
        .gte('payment_date', dateFrom)
        .lte('payment_date', dateTo)
        .order('payment_date', { ascending: false })
      if (error) throw error
      return data ?? []
    },
    enabled: generated,
  })

  const total = payments.reduce((s, p) => s + (p.amount ?? 0), 0)

  const tableData = payments.map((p) => {
    const s = p.students as unknown as { first_name: string; last_name: string } | null
    const fa = p.student_fee_assignments as unknown as { fee_structures: { name: string; classes: { name: string } | null } | null } | null
    return {
      'Student Name': s ? `${s.first_name} ${s.last_name}` : '',
      'Class': fa?.fee_structures?.classes?.name ?? '',
      'Fee Type': fa?.fee_structures?.name ?? '',
      'Amount': p.amount,
      'Payment Date': p.payment_date,
      'Method': p.payment_method,
      'Receipt No': p.receipt_number,
    }
  })

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">From</Label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">To</Label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => setGenerated(true)}>Generate</Button>
        {tableData.length > 0 && (
          <Button variant="outline" onClick={() => exportToCSV(tableData, `fee-collection-${format(new Date(), 'yyyy-MM-dd')}.csv`)}>
            <Download className="h-4 w-4 mr-2" />Export CSV
          </Button>
        )}
      </div>
      {isLoading && <div className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></div>}
      {generated && !isLoading && (
        <>
          <div className="overflow-auto max-h-80 rounded border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Fee Type</TableHead>
                  <TableHead className="text-right">Amount (₹)</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Receipt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableData.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">No payments in this range.</TableCell></TableRow>
                ) : (
                  <>
                    {tableData.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{row['Student Name']}</TableCell>
                        <TableCell>{row['Class']}</TableCell>
                        <TableCell>{row['Fee Type']}</TableCell>
                        <TableCell className="text-right">{Number(row['Amount']).toLocaleString('en-IN')}</TableCell>
                        <TableCell>{row['Payment Date']}</TableCell>
                        <TableCell>{row['Method']}</TableCell>
                        <TableCell className="font-mono text-xs">{row['Receipt No']}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-semibold bg-muted/50">
                      <TableCell colSpan={3}>Total</TableCell>
                      <TableCell className="text-right">₹ {total.toLocaleString('en-IN')}</TableCell>
                      <TableCell colSpan={3} />
                    </TableRow>
                  </>
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}

// -- Generic placeholder report --
function PlaceholderReport({ title }: { title: string }) {
  return (
    <div className="text-center py-12 text-muted-foreground">
      <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
      <p className="font-medium">{title}</p>
      <p className="text-sm mt-1">This report is under development.</p>
    </div>
  )
}

// ─── report dialog ────────────────────────────────────────────────────────────

interface ReportDialogProps {
  report: ReportCard | null
  onClose: () => void
  schoolId: string
  academicYearId: string
}

function ReportDialog({ report, onClose, schoolId, academicYearId }: ReportDialogProps) {
  if (!report) return null

  const renderContent = () => {
    switch (report.id) {
      case 'student-list':
        return <StudentListReport schoolId={schoolId} academicYearId={academicYearId} />
      case 'class-strength':
        return <ClassStrengthReport schoolId={schoolId} academicYearId={academicYearId} />
      case 'attendance':
        return <AttendanceReport schoolId={schoolId} academicYearId={academicYearId} />
      case 'fee-collection':
        return <FeeCollectionReport schoolId={schoolId} />
      default:
        return <PlaceholderReport title={report.title} />
    }
  }

  return (
    <Dialog open={!!report} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className={cn('p-1.5 rounded', report.color)}>{report.icon}</span>
            {report.title} Report
          </DialogTitle>
        </DialogHeader>
        <div className="pt-2">{renderContent()}</div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const { schoolId, canViewReports } = useAuth()
  const { data: currentAY } = useCurrentAcademicYear()
  const [activeReport, setActiveReport] = useState<ReportCard | null>(null)

  if (!canViewReports) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        You do not have permission to view reports.
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports Center</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Generate and export detailed reports for academic, financial, and operational data
        </p>
      </div>

      {!currentAY && (
        <div className="flex items-center gap-2 rounded-md border border-yellow-300 bg-yellow-50 px-4 py-3 text-yellow-800 text-sm">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>No current academic year is set. Some reports may be incomplete.</span>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORT_CARDS.map((card) => (
          <Card
            key={card.id}
            className="cursor-pointer hover:shadow-md transition-shadow border hover:border-primary/30 group"
            onClick={() => setActiveReport(card)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className={cn('p-2.5 rounded-lg', card.color)}>{card.icon}</div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-xs"
                  onClick={(e) => { e.stopPropagation(); setActiveReport(card) }}
                >
                  Generate
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <CardTitle className="text-sm mb-1">{card.title}</CardTitle>
              <CardDescription className="text-xs">{card.description}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </div>

      <ReportDialog
        report={activeReport}
        onClose={() => setActiveReport(null)}
        schoolId={schoolId ?? ''}
        academicYearId={currentAY?.id ?? ''}
      />
    </div>
  )
}
