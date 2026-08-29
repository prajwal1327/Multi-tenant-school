import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Plus, Pencil, Trash2, DollarSign, Users, TrendingUp, AlertCircle, CreditCard, Receipt } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { useToast } from '@/hooks/useToast'
import {
  getFeeStructures, createFeeStructure, updateFeeStructure, deleteFeeStructure,
  assignFeesToClass, recordPayment, generateReceiptNumber,
} from '@/services/fees'
import type { FeeFrequency, FeeStatus, PaymentMethod } from '@/types/database'

const FREQ_LABELS: Record<FeeFrequency, string> = {
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  HALF_YEARLY: 'Half-Yearly',
  ANNUALLY: 'Annually',
  ONE_TIME: 'One-Time',
}

const FEE_STATUS_COLORS: Record<FeeStatus, string> = {
  PAID: 'bg-green-100 text-green-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
  PARTIAL: 'bg-blue-100 text-blue-800',
  OVERDUE: 'bg-red-100 text-red-800',
  WAIVED: 'bg-gray-100 text-gray-700',
}

const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'CHEQUE', 'ONLINE', 'UPI', 'NEFT', 'DD']

// ─────────────────────────────────────────────────────────────
// Fee Structure Form Dialog
// ─────────────────────────────────────────────────────────────

const feeSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  class_id: z.string().nullable().optional(),
  amount: z.coerce.number().positive('Amount must be positive'),
  frequency: z.enum(['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'ANNUALLY', 'ONE_TIME']),
  due_date: z.string().nullable().optional(),
  is_mandatory: z.boolean(),
  description: z.string().nullable().optional(),
})

type FeeFormValues = z.infer<typeof feeSchema>

interface FeeStructureDialogProps {
  open: boolean
  onClose: () => void
  existing?: any
  schoolId: string
  academicYearId: string
}

function FeeStructureDialog({ open, onClose, existing, schoolId, academicYearId }: FeeStructureDialogProps) {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId],
    queryFn: async () => {
      const { data } = await supabase.from('classes').select('id, name, display_order').eq('school_id', schoolId).order('display_order')
      return data ?? []
    },
  })

  const form = useForm<FeeFormValues>({
    resolver: zodResolver(feeSchema),
    defaultValues: {
      name: existing?.name ?? '',
      class_id: existing?.class_id ?? null,
      amount: existing?.amount ?? 0,
      frequency: existing?.frequency ?? 'MONTHLY',
      due_date: existing?.due_date ?? '',
      is_mandatory: existing?.is_mandatory ?? true,
      description: existing?.description ?? '',
    },
  })

  const mutation = useMutation({
    mutationFn: async (values: FeeFormValues) => {
      const data = {
        school_id: schoolId,
        academic_year_id: academicYearId,
        name: values.name,
        class_id: values.class_id || null,
        amount: values.amount,
        frequency: values.frequency,
        due_date: values.due_date || null,
        is_mandatory: values.is_mandatory,
        description: values.description || null,
      }
      if (existing) {
        return updateFeeStructure(existing.id, schoolId, data)
      }
      return createFeeStructure(data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fee-structures', schoolId, academicYearId] })
      toast({ title: existing ? 'Fee structure updated' : 'Fee structure created' })
      onClose()
      form.reset()
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{existing ? 'Edit Fee Structure' : 'Add Fee Structure'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>Name *</FormLabel>
                <FormControl><Input placeholder="e.g. Tuition Fee Q1" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="class_id" render={({ field }) => (
              <FormItem>
                <FormLabel>Class (leave blank for all)</FormLabel>
                <Select value={field.value ?? 'all'} onValueChange={(v) => field.onChange(v === 'all' ? null : v)}>
                  <FormControl><SelectTrigger><SelectValue placeholder="All classes" /></SelectTrigger></FormControl>
                  <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                    {classes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="amount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount (₹) *</FormLabel>
                  <FormControl><Input type="number" min={0} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="frequency" render={({ field }) => (
                <FormItem>
                  <FormLabel>Frequency *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      {Object.entries(FREQ_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="due_date" render={({ field }) => (
              <FormItem>
                <FormLabel>Due Date</FormLabel>
                <FormControl>
                  <input type="date" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="is_mandatory" render={({ field }) => (
              <FormItem className="flex items-center gap-3">
                <FormControl>
                  <input type="checkbox" checked={field.value} onChange={field.onChange} className="h-4 w-4 rounded border-gray-300" />
                </FormControl>
                <FormLabel className="!mt-0">Mandatory Fee</FormLabel>
              </FormItem>
            )} />
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl><Textarea rows={2} placeholder="Optional description" {...field} value={field.value ?? ''} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Saving…' : existing ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// ─────────────────────────────────────────────────────────────
// Payment Dialog
// ─────────────────────────────────────────────────────────────

const paymentSchema = z.object({
  student_search: z.string().optional(),
  fee_assignment_id: z.string().nullable().optional(),
  amount: z.coerce.number().positive('Amount required'),
  payment_date: z.string().min(1, 'Date required'),
  payment_method: z.enum(['CASH', 'CHEQUE', 'ONLINE', 'UPI', 'NEFT', 'DD']),
  reference_number: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
})

type PaymentFormValues = z.infer<typeof paymentSchema>

interface PaymentDialogProps {
  open: boolean
  onClose: () => void
  schoolId: string
  presetStudentId?: string
  presetAssignmentId?: string
}

function PaymentDialog({ open, onClose, schoolId, presetStudentId, presetAssignmentId }: PaymentDialogProps) {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [studentId, setStudentId] = useState<string | null>(presetStudentId ?? null)
  const [studentSearch, setStudentSearch] = useState('')

  const { data: searchResults = [] } = useQuery({
    queryKey: ['student-search', schoolId, studentSearch],
    queryFn: async () => {
      if (studentSearch.length < 2) return []
      const { data } = await supabase
        .from('students')
        .select('id, first_name, last_name, admission_number')
        .eq('school_id', schoolId)
        .or(`first_name.ilike.%${studentSearch}%,last_name.ilike.%${studentSearch}%,admission_number.ilike.%${studentSearch}%`)
        .limit(8)
      return data ?? []
    },
    enabled: studentSearch.length >= 2,
  })

  const { data: assignments = [] } = useQuery({
    queryKey: ['student-fee-assignments', schoolId, studentId],
    queryFn: async () => {
      const { data } = await supabase
        .from('student_fee_assignments')
        .select('id, final_amount, status, fee_structures(name)')
        .eq('school_id', schoolId)
        .eq('student_id', studentId!)
        .in('status', ['PENDING', 'PARTIAL', 'OVERDUE'])
      return data ?? []
    },
    enabled: !!studentId,
  })

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      fee_assignment_id: presetAssignmentId ?? null,
      amount: 0,
      payment_date: format(new Date(), 'yyyy-MM-dd'),
      payment_method: 'CASH',
      reference_number: '',
      notes: '',
    },
  })

  const mutation = useMutation({
    mutationFn: async (values: PaymentFormValues) => {
      const receipt = await generateReceiptNumber(schoolId)
      return recordPayment({
        school_id: schoolId,
        student_id: studentId!,
        fee_assignment_id: values.fee_assignment_id || null,
        receipt_number: receipt,
        amount: values.amount,
        payment_date: values.payment_date,
        payment_method: values.payment_method,
        reference_number: values.reference_number || null,
        notes: values.notes || null,
        collected_by: profile?.id ?? null,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-fee-assignments'] })
      queryClient.invalidateQueries({ queryKey: ['fee-payments'] })
      toast({ title: 'Payment recorded successfully' })
      onClose()
      form.reset()
    },
    onError: (err: Error) => {
      toast({ title: 'Error recording payment', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Student search */}
          {!presetStudentId && (
            <div className="relative">
              <Label className="mb-1 block">Search Student</Label>
              <Input
                placeholder="Name or admission number"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />
              {searchResults.length > 0 && (
                <div className="absolute z-10 w-full bg-background border rounded-md shadow-md mt-1 max-h-48 overflow-y-auto">
                  {searchResults.map((s: any) => (
                    <button
                      key={s.id}
                      type="button"
                      className="w-full text-left px-3 py-2 text-sm hover:bg-accent"
                      onClick={() => { setStudentId(s.id); setStudentSearch(`${s.first_name} ${s.last_name}`) }}
                    >
                      {s.first_name} {s.last_name} <span className="text-muted-foreground">({s.admission_number})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Fee assignment */}
          {studentId && (
            <div>
              <Label className="mb-1 block">Fee</Label>
              <Select
                value={form.watch('fee_assignment_id') ?? ''}
                onValueChange={(v) => form.setValue('fee_assignment_id', v || null)}
              >
                <SelectTrigger><SelectValue placeholder="Select fee (optional)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No specific fee</SelectItem>
                  {assignments.map((a: any) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.fee_structures?.name} — ₹{a.final_amount} ({a.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="mb-1 block">Amount (₹) *</Label>
              <Input type="number" min={0} {...form.register('amount', { valueAsNumber: true })} />
            </div>
            <div>
              <Label className="mb-1 block">Payment Date *</Label>
              <input type="date" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" {...form.register('payment_date')} />
            </div>
          </div>

          <div>
            <Label className="mb-1 block">Payment Method *</Label>
            <Select value={form.watch('payment_method')} onValueChange={(v) => form.setValue('payment_method', v as PaymentMethod)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="mb-1 block">Reference Number</Label>
            <Input placeholder="Optional" {...form.register('reference_number')} />
          </div>

          <div>
            <Label className="mb-1 block">Notes</Label>
            <Textarea rows={2} placeholder="Optional" {...form.register('notes')} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={form.handleSubmit((v) => mutation.mutate(v))}
            disabled={mutation.isPending || !studentId}
          >
            {mutation.isPending ? 'Recording…' : 'Record Payment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─────────────────────────────────────────────────────────────
// Tab 1: Fee Structures
// ─────────────────────────────────────────────────────────────

function FeeStructuresTab({ schoolId, academicYearId }: { schoolId: string; academicYearId: string }) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const [editFS, setEditFS] = useState<any>(null)
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false)
  const [bulkFSId, setBulkFSId] = useState<string | null>(null)
  const [bulkClassId, setBulkClassId] = useState<string | null>(null)

  const { data: feeStructures = [], isLoading } = useQuery({
    queryKey: ['fee-structures', schoolId, academicYearId],
    queryFn: () => getFeeStructures(schoolId, academicYearId),
  })

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId],
    queryFn: async () => {
      const { data } = await supabase.from('classes').select('id, name, display_order').eq('school_id', schoolId).order('display_order')
      return data ?? []
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFeeStructure(id, schoolId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fee-structures', schoolId, academicYearId] })
      toast({ title: 'Fee structure deleted' })
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'destructive' }),
  })

  const bulkAssignMutation = useMutation({
    mutationFn: () => assignFeesToClass(bulkFSId!, bulkClassId!, schoolId, academicYearId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-fee-assignments'] })
      toast({ title: 'Fees assigned to class' })
      setBulkDialogOpen(false)
    },
    onError: (err: Error) => toast({ title: 'Error', description: err.message, variant: 'destructive' }),
  })

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{feeStructures.length} fee structure(s) defined</p>
        <Button onClick={() => { setEditFS(null); setFormOpen(true) }}>
          <Plus className="mr-2 h-4 w-4" /> Add Fee Structure
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : feeStructures.length === 0 ? (
        <div className="text-center py-12 border rounded-lg text-muted-foreground">No fee structures defined yet.</div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Name</th>
                <th className="text-left px-4 py-2 font-medium">Class</th>
                <th className="text-right px-4 py-2 font-medium">Amount</th>
                <th className="text-left px-4 py-2 font-medium">Frequency</th>
                <th className="text-left px-4 py-2 font-medium">Due Date</th>
                <th className="text-center px-4 py-2 font-medium">Mandatory</th>
                <th className="text-right px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {feeStructures.map((fs: any) => (
                <tr key={fs.id} className="border-t hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{fs.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{fs.classes?.name ?? 'All Classes'}</td>
                  <td className="px-4 py-3 text-right font-medium">₹{fs.amount.toLocaleString()}</td>
                  <td className="px-4 py-3">{FREQ_LABELS[fs.frequency as FeeFrequency]}</td>
                  <td className="px-4 py-3 text-muted-foreground">{fs.due_date ? format(new Date(fs.due_date), 'dd MMM yyyy') : '—'}</td>
                  <td className="px-4 py-3 text-center">
                    {fs.is_mandatory ? <Badge>Yes</Badge> : <Badge variant="outline">No</Badge>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => { setBulkFSId(fs.id); setBulkDialogOpen(true) }}>
                        <Users className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => { setEditFS(fs); setFormOpen(true) }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => {
                        if (confirm(`Delete "${fs.name}"?`)) deleteMutation.mutate(fs.id)
                      }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FeeStructureDialog
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditFS(null) }}
        existing={editFS}
        schoolId={schoolId}
        academicYearId={academicYearId}
      />

      {/* Bulk Assign Dialog */}
      <Dialog open={bulkDialogOpen} onOpenChange={(o) => !o && setBulkDialogOpen(false)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Assign Fee to Class</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Label>Select Class</Label>
            <Select value={bulkClassId ?? ''} onValueChange={setBulkClassId}>
              <SelectTrigger><SelectValue placeholder="Choose class" /></SelectTrigger>
              <SelectContent>{classes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">This will assign the fee to all active students in the selected class.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => bulkAssignMutation.mutate()} disabled={!bulkClassId || bulkAssignMutation.isPending}>
              {bulkAssignMutation.isPending ? 'Assigning…' : 'Assign'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Tab 2: Student Fees
// ─────────────────────────────────────────────────────────────

function StudentFeesTab({ schoolId, academicYearId }: { schoolId: string; academicYearId: string }) {
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [classFilter, setClassFilter] = useState<string>('all')
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null)

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId],
    queryFn: async () => {
      const { data } = await supabase.from('classes').select('id, name, display_order').eq('school_id', schoolId).order('display_order')
      return data ?? []
    },
  })

  const { data: studentFees = [], isLoading } = useQuery({
    queryKey: ['student-fees-all', schoolId, classFilter, statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('student_fee_assignments')
        .select(`
          id, amount, discount, final_amount, status,
          students(id, first_name, last_name, admission_number,
            student_enrollments(class_id, classes(name), section_id, sections(name))
          ),
          fee_structures(name, frequency)
        `)
        .eq('school_id', schoolId)

      if (statusFilter !== 'all') query = query.eq('status', statusFilter)
      const { data, error } = await query.order('created_at', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })

  const filtered = useMemo(() => {
    if (classFilter === 'all') return studentFees
    return studentFees.filter((sf: any) => {
      const enrollments = sf.students?.student_enrollments ?? []
      return enrollments.some((e: any) => e.class_id === classFilter)
    })
  }, [studentFees, classFilter])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3">
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All Classes" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="All Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {(['PAID', 'PENDING', 'PARTIAL', 'OVERDUE', 'WAIVED'] as FeeStatus[]).map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => { setSelectedStudentId(null); setSelectedAssignmentId(null); setPaymentOpen(true) }}>
          <CreditCard className="mr-2 h-4 w-4" /> Record Payment
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Student</th>
                <th className="text-left px-4 py-2 font-medium">Class</th>
                <th className="text-left px-4 py-2 font-medium">Fee</th>
                <th className="text-right px-4 py-2 font-medium">Amount</th>
                <th className="text-right px-4 py-2 font-medium">Discount</th>
                <th className="text-right px-4 py-2 font-medium">Final</th>
                <th className="text-center px-4 py-2 font-medium">Status</th>
                <th className="text-right px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((sf: any) => {
                const enrollments = sf.students?.student_enrollments ?? []
                const classInfo = enrollments[0]?.classes?.name ?? '—'
                return (
                  <tr key={sf.id} className="border-t hover:bg-muted/20">
                    <td className="px-4 py-2">
                      <div className="font-medium">{sf.students?.first_name} {sf.students?.last_name}</div>
                      <div className="text-xs text-muted-foreground">{sf.students?.admission_number}</div>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">{classInfo}</td>
                    <td className="px-4 py-2">{sf.fee_structures?.name}</td>
                    <td className="px-4 py-2 text-right">₹{sf.amount.toLocaleString()}</td>
                    <td className="px-4 py-2 text-right text-green-600">
                      {sf.discount > 0 ? `-₹${sf.discount.toLocaleString()}` : '—'}
                    </td>
                    <td className="px-4 py-2 text-right font-semibold">₹{sf.final_amount.toLocaleString()}</td>
                    <td className="px-4 py-2 text-center">
                      <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold', FEE_STATUS_COLORS[sf.status as FeeStatus])}>
                        {sf.status}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      {sf.status !== 'PAID' && sf.status !== 'WAIVED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedStudentId(sf.students?.id)
                            setSelectedAssignmentId(sf.id)
                            setPaymentOpen(true)
                          }}
                        >
                          Pay
                        </Button>
                      )}
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center py-10 text-muted-foreground">No records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <PaymentDialog
        open={paymentOpen}
        onClose={() => { setPaymentOpen(false); setSelectedStudentId(null); setSelectedAssignmentId(null) }}
        schoolId={schoolId}
        presetStudentId={selectedStudentId ?? undefined}
        presetAssignmentId={selectedAssignmentId ?? undefined}
      />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Tab 3: Payment History
// ─────────────────────────────────────────────────────────────

function PaymentHistoryTab({ schoolId }: { schoolId: string }) {
  const [fromDate, setFromDate] = useState(format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'))
  const [toDate, setToDate] = useState(format(new Date(), 'yyyy-MM-dd'))

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['fee-payments', schoolId, fromDate, toDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fee_payments')
        .select(`
          id, receipt_number, amount, payment_date, payment_method, reference_number,
          students(first_name, last_name),
          profiles!fee_payments_collected_by_fkey(full_name)
        `)
        .eq('school_id', schoolId)
        .gte('payment_date', fromDate)
        .lte('payment_date', toDate)
        .order('payment_date', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })

  const total = useMemo(() => payments.reduce((sum: number, p: any) => sum + p.amount, 0), [payments])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3">
          <input type="date" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <input type="date" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <div className="text-sm font-medium">
          Total Collected: <span className="text-green-600 font-bold">₹{total.toLocaleString()}</span>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Receipt No</th>
                <th className="text-left px-4 py-2 font-medium">Student</th>
                <th className="text-right px-4 py-2 font-medium">Amount</th>
                <th className="text-left px-4 py-2 font-medium">Date</th>
                <th className="text-left px-4 py-2 font-medium">Method</th>
                <th className="text-left px-4 py-2 font-medium">Reference</th>
                <th className="text-left px-4 py-2 font-medium">Collected By</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p: any) => (
                <tr key={p.id} className="border-t hover:bg-muted/20">
                  <td className="px-4 py-2 font-mono text-xs text-primary">{p.receipt_number}</td>
                  <td className="px-4 py-2 font-medium">{p.students?.first_name} {p.students?.last_name}</td>
                  <td className="px-4 py-2 text-right font-semibold">₹{p.amount.toLocaleString()}</td>
                  <td className="px-4 py-2 text-muted-foreground">{format(new Date(p.payment_date), 'dd MMM yyyy')}</td>
                  <td className="px-4 py-2">{p.payment_method}</td>
                  <td className="px-4 py-2 text-muted-foreground">{p.reference_number ?? '—'}</td>
                  <td className="px-4 py-2 text-muted-foreground">{p.profiles?.full_name ?? '—'}</td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr><td colSpan={7} className="text-center py-10 text-muted-foreground">No payments in this range.</td></tr>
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

export default function FeesPage() {
  const { schoolId } = useAuth()
  const { data: academicYear } = useCurrentAcademicYear()

  // Dashboard summary
  const { data: summary } = useQuery({
    queryKey: ['fees-summary', schoolId],
    queryFn: async () => {
      const [billRes, payRes] = await Promise.all([
        supabase.from('student_fee_assignments').select('final_amount, status').eq('school_id', schoolId!),
        supabase.from('fee_payments').select('amount').eq('school_id', schoolId!),
      ])
      const assignments = billRes.data ?? []
      const payments = payRes.data ?? []
      const billed = assignments.reduce((s, a) => s + a.final_amount, 0)
      const collected = payments.reduce((s, p) => s + p.amount, 0)
      const outstanding = assignments.filter((a) => ['PENDING', 'PARTIAL', 'OVERDUE'].includes(a.status)).reduce((s, a) => s + a.final_amount, 0)
      const overdue = assignments.filter((a) => a.status === 'OVERDUE').length
      return { billed, collected, outstanding, overdue }
    },
    enabled: !!schoolId,
  })

  if (!schoolId || !academicYear?.id) {
    return (
      <div className="p-6">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <DollarSign className="h-6 w-6" /> Fee Management
        </h1>
        <p className="text-muted-foreground mt-1">Manage fee structures, assignments, and payments</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card><CardContent className="p-4">
          <p className="text-sm text-muted-foreground flex items-center gap-1"><TrendingUp className="h-3 w-3" /> Total Billed</p>
          <p className="text-2xl font-bold mt-1">₹{(summary?.billed ?? 0).toLocaleString()}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-sm text-muted-foreground flex items-center gap-1"><Receipt className="h-3 w-3" /> Collected</p>
          <p className="text-2xl font-bold text-green-600 mt-1">₹{(summary?.collected ?? 0).toLocaleString()}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-sm text-muted-foreground flex items-center gap-1"><CreditCard className="h-3 w-3" /> Outstanding</p>
          <p className="text-2xl font-bold text-yellow-600 mt-1">₹{(summary?.outstanding ?? 0).toLocaleString()}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-sm text-muted-foreground flex items-center gap-1"><AlertCircle className="h-3 w-3" /> Overdue Count</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{summary?.overdue ?? 0}</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="structures">
        <TabsList className="mb-4">
          <TabsTrigger value="structures">Fee Structures</TabsTrigger>
          <TabsTrigger value="student-fees">Student Fees</TabsTrigger>
          <TabsTrigger value="history">Payment History</TabsTrigger>
        </TabsList>
        <TabsContent value="structures">
          <FeeStructuresTab schoolId={schoolId} academicYearId={academicYear.id} />
        </TabsContent>
        <TabsContent value="student-fees">
          <StudentFeesTab schoolId={schoolId} academicYearId={academicYear.id} />
        </TabsContent>
        <TabsContent value="history">
          <PaymentHistoryTab schoolId={schoolId} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
