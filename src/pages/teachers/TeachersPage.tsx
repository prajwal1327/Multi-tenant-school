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
import { getTeachersBySchool, createTeacher, generateEmployeeId } from '@/services/teachers'
import { getInitials, debounce } from '@/lib/utils'

// ── Schema ────────────────────────────────────────────────────────────────────

const teacherSchema = z.object({
  employee_id: z.string().min(1, 'Employee ID is required'),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  qualification: z.string().optional(),
  joining_date: z.string().optional(),
})

type TeacherFormValues = z.infer<typeof teacherSchema>

// ── Add Teacher Dialog ────────────────────────────────────────────────────────

interface TeacherFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  schoolId: string
}

function TeacherFormDialog({ open, onOpenChange, schoolId }: TeacherFormDialogProps) {
  const queryClient = useQueryClient()

  const form = useForm<TeacherFormValues>({
    resolver: zodResolver(teacherSchema),
    defaultValues: {
      employee_id: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      department: '',
      designation: '',
      qualification: '',
      joining_date: new Date().toISOString().split('T')[0],
    },
  })

  useEffect(() => {
    if (open) {
      generateEmployeeId(schoolId)
        .then((id) => form.setValue('employee_id', id))
        .catch(() => {})
    }
  }, [open, schoolId, form])

  const mutation = useMutation({
    mutationFn: async (values: TeacherFormValues) => {
      // First create/find profile for the teacher
      // In a real app this might create an auth user; here we just create the teacher record
      const teacher = await createTeacher(
        {
          employee_id: values.employee_id,
          first_name: values.first_name,
          last_name: values.last_name,
          email: values.email,
          phone: values.phone,
          department: values.department,
          designation: values.designation,
          qualification: values.qualification,
          joining_date: values.joining_date,
        },
        schoolId
      )
      return teacher
    },
    onSuccess: () => {
      toast({ title: 'Teacher added successfully' })
      queryClient.invalidateQueries({ queryKey: ['teachers'] })
      onOpenChange(false)
      form.reset()
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to add teacher', description: err.message, variant: 'destructive' })
    },
  })

  const departments = ['Mathematics', 'Science', 'English', 'Social Studies', 'Physical Education', 'Arts', 'Computer Science', 'Languages', 'Commerce', 'Administration']

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Teacher</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="first_name" render={({ field }) => (
                <FormItem>
                  <FormLabel>First Name *</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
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
              <FormField control={form.control} name="employee_id" render={({ field }) => (
                <FormItem>
                  <FormLabel>Employee ID *</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="joining_date" render={({ field }) => (
                <FormItem>
                  <FormLabel>Joining Date</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                </FormItem>
              )} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel>Email *</FormLabel>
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

            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="department" render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? ''}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {departments.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              <FormField control={form.control} name="designation" render={({ field }) => (
                <FormItem>
                  <FormLabel>Designation</FormLabel>
                  <FormControl><Input placeholder="e.g. Senior Teacher" {...field} /></FormControl>
                </FormItem>
              )} />
            </div>

            <FormField control={form.control} name="qualification" render={({ field }) => (
              <FormItem>
                <FormLabel>Qualification</FormLabel>
                <FormControl><Input placeholder="e.g. B.Ed, M.Sc" {...field} /></FormControl>
              </FormItem>
            )} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Saving...' : 'Save Teacher'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

type TeacherRow = {
  id: string
  employee_id: string
  department: string | null
  designation: string | null
  qualification: string | null
  joining_date: string | null
  status: string
  profiles: {
    id: string
    full_name: string
    email: string
    phone: string | null
    avatar_url: string | null
  } | null
}

export default function TeachersPage() {
  const { schoolId, isAdmin } = useAuth()
  const { data: currentYear } = useCurrentAcademicYear()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterDept, setFilterDept] = useState('ALL')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [dialogOpen, setDialogOpen] = useState(false)

  const debouncedSetSearch = useCallback(
    debounce((v: unknown) => setDebouncedSearch(v as string), 300),
    []
  )

  useEffect(() => {
    debouncedSetSearch(search)
  }, [search, debouncedSetSearch])

  const { data: teachersData, isLoading } = useQuery({
    queryKey: ['teachers', schoolId, debouncedSearch, filterDept, filterStatus],
    queryFn: () => {
      if (!schoolId) return { data: [], count: 0 }
      return getTeachersBySchool(schoolId, {
        search: debouncedSearch || undefined,
        department: filterDept !== 'ALL' ? filterDept : undefined,
        status: filterStatus !== 'ALL' ? filterStatus : undefined,
      })
    },
    enabled: !!schoolId,
  })

  const teachers = (teachersData?.data ?? []) as unknown as TeacherRow[]

  const deactivateMutation = useMutation({
    mutationFn: async (teacherId: string) => {
      const { error } = await supabase
        .from('teachers')
        .update({ status: 'INACTIVE' })
        .eq('id', teacherId)
        .eq('school_id', schoolId!)
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'Teacher deactivated' })
      queryClient.invalidateQueries({ queryKey: ['teachers'] })
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to deactivate', description: err.message, variant: 'destructive' })
    },
  })

  // Gather unique departments for filter
  const departments = [...new Set(teachers.map((t) => t.department).filter(Boolean))]

  const columns: ColumnDef<TeacherRow>[] = [
    {
      id: 'teacher',
      header: 'Teacher',
      cell: ({ row }) => {
        const p = row.original.profiles
        const name = p?.full_name ?? `${row.original.employee_id}`
        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src={p?.avatar_url ?? undefined} />
              <AvatarFallback className="text-xs">{getInitials(name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">{name}</p>
              <p className="text-xs text-muted-foreground">{p?.email}</p>
            </div>
          </div>
        )
      },
    },
    {
      accessorKey: 'employee_id',
      header: 'Employee ID',
      cell: ({ row }) => <span className="font-mono text-sm">{row.original.employee_id}</span>,
    },
    {
      accessorKey: 'department',
      header: 'Department',
      cell: ({ row }) => <span className="text-sm">{row.original.department ?? '—'}</span>,
    },
    {
      accessorKey: 'designation',
      header: 'Designation',
      cell: ({ row }) => <span className="text-sm">{row.original.designation ?? '—'}</span>,
    },
    {
      accessorKey: 'qualification',
      header: 'Qualification',
      cell: ({ row }) => <span className="text-sm">{row.original.qualification ?? '—'}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'ACTIVE' ? 'success' : 'secondary'} className="text-xs">
          {row.original.status}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => navigate(`/teachers/${row.original.id}`)}>
              <Eye className="mr-2 h-4 w-4" /> View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate(`/teachers/${row.original.id}/edit`)}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => deactivateMutation.mutate(row.original.id)}
            >
              <UserX className="mr-2 h-4 w-4" /> Deactivate
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      size: 50,
    },
  ]

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Teachers</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {currentYear?.name ?? 'Current'} · {teachersData?.count ?? 0} teachers
          </p>
        </div>
        {isAdmin && (
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Teacher
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name or employee ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>

        <Select value={filterDept} onValueChange={setFilterDept}>
          <SelectTrigger className="w-44 h-9"><SelectValue placeholder="All Departments" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Departments</SelectItem>
            {departments.map((d) => <SelectItem key={d!} value={d!}>{d}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Status</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="INACTIVE">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={teachers}
        isLoading={isLoading}
        showSearch={false}
        emptyState={
          <div className="flex flex-col items-center gap-2 py-8 text-muted-foreground">
            <p className="text-sm">No teachers found</p>
            {isAdmin && (
              <Button size="sm" variant="outline" onClick={() => setDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add your first teacher
              </Button>
            )}
          </div>
        }
      />

      {schoolId && (
        <TeacherFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          schoolId={schoolId}
        />
      )}
    </div>
  )
}
