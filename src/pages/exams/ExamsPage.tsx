import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Plus, Pencil, Trash2, BookOpen, ChevronRight, Settings2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { useToast } from '@/hooks/useToast'
import { getExams, createExam, updateExam, deleteExam, getExamSubjects, saveExamSubjects } from '@/services/exams'
import type { Exam, ExamType } from '@/types/database'

const EXAM_TYPES: ExamType[] = ['UNIT_TEST', 'PERIODIC_TEST', 'MID_TERM', 'FINAL', 'PRACTICAL', 'INTERNAL']

const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  UNIT_TEST: 'Unit Test',
  PERIODIC_TEST: 'Periodic Test',
  MID_TERM: 'Mid Term',
  FINAL: 'Final',
  PRACTICAL: 'Practical',
  INTERNAL: 'Internal',
}

const EXAM_TYPE_COLORS: Record<ExamType, string> = {
  UNIT_TEST: 'bg-blue-100 text-blue-800',
  PERIODIC_TEST: 'bg-purple-100 text-purple-800',
  MID_TERM: 'bg-yellow-100 text-yellow-800',
  FINAL: 'bg-red-100 text-red-800',
  PRACTICAL: 'bg-green-100 text-green-800',
  INTERNAL: 'bg-gray-100 text-gray-800',
}

const examSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  exam_type: z.enum(['UNIT_TEST', 'PERIODIC_TEST', 'MID_TERM', 'FINAL', 'PRACTICAL', 'INTERNAL']),
  start_date: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
})

type ExamFormValues = z.infer<typeof examSchema>

// ─────────────────────────────────────────────────────────────
// Exam Form Dialog
// ─────────────────────────────────────────────────────────────

interface ExamFormDialogProps {
  open: boolean
  onClose: () => void
  exam?: Exam | null
  schoolId: string
  academicYearId: string
}

function ExamFormDialog({ open, onClose, exam, schoolId, academicYearId }: ExamFormDialogProps) {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const form = useForm<ExamFormValues>({
    resolver: zodResolver(examSchema),
    defaultValues: {
      name: exam?.name ?? '',
      exam_type: exam?.exam_type ?? 'UNIT_TEST',
      start_date: exam?.start_date ?? '',
      end_date: exam?.end_date ?? '',
    },
  })

  const mutation = useMutation({
    mutationFn: async (values: ExamFormValues) => {
      if (exam) {
        return updateExam(exam.id, schoolId, {
          name: values.name,
          exam_type: values.exam_type,
          start_date: values.start_date || null,
          end_date: values.end_date || null,
        })
      }
      return createExam({
        school_id: schoolId,
        academic_year_id: academicYearId,
        name: values.name,
        exam_type: values.exam_type,
        start_date: values.start_date || null,
        end_date: values.end_date || null,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams', schoolId, academicYearId] })
      toast({ title: exam ? 'Exam updated' : 'Exam created' })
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
          <DialogTitle>{exam ? 'Edit Exam' : 'Create Exam'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Exam Name *</FormLabel>
                  <FormControl><Input placeholder="e.g. Unit Test 1" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="exam_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Exam Type *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      {EXAM_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>{EXAM_TYPE_LABELS[t]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <input type="date" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="end_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date</FormLabel>
                    <FormControl>
                      <input type="date" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Saving…' : exam ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// ─────────────────────────────────────────────────────────────
// Exam Subjects Dialog
// ─────────────────────────────────────────────────────────────

interface ExamSubjectsDialogProps {
  open: boolean
  onClose: () => void
  exam: Exam
  schoolId: string
}

function ExamSubjectsDialog({ open, onClose, exam, schoolId }: ExamSubjectsDialogProps) {
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subjects')
        .select('id, name, code')
        .eq('school_id', schoolId)
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })

  const { data: classes = [] } = useQuery({
    queryKey: ['classes-all', schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('id, name, display_order')
        .eq('school_id', schoolId)
        .order('display_order')
      if (error) throw error
      return data ?? []
    },
  })

  const { data: existingSubjects = [], isLoading } = useQuery({
    queryKey: ['exam-subjects', exam.id],
    queryFn: () => getExamSubjects(exam.id),
  })

  // Local state: { classId_subjectId -> { max_marks, passing_marks, weightage, enabled } }
  type SubjectConfig = { max_marks: string; passing_marks: string; weightage: string; enabled: boolean }
  const [configs, setConfigs] = useState<Record<string, SubjectConfig>>({})

  // Initialize from existing subjects once loaded
  useEffect(() => {
    if (!isLoading && existingSubjects.length > 0) {
      const initial: Record<string, SubjectConfig> = {}
      existingSubjects.forEach((es: any) => {
        const key = `${es.class_id}_${es.subject_id}`
        initial[key] = {
          max_marks: String(es.max_marks),
          passing_marks: String(es.passing_marks),
          weightage: String(es.weightage ?? ''),
          enabled: true,
        }
      })
      setConfigs(initial)
    }
  }, [isLoading, existingSubjects.length])

  function updateConfig(classId: string, subjectId: string, field: keyof SubjectConfig, value: string | boolean) {
    const key = `${classId}_${subjectId}`
    setConfigs((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? { max_marks: '100', passing_marks: '35', weightage: '', enabled: false }), [field]: value },
    }))
  }

  function getConfig(classId: string, subjectId: string): SubjectConfig {
    return configs[`${classId}_${subjectId}`] ?? { max_marks: '100', passing_marks: '35', weightage: '', enabled: false }
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const records: Parameters<typeof saveExamSubjects>[0] = []
      classes.forEach((cls) => {
        subjects.forEach((sub) => {
          const cfg = getConfig(cls.id, sub.id)
          if (cfg.enabled) {
            records.push({
              school_id: schoolId,
              exam_id: exam.id,
              subject_id: sub.id,
              class_id: cls.id,
              max_marks: Number(cfg.max_marks) || 100,
              passing_marks: Number(cfg.passing_marks) || 35,
              weightage: cfg.weightage ? Number(cfg.weightage) : null,
            })
          }
        })
      })
      return saveExamSubjects(records)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exam-subjects', exam.id] })
      toast({ title: 'Exam subjects saved' })
      onClose()
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Configure Subjects — {exam.name}</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
        ) : (
          <div className="space-y-6">
            {classes.map((cls) => (
              <div key={cls.id} className="rounded-lg border p-4">
                <h3 className="font-semibold mb-3 text-sm">{cls.name}</h3>
                <div className="space-y-2">
                  {subjects.map((sub) => {
                    const cfg = getConfig(cls.id, sub.id)
                    return (
                      <div key={sub.id} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-1">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-gray-300"
                            checked={cfg.enabled}
                            onChange={(e) => updateConfig(cls.id, sub.id, 'enabled', e.target.checked)}
                          />
                        </div>
                        <div className="col-span-4 text-sm">
                          <span className="font-medium">{sub.name}</span>
                          <span className="text-muted-foreground ml-1">({sub.code})</span>
                        </div>
                        <div className="col-span-2">
                          <Input
                            type="number"
                            placeholder="Max Marks"
                            value={cfg.max_marks}
                            disabled={!cfg.enabled}
                            onChange={(e) => updateConfig(cls.id, sub.id, 'max_marks', e.target.value)}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="col-span-2">
                          <Input
                            type="number"
                            placeholder="Pass Marks"
                            value={cfg.passing_marks}
                            disabled={!cfg.enabled}
                            onChange={(e) => updateConfig(cls.id, sub.id, 'passing_marks', e.target.value)}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="col-span-2">
                          <Input
                            type="number"
                            placeholder="Weightage %"
                            value={cfg.weightage}
                            disabled={!cfg.enabled}
                            onChange={(e) => updateConfig(cls.id, sub.id, 'weightage', e.target.value)}
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>
                    )
                  })}
                  <div className="grid grid-cols-12 gap-2 text-xs text-muted-foreground mt-1">
                    <div className="col-span-5" />
                    <div className="col-span-2 text-center">Max Marks</div>
                    <div className="col-span-2 text-center">Pass Marks</div>
                    <div className="col-span-2 text-center">Weightage</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? 'Saving…' : 'Save Subjects'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────

export default function ExamsPage() {
  const { schoolId, role } = useAuth()
  const { data: academicYear } = useCurrentAcademicYear()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const [formOpen, setFormOpen] = useState(false)
  const [editExam, setEditExam] = useState<Exam | null>(null)
  const [subjectsExam, setSubjectsExam] = useState<Exam | null>(null)

  const canEdit = ['SCHOOL_ADMIN', 'PRINCIPAL'].includes(role ?? '')

  const { data: exams = [], isLoading } = useQuery({
    queryKey: ['exams', schoolId, academicYear?.id],
    queryFn: () => getExams(schoolId!, academicYear!.id),
    enabled: !!schoolId && !!academicYear?.id,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteExam(id, schoolId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams', schoolId, academicYear?.id] })
      toast({ title: 'Exam deleted' })
    },
    onError: (err: Error) => {
      toast({ title: 'Error', description: err.message, variant: 'destructive' })
    },
  })

  function handleEdit(exam: Exam) {
    setEditExam(exam)
    setFormOpen(true)
  }

  function handleCloseForm() {
    setFormOpen(false)
    setEditExam(null)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="h-6 w-6" /> Exams
          </h1>
          <p className="text-muted-foreground mt-1">Manage exams and configure subjects</p>
        </div>
        {canEdit && (
          <Button onClick={() => { setEditExam(null); setFormOpen(true) }}>
            <Plus className="mr-2 h-4 w-4" /> Create Exam
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : exams.length === 0 ? (
        <div className="text-center py-16 border rounded-lg">
          <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-lg font-medium">No exams created yet</p>
          {canEdit && (
            <Button className="mt-4" onClick={() => setFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Create First Exam
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {exams.map((exam) => (
            <Card key={exam.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-base">{exam.name}</h3>
                      <Badge className={EXAM_TYPE_COLORS[exam.exam_type as ExamType]}>
                        {EXAM_TYPE_LABELS[exam.exam_type as ExamType]}
                      </Badge>
                      <Badge variant={exam.status === 'ACTIVE' ? 'default' : 'secondary'}>
                        {exam.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {exam.start_date ? format(new Date(exam.start_date), 'dd MMM yyyy') : 'No start date'}
                      {exam.end_date ? ` — ${format(new Date(exam.end_date), 'dd MMM yyyy')}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSubjectsExam(exam)}
                    >
                      <Settings2 className="mr-2 h-4 w-4" /> Subjects
                    </Button>
                    {canEdit && (
                      <>
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(exam)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => {
                            if (confirm(`Delete exam "${exam.name}"?`)) {
                              deleteMutation.mutate(exam.id)
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Form dialog */}
      {schoolId && academicYear?.id && (
        <ExamFormDialog
          open={formOpen}
          onClose={handleCloseForm}
          exam={editExam}
          schoolId={schoolId}
          academicYearId={academicYear.id}
        />
      )}

      {/* Subjects dialog */}
      {subjectsExam && schoolId && (
        <ExamSubjectsDialog
          open={!!subjectsExam}
          onClose={() => setSubjectsExam(null)}
          exam={subjectsExam}
          schoolId={schoolId}
        />
      )}
    </div>
  )
}
