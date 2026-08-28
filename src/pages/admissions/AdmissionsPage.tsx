import { useState, useMemo, type ReactNode } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Plus, Eye, CheckCircle, XCircle, Clock, UserCheck, Users, FileText, ChevronDown } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { useToast } from '@/hooks/useToast'
import type { AdmissionStatus, Gender } from '@/types/database'

const STATUS_CONFIG: Record<AdmissionStatus, { label: string; color: string; icon: ReactNode }> = {
  APPLIED: { label: 'Applied', color: 'bg-blue-100 text-blue-800', icon: <FileText className="h-3 w-3" /> },
  UNDER_REVIEW: { label: 'Under Review', color: 'bg-yellow-100 text-yellow-800', icon: <Clock className="h-3 w-3" /> },
  APPROVED: { label: 'Approved', color: 'bg-green-100 text-green-800', icon: <CheckCircle className="h-3 w-3" /> },
  REJECTED: { label: 'Rejected', color: 'bg-red-100 text-red-800', icon: <XCircle className="h-3 w-3" /> },
  WAITLISTED: { label: 'Waitlisted', color: 'bg-purple-100 text-purple-800', icon: <Clock className="h-3 w-3" /> },
  ENROLLED: { label: 'Enrolled', color: 'bg-emerald-100 text-emerald-800', icon: <UserCheck className="h-3 w-3" /> },
}

const STATUS_TRANSITIONS: Record<AdmissionStatus, AdmissionStatus[]> = {
  APPLIED: ['UNDER_REVIEW', 'APPROVED', 'REJECTED', 'WAITLISTED'],
  UNDER_REVIEW: ['APPROVED', 'REJECTED', 'WAITLISTED'],
  APPROVED: ['ENROLLED', 'REJECTED'],
  REJECTED: [],
  WAITLISTED: ['APPROVED', 'REJECTED'],
  ENROLLED: [],
}

// ─────────────────────────────────────────────────────────────
// Admission Form (staff manual entry)
// ─────────────────────────────────────────────────────────────

const admissionSchema = z.object({
  student_name: z.string().min(2, 'Student name required'),
  date_of_birth: z.string().nullable().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).nullable().optional(),
  applying_class_id: z.string().nullable().optional(),
  parent_name: z.string().min(2, 'Parent name required'),
  phone: z.string().min(10, 'Phone required'),
  email: z.string().email().nullable().optional().or(z.literal('')),
  address: z.string().nullable().optional(),
  remarks: z.string().nullable().optional(),
})

type AdmissionFormValues = z.infer<typeof admissionSchema>

interface AdmissionFormDialogProps {
  open: boolean
  onClose: () => void
  schoolId: string
  academicYearId: string
}

function AdmissionFormDialog({ open, onClose, schoolId, academicYearId }: AdmissionFormDialogProps) {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId],
    queryFn: async () => {
      const { data } = await supabase.from('classes').select('id, name, display_order').eq('school_id', schoolId).order('display_order')
      return data ?? []
    },
  })

  const form = useForm<AdmissionFormValues>({
    resolver: zodResolver(admissionSchema),
    defaultValues: {
      student_name: '',
      date_of_birth: '',
      gender: null,
      applying_class_id: null,
      parent_name: '',
      phone: '',
      email: '',
      address: '',
      remarks: '',
    },
  })

  const mutation = useMutation({
    mutationFn: async (values: AdmissionFormValues) => {
      const appNo = `APP-${Date.now()}`
      const { data, error } = await supabase
        .from('admissions')
        .insert({
          school_id: schoolId,
          application_number: appNo,
          academic_year_id: academicYearId,
          student_name: values.student_name,
          date_of_birth: values.date_of_birth || null,
          gender: values.gender || null,
          applying_class_id: values.applying_class_id || null,
          parent_name: values.parent_name,
          phone: values.phone,
          email: values.email || null,
          address: values.address || null,
          status: 'APPLIED' as AdmissionStatus,
          documents: [],
          remarks: values.remarks || null,
        })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admissions', schoolId] })
      toast({ title: 'Admission application created' })
      onClose()
      form.reset()
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Admission Application</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="student_name" render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel>Student Full Name *</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="date_of_birth" render={({ field }) => (
                <FormItem>
                  <FormLabel>Date of Birth</FormLabel>
                  <FormControl>
                    <input type="date" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="gender" render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender</FormLabel>
                  <Select value={field.value ?? ''} onValueChange={(v) => field.onChange(v as Gender || null)}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="MALE">Male</SelectItem>
                      <SelectItem value="FEMALE">Female</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="applying_class_id" render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel>Applying for Class</FormLabel>
                  <Select value={field.value ?? ''} onValueChange={(v) => field.onChange(v || null)}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {classes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div className="border-t pt-3">
              <p className="text-sm font-medium mb-3">Parent/Guardian Details</p>
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="parent_name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Parent Name *</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone *</FormLabel>
                    <FormControl><Input type="tel" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input type="email" {...field} value={field.value ?? ''} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="address" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl><Input {...field} value={field.value ?? ''} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </div>

            <FormField control={form.control} name="remarks" render={({ field }) => (
              <FormItem>
                <FormLabel>Remarks</FormLabel>
                <FormControl><Textarea rows={2} {...field} value={field.value ?? ''} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Submitting…' : 'Submit Application'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// ─────────────────────────────────────────────────────────────
// Enroll Dialog
// ─────────────────────────────────────────────────────────────

interface EnrollDialogProps {
  open: boolean
  onClose: () => void
  admission: any
  schoolId: string
  academicYearId: string
}

function EnrollDialog({ open, onClose, admission, schoolId, academicYearId }: EnrollDialogProps) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [classId, setClassId] = useState<string | null>(admission?.applying_class_id ?? null)
  const [sectionId, setSectionId] = useState<string | null>(null)
  const [admissionNumber, setAdmissionNumber] = useState('')

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId],
    queryFn: async () => {
      const { data } = await supabase.from('classes').select('id, name, display_order').eq('school_id', schoolId).order('display_order')
      return data ?? []
    },
  })

  const { data: sections = [] } = useQuery({
    queryKey: ['sections', schoolId, classId],
    queryFn: async () => {
      const { data } = await supabase.from('sections').select('id, name').eq('school_id', schoolId).eq('class_id', classId!).order('name')
      return data ?? []
    },
    enabled: !!classId,
  })

  const mutation = useMutation({
    mutationFn: async () => {
      if (!classId || !sectionId || !admissionNumber) throw new Error('All fields are required')

      // 1. Parse student name
      const parts = admission.student_name.trim().split(' ')
      const first_name = parts[0]
      const last_name = parts.slice(1).join(' ') || '—'

      // 2. Insert student
      const { data: student, error: studentErr } = await supabase
        .from('students')
        .insert({
          school_id: schoolId,
          admission_number: admissionNumber,
          first_name,
          last_name,
          date_of_birth: admission.date_of_birth ?? null,
          gender: admission.gender ?? null,
          address: admission.address ?? null,
          admission_date: format(new Date(), 'yyyy-MM-dd'),
          status: 'ACTIVE',
        })
        .select()
        .single()
      if (studentErr) throw studentErr

      // 3. Insert parent
      const { data: parent, error: parentErr } = await supabase
        .from('parents')
        .insert({
          school_id: schoolId,
          father_name: admission.parent_name,
          phone: admission.phone,
          email: admission.email ?? null,
          address: admission.address ?? null,
        })
        .select()
        .single()
      if (parentErr) throw parentErr

      // 4. Link student-parent
      await supabase.from('student_parents').insert({
        student_id: student.id,
        parent_id: parent.id,
        relationship: 'PARENT',
        is_primary: true,
      })

      // 5. Enroll student
      await supabase.from('student_enrollments').insert({
        school_id: schoolId,
        academic_year_id: academicYearId,
        student_id: student.id,
        class_id: classId,
        section_id: sectionId,
        status: 'ACTIVE',
        enrollment_date: format(new Date(), 'yyyy-MM-dd'),
      })

      // 6. Update admission status
      const { error: admErr } = await supabase
        .from('admissions')
        .update({ status: 'ENROLLED' })
        .eq('id', admission.id)
        .eq('school_id', schoolId)
      if (admErr) throw admErr
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admissions', schoolId] })
      toast({ title: 'Student enrolled successfully!' })
      onClose()
    },
    onError: (err: Error) => {
      toast({ title: 'Enrollment failed', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Enroll Student — {admission?.student_name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="mb-1 block">Admission Number *</Label>
            <Input value={admissionNumber} onChange={(e) => setAdmissionNumber(e.target.value)} placeholder="e.g. 2024-001" />
          </div>
          <div>
            <Label className="mb-1 block">Class *</Label>
            <Select value={classId ?? ''} onValueChange={(v) => { setClassId(v); setSectionId(null) }}>
              <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
              <SelectContent>{classes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1 block">Section *</Label>
            <Select value={sectionId ?? ''} onValueChange={setSectionId} disabled={!classId}>
              <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
              <SelectContent>{sections.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !classId || !sectionId || !admissionNumber}
          >
            {mutation.isPending ? 'Enrolling…' : 'Enroll Student'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─────────────────────────────────────────────────────────────
// Detail Dialog
// ─────────────────────────────────────────────────────────────

function AdmissionDetailDialog({ open, onClose, admission }: { open: boolean; onClose: () => void; admission: any }) {
  if (!admission) return null
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Admission Detail — {admission.application_number}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <div><div className="text-xs text-muted-foreground">Student Name</div><div className="font-medium">{admission.student_name}</div></div>
            <div><div className="text-xs text-muted-foreground">Status</div>
              <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', STATUS_CONFIG[admission.status as AdmissionStatus].color)}>
                {STATUS_CONFIG[admission.status as AdmissionStatus].label}
              </span>
            </div>
            <div><div className="text-xs text-muted-foreground">Date of Birth</div><div>{admission.date_of_birth ? format(new Date(admission.date_of_birth), 'dd MMM yyyy') : '—'}</div></div>
            <div><div className="text-xs text-muted-foreground">Gender</div><div>{admission.gender ?? '—'}</div></div>
            <div><div className="text-xs text-muted-foreground">Parent Name</div><div className="font-medium">{admission.parent_name}</div></div>
            <div><div className="text-xs text-muted-foreground">Phone</div><div>{admission.phone}</div></div>
            <div><div className="text-xs text-muted-foreground">Email</div><div>{admission.email ?? '—'}</div></div>
            <div><div className="text-xs text-muted-foreground">Applied On</div><div>{format(new Date(admission.created_at), 'dd MMM yyyy')}</div></div>
          </div>
          {admission.address && <div><div className="text-xs text-muted-foreground">Address</div><div>{admission.address}</div></div>}
          {admission.remarks && <div><div className="text-xs text-muted-foreground">Remarks</div><div>{admission.remarks}</div></div>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────

export default function AdmissionsPage() {
  const { schoolId } = useAuth()
  const { data: academicYear } = useCurrentAcademicYear()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const [statusFilter, setStatusFilter] = useState<AdmissionStatus | 'all'>('all')
  const [classFilter, setClassFilter] = useState<string>('all')
  const [addOpen, setAddOpen] = useState(false)
  const [detailAdmission, setDetailAdmission] = useState<any | null>(null)
  const [enrollAdmission, setEnrollAdmission] = useState<any | null>(null)

  const { data: admissions = [], isLoading } = useQuery({
    queryKey: ['admissions', schoolId, academicYear?.id],
    queryFn: async () => {
      let query = supabase
        .from('admissions')
        .select('*, classes(name)')
        .eq('school_id', schoolId!)
        .eq('academic_year_id', academicYear!.id)
        .order('created_at', { ascending: false })
      const { data, error } = await query
      if (error) throw error
      return data ?? []
    },
    enabled: !!schoolId && !!academicYear?.id,
  })

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId],
    queryFn: async () => {
      const { data } = await supabase.from('classes').select('id, name, display_order').eq('school_id', schoolId!).order('display_order')
      return data ?? []
    },
    enabled: !!schoolId,
  })

  const stats = useMemo(() => {
    const s = { APPLIED: 0, UNDER_REVIEW: 0, APPROVED: 0, REJECTED: 0, WAITLISTED: 0, ENROLLED: 0 }
    admissions.forEach((a) => { s[a.status as AdmissionStatus]++ })
    return { ...s, total: admissions.length }
  }, [admissions])

  const filtered = useMemo(() => {
    return admissions.filter((a) => {
      const statusOk = statusFilter === 'all' || a.status === statusFilter
      const classOk = classFilter === 'all' || a.applying_class_id === classFilter
      return statusOk && classOk
    })
  }, [admissions, statusFilter, classFilter])

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AdmissionStatus }) => {
      const { error } = await supabase
        .from('admissions')
        .update({ status })
        .eq('id', id)
        .eq('school_id', schoolId!)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admissions', schoolId] })
      toast({ title: 'Status updated' })
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'destructive' }),
  })

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6" /> Admissions
          </h1>
          <p className="text-muted-foreground mt-1">Manage admission applications</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Add Application
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6">
        {[
          { key: 'total', label: 'Total', color: 'text-gray-700' },
          { key: 'APPLIED', label: 'Applied', color: 'text-blue-600' },
          { key: 'UNDER_REVIEW', label: 'Under Review', color: 'text-yellow-600' },
          { key: 'APPROVED', label: 'Approved', color: 'text-green-600' },
          { key: 'REJECTED', label: 'Rejected', color: 'text-red-600' },
          { key: 'ENROLLED', label: 'Enrolled', color: 'text-emerald-600' },
        ].map(({ key, label, color }) => (
          <Card key={key} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter(key as any)}>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className={cn('text-2xl font-bold', color)}>{(stats as any)[key] ?? 0}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {Object.keys(STATUS_CONFIG).map((s) => (
              <SelectItem key={s} value={s}>{STATUS_CONFIG[s as AdmissionStatus].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={classFilter} onValueChange={setClassFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="All Classes" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {classes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2 font-medium">App. No.</th>
                <th className="text-left px-4 py-2 font-medium">Student Name</th>
                <th className="text-left px-4 py-2 font-medium">Class</th>
                <th className="text-left px-4 py-2 font-medium">Parent Name</th>
                <th className="text-left px-4 py-2 font-medium">Phone</th>
                <th className="text-left px-4 py-2 font-medium">Date</th>
                <th className="text-center px-4 py-2 font-medium">Status</th>
                <th className="text-right px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((adm) => {
                const cfg = STATUS_CONFIG[adm.status as AdmissionStatus]
                const transitions = STATUS_TRANSITIONS[adm.status as AdmissionStatus]
                return (
                  <tr key={adm.id} className="border-t hover:bg-muted/20">
                    <td className="px-4 py-2 font-mono text-xs text-primary font-semibold">{adm.application_number}</td>
                    <td className="px-4 py-2 font-medium">{adm.student_name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{adm.classes?.name ?? '—'}</td>
                    <td className="px-4 py-2">{adm.parent_name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{adm.phone}</td>
                    <td className="px-4 py-2 text-muted-foreground">{format(new Date(adm.created_at), 'dd MMM yyyy')}</td>
                    <td className="px-4 py-2 text-center">
                      <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', cfg.color)}>
                        {cfg.icon} {cfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setDetailAdmission(adm)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        {adm.status === 'APPROVED' && (
                          <Button size="sm" variant="outline" className="text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={() => setEnrollAdmission(adm)}>
                            <UserCheck className="mr-1 h-3.5 w-3.5" /> Enroll
                          </Button>
                        )}
                        {transitions.length > 0 && adm.status !== 'ENROLLED' && (
                          <Select
                            value=""
                            onValueChange={(v) => {
                              if (v === 'ENROLLED') {
                                setEnrollAdmission(adm)
                              } else {
                                updateStatusMutation.mutate({ id: adm.id, status: v as AdmissionStatus })
                              }
                            }}
                          >
                            <SelectTrigger className="h-8 w-auto gap-1 text-xs px-2">
                              Change Status <ChevronDown className="h-3 w-3" />
                            </SelectTrigger>
                            <SelectContent>
                              {transitions.map((s) => (
                                <SelectItem key={s} value={s}>
                                  {STATUS_CONFIG[s].label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-muted-foreground">No applications found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {schoolId && academicYear?.id && (
        <AdmissionFormDialog
          open={addOpen}
          onClose={() => setAddOpen(false)}
          schoolId={schoolId}
          academicYearId={academicYear.id}
        />
      )}

      <AdmissionDetailDialog
        open={!!detailAdmission}
        onClose={() => setDetailAdmission(null)}
        admission={detailAdmission}
      />

      {enrollAdmission && schoolId && academicYear?.id && (
        <EnrollDialog
          open={!!enrollAdmission}
          onClose={() => setEnrollAdmission(null)}
          admission={enrollAdmission}
          schoolId={schoolId}
          academicYearId={academicYear.id}
        />
      )}
    </div>
  )
}
