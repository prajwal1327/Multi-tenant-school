import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Plus, Edit, Trash2, Clock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useCurrentAcademicYear } from '@/hooks/useSchool'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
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
import { useToast } from '@/hooks/useToast'
import type { DayOfWeek } from '@/types/database'

// ─── constants ────────────────────────────────────────────────────────────────

const DAYS: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
]

const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: 'Mon',
  TUESDAY: 'Tue',
  WEDNESDAY: 'Wed',
  THURSDAY: 'Thu',
  FRIDAY: 'Fri',
  SATURDAY: 'Sat',
  SUNDAY: 'Sun',
}

const DEFAULT_SLOTS = [
  { start: '08:00', end: '08:45' },
  { start: '08:45', end: '09:30' },
  { start: '09:30', end: '10:15' },
  { start: '10:30', end: '11:15' }, // after break
  { start: '11:15', end: '12:00' },
  { start: '12:00', end: '12:45' },
  { start: '13:30', end: '14:15' }, // after lunch
  { start: '14:15', end: '15:00' },
]

// ─── types ────────────────────────────────────────────────────────────────────

interface TimetableEntry {
  id: string
  day_of_week: DayOfWeek
  start_time: string
  end_time: string
  room: string | null
  class_id: string
  section_id: string
  subject_id: string
  teacher_id: string
  academic_year_id: string
  subjects: { name: string; code: string } | null
  teachers: {
    id: string
    designation: string | null
    profiles: { full_name: string } | null
  } | null
}

interface PeriodFormData {
  class_id: string
  section_id: string
  subject_id: string
  teacher_id: string
  day_of_week: DayOfWeek
  start_time: string
  end_time: string
  room: string
}

const BLANK_PERIOD: PeriodFormData = {
  class_id: '',
  section_id: '',
  subject_id: '',
  teacher_id: '',
  day_of_week: 'MONDAY',
  start_time: '08:00',
  end_time: '08:45',
  room: '',
}

// ─── colour palette for subjects ─────────────────────────────────────────────

const CELL_COLORS = [
  'bg-blue-50 border-blue-200 hover:bg-blue-100',
  'bg-green-50 border-green-200 hover:bg-green-100',
  'bg-purple-50 border-purple-200 hover:bg-purple-100',
  'bg-orange-50 border-orange-200 hover:bg-orange-100',
  'bg-pink-50 border-pink-200 hover:bg-pink-100',
  'bg-teal-50 border-teal-200 hover:bg-teal-100',
  'bg-indigo-50 border-indigo-200 hover:bg-indigo-100',
  'bg-yellow-50 border-yellow-200 hover:bg-yellow-100',
]

// ─── period dialog ────────────────────────────────────────────────────────────

interface PeriodDialogProps {
  open: boolean
  onClose: () => void
  editEntry?: TimetableEntry | null
  schoolId: string
  academicYearId: string
  selectedClassId: string
  selectedSectionId: string
  existingEntries: TimetableEntry[]
  onSuccess: () => void
}

function PeriodDialog({
  open,
  onClose,
  editEntry,
  schoolId,
  academicYearId,
  selectedClassId,
  selectedSectionId,
  existingEntries,
  onSuccess,
}: PeriodDialogProps) {
  const { toast } = useToast()
  const [form, setForm] = useState<PeriodFormData>(
    editEntry
      ? {
          class_id: editEntry.class_id,
          section_id: editEntry.section_id,
          subject_id: editEntry.subject_id,
          teacher_id: editEntry.teacher_id,
          day_of_week: editEntry.day_of_week,
          start_time: editEntry.start_time,
          end_time: editEntry.end_time,
          room: editEntry.room ?? '',
        }
      : {
          ...BLANK_PERIOD,
          class_id: selectedClassId,
          section_id: selectedSectionId,
        }
  )
  const [saving, setSaving] = useState(false)

  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId, academicYearId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('classes')
        .select('id, name')
        .eq('school_id', schoolId)
        .order('display_order')
      if (error) throw error
      return data
    },
    enabled: open && !!schoolId,
  })

  const { data: sections = [] } = useQuery({
    queryKey: ['sections', form.class_id],
    queryFn: async () => {
      if (!form.class_id) return []
      const { data, error } = await supabase
        .from('sections')
        .select('id, name')
        .eq('class_id', form.class_id)
        .order('name')
      if (error) throw error
      return data
    },
    enabled: open && !!form.class_id,
  })

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subjects')
        .select('id, name, code')
        .eq('school_id', schoolId)
        .order('name')
      if (error) throw error
      return data
    },
    enabled: open && !!schoolId,
  })

  const { data: teachers = [] } = useQuery({
    queryKey: ['teachers-with-profile', schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('teachers')
        .select('id, designation, profiles(full_name)')
        .eq('school_id', schoolId)
        .eq('status', 'ACTIVE')
        .order('id')
      if (error) throw error
      return data as unknown as { id: string; designation: string | null; profiles: { full_name: string } | null }[]
    },
    enabled: open && !!schoolId,
  })

  // conflict detection
  const conflict = useMemo(() => {
    if (!form.start_time || !form.end_time) return null
    const collisions = existingEntries.filter((e) => {
      if (editEntry && e.id === editEntry.id) return false
      if (e.day_of_week !== form.day_of_week) return false
      // same class+section overlap
      const sameSlot =
        (e.class_id === form.class_id && e.section_id === form.section_id) ||
        e.teacher_id === form.teacher_id
      if (!sameSlot) return false
      return e.start_time < form.end_time && e.end_time > form.start_time
    })
    return collisions.length > 0 ? collisions : null
  }, [form, existingEntries, editEntry])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.subject_id || !form.teacher_id) {
      toast({ title: 'Subject and teacher are required', variant: 'destructive' })
      return
    }
    if (form.start_time >= form.end_time) {
      toast({ title: 'End time must be after start time', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      if (editEntry) {
        const { error } = await supabase
          .from('timetables')
          .update({
            subject_id: form.subject_id,
            teacher_id: form.teacher_id,
            day_of_week: form.day_of_week,
            start_time: form.start_time,
            end_time: form.end_time,
            room: form.room || null,
          })
          .eq('id', editEntry.id)
        if (error) throw error
        toast({ title: 'Period updated' })
      } else {
        const { error } = await supabase.from('timetables').insert({
          school_id: schoolId,
          academic_year_id: academicYearId,
          class_id: form.class_id,
          section_id: form.section_id,
          subject_id: form.subject_id,
          teacher_id: form.teacher_id,
          day_of_week: form.day_of_week,
          start_time: form.start_time,
          end_time: form.end_time,
          room: form.room || null,
        })
        if (error) throw error
        toast({ title: 'Period added' })
      }
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to save period',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editEntry ? 'Edit Period' : 'Add Period'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editEntry && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Class *</Label>
                <Select
                  value={form.class_id}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, class_id: v, section_id: '' }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Section *</Label>
                <Select
                  value={form.section_id}
                  onValueChange={(v) => setForm((f) => ({ ...f, section_id: v }))}
                  disabled={!form.class_id}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select section" />
                  </SelectTrigger>
                  <SelectContent>
                    {sections.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <Label>Subject *</Label>
            <Select
              value={form.subject_id}
              onValueChange={(v) => setForm((f) => ({ ...f, subject_id: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select subject" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label>Teacher *</Label>
            <Select
              value={form.teacher_id}
              onValueChange={(v) => setForm((f) => ({ ...f, teacher_id: v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select teacher" />
              </SelectTrigger>
              <SelectContent>
                {teachers.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.profiles?.full_name ?? t.id}
                    {t.designation ? ` — ${t.designation}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label>Day of Week *</Label>
            <Select
              value={form.day_of_week}
              onValueChange={(v) => setForm((f) => ({ ...f, day_of_week: v as DayOfWeek }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DAYS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d.charAt(0) + d.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Start Time *</Label>
              <Input
                type="time"
                value={form.start_time}
                onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>End Time *</Label>
              <Input
                type="time"
                value={form.end_time}
                onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Room</Label>
            <Input
              value={form.room}
              onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
              placeholder="e.g. Room 101"
            />
          </div>

          {conflict && (
            <div className="flex items-start gap-2 rounded-md border border-yellow-300 bg-yellow-50 px-3 py-2 text-yellow-800 text-xs">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>
                Conflict detected with{' '}
                <strong>
                  {conflict
                    .map((c) => c.subjects?.name ?? 'another period')
                    .join(', ')}
                </strong>
                {' '}at the same time.
              </span>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !!conflict}>
              {saving ? 'Saving…' : editEntry ? 'Save Changes' : 'Add Period'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── grid cell ────────────────────────────────────────────────────────────────

interface CellProps {
  entry: TimetableEntry | null
  colorIndex: number
  canEdit: boolean
  onEdit: (entry: TimetableEntry) => void
  onDelete: (entry: TimetableEntry) => void
  onAdd?: () => void
}

function GridCell({ entry, colorIndex, canEdit, onEdit, onDelete, onAdd }: CellProps) {
  if (!entry) {
    return (
      <div
        className={cn(
          'h-full min-h-[80px] rounded-md border border-dashed border-gray-200 flex items-center justify-center',
          canEdit && 'cursor-pointer hover:border-primary hover:bg-primary/5 group'
        )}
        onClick={canEdit ? onAdd : undefined}
      >
        {canEdit && (
          <Plus className="h-4 w-4 text-muted-foreground/50 group-hover:text-primary" />
        )}
      </div>
    )
  }

  const colorCls = CELL_COLORS[colorIndex % CELL_COLORS.length]

  return (
    <div
      className={cn(
        'h-full min-h-[80px] rounded-md border p-2 text-xs cursor-default transition-colors relative group',
        colorCls
      )}
    >
      <p className="font-semibold leading-tight line-clamp-2">{entry.subjects?.name}</p>
      <p className="text-muted-foreground mt-1 truncate">
        {entry.teachers?.profiles?.full_name ?? ''}
      </p>
      {entry.room && (
        <p className="text-muted-foreground truncate">{entry.room}</p>
      )}
      {canEdit && (
        <div className="absolute top-1 right-1 hidden group-hover:flex gap-1">
          <button
            className="rounded p-0.5 bg-white/80 hover:bg-white"
            onClick={() => onEdit(entry)}
          >
            <Edit className="h-3 w-3 text-gray-600" />
          </button>
          <button
            className="rounded p-0.5 bg-white/80 hover:bg-white"
            onClick={() => onDelete(entry)}
          >
            <Trash2 className="h-3 w-3 text-red-500" />
          </button>
        </div>
      )}
    </div>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function TimetablePage() {
  const { schoolId, role, profile } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const { data: currentAY } = useCurrentAcademicYear()

  const isAdmin = role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL'
  const isTeacher = role === 'TEACHER'
  const isStudent = role === 'STUDENT'

  const [selectedAYId, setSelectedAYId] = useState<string>('')
  const [selectedClassId, setSelectedClassId] = useState<string>('')
  const [selectedSectionId, setSelectedSectionId] = useState<string>('')
  const [periodDialogOpen, setPeriodDialogOpen] = useState(false)
  const [editEntry, setEditEntry] = useState<TimetableEntry | null>(null)
  const [prefillDay, setPrefillDay] = useState<DayOfWeek | undefined>()

  const academicYearId = selectedAYId || currentAY?.id || ''

  // fetch academic years
  const { data: academicYears = [] } = useQuery({
    queryKey: ['academic-years', schoolId],
    queryFn: async () => {
      if (!schoolId) return []
      const { data, error } = await supabase
        .from('academic_years')
        .select('id, name, is_current')
        .eq('school_id', schoolId)
        .order('start_date', { ascending: false })
      if (error) throw error
      return data
    },
    enabled: !!schoolId && isAdmin,
  })

  // fetch classes
  const { data: classes = [] } = useQuery({
    queryKey: ['classes', schoolId, academicYearId],
    queryFn: async () => {
      if (!schoolId) return []
      const { data, error } = await supabase
        .from('classes')
        .select('id, name')
        .eq('school_id', schoolId)
        .order('display_order')
      if (error) throw error
      return data
    },
    enabled: !!schoolId && (isAdmin || isTeacher),
  })

  // fetch sections for selected class
  const { data: sections = [] } = useQuery({
    queryKey: ['sections', selectedClassId],
    queryFn: async () => {
      if (!selectedClassId) return []
      const { data, error } = await supabase
        .from('sections')
        .select('id, name')
        .eq('class_id', selectedClassId)
        .order('name')
      if (error) throw error
      return data
    },
    enabled: !!selectedClassId,
  })

  // For teacher: find their teacher record
  const { data: teacherRecord } = useQuery({
    queryKey: ['teacher-record', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return null
      const { data, error } = await supabase
        .from('teachers')
        .select('id')
        .eq('user_id', profile.id)
        .single()
      if (error) return null
      return data
    },
    enabled: isTeacher && !!profile?.id,
  })

  // For student: find their enrollment via students.user_id
  const { data: enrollment } = useQuery({
    queryKey: ['student-enrollment', profile?.id, academicYearId],
    queryFn: async () => {
      if (!profile?.id || !academicYearId || !schoolId) return null
      const { data: studentRow } = await supabase
        .from('students')
        .select('id')
        .eq('user_id', profile.id)
        .eq('school_id', schoolId)
        .maybeSingle()
      if (!studentRow) return null
      const { data, error } = await supabase
        .from('student_enrollments')
        .select('class_id, section_id')
        .eq('school_id', schoolId)
        .eq('student_id', studentRow.id)
        .eq('academic_year_id', academicYearId)
        .order('enrollment_date', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) return null
      return data
    },
    enabled: isStudent && !!profile?.id && !!academicYearId,
  })

  // determine effective class/section
  const effectiveClassId = isStudent
    ? enrollment?.class_id ?? ''
    : isTeacher
    ? '' // teacher sees all their periods regardless of class
    : selectedClassId

  const effectiveSectionId = isStudent
    ? enrollment?.section_id ?? ''
    : selectedSectionId

  // fetch timetable entries
  const { data: entries = [], isLoading } = useQuery({
    queryKey: [
      'timetable',
      schoolId,
      academicYearId,
      effectiveClassId,
      effectiveSectionId,
      isTeacher ? teacherRecord?.id : null,
    ],
    queryFn: async () => {
      if (!schoolId || !academicYearId) return []

      let q = supabase
        .from('timetables')
        .select(`
          id, day_of_week, start_time, end_time, room,
          class_id, section_id, subject_id, teacher_id, academic_year_id,
          subjects(name, code),
          teachers(id, designation, profiles(full_name))
        `)
        .eq('school_id', schoolId)
        .eq('academic_year_id', academicYearId)

      if (isTeacher && teacherRecord?.id) {
        q = q.eq('teacher_id', teacherRecord.id)
      } else if (effectiveClassId) {
        q = q.eq('class_id', effectiveClassId)
        if (effectiveSectionId) q = q.eq('section_id', effectiveSectionId)
      }

      const { data, error } = await q.order('day_of_week').order('start_time')
      if (error) throw error
      return data as unknown as TimetableEntry[]
    },
    enabled: !!schoolId && !!academicYearId && (isAdmin || isTeacher || (isStudent && !!enrollment)),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('timetables').delete().eq('id', id).eq('school_id', schoolId!)
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'Period deleted' })
      queryClient.invalidateQueries({ queryKey: ['timetable'] })
    },
    onError: (err: unknown) => {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to delete',
        variant: 'destructive',
      })
    },
  })

  // Build subject → colour index map for consistent colours
  const subjectColorMap = useMemo(() => {
    const map: Record<string, number> = {}
    let idx = 0
    for (const e of entries) {
      if (e.subject_id && !(e.subject_id in map)) {
        map[e.subject_id] = idx++
      }
    }
    return map
  }, [entries])

  // Build grid: slot × day
  const grid = useMemo(() => {
    // Group entries by day
    const byDay: Record<DayOfWeek, TimetableEntry[]> = {} as Record<DayOfWeek, TimetableEntry[]>
    for (const d of DAYS) byDay[d] = []
    for (const e of entries) {
      if (DAYS.includes(e.day_of_week)) byDay[e.day_of_week].push(e)
    }
    return byDay
  }, [entries])

  // collect all unique time ranges for rows
  const timeSlots = useMemo(() => {
    const slotSet = new Set<string>()
    for (const e of entries) slotSet.add(`${e.start_time}-${e.end_time}`)
    const fromData = Array.from(slotSet)
      .map((s) => ({ start: s.split('-')[0], end: s.split('-')[1] }))
      .sort((a, b) => a.start.localeCompare(b.start))
    return fromData.length > 0 ? fromData : DEFAULT_SLOTS
  }, [entries])

  const getEntryForCell = (day: DayOfWeek, slot: { start: string; end: string }) => {
    return (
      grid[day]?.find(
        (e) => e.start_time === slot.start && e.end_time === slot.end
      ) ?? null
    )
  }

  const handleAddPeriod = (day?: DayOfWeek) => {
    setEditEntry(null)
    setPrefillDay(day)
    setPeriodDialogOpen(true)
  }

  const handleEditEntry = (entry: TimetableEntry) => {
    setEditEntry(entry)
    setPeriodDialogOpen(true)
  }

  const handleDeleteEntry = (entry: TimetableEntry) => {
    if (confirm('Delete this period?')) deleteMutation.mutate(entry.id)
  }

  const title =
    isTeacher ? 'My Timetable' : isStudent ? 'Class Timetable' : 'Timetable Management'

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isStudent
              ? 'Your weekly class schedule'
              : isTeacher
              ? 'Your teaching schedule for the week'
              : 'Manage class periods and teacher assignments'}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => handleAddPeriod()}>
            <Plus className="h-4 w-4 mr-2" />
            Add Period
          </Button>
        )}
      </div>

      {/* Filters (admin/teacher) */}
      {(isAdmin || isTeacher) && (
        <div className="flex flex-wrap gap-3">
          {isAdmin && (
            <Select
              value={selectedAYId || currentAY?.id || ''}
              onValueChange={setSelectedAYId}
            >
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Academic Year" />
              </SelectTrigger>
              <SelectContent>
                {academicYears.map((ay) => (
                  <SelectItem key={ay.id} value={ay.id}>
                    {ay.name}
                    {ay.is_current ? ' (Current)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {isAdmin && (
            <>
              <Select
                value={selectedClassId}
                onValueChange={(v) => { setSelectedClassId(v); setSelectedSectionId('') }}
              >
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Class" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={selectedSectionId}
                onValueChange={setSelectedSectionId}
                disabled={!selectedClassId}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Section" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sections</SelectItem>
                  {sections.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      Section {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
        </div>
      )}

      {/* Grid */}
      {!academicYearId ? (
        <div className="text-center py-12 text-muted-foreground">
          No active academic year found.
        </div>
      ) : isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading timetable…</div>
      ) : (
        <div className="overflow-auto rounded-lg border bg-card">
          <table className="w-full text-sm min-w-[700px]">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="p-3 text-left font-medium w-24 text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Time
                  </div>
                </th>
                {DAYS.map((day) => (
                  <th key={day} className="p-3 text-center font-medium">
                    <div>{DAY_LABELS[day]}</div>
                    {isAdmin && (
                      <button
                        className="text-xs text-primary hover:underline font-normal mt-0.5"
                        onClick={() => handleAddPeriod(day)}
                      >
                        + Add
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((slot) => (
                <tr key={`${slot.start}-${slot.end}`} className="border-b last:border-0">
                  <td className="p-2 align-top border-r bg-muted/30">
                    <div className="text-xs font-medium text-muted-foreground text-center">
                      <div>{slot.start}</div>
                      <div className="text-muted-foreground/60">–</div>
                      <div>{slot.end}</div>
                    </div>
                  </td>
                  {DAYS.map((day) => {
                    const entry = getEntryForCell(day, slot)
                    return (
                      <td key={day} className="p-2 align-top border-r last:border-0 w-1/6">
                        <GridCell
                          entry={entry}
                          colorIndex={entry ? subjectColorMap[entry.subject_id] ?? 0 : 0}
                          canEdit={isAdmin}
                          onEdit={handleEditEntry}
                          onDelete={handleDeleteEntry}
                          onAdd={() => handleAddPeriod(day)}
                        />
                      </td>
                    )
                  })}
                </tr>
              ))}
              {timeSlots.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted-foreground">
                    {isAdmin
                      ? 'No periods added yet. Click "Add Period" to get started.'
                      : 'No timetable available.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Period Dialog */}
      {isAdmin && (
        <PeriodDialog
          open={periodDialogOpen}
          onClose={() => { setPeriodDialogOpen(false); setEditEntry(null) }}
          editEntry={editEntry}
          schoolId={schoolId ?? ''}
          academicYearId={academicYearId}
          selectedClassId={selectedClassId}
          selectedSectionId={selectedSectionId === 'all' ? '' : selectedSectionId}
          existingEntries={entries}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['timetable'] })}
        />
      )}
    </div>
  )
}
