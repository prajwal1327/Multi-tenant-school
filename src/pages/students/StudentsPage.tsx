import React, { useState, useEffect, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import {
  PlusCircle,
  Search,
  Download,
  MoreHorizontal,
  Eye,
  Pencil,
  UserX,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { DataTable } from '@/components/DataTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { toast } from '@/hooks/useToast'
import { getStudentsBySchool, createStudent, generateAdmissionNumber, deactivateStudent } from '@/services/students'
import { getInitials, formatDate, debounce } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { Gender, BloodGroup } from '@/types/database'

// ── Zod schema ────────────────────────────────────────────────────────────────

const studentSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  middle_name: z.string().optional(),
  last_name: z.string().min(1, 'Last name is required'),
  admission_number: z.string().min(1, 'Admission number is required'),
  date_of_birth: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  blood_group: z.enum(['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']).optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postal_code: z.string().optional(),
  admission_date: z.string().optional(),
  // Enrollment
  academic_year_id: z.string().min(1, 'Academic year is required'),
  class_id: z.string().min(1, 'Class is required'),
  section_id: z.string().min(1, 'Section is required'),
  roll_number: z.string().optional(),
})

type StudentFormValues = z.infer<typeof studentSchema>

// ── Student form dialog ───────────────────────────────────────────────────────

interface StudentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editStudent?: Record<string, unknown> | null
  schoolId: string
  academicYearId: string
}

function StudentFormDialog({ open, onOpenChange, editStudent, schoolId, academicYearId }: StudentFormDialogProps) {
  const queryClient = useQueryClient()

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      first_name: '',
      middle_name: '',
      last_name: '',
      admission_number: '',
      date_of_birth: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      postal_code: '',
      admission_date: new Date().toISOString().split('T')[0],
      academic_year_id: academicYearId,
      class_id: '',
      section_id: '',
      roll_number: '',
    },
  })

  const selectedClassId = form.watch('class_id')

  // Load classes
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
      return data ?? []
    },
    enabled: open && !!schoolId,
  })

  // Load sections based on class
  const { data: sections = [] } = useQuery({
    queryKey: ['sections', schoolId, selectedClassId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sections')
        .select('id, name')
        .eq('school_id', schoolId)
        .eq('class_id', selectedClassId)
        .order('name')
      if (error) throw error
      return data ?? []
    },
    enabled: open && !!selectedClassId,
  })

  // Generate admission number on open (add mode)
  useEffect(() => {
    if (open && !editStudent) {
      generateAdmissionNumber(schoolId)
        .then((admNo) => form.setValue('admission_number', admNo))
        .catch(() => {})
    }
  }, [open, editStudent, schoolId, form])

  // Reset form when class changes
  useEffect(() => {
    form.setValue('section_id', '')
  }, [selectedClassId, form])

  const mutation = useMutation({
    mutationFn: async (values: StudentFormValues) => {
      return createStudent(
        {
          admission_number: values.admission_number,
          first_name: values.first_name,
          middle_name: values.middle_name,
          last_name: values.last_name,
          date_of_birth: values.date_of_birth || undefined,
          gender: values.gender,
          blood_group: values.blood_group,
          email: values.email || undefined,
          phone: values.phone || undefined,
          address: values.address || undefined,
          city: values.city || undefined,
          state: values.state || undefined,
          postal_code: values.postal_code || undefined,
          admission_date: values.admission_date || undefined,
        },
        {
          academic_year_id: values.academic_year_id,
          class_id: values.class_id,
          section_id: values.section_id,
          roll_number: values.roll_number || undefined,
        },
        schoolId
      )
    },
    onSuccess: () => {
      toast({ title: 'Student added successfully', variant: 'default' })
      queryClient.invalidateQueries({ queryKey: ['students'] })
      onOpenChange(false)
      form.reset()
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to add student', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editStudent ? 'Edit Student' : 'Add New Student'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
            {/* Personal info */}
            <div className="grid grid-cols-3 gap-3">
              <FormField control={form.control} name="first_name" render={({ field }) => (
                <FormItem>
                  <FormLabel>First Name *</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="middle_name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Middle Name</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="last_name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Last Name *</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="admission_number" render={({ field }) => (
                <FormItem>
                  <FormLabel>Admission Number *</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="admission_date" render={({ field }) => (
                <FormItem>
                  <FormLabel>Admission Date</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <FormField control={form.control} name="date_of_birth" render={({ field }) => (
                <FormItem>
                  <FormLabel>Date of Birth</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="gender" render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? ''}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="MALE">Male</SelectItem>
                      <SelectItem value="FEMALE">Female</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              <FormField control={form.control} name="blood_group" render={({ field }) => (
                <FormItem>
                  <FormLabel>Blood Group</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? ''}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {(['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as BloodGroup[]).map((bg) => (
                        <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl><Input type="email" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="phone" render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                </FormItem>
              )} />
            </div>

            <FormField control={form.control} name="address" render={({ field }) => (
              <FormItem>
                <FormLabel>Address</FormLabel>
                <FormControl><Input {...field} /></FormControl>
              </FormItem>
            )} />

            <div className="grid grid-cols-3 gap-3">
              <FormField control={form.control} name="city" render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="state" render={({ field }) => (
                <FormItem>
                  <FormLabel>State</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="postal_code" render={({ field }) => (
                <FormItem>
                  <FormLabel>Postal Code</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                </FormItem>
              )} />
            </div>

            {/* Enrollment */}
            <div className="rounded-md border p-3 space-y-3">
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Enrollment</p>
              <div className="grid grid-cols-3 gap-3">
                <FormField control={form.control} name="class_id" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Class *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="section_id" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Section *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={!selectedClassId}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {sections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="roll_number" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Roll Number</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                  </FormItem>
                )} />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Saving...' : 'Save Student'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 20

type EnrollmentRow = {
  id: string
  roll_number: string | null
  status: string
  students: {
    id: string
    admission_number: string
    first_name: string
    last_name: string
    gender: Gender | null
    status: string
    photo_url: string | null
  } | null
  classes: { id: string; name: string } | null
  sections: { id: string; name: string } | null
}

export default function StudentsPage() {
  const { schoolId, canManageStudents } = useAuth()
  const { data: currentYear } = useCurrentAcademicYear()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterClass, setFilterClass] = useState('ALL')
  const [filterSection, setFilterSection] = useState('ALL')
  const [filterStatus, setFilterStatus] = useState('ACTIVE')
  const [filterGender, setFilterGender] = useState('ALL')
  const [pageIndex, setPageIndex] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedRows, setSelectedRows] = useState<EnrollmentRow[]>([])

  // Debounced search
  const debouncedSetSearch = useCallback(
    debounce((v: unknown) => {
      setDebouncedSearch(v as string)
      setPageIndex(0)
    }, 300),
    []
  )

  useEffect(() => {
    debouncedSetSearch(search)
  }, [search, debouncedSetSearch])

  const academicYearId = currentYear?.id ?? ''

  // Load classes for filter
  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId, academicYearId],
    queryFn: async () => {
      if (!schoolId || !academicYearId) return []
      const { data, error } = await supabase
        .from('classes')
        .select('id, name')
        .eq('school_id', schoolId)
        .eq('academic_year_id', academicYearId)
        .order('display_order')
      if (error) throw error
      return data ?? []
    },
    enabled: !!schoolId && !!academicYearId,
  })

  // Load sections for selected class filter
  const { data: sections = [] } = useQuery({
    queryKey: ['sections', schoolId, filterClass],
    queryFn: async () => {
      if (!schoolId || filterClass === 'ALL') return []
      const { data, error } = await supabase
        .from('sections')
        .select('id, name')
        .eq('school_id', schoolId)
        .eq('class_id', filterClass)
        .order('name')
      if (error) throw error
      return data ?? []
    },
    enabled: !!schoolId && filterClass !== 'ALL',
  })

  const { data: studentsData, isLoading } = useQuery({
    queryKey: [
      'students',
      schoolId,
      academicYearId,
      pageIndex,
      PAGE_SIZE,
      debouncedSearch,
      filterClass,
      filterSection,
      filterStatus,
      filterGender,
    ],
    queryFn: () => {
      if (!schoolId || !academicYearId) return { data: [], count: 0 }
      return getStudentsBySchool(schoolId, academicYearId, {
        page: pageIndex,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        classId: filterClass !== 'ALL' ? filterClass : undefined,
        sectionId: filterSection !== 'ALL' ? filterSection : undefined,
        status: filterStatus !== 'ALL' ? filterStatus : undefined,
        gender: filterGender !== 'ALL' ? filterGender : undefined,
      })
    },
    enabled: !!schoolId && !!academicYearId,
    placeholderData: (prev) => prev,
  })

  const rows = (studentsData?.data ?? []) as unknown as EnrollmentRow[]
  const totalCount = studentsData?.count ?? 0

  const queryClient = useQueryClient()

  const deactivateMutation = useMutation({
    mutationFn: (studentId: string) => deactivateStudent(studentId),
    onSuccess: () => {
      toast({ title: 'Student deactivated' })
      queryClient.invalidateQueries({ queryKey: ['students'] })
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to deactivate', description: err.message, variant: 'destructive' })
    },
  })

  // Export selected rows as CSV
  const handleExport = () => {
    const toExport = selectedRows.length > 0 ? selectedRows : rows
    if (toExport.length === 0) return

    const headers = ['Admission No.', 'First Name', 'Last Name', 'Gender', 'Class', 'Section', 'Roll No.', 'Status']
    const csv = [
      headers.join(','),
      ...toExport.map((r) => [
        r.students?.admission_number ?? '',
        r.students?.first_name ?? '',
        r.students?.last_name ?? '',
        r.students?.gender ?? '',
        r.classes?.name ?? '',
        r.sections?.name ?? '',
        r.roll_number ?? '',
        r.status,
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')),
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'students.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const columns: ColumnDef<EnrollmentRow>[] = [
    {
      id: 'student',
      header: 'Student',
      cell: ({ row }) => {
        const s = row.original.students
        if (!s) return null
        const name = `${s.first_name} ${s.last_name}`
        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src={s.photo_url ?? undefined} />
              <AvatarFallback className="text-xs">{getInitials(name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">{name}</p>
              <p className="text-xs text-muted-foreground">{s.admission_number}</p>
            </div>
          </div>
        )
      },
    },
    {
      id: 'class',
      header: 'Class-Section',
      cell: ({ row }) => {
        const cls = row.original.classes?.name
        const sec = row.original.sections?.name
        return cls && sec ? <span className="text-sm">{cls} – {sec}</span> : <span className="text-muted-foreground text-xs">—</span>
      },
    },
    {
      id: 'roll',
      header: 'Roll No.',
      cell: ({ row }) => <span className="text-sm">{row.original.roll_number ?? '—'}</span>,
    },
    {
      id: 'gender',
      header: 'Gender',
      cell: ({ row }) => {
        const g = row.original.students?.gender
        return g ? <span className="text-sm capitalize">{g.toLowerCase()}</span> : <span className="text-muted-foreground text-xs">—</span>
      },
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const s = row.original.status
        return (
          <Badge variant={s === 'ACTIVE' ? 'success' : 'secondary'} className="text-xs">
            {s}
          </Badge>
        )
      },
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const studentId = row.original.students?.id
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => studentId && navigate(`/students/${studentId}`)}>
                <Eye className="mr-2 h-4 w-4" /> View
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => studentId && navigate(`/students/${studentId}/edit`)}>
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => studentId && deactivateMutation.mutate(studentId)}
              >
                <UserX className="mr-2 h-4 w-4" /> Deactivate
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
      size: 50,
    },
  ]

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Students</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {currentYear?.name ?? 'Current'} · {totalCount} students
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
          {canManageStudents && (
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <PlusCircle className="mr-2 h-4 w-4" /> Add Student
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name or admission no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        <Select value={filterClass} onValueChange={(v) => { setFilterClass(v); setFilterSection('ALL'); setPageIndex(0) }}>
          <SelectTrigger className="w-36 h-9"><SelectValue placeholder="All Classes" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Classes</SelectItem>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterSection} onValueChange={(v) => { setFilterSection(v); setPageIndex(0) }} disabled={filterClass === 'ALL'}>
          <SelectTrigger className="w-36 h-9"><SelectValue placeholder="All Sections" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Sections</SelectItem>
            {sections.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setPageIndex(0) }}>
          <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Status</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="INACTIVE">Inactive</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterGender} onValueChange={(v) => { setFilterGender(v); setPageIndex(0) }}>
          <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Gender</SelectItem>
            <SelectItem value="MALE">Male</SelectItem>
            <SelectItem value="FEMALE">Female</SelectItem>
            <SelectItem value="OTHER">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={rows}
        isLoading={isLoading}
        showSearch={false}
        enableRowSelection
        onRowSelectionChange={(rows) => setSelectedRows(rows as EnrollmentRow[])}
        manualPagination
        pageCount={Math.ceil(totalCount / PAGE_SIZE)}
        pageIndex={pageIndex}
        onPageChange={setPageIndex}
        totalCount={totalCount}
        pageSize={PAGE_SIZE}
        emptyState={
          <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
            <p className="text-sm">No students found</p>
            {canManageStudents && (
              <Button size="sm" variant="outline" onClick={() => setDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add your first student
              </Button>
            )}
          </div>
        }
      />

      {/* Add student dialog */}
      {schoolId && academicYearId && (
        <StudentFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          schoolId={schoolId}
          academicYearId={academicYearId}
        />
      )}
    </div>
  )
}
