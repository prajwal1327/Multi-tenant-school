import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  School,
  User,
  BookOpen,
  Palette,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Loader2,
  AlertCircle,
  Upload,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/useToast'

// ── Constants ─────────────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, label: 'School Info', icon: School },
  { id: 2, label: 'Principal & Admin', icon: User },
  { id: 3, label: 'Academic Setup', icon: BookOpen },
  { id: 4, label: 'Branding', icon: Palette },
  { id: 5, label: 'Review & Create', icon: CheckCircle2 },
]

const CLASS_OPTIONS = [
  'Nursery', 'LKG', 'UKG',
  'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5',
  'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10',
]

const SUBJECT_OPTIONS = [
  'Mathematics', 'Science', 'English', 'Hindi',
  'Social Studies', 'Computer Science', 'Physical Education', 'Art & Craft',
]

const SECTIONS_OPTIONS = [
  { value: 'A', label: 'A only' },
  { value: 'AB', label: 'A & B' },
  { value: 'ABC', label: 'A, B & C' },
]

// ── Schema ────────────────────────────────────────────────────────────────────

const formSchema = z.object({
  // Step 1
  name: z.string().min(3, 'School name must be at least 3 characters'),
  code: z.string().min(2, 'Code must be at least 2 characters').max(10).toUpperCase(),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postal_code: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Invalid email').or(z.literal('')).optional(),
  website: z.string().url('Invalid URL').or(z.literal('')).optional(),
  board: z.string().optional(),
  school_type: z.string().optional(),
  established_year: z.string().optional(),
  logo_url: z.string().optional(),

  // Step 2
  principal_name: z.string().optional(),
  admin_full_name: z.string().min(2, 'Admin name is required'),
  admin_email: z.string().email('Admin email is required'),
  admin_phone: z.string().optional(),

  // Step 3
  academic_year_name: z.string().min(2, 'Academic year name is required'),
  academic_year_start: z.string().min(1, 'Start date is required'),
  academic_year_end: z.string().min(1, 'End date is required'),
  selected_classes: z.array(z.string()).min(1, 'Select at least one class'),
  sections_per_class: z.string(),
  selected_subjects: z.array(z.string()).min(1, 'Select at least one subject'),

  // Step 4
  primary_color: z.string(),
  secondary_color: z.string(),
})

type FormData = z.infer<typeof formSchema>

// ── Step Progress Bar ─────────────────────────────────────────────────────────

function ProgressBar({ currentStep }: { currentStep: number }) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-2">
        {STEPS.map((step, i) => {
          const done = currentStep > step.id
          const active = currentStep === step.id
          return (
            <div key={step.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    'w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all',
                    done
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : active
                      ? 'border-blue-600 text-blue-600 bg-blue-50'
                      : 'border-gray-200 text-gray-400 bg-white'
                  )}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <step.icon className="h-4 w-4" />
                  )}
                </div>
                <span
                  className={cn(
                    'text-xs mt-1 font-medium hidden sm:block',
                    active ? 'text-blue-600' : done ? 'text-gray-700' : 'text-gray-400'
                  )}
                >
                  {step.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={cn(
                    'flex-1 h-0.5 mx-2 transition-colors',
                    done ? 'bg-blue-600' : 'bg-gray-200'
                  )}
                />
              )}
            </div>
          )
        })}
      </div>
      <div className="flex justify-between text-xs text-gray-400 sm:hidden">
        <span>Step {currentStep} of {STEPS.length}</span>
        <span>{STEPS[currentStep - 1]?.label}</span>
      </div>
    </div>
  )
}

// ── Field helpers ─────────────────────────────────────────────────────────────

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-red-500 mt-1">{message}</p>
}

function FieldGroup({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      {children}
    </div>
  )
}

// ── Review section ────────────────────────────────────────────────────────────

function ReviewRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between py-2 text-sm border-b border-gray-50 last:border-0">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-900 text-right max-w-[60%]">{value || '—'}</span>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function SchoolOnboarding() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [logoUploading, setLogoUploading] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      code: '',
      slug: '',
      board: 'CBSE',
      school_type: 'Private',
      established_year: '',
      logo_url: '',
      principal_name: '',
      admin_full_name: '',
      admin_email: '',
      admin_phone: '',
      academic_year_name: '2026-27',
      academic_year_start: '2026-04-01',
      academic_year_end: '2027-03-31',
      selected_classes: ['Grade 1', 'Grade 2', 'Grade 3'],
      sections_per_class: 'AB',
      selected_subjects: ['Mathematics', 'Science', 'English', 'Hindi', 'Social Studies'],
      primary_color: '#2563EB',
      secondary_color: '#10B981',
    },
  })

  const watchedName = watch('name')
  const watchedPrimaryColor = watch('primary_color')
  const watchedSecondaryColor = watch('secondary_color')
  const watchedSchoolName = watch('name')
  const watchedClasses = watch('selected_classes')
  const watchedSubjects = watch('selected_subjects')
  const allValues = watch()

  // Auto-suggest code and slug from name
  useEffect(() => {
    if (watchedName) {
      const code = watchedName
        .split(' ')
        .filter(Boolean)
        .map((w) => w[0].toUpperCase())
        .join('')
        .slice(0, 6)
      setValue('code', code)
      const slug = watchedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      setValue('slug', slug)
    }
  }, [watchedName, setValue])

  const handleLogoUpload = async (file: File) => {
    setLogoUploading(true)
    try {
      const ext = file.name.split('.').pop()
      const path = `logos/${Date.now()}.${ext}`
      const { error } = await supabase.storage
        .from('school-assets')
        .upload(path, file, { upsert: true })
      if (error) throw error
      const { data: { publicUrl } } = supabase.storage
        .from('school-assets')
        .getPublicUrl(path)
      setValue('logo_url', publicUrl)
    } catch (err) {
      toast({ title: 'Upload failed', description: 'Could not upload logo. Please try again.', variant: 'destructive' })
    } finally {
      setLogoUploading(false)
    }
  }

  const stepFields: Record<number, (keyof FormData)[]> = {
    1: ['name', 'code', 'slug', 'email'],
    2: ['admin_full_name', 'admin_email'],
    3: ['academic_year_name', 'academic_year_start', 'academic_year_end', 'selected_classes', 'selected_subjects'],
    4: [],
  }

  const goNext = async () => {
    const fields = stepFields[step] ?? []
    const valid = fields.length === 0 || await trigger(fields)
    if (valid) setStep((s) => Math.min(s + 1, 5))
  }

  const goBack = () => setStep((s) => Math.max(s - 1, 1))

  const toggleArrayValue = (key: 'selected_classes' | 'selected_subjects', val: string) => {
    const current = watch(key) as string[]
    if (current.includes(val)) {
      setValue(key, current.filter((v) => v !== val))
    } else {
      setValue(key, [...current, val])
    }
  }

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      // 1. Insert school
      const { data: school, error: schoolError } = await supabase
        .from('schools')
        .insert({
          name: data.name,
          code: data.code.toUpperCase(),
          slug: data.slug,
          logo_url: data.logo_url || null,
          address: data.address || null,
          city: data.city || null,
          state: data.state || null,
          country: 'India',
          postal_code: data.postal_code || null,
          phone: data.phone || null,
          email: data.email || null,
          website: data.website || null,
          principal_name: data.principal_name || null,
          established_year: data.established_year ? parseInt(data.established_year) : null,
          board: data.board || null,
          school_type: data.school_type || null,
          status: 'ACTIVE',
          settings: {
            primaryColor: data.primary_color,
            secondaryColor: data.secondary_color,
          },
        })
        .select()
        .single()

      if (schoolError) throw new Error(`School creation failed: ${schoolError.message}`)

      const schoolId = school.id

      // 2. Insert academic year
      const { data: academicYear, error: yearError } = await supabase
        .from('academic_years')
        .insert({
          school_id: schoolId,
          name: data.academic_year_name,
          start_date: data.academic_year_start,
          end_date: data.academic_year_end,
          is_current: true,
          status: 'ACTIVE',
        })
        .select()
        .single()

      if (yearError) throw new Error(`Academic year creation failed: ${yearError.message}`)

      const academicYearId = academicYear.id

      // 3. Insert classes
      const sectionsMap: Record<string, string[]> = {
        A: ['A'],
        AB: ['A', 'B'],
        ABC: ['A', 'B', 'C'],
      }
      const sections = sectionsMap[data.sections_per_class] ?? ['A']

      const classInserts = data.selected_classes.map((name, idx) => ({
        school_id: schoolId,
        academic_year_id: academicYearId,
        name,
        display_order: idx + 1,
      }))

      const { data: createdClasses, error: classError } = await supabase
        .from('classes')
        .insert(classInserts)
        .select()

      if (classError) throw new Error(`Classes creation failed: ${classError.message}`)

      // 4. Insert sections for each class
      const sectionInserts = (createdClasses ?? []).flatMap((cls) =>
        sections.map((sec) => ({
          school_id: schoolId,
          class_id: cls.id,
          name: sec,
          capacity: 40,
        }))
      )

      if (sectionInserts.length > 0) {
        const { error: secError } = await supabase.from('sections').insert(sectionInserts)
        if (secError) throw new Error(`Sections creation failed: ${secError.message}`)
      }

      // 5. Insert subjects
      const subjectTypeMap: Record<string, string> = {
        Mathematics: 'CORE',
        Science: 'CORE',
        English: 'LANGUAGE',
        Hindi: 'LANGUAGE',
        'Social Studies': 'CORE',
        'Computer Science': 'CORE',
        'Physical Education': 'CO_CURRICULAR',
        'Art & Craft': 'ACTIVITY',
      }

      const subjectInserts = data.selected_subjects.map((name) => ({
        school_id: schoolId,
        name,
        code: name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4),
        subject_type: (subjectTypeMap[name] ?? 'CORE') as 'CORE' | 'ELECTIVE' | 'LANGUAGE' | 'ACTIVITY' | 'CO_CURRICULAR',
      }))

      const { error: subjectError } = await supabase.from('subjects').insert(subjectInserts)
      if (subjectError) throw new Error(`Subjects creation failed: ${subjectError.message}`)

      // 6. Create admin user via edge function
      try {
        await supabase.functions.invoke('create-school-user', {
          body: {
            school_id: schoolId,
            full_name: data.admin_full_name,
            email: data.admin_email,
            phone: data.admin_phone || null,
            role: 'SCHOOL_ADMIN',
          },
        })
      } catch {
        // Non-fatal: admin invite may fail but school is created
        toast({
          title: 'School created',
          description: 'School was created but admin email invite failed. Please add admin manually.',
        })
      }

      toast({
        title: 'School created successfully!',
        description: `${data.name} has been onboarded. Admin invite sent to ${data.admin_email}.`,
      })

      navigate('/super-admin/schools')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'An unexpected error occurred.'
      setSubmitError(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Onboard New School</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Complete the steps below to set up a new school on the platform.
        </p>
      </div>

      <ProgressBar currentStep={step} />

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card className="border border-gray-100 shadow-sm">
          <CardContent className="p-6 md:p-8">

            {/* ── STEP 1: School Information ─────────────────────────────── */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">School Information</h2>
                  <p className="text-sm text-gray-500 mt-0.5">Basic details about the school.</p>
                </div>
                <Separator />

                <div className="grid sm:grid-cols-2 gap-5">
                  <FieldGroup label="School Name" required>
                    <Input placeholder="e.g. Springfield Public School" {...register('name')} />
                    <FieldError message={errors.name?.message} />
                  </FieldGroup>

                  <FieldGroup label="School Code" required>
                    <Input placeholder="e.g. SPS" {...register('code')} className="uppercase" />
                    <FieldError message={errors.code?.message} />
                  </FieldGroup>

                  <FieldGroup label="URL Slug" required>
                    <div className="flex items-center">
                      <span className="text-sm text-gray-400 border border-r-0 border-gray-200 bg-gray-50 px-2.5 py-2 rounded-l-md">
                        /
                      </span>
                      <Input
                        placeholder="springfield-public"
                        {...register('slug')}
                        className="rounded-l-none"
                      />
                    </div>
                    <FieldError message={errors.slug?.message} />
                  </FieldGroup>

                  <FieldGroup label="Board">
                    <Controller
                      name="board"
                      control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select board" />
                          </SelectTrigger>
                          <SelectContent>
                            {['CBSE', 'ICSE', 'State Board', 'IB', 'IGCSE'].map((b) => (
                              <SelectItem key={b} value={b}>{b}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </FieldGroup>

                  <FieldGroup label="School Type">
                    <Controller
                      name="school_type"
                      control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            {['Public', 'Private', 'Aided', 'International'].map((t) => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </FieldGroup>

                  <FieldGroup label="Established Year">
                    <Input type="number" placeholder="e.g. 1998" min={1800} max={new Date().getFullYear()} {...register('established_year')} />
                  </FieldGroup>

                  <FieldGroup label="Phone">
                    <Input type="tel" placeholder="+91 98765 43210" {...register('phone')} />
                  </FieldGroup>

                  <FieldGroup label="Email">
                    <Input type="email" placeholder="info@school.edu.in" {...register('email')} />
                    <FieldError message={errors.email?.message} />
                  </FieldGroup>

                  <FieldGroup label="Website">
                    <Input type="url" placeholder="https://school.edu.in" {...register('website')} />
                    <FieldError message={errors.website?.message} />
                  </FieldGroup>
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <FieldGroup label="Address">
                    <Input placeholder="Street address" {...register('address')} />
                  </FieldGroup>
                  <FieldGroup label="City">
                    <Input placeholder="City" {...register('city')} />
                  </FieldGroup>
                  <FieldGroup label="State">
                    <Input placeholder="State" {...register('state')} />
                  </FieldGroup>
                  <FieldGroup label="Postal Code">
                    <Input placeholder="PIN Code" {...register('postal_code')} />
                  </FieldGroup>
                </div>

                {/* Logo upload */}
                <FieldGroup label="School Logo">
                  <div className="flex items-center gap-4">
                    {watch('logo_url') ? (
                      <img
                        src={watch('logo_url')}
                        alt="Logo"
                        className="h-16 w-16 rounded-lg object-cover border border-gray-200"
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-lg bg-gray-100 flex items-center justify-center border border-dashed border-gray-300">
                        <School className="h-7 w-7 text-gray-400" />
                      </div>
                    )}
                    <div>
                      <label className="cursor-pointer">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="pointer-events-none"
                          disabled={logoUploading}
                        >
                          {logoUploading ? (
                            <><Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />Uploading...</>
                          ) : (
                            <><Upload className="mr-2 h-3.5 w-3.5" />Upload Logo</>
                          )}
                        </Button>
                        <input
                          type="file"
                          className="sr-only"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) handleLogoUpload(file)
                          }}
                        />
                      </label>
                      <p className="text-xs text-gray-400 mt-1.5">PNG, JPG up to 2MB</p>
                    </div>
                  </div>
                </FieldGroup>
              </div>
            )}

            {/* ── STEP 2: Principal & Admin ──────────────────────────────── */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Principal & Admin Setup</h2>
                  <p className="text-sm text-gray-500 mt-0.5">Enter admin account details. Password will be set via email invitation.</p>
                </div>
                <Separator />

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-blue-700">
                    A password setup email will be automatically sent to the admin email address. The admin can use it to set their password and login.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <FieldGroup label="Principal Name">
                    <Input placeholder="Dr. Ramesh Sharma" {...register('principal_name')} />
                  </FieldGroup>

                  <div className="sm:col-span-2 border-t border-gray-100 pt-4">
                    <h3 className="text-sm font-semibold text-gray-700 mb-4">School Admin Account</h3>
                  </div>

                  <FieldGroup label="Admin Full Name" required>
                    <Input placeholder="Full name" {...register('admin_full_name')} />
                    <FieldError message={errors.admin_full_name?.message} />
                  </FieldGroup>

                  <FieldGroup label="Admin Email" required>
                    <Input type="email" placeholder="admin@school.edu.in" {...register('admin_email')} />
                    <FieldError message={errors.admin_email?.message} />
                  </FieldGroup>

                  <FieldGroup label="Admin Phone">
                    <Input type="tel" placeholder="+91 98765 43210" {...register('admin_phone')} />
                  </FieldGroup>
                </div>
              </div>
            )}

            {/* ── STEP 3: Academic Setup ─────────────────────────────────── */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Academic Setup</h2>
                  <p className="text-sm text-gray-500 mt-0.5">Configure the academic year, classes, and subjects.</p>
                </div>
                <Separator />

                <div className="grid sm:grid-cols-3 gap-5">
                  <FieldGroup label="Academic Year Name" required>
                    <Input placeholder="2026-27" {...register('academic_year_name')} />
                    <FieldError message={errors.academic_year_name?.message} />
                  </FieldGroup>
                  <FieldGroup label="Start Date" required>
                    <Input type="date" {...register('academic_year_start')} />
                    <FieldError message={errors.academic_year_start?.message} />
                  </FieldGroup>
                  <FieldGroup label="End Date" required>
                    <Input type="date" {...register('academic_year_end')} />
                    <FieldError message={errors.academic_year_end?.message} />
                  </FieldGroup>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    Classes to Create <span className="text-red-500">*</span>
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {CLASS_OPTIONS.map((cls) => {
                      const selected = watchedClasses.includes(cls)
                      return (
                        <button
                          type="button"
                          key={cls}
                          onClick={() => toggleArrayValue('selected_classes', cls)}
                          className={cn(
                            'px-3 py-2 rounded-lg border text-sm font-medium transition-all text-left',
                            selected
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-white border-gray-200 text-gray-700 hover:border-blue-300'
                          )}
                        >
                          {cls}
                        </button>
                      )
                    })}
                  </div>
                  <FieldError message={errors.selected_classes?.message} />
                </div>

                <FieldGroup label="Sections per Class">
                  <Controller
                    name="sections_per_class"
                    control={control}
                    render={({ field }) => (
                      <div className="flex gap-3 flex-wrap">
                        {SECTIONS_OPTIONS.map((opt) => (
                          <button
                            type="button"
                            key={opt.value}
                            onClick={() => field.onChange(opt.value)}
                            className={cn(
                              'px-4 py-2 rounded-lg border text-sm font-medium transition-all',
                              field.value === opt.value
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'bg-white border-gray-200 text-gray-700 hover:border-indigo-300'
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  />
                </FieldGroup>

                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    Default Subjects <span className="text-red-500">*</span>
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {SUBJECT_OPTIONS.map((subj) => {
                      const selected = watchedSubjects.includes(subj)
                      return (
                        <button
                          type="button"
                          key={subj}
                          onClick={() => toggleArrayValue('selected_subjects', subj)}
                          className={cn(
                            'px-3 py-2 rounded-lg border text-sm font-medium transition-all text-left',
                            selected
                              ? 'bg-green-600 border-green-600 text-white'
                              : 'bg-white border-gray-200 text-gray-700 hover:border-green-300'
                          )}
                        >
                          {subj}
                        </button>
                      )
                    })}
                  </div>
                  <FieldError message={errors.selected_subjects?.message} />
                </div>
              </div>
            )}

            {/* ── STEP 4: Branding ───────────────────────────────────────── */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Branding & Colors</h2>
                  <p className="text-sm text-gray-500 mt-0.5">Customize the school's color theme for the portal.</p>
                </div>
                <Separator />

                <div className="grid sm:grid-cols-2 gap-5">
                  <FieldGroup label="Primary Color">
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        {...register('primary_color')}
                        className="w-12 h-10 rounded-lg border border-gray-200 cursor-pointer p-0.5"
                      />
                      <Input
                        placeholder="#2563EB"
                        value={watchedPrimaryColor}
                        onChange={(e) => setValue('primary_color', e.target.value)}
                        className="font-mono"
                      />
                    </div>
                  </FieldGroup>

                  <FieldGroup label="Secondary Color">
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        {...register('secondary_color')}
                        className="w-12 h-10 rounded-lg border border-gray-200 cursor-pointer p-0.5"
                      />
                      <Input
                        placeholder="#10B981"
                        value={watchedSecondaryColor}
                        onChange={(e) => setValue('secondary_color', e.target.value)}
                        className="font-mono"
                      />
                    </div>
                  </FieldGroup>
                </div>

                {/* Preview card */}
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">Preview</Label>
                  <div className="rounded-xl border border-gray-200 overflow-hidden shadow-sm max-w-sm">
                    <div
                      className="p-5 flex items-center gap-3"
                      style={{ backgroundColor: watchedPrimaryColor }}
                    >
                      <div className="w-10 h-10 rounded-full bg-white/30 flex items-center justify-center">
                        <School className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="text-white font-bold text-base leading-tight">
                          {watchedSchoolName || 'School Name'}
                        </p>
                        <p className="text-white/70 text-xs">{allValues.board || 'CBSE'} Affiliated</p>
                      </div>
                    </div>
                    <div className="bg-white p-5 space-y-3">
                      <div
                        className="h-2 rounded-full"
                        style={{ backgroundColor: watchedSecondaryColor, width: '60%' }}
                      />
                      <div className="h-2 bg-gray-100 rounded-full w-full" />
                      <div className="h-2 bg-gray-100 rounded-full" style={{ width: '80%' }} />
                      <div className="mt-4">
                        <button
                          type="button"
                          className="px-4 py-2 rounded-lg text-white text-sm font-medium"
                          style={{ backgroundColor: watchedPrimaryColor }}
                        >
                          Sample Button
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── STEP 5: Review & Create ─────────────────────────────────── */}
            {step === 5 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Review & Create</h2>
                  <p className="text-sm text-gray-500 mt-0.5">Please review all information before creating the school.</p>
                </div>
                <Separator />

                <div className="grid sm:grid-cols-2 gap-6">
                  <Card className="border border-gray-100">
                    <CardContent className="p-5">
                      <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <School className="h-4 w-4 text-blue-600" /> School Details
                      </h3>
                      <ReviewRow label="Name" value={allValues.name} />
                      <ReviewRow label="Code" value={allValues.code} />
                      <ReviewRow label="Slug" value={allValues.slug} />
                      <ReviewRow label="Board" value={allValues.board} />
                      <ReviewRow label="Type" value={allValues.school_type} />
                      <ReviewRow label="City" value={[allValues.city, allValues.state].filter(Boolean).join(', ')} />
                      <ReviewRow label="Phone" value={allValues.phone} />
                      <ReviewRow label="Email" value={allValues.email} />
                    </CardContent>
                  </Card>

                  <Card className="border border-gray-100">
                    <CardContent className="p-5">
                      <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <User className="h-4 w-4 text-indigo-600" /> Admin Account
                      </h3>
                      <ReviewRow label="Principal" value={allValues.principal_name} />
                      <ReviewRow label="Admin Name" value={allValues.admin_full_name} />
                      <ReviewRow label="Admin Email" value={allValues.admin_email} />
                      <ReviewRow label="Admin Phone" value={allValues.admin_phone} />
                    </CardContent>
                  </Card>

                  <Card className="border border-gray-100">
                    <CardContent className="p-5">
                      <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-green-600" /> Academic Setup
                      </h3>
                      <ReviewRow label="Academic Year" value={allValues.academic_year_name} />
                      <ReviewRow label="Start Date" value={allValues.academic_year_start} />
                      <ReviewRow label="End Date" value={allValues.academic_year_end} />
                      <ReviewRow label="Sections" value={SECTIONS_OPTIONS.find(s => s.value === allValues.sections_per_class)?.label} />
                      <ReviewRow
                        label="Classes"
                        value={
                          <div className="flex flex-wrap gap-1 justify-end">
                            {allValues.selected_classes?.map((c) => (
                              <Badge key={c} className="text-xs bg-blue-100 text-blue-700 border-0">{c}</Badge>
                            ))}
                          </div>
                        }
                      />
                    </CardContent>
                  </Card>

                  <Card className="border border-gray-100">
                    <CardContent className="p-5">
                      <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <Palette className="h-4 w-4 text-purple-600" /> Branding
                      </h3>
                      <div className="flex items-center gap-3 mt-2">
                        <div
                          className="w-8 h-8 rounded-lg border border-gray-200"
                          style={{ backgroundColor: allValues.primary_color }}
                        />
                        <span className="text-sm text-gray-600">{allValues.primary_color} (Primary)</span>
                      </div>
                      <div className="flex items-center gap-3 mt-2">
                        <div
                          className="w-8 h-8 rounded-lg border border-gray-200"
                          style={{ backgroundColor: allValues.secondary_color }}
                        />
                        <span className="text-sm text-gray-600">{allValues.secondary_color} (Secondary)</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {submitError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-red-800 text-sm">Error Creating School</p>
                      <p className="text-sm text-red-700 mt-0.5">{submitError}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-100">
              <Button
                type="button"
                variant="outline"
                onClick={goBack}
                disabled={step === 1 || isSubmitting}
              >
                <ChevronLeft className="mr-1.5 h-4 w-4" />
                Back
              </Button>

              {step < 5 ? (
                <Button type="button" onClick={goNext} className="bg-blue-600 hover:bg-blue-700 text-white">
                  Next
                  <ChevronRight className="ml-1.5 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating School...</>
                  ) : (
                    <><CheckCircle2 className="mr-2 h-4 w-4" />Create School</>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
