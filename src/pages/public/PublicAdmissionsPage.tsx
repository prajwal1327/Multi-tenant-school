import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  CheckCircle2,
  GraduationCap,
  Loader2,
  AlertCircle,
  ClipboardList,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Skeleton } from '@/components/ui/skeleton'
import type { School as SchoolType, Class } from '@/types/database'

// ── Validation schema ─────────────────────────────────────────────────────────

const admissionSchema = z.object({
  student_name: z.string().min(2, 'Student name must be at least 2 characters'),
  date_of_birth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], { required_error: 'Please select a gender' }),
  applying_class_id: z.string().min(1, 'Please select a class'),
  parent_name: z.string().min(2, 'Parent/Guardian name must be at least 2 characters'),
  phone: z.string().min(10, 'Please enter a valid 10-digit phone number').max(15),
  email: z.string().email('Please enter a valid email').or(z.literal('')).optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
})

type AdmissionFormData = z.infer<typeof admissionSchema>

// ── Success screen ────────────────────────────────────────────────────────────

function SuccessScreen({
  applicationNumber,
  studentName,
  onReset,
}: {
  applicationNumber: string
  studentName: string
  onReset: () => void
}) {
  return (
    <div className="max-w-lg mx-auto text-center py-16 px-4">
      <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
        <CheckCircle2 className="h-10 w-10 text-green-600" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h2>
      <p className="text-gray-600 mb-6">
        Thank you, <strong>{studentName}</strong>. Your admission application has been received. Our admissions team will contact you shortly.
      </p>

      <Card className="border border-green-200 bg-green-50 mb-8">
        <CardContent className="p-6 text-center">
          <p className="text-sm text-gray-600 mb-1">Your Application Number</p>
          <p className="text-3xl font-extrabold text-green-700 tracking-wider">
            {applicationNumber}
          </p>
          <p className="text-xs text-gray-500 mt-2">Please save this number for future reference.</p>
        </CardContent>
      </Card>

      <Button onClick={onReset} variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
        Submit Another Application
      </Button>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function PublicAdmissionsPage() {
  const { school } = useOutletContext<{ school: SchoolType | null }>()
  const [successData, setSuccessData] = useState<{
    applicationNumber: string
    studentName: string
  } | null>(null)

  // Fetch current academic year
  const { data: currentYear } = useQuery({
    queryKey: ['current-academic-year-admissions', school?.id],
    queryFn: async () => {
      if (!school?.id) return null
      const { data } = await supabase
        .from('academic_years')
        .select('*')
        .eq('school_id', school.id)
        .eq('is_current', true)
        .single()
      return data
    },
    enabled: !!school?.id,
  })

  // Fetch classes for the current academic year
  const { data: classes, isLoading: classesLoading } = useQuery<Class[]>({
    queryKey: ['admissions-classes', school?.id, currentYear?.id],
    queryFn: async () => {
      if (!school?.id || !currentYear?.id) return []
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('school_id', school.id)
        .eq('academic_year_id', currentYear.id)
        .order('display_order', { ascending: true })
      if (error) throw error
      return data ?? []
    },
    enabled: !!school?.id && !!currentYear?.id,
  })

  const form = useForm<AdmissionFormData>({
    resolver: zodResolver(admissionSchema),
    defaultValues: {
      student_name: '',
      date_of_birth: '',
      gender: undefined,
      applying_class_id: '',
      parent_name: '',
      phone: '',
      email: '',
      address: '',
      notes: '',
    },
  })

  const submitMutation = useMutation({
    mutationFn: async (data: AdmissionFormData) => {
      if (!school?.id) throw new Error('School not found. Please check the URL.')
      if (!currentYear?.id) throw new Error('No active academic year found.')

      // Generate application number
      let applicationNumber = `APP-${Date.now().toString().slice(-8)}`
      try {
        const { data: genNum, error: genError } = await supabase.rpc(
          'generate_application_number' as never,
          { school_id: school.id } as never
        )
        if (!genError && genNum) applicationNumber = String(genNum)
      } catch {
        // fallback to generated number above
      }

      const { error } = await supabase.from('admissions').insert({
        school_id: school.id,
        application_number: applicationNumber,
        academic_year_id: currentYear.id,
        applying_class_id: data.applying_class_id || null,
        student_name: data.student_name,
        date_of_birth: data.date_of_birth || null,
        gender: data.gender,
        parent_name: data.parent_name,
        phone: data.phone,
        email: data.email || null,
        address: data.address || null,
        status: 'APPLIED',
        documents: {},
        remarks: data.notes || null,
      })

      if (error) throw error
      return { applicationNumber, studentName: data.student_name }
    },
    onSuccess: ({ applicationNumber, studentName }) => {
      setSuccessData({ applicationNumber, studentName })
      form.reset()
    },
  })

  const onSubmit = (data: AdmissionFormData) => {
    submitMutation.mutate(data)
  }

  if (successData) {
    return (
      <div className="bg-white min-h-[60vh]">
        <SuccessScreen
          applicationNumber={successData.applicationNumber}
          studentName={successData.studentName}
          onReset={() => setSuccessData(null)}
        />
      </div>
    )
  }

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-indigo-700 py-16">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-10 -right-10 w-64 h-64 bg-white/5 rounded-full" />
        </div>
        <div className="relative container mx-auto px-4 text-center text-white">
          <Badge className="mb-4 bg-white/20 text-white border-white/30">2026-27</Badge>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-3">
            Admissions Open
          </h1>
          <p className="text-blue-100 text-lg max-w-xl mx-auto">
            {school
              ? `Apply for admission to ${school.name} for the upcoming academic year.`
              : 'Fill in the form below to apply for admission.'}
          </p>
        </div>
      </section>

      {/* Form section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            {!school && (
              <div className="mb-8 bg-yellow-50 border border-yellow-200 rounded-xl p-5 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-800 text-sm">School not specified</p>
                  <p className="text-sm text-yellow-700 mt-0.5">
                    This appears to be a generic admission form. Please contact the school directly to confirm the correct URL or add a{' '}
                    <code className="bg-yellow-100 px-1 rounded text-xs">?school=slug</code> parameter to the URL.
                  </p>
                </div>
              </div>
            )}

            <Card className="shadow-md border border-gray-100">
              <CardHeader className="border-b border-gray-100 pb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <ClipboardList className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-gray-900">Admission Application Form</CardTitle>
                    <CardDescription>
                      {currentYear
                        ? `Academic Year: ${currentYear.name}`
                        : 'Please fill all required fields accurately.'}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-6">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Student Information */}
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4 flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-blue-600" />
                        Student Information
                      </h3>
                      <div className="grid sm:grid-cols-2 gap-5">
                        <FormField
                          control={form.control}
                          name="student_name"
                          render={({ field }) => (
                            <FormItem className="sm:col-span-2">
                              <FormLabel>Student Full Name <span className="text-red-500">*</span></FormLabel>
                              <FormControl>
                                <Input placeholder="Enter student's full name" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="date_of_birth"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Date of Birth <span className="text-red-500">*</span></FormLabel>
                              <FormControl>
                                <Input type="date" {...field} max={new Date().toISOString().split('T')[0]} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="gender"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Gender <span className="text-red-500">*</span></FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select gender" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="MALE">Male</SelectItem>
                                  <SelectItem value="FEMALE">Female</SelectItem>
                                  <SelectItem value="OTHER">Other</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="applying_class_id"
                          render={({ field }) => (
                            <FormItem className="sm:col-span-2">
                              <FormLabel>Class Applying For <span className="text-red-500">*</span></FormLabel>
                              {classesLoading ? (
                                <Skeleton className="h-10 w-full" />
                              ) : (
                                <Select
                                  onValueChange={field.onChange}
                                  defaultValue={field.value}
                                  disabled={!school?.id || !classes?.length}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue
                                        placeholder={
                                          !school?.id
                                            ? 'School not loaded'
                                            : !classes?.length
                                            ? 'No classes available'
                                            : 'Select class'
                                        }
                                      />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {classes?.map((cls) => (
                                      <SelectItem key={cls.id} value={cls.id}>
                                        {cls.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Parent / Guardian */}
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4 flex items-center gap-2">
                        <svg className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        Parent / Guardian Information
                      </h3>
                      <div className="grid sm:grid-cols-2 gap-5">
                        <FormField
                          control={form.control}
                          name="parent_name"
                          render={({ field }) => (
                            <FormItem className="sm:col-span-2">
                              <FormLabel>Parent / Guardian Name <span className="text-red-500">*</span></FormLabel>
                              <FormControl>
                                <Input placeholder="Enter parent or guardian's full name" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="phone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Phone Number <span className="text-red-500">*</span></FormLabel>
                              <FormControl>
                                <Input
                                  type="tel"
                                  placeholder="e.g. 9876543210"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email Address</FormLabel>
                              <FormControl>
                                <Input type="email" placeholder="parent@example.com" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="address"
                          render={({ field }) => (
                            <FormItem className="sm:col-span-2">
                              <FormLabel>Residential Address</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Enter your complete address"
                                  rows={3}
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="notes"
                          render={({ field }) => (
                            <FormItem className="sm:col-span-2">
                              <FormLabel>Additional Notes</FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Any additional information you'd like to share (optional)"
                                  rows={3}
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Error message */}
                    {submitMutation.isError && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium text-red-800 text-sm">Submission Failed</p>
                          <p className="text-sm text-red-700 mt-0.5">
                            {submitMutation.error instanceof Error
                              ? submitMutation.error.message
                              : 'An unexpected error occurred. Please try again.'}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="pt-2">
                      <Button
                        type="submit"
                        size="lg"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                        disabled={submitMutation.isPending || !school?.id}
                      >
                        {submitMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting Application...
                          </>
                        ) : (
                          'Submit Application'
                        )}
                      </Button>
                      <p className="text-xs text-gray-400 text-center mt-3">
                        By submitting this form, you agree to our admissions process and privacy policy.
                      </p>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  )
}
