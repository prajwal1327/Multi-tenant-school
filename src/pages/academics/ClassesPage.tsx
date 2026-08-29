import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  PlusCircle,
  Pencil,
  Trash2,
  BookOpen,
  LayoutGrid,
  BookMarked,
  Users,
  ChevronRight,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/useToast'
import type { SubjectType } from '@/types/database'

// ── Schemas ───────────────────────────────────────────────────────────────────

const classSchema = z.object({
  name: z.string().min(1, 'Class name is required'),
  display_order: z.coerce.number().int().min(0).default(0),
})

const sectionSchema = z.object({
  name: z.string().min(1, 'Section name is required'),
  capacity: z.coerce.number().int().min(1).optional(),
  class_teacher_id: z.string().optional(),
})

const subjectSchema = z.object({
  name: z.string().min(1, 'Subject name is required'),
  code: z.string().min(1, 'Subject code is required').toUpperCase(),
  subject_type: z.enum(['CORE', 'ELECTIVE', 'LANGUAGE', 'ACTIVITY', 'CO_CURRICULAR']),
  description: z.string().optional(),
})

type ClassFormValues = z.infer<typeof classSchema>
type SectionFormValues = z.infer<typeof sectionSchema>
type SubjectFormValues = z.infer<typeof subjectSchema>

// ── Classes Tab ───────────────────────────────────────────────────────────────

function ClassesTab({ schoolId, academicYearId }: { schoolId: string; academicYearId: string }) {
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editClass, setEditClass] = useState<{ id: string; name: string; display_order: number } | null>(null)

  const { data: classes = [], isLoading } = useQuery({
    queryKey: ['classes', schoolId, academicYearId],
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

  // Section counts per class
  const { data: sectionCounts = {} } = useQuery({
    queryKey: ['section-counts', schoolId, classes.map((c) => c.id)],
    queryFn: async () => {
      if (!classes.length) return {}
      const counts: Record<string, number> = {}
      for (const cls of classes) {
        const { count } = await supabase
          .from('sections')
          .select('id', { count: 'exact', head: true })
          .eq('class_id', cls.id)
          .eq('school_id', schoolId)
        counts[cls.id] = count ?? 0
      }
      return counts
    },
    enabled: classes.length > 0,
  })

  // Student counts per class
  const { data: studentCounts = {} } = useQuery({
    queryKey: ['class-student-counts', schoolId, academicYearId, classes.map((c) => c.id)],
    queryFn: async () => {
      if (!classes.length) return {}
      const counts: Record<string, number> = {}
      for (const cls of classes) {
        const { count } = await supabase
          .from('student_enrollments')
          .select('id', { count: 'exact', head: true })
          .eq('class_id', cls.id)
          .eq('school_id', schoolId)
          .eq('academic_year_id', academicYearId)
          .eq('status', 'ACTIVE')
        counts[cls.id] = count ?? 0
      }
      return counts
    },
    enabled: classes.length > 0,
  })

  const form = useForm<ClassFormValues>({
    resolver: zodResolver(classSchema),
    defaultValues: { name: '', display_order: 0 },
  })

  const openAdd = () => {
    setEditClass(null)
    form.reset({ name: '', display_order: classes.length })
    setDialogOpen(true)
  }

  const openEdit = (cls: { id: string; name: string; display_order: number }) => {
    setEditClass(cls)
    form.reset({ name: cls.name, display_order: cls.display_order })
    setDialogOpen(true)
  }

  const mutation = useMutation({
    mutationFn: async (values: ClassFormValues) => {
      if (editClass) {
        const { error } = await supabase
          .from('classes')
          .update({ name: values.name, display_order: values.display_order })
          .eq('id', editClass.id)
          .eq('school_id', schoolId!)
        if (error) throw error
      } else {
        const { error } = await supabase.from('classes').insert({
          school_id: schoolId,
          name: values.name,
          display_order: values.display_order,
        })
        if (error) throw error
      }
    },
    onSuccess: () => {
      toast({ title: editClass ? 'Class updated' : 'Class added' })
      queryClient.invalidateQueries({ queryKey: ['classes'] })
      setDialogOpen(false)
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to save class', description: err.message, variant: 'destructive' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (classId: string) => {
      const { error } = await supabase.from('classes').delete().eq('id', classId).eq('school_id', schoolId!)
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'Class deleted' })
      queryClient.invalidateQueries({ queryKey: ['classes'] })
    },
    onError: (err: Error) => {
      toast({ title: 'Cannot delete class', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{classes.length} classes</p>
        <Button size="sm" onClick={openAdd}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Class
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : classes.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
          <BookOpen className="h-10 w-10 opacity-30" />
          <p className="text-sm">No classes yet. Add your first class.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {classes.map((cls) => (
            <Card key={cls.id} className="group relative hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-lg">{cls.name}</h3>
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <LayoutGrid className="h-3.5 w-3.5" />
                        {sectionCounts[cls.id] ?? 0} sections
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Users className="h-3.5 w-3.5" />
                        {studentCounts[cls.id] ?? 0} students
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(cls)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {cls.name}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will delete the class and all its sections. Students enrolled in this class will need to be re-enrolled. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground"
                            onClick={() => deleteMutation.mutate(cls.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
                <Badge variant="outline" className="mt-3 text-xs">Order: {cls.display_order}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editClass ? 'Edit Class' : 'Add Class'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Class Name *</FormLabel>
                  <FormControl><Input placeholder="e.g. Class 1, Grade 10" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="display_order" render={({ field }) => (
                <FormItem>
                  <FormLabel>Display Order</FormLabel>
                  <FormControl><Input type="number" min={0} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? 'Saving...' : 'Save'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Sections Tab ──────────────────────────────────────────────────────────────

function SectionsTab({ schoolId, academicYearId }: { schoolId: string; academicYearId: string }) {
  const queryClient = useQueryClient()
  const [selectedClassId, setSelectedClassId] = useState<string>('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editSection, setEditSection] = useState<{ id: string; name: string; capacity: number | null } | null>(null)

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
  })

  const { data: sections = [], isLoading: sectionsLoading } = useQuery({
    queryKey: ['sections', schoolId, selectedClassId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sections')
        .select(`
          id, name, capacity, class_teacher_id,
          profiles:class_teacher_id ( full_name )
        `)
        .eq('school_id', schoolId)
        .eq('class_id', selectedClassId)
        .order('name')
      if (error) throw error
      return data ?? []
    },
    enabled: !!selectedClassId,
  })

  // Student counts per section
  const { data: studentCounts = {} } = useQuery({
    queryKey: ['section-student-counts', schoolId, academicYearId, sections.map((s) => s.id)],
    queryFn: async () => {
      if (!sections.length) return {}
      const counts: Record<string, number> = {}
      for (const sec of sections) {
        const { count } = await supabase
          .from('student_enrollments')
          .select('id', { count: 'exact', head: true })
          .eq('section_id', sec.id)
          .eq('school_id', schoolId)
          .eq('academic_year_id', academicYearId)
          .eq('status', 'ACTIVE')
        counts[sec.id] = count ?? 0
      }
      return counts
    },
    enabled: sections.length > 0,
  })

  const form = useForm<SectionFormValues>({
    resolver: zodResolver(sectionSchema),
    defaultValues: { name: '', capacity: undefined },
  })

  const openAdd = () => {
    setEditSection(null)
    form.reset({ name: '', capacity: undefined })
    setDialogOpen(true)
  }

  const openEdit = (sec: { id: string; name: string; capacity: number | null }) => {
    setEditSection(sec)
    form.reset({ name: sec.name, capacity: sec.capacity ?? undefined })
    setDialogOpen(true)
  }

  const mutation = useMutation({
    mutationFn: async (values: SectionFormValues) => {
      if (editSection) {
        const { error } = await supabase
          .from('sections')
          .update({ name: values.name, capacity: values.capacity ?? null })
          .eq('id', editSection.id)
          .eq('school_id', schoolId!)
        if (error) throw error
      } else {
        const { error } = await supabase.from('sections').insert({
          school_id: schoolId,
          class_id: selectedClassId,
          name: values.name,
          capacity: values.capacity ?? null,
        })
        if (error) throw error
      }
    },
    onSuccess: () => {
      toast({ title: editSection ? 'Section updated' : 'Section added' })
      queryClient.invalidateQueries({ queryKey: ['sections', schoolId, selectedClassId] })
      setDialogOpen(false)
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to save section', description: err.message, variant: 'destructive' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (sectionId: string) => {
      const { error } = await supabase.from('sections').delete().eq('id', sectionId).eq('school_id', schoolId!)
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'Section deleted' })
      queryClient.invalidateQueries({ queryKey: ['sections', schoolId, selectedClassId] })
    },
    onError: (err: Error) => {
      toast({ title: 'Cannot delete section', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Select value={selectedClassId} onValueChange={setSelectedClassId}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select a class" />
          </SelectTrigger>
          <SelectContent>
            {classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {selectedClassId && (
          <Button size="sm" onClick={openAdd}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Section
          </Button>
        )}
      </div>

      {!selectedClassId ? (
        <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
          <ChevronRight className="h-8 w-8 opacity-30" />
          <p className="text-sm">Select a class to manage its sections</p>
        </div>
      ) : sectionsLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : sections.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
          <LayoutGrid className="h-10 w-10 opacity-30" />
          <p className="text-sm">No sections yet. Add your first section.</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Section</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Class Teacher</TableHead>
              <TableHead>Students</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {sections.map((sec) => {
              const teacher = sec.profiles as unknown as { full_name: string } | null
              return (
                <TableRow key={sec.id}>
                  <TableCell className="font-medium">{sec.name}</TableCell>
                  <TableCell>{sec.capacity ?? '—'}</TableCell>
                  <TableCell>{teacher?.full_name ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {studentCounts[sec.id] ?? 0} students
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(sec)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Section {sec.name}?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will delete the section. Students enrolled here will need to be re-assigned.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground"
                              onClick={() => deleteMutation.mutate(sec.id)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editSection ? 'Edit Section' : 'Add Section'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Section Name *</FormLabel>
                  <FormControl><Input placeholder="e.g. A, B, Red" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="capacity" render={({ field }) => (
                <FormItem>
                  <FormLabel>Capacity</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      placeholder="Max students"
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </FormControl>
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? 'Saving...' : 'Save'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Subjects Tab ──────────────────────────────────────────────────────────────

const SUBJECT_TYPE_COLORS: Record<SubjectType, string> = {
  CORE: 'bg-blue-100 text-blue-800',
  ELECTIVE: 'bg-purple-100 text-purple-800',
  LANGUAGE: 'bg-green-100 text-green-800',
  ACTIVITY: 'bg-orange-100 text-orange-800',
  CO_CURRICULAR: 'bg-pink-100 text-pink-800',
}

function SubjectsTab({ schoolId }: { schoolId: string }) {
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editSubject, setEditSubject] = useState<{ id: string; name: string; code: string; subject_type: SubjectType; description: string | null } | null>(null)

  const { data: subjects = [], isLoading } = useQuery({
    queryKey: ['subjects', schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subjects')
        .select('id, name, code, subject_type, description')
        .eq('school_id', schoolId)
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })

  const form = useForm<SubjectFormValues>({
    resolver: zodResolver(subjectSchema),
    defaultValues: { name: '', code: '', subject_type: 'CORE', description: '' },
  })

  const openAdd = () => {
    setEditSubject(null)
    form.reset({ name: '', code: '', subject_type: 'CORE', description: '' })
    setDialogOpen(true)
  }

  const openEdit = (sub: { id: string; name: string; code: string; subject_type: SubjectType; description: string | null }) => {
    setEditSubject(sub)
    form.reset({
      name: sub.name,
      code: sub.code,
      subject_type: sub.subject_type,
      description: sub.description ?? '',
    })
    setDialogOpen(true)
  }

  const mutation = useMutation({
    mutationFn: async (values: SubjectFormValues) => {
      if (editSubject) {
        const { error } = await supabase
          .from('subjects')
          .update({
            name: values.name,
            code: values.code,
            subject_type: values.subject_type,
            description: values.description || null,
          })
          .eq('id', editSubject.id)
          .eq('school_id', schoolId!)
        if (error) throw error
      } else {
        const { error } = await supabase.from('subjects').insert({
          school_id: schoolId,
          name: values.name,
          code: values.code,
          subject_type: values.subject_type,
          description: values.description || null,
        })
        if (error) throw error
      }
    },
    onSuccess: () => {
      toast({ title: editSubject ? 'Subject updated' : 'Subject added' })
      queryClient.invalidateQueries({ queryKey: ['subjects', schoolId] })
      setDialogOpen(false)
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to save subject', description: err.message, variant: 'destructive' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (subjectId: string) => {
      const { error } = await supabase.from('subjects').delete().eq('id', subjectId).eq('school_id', schoolId!)
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'Subject deleted' })
      queryClient.invalidateQueries({ queryKey: ['subjects', schoolId] })
    },
    onError: (err: Error) => {
      toast({ title: 'Cannot delete subject', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{subjects.length} subjects</p>
        <Button size="sm" onClick={openAdd}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Subject
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : subjects.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
          <BookMarked className="h-10 w-10 opacity-30" />
          <p className="text-sm">No subjects yet. Add your first subject.</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {subjects.map((sub) => (
              <TableRow key={sub.id}>
                <TableCell className="font-mono text-sm font-semibold">{sub.code}</TableCell>
                <TableCell className="font-medium">{sub.name}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${SUBJECT_TYPE_COLORS[sub.subject_type as SubjectType] ?? 'bg-gray-100 text-gray-800'}`}>
                    {sub.subject_type.replace('_', ' ')}
                  </span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{sub.description ?? '—'}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(sub as { id: string; name: string; code: string; subject_type: SubjectType; description: string | null })}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {sub.name}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will delete the subject. Existing assignments will be affected.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground"
                            onClick={() => deleteMutation.mutate(sub.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editSubject ? 'Edit Subject' : 'Add Subject'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject Name *</FormLabel>
                    <FormControl><Input placeholder="e.g. Mathematics" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="code" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Code *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. MATH"
                        {...field}
                        onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="subject_type" render={({ field }) => (
                <FormItem>
                  <FormLabel>Type *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="CORE">Core</SelectItem>
                      <SelectItem value="ELECTIVE">Elective</SelectItem>
                      <SelectItem value="LANGUAGE">Language</SelectItem>
                      <SelectItem value="ACTIVITY">Activity</SelectItem>
                      <SelectItem value="CO_CURRICULAR">Co-Curricular</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl><Textarea rows={2} placeholder="Optional description" {...field} /></FormControl>
                </FormItem>
              )} />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? 'Saving...' : 'Save'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ClassesPage() {
  const { schoolId } = useAuth()
  const { data: currentYear, isLoading: yearLoading } = useCurrentAcademicYear()

  if (yearLoading || !schoolId || !currentYear) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Academics</h1>
        <p className="text-muted-foreground text-sm mt-0.5">{currentYear.name}</p>
      </div>

      <Tabs defaultValue="classes">
        <TabsList>
          <TabsTrigger value="classes"><BookOpen className="mr-1.5 h-3.5 w-3.5" />Classes</TabsTrigger>
          <TabsTrigger value="sections"><LayoutGrid className="mr-1.5 h-3.5 w-3.5" />Sections</TabsTrigger>
          <TabsTrigger value="subjects"><BookMarked className="mr-1.5 h-3.5 w-3.5" />Subjects</TabsTrigger>
        </TabsList>

        <TabsContent value="classes" className="mt-4">
          <ClassesTab schoolId={schoolId} academicYearId={currentYear.id} />
        </TabsContent>

        <TabsContent value="sections" className="mt-4">
          <SectionsTab schoolId={schoolId} academicYearId={currentYear.id} />
        </TabsContent>

        <TabsContent value="subjects" className="mt-4">
          <SubjectsTab schoolId={schoolId} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
