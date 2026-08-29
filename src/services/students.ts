import { supabase } from '@/lib/supabase'
import type { Student, StudentEnrollment } from '@/types/database'

export interface StudentInput {
  admission_number: string
  first_name: string
  middle_name?: string
  last_name: string
  date_of_birth?: string
  gender?: 'MALE' | 'FEMALE' | 'OTHER'
  blood_group?: 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-'
  email?: string
  phone?: string
  address?: string
  city?: string
  state?: string
  postal_code?: string
  admission_date?: string
  photo_url?: string
}

export interface EnrollmentInput {
  academic_year_id: string
  class_id: string
  section_id: string
  roll_number?: string
  enrollment_date?: string
}

export interface GetStudentsOptions {
  page?: number
  pageSize?: number
  search?: string
  classId?: string
  sectionId?: string
  status?: string
  gender?: string
}

export async function getStudentsBySchool(
  schoolId: string,
  academicYearId: string,
  options: GetStudentsOptions = {}
) {
  const { page = 0, pageSize = 20, search, classId, sectionId, status, gender } = options
  const offset = page * pageSize

  let query = supabase
    .from('student_enrollments')
    .select(
      `
      id, roll_number, status,
      students!inner (
        id, admission_number, first_name, middle_name, last_name,
        gender, status, photo_url, date_of_birth, email, phone, admission_date
      ),
      classes ( id, name ),
      sections ( id, name )
    `,
      { count: 'exact' }
    )
    .eq('school_id', schoolId)
    .eq('academic_year_id', academicYearId)
    .order('created_at', { ascending: false })
    .range(offset, offset + pageSize - 1)

  if (classId) query = query.eq('class_id', classId)
  if (sectionId) query = query.eq('section_id', sectionId)
  if (status && status !== 'ALL') query = query.eq('status', status)

  if (search) {
    query = query.or(
      `students.first_name.ilike.%${search}%,students.last_name.ilike.%${search}%,students.admission_number.ilike.%${search}%`
    )
  }

  if (gender && gender !== 'ALL') {
    query = query.eq('students.gender', gender)
  }

  const { data, error, count } = await query
  if (error) throw error
  return { data: data ?? [], count: count ?? 0 }
}

export async function getStudentById(studentId: string) {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('id', studentId)
    .single()

  if (error) throw error
  return data
}

export async function createStudent(
  input: StudentInput,
  enrollmentInput: EnrollmentInput,
  schoolId: string
): Promise<Student> {
  const { data: student, error: studentError } = await supabase
    .from('students')
    .insert({
      school_id: schoolId,
      admission_number: input.admission_number,
      first_name: input.first_name,
      middle_name: input.middle_name ?? null,
      last_name: input.last_name,
      date_of_birth: input.date_of_birth ?? null,
      gender: input.gender ?? null,
      blood_group: input.blood_group ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      address: input.address ?? null,
      city: input.city ?? null,
      state: input.state ?? null,
      postal_code: input.postal_code ?? null,
      admission_date: input.admission_date ?? null,
      photo_url: input.photo_url ?? null,
      status: 'ACTIVE',
    })
    .select()
    .single()

  if (studentError) throw studentError

  const { error: enrollError } = await supabase.from('student_enrollments').insert({
    school_id: schoolId,
    student_id: student.id,
    academic_year_id: enrollmentInput.academic_year_id,
    class_id: enrollmentInput.class_id,
    section_id: enrollmentInput.section_id,
    roll_number: enrollmentInput.roll_number ?? null,
    enrollment_date: enrollmentInput.enrollment_date ?? new Date().toISOString().split('T')[0],
    status: 'ACTIVE',
  })

  if (enrollError) {
    // Rollback student creation if enrollment fails
    await supabase.from('students').delete().eq('id', student.id)
    throw enrollError
  }

  return student
}

export async function updateStudent(
  id: string,
  data: Partial<StudentInput>
): Promise<Student> {
  const { data: updated, error } = await supabase
    .from('students')
    .update({
      ...(data.first_name !== undefined && { first_name: data.first_name }),
      ...(data.middle_name !== undefined && { middle_name: data.middle_name }),
      ...(data.last_name !== undefined && { last_name: data.last_name }),
      ...(data.date_of_birth !== undefined && { date_of_birth: data.date_of_birth }),
      ...(data.gender !== undefined && { gender: data.gender }),
      ...(data.blood_group !== undefined && { blood_group: data.blood_group }),
      ...(data.email !== undefined && { email: data.email }),
      ...(data.phone !== undefined && { phone: data.phone }),
      ...(data.address !== undefined && { address: data.address }),
      ...(data.city !== undefined && { city: data.city }),
      ...(data.state !== undefined && { state: data.state }),
      ...(data.postal_code !== undefined && { postal_code: data.postal_code }),
      ...(data.admission_date !== undefined && { admission_date: data.admission_date }),
      ...(data.photo_url !== undefined && { photo_url: data.photo_url }),
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return updated
}

export async function deactivateStudent(studentId: string): Promise<void> {
  const { error } = await supabase
    .from('students')
    .update({ status: 'INACTIVE' })
    .eq('id', studentId)

  if (error) throw error
}

export interface AttendanceSummary {
  present: number
  absent: number
  late: number
  excused: number
  total: number
  percentage: number
}

export async function getStudentAttendanceSummary(
  studentId: string,
  schoolId: string,
  month: number,
  year: number
): Promise<AttendanceSummary> {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const endDate = new Date(year, month, 0).toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('attendance')
    .select('status')
    .eq('student_id', studentId)
    .eq('school_id', schoolId)
    .gte('attendance_date', startDate)
    .lte('attendance_date', endDate)

  if (error) throw error

  const records = data ?? []
  const present = records.filter((r) => r.status === 'PRESENT').length
  const absent = records.filter((r) => r.status === 'ABSENT').length
  const late = records.filter((r) => r.status === 'LATE').length
  const excused = records.filter((r) => r.status === 'HOLIDAY').length
  const total = records.length
  const percentage = total > 0 ? Math.round(((present + late) / total) * 100) : 0

  return { present, absent, late, excused, total, percentage }
}

export async function getStudentAttendanceCalendar(
  studentId: string,
  schoolId: string,
  month: number,
  year: number
) {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const endDate = new Date(year, month, 0).toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('attendance')
    .select('attendance_date, status, remarks')
    .eq('student_id', studentId)
    .eq('school_id', schoolId)
    .gte('attendance_date', startDate)
    .lte('attendance_date', endDate)
    .order('attendance_date')

  if (error) throw error
  return data ?? []
}

export async function getStudentMarksByExam(studentId: string, examId?: string) {
  let query = supabase
    .from('marks')
    .select(
      `
      id, marks, grade, remarks,
      exam_subjects (
        id, max_marks, passing_marks,
        subjects ( id, name, code )
      ),
      exams ( id, name, exam_type )
    `
    )
    .eq('student_id', studentId)

  if (examId) query = query.eq('exam_id', examId)

  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getStudentEnrollmentHistory(studentId: string) {
  const { data, error } = await supabase
    .from('student_enrollments')
    .select(
      `
      id, roll_number, status, enrollment_date,
      academic_years ( id, name, start_date, end_date, is_current ),
      classes ( id, name ),
      sections ( id, name )
    `
    )
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function getStudentFees(studentId: string) {
  const { data, error } = await supabase
    .from('student_fee_assignments')
    .select(
      `
      id, amount, discount, final_amount, status,
      fee_structures ( id, name, frequency, due_date )
    `
    )
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function getStudentPayments(studentId: string) {
  const { data, error } = await supabase
    .from('fee_payments')
    .select('*')
    .eq('student_id', studentId)
    .order('payment_date', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function getStudentDocuments(studentId: string) {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function getStudentParents(studentId: string) {
  const { data, error } = await supabase
    .from('student_parents')
    .select(
      `
      relationship, is_primary,
      parents ( * )
    `
    )
    .eq('student_id', studentId)

  if (error) throw error
  return data ?? []
}

export async function generateAdmissionNumber(schoolId: string): Promise<string> {
  const year = new Date().getFullYear()
  const { count, error } = await supabase
    .from('students')
    .select('id', { count: 'exact', head: true })
    .eq('school_id', schoolId)

  if (error) throw error
  const seq = String((count ?? 0) + 1).padStart(4, '0')
  return `ADM-${year}-${seq}`
}
