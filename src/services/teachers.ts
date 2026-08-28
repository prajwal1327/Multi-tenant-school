import { supabase } from '@/lib/supabase'

export interface TeacherInput {
  employee_id: string
  first_name: string
  last_name: string
  email: string
  phone?: string
  department?: string
  designation?: string
  qualification?: string
  joining_date?: string
  subject_ids?: string[]
}

export interface AssignmentInput {
  school_id: string
  academic_year_id: string
  teacher_id: string
  class_id: string
  section_id: string
  subject_id: string
}

export async function getTeachersBySchool(schoolId: string, options?: { search?: string; department?: string; status?: string }) {
  let query = supabase
    .from('teachers')
    .select(
      `
      id, employee_id, department, designation, qualification, joining_date, status,
      profiles ( id, full_name, email, phone, avatar_url )
    `,
      { count: 'exact' }
    )
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })

  if (options?.department && options.department !== 'ALL') {
    query = query.eq('department', options.department)
  }
  if (options?.status && options.status !== 'ALL') {
    query = query.eq('status', options.status)
  }

  const { data, error, count } = await query
  if (error) throw error

  let teachers = data ?? []

  if (options?.search) {
    const s = options.search.toLowerCase()
    teachers = teachers.filter((t) => {
      const profile = t.profiles as { full_name?: string; email?: string } | null
      return (
        profile?.full_name?.toLowerCase().includes(s) ||
        profile?.email?.toLowerCase().includes(s) ||
        t.employee_id?.toLowerCase().includes(s)
      )
    })
  }

  return { data: teachers, count: count ?? 0 }
}

export async function getTeacherById(teacherId: string) {
  const { data, error } = await supabase
    .from('teachers')
    .select(
      `
      id, employee_id, department, designation, qualification, joining_date, status, user_id,
      profiles ( id, full_name, email, phone, avatar_url )
    `
    )
    .eq('id', teacherId)
    .single()

  if (error) throw error
  return data
}

export async function getTeacherAssignments(teacherId: string, academicYearId: string) {
  const { data, error } = await supabase
    .from('teacher_assignments')
    .select(
      `
      id, created_at,
      classes ( id, name ),
      sections ( id, name ),
      subjects ( id, name, code, subject_type ),
      academic_years ( id, name )
    `
    )
    .eq('teacher_id', teacherId)
    .eq('academic_year_id', academicYearId)
    .order('created_at')

  if (error) throw error
  return data ?? []
}

export async function getTeacherTimetable(
  teacherId: string,
  schoolId: string,
  academicYearId: string
) {
  const { data, error } = await supabase
    .from('timetables')
    .select(
      `
      id, day_of_week, start_time, end_time, room,
      classes ( id, name ),
      sections ( id, name ),
      subjects ( id, name, code )
    `
    )
    .eq('teacher_id', teacherId)
    .eq('school_id', schoolId)
    .eq('academic_year_id', academicYearId)
    .order('day_of_week')
    .order('start_time')

  if (error) throw error
  return data ?? []
}

export async function assignTeacher(input: AssignmentInput) {
  // Check for existing assignment to avoid duplicates
  const { data: existing } = await supabase
    .from('teacher_assignments')
    .select('id')
    .eq('teacher_id', input.teacher_id)
    .eq('class_id', input.class_id)
    .eq('section_id', input.section_id)
    .eq('subject_id', input.subject_id)
    .eq('academic_year_id', input.academic_year_id)
    .maybeSingle()

  if (existing) return existing

  const { data, error } = await supabase
    .from('teacher_assignments')
    .insert({
      school_id: input.school_id,
      academic_year_id: input.academic_year_id,
      teacher_id: input.teacher_id,
      class_id: input.class_id,
      section_id: input.section_id,
      subject_id: input.subject_id,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function removeTeacherAssignment(assignmentId: string) {
  const { error } = await supabase
    .from('teacher_assignments')
    .delete()
    .eq('id', assignmentId)

  if (error) throw error
}

export async function createTeacher(
  input: TeacherInput,
  schoolId: string,
  userId?: string
) {
  const { data, error } = await supabase
    .from('teachers')
    .insert({
      school_id: schoolId,
      employee_id: input.employee_id,
      user_id: userId ?? null,
      department: input.department ?? null,
      designation: input.designation ?? null,
      qualification: input.qualification ?? null,
      joining_date: input.joining_date ?? null,
      status: 'ACTIVE',
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateTeacher(id: string, input: Partial<TeacherInput>) {
  const { data, error } = await supabase
    .from('teachers')
    .update({
      ...(input.department !== undefined && { department: input.department }),
      ...(input.designation !== undefined && { designation: input.designation }),
      ...(input.qualification !== undefined && { qualification: input.qualification }),
      ...(input.joining_date !== undefined && { joining_date: input.joining_date }),
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function generateEmployeeId(schoolId: string): Promise<string> {
  const { count, error } = await supabase
    .from('teachers')
    .select('id', { count: 'exact', head: true })
    .eq('school_id', schoolId)

  if (error) throw error
  const seq = String((count ?? 0) + 1).padStart(4, '0')
  return `EMP-${seq}`
}

export async function getStudentsInTeacherClasses(
  teacherId: string,
  schoolId: string,
  academicYearId: string
) {
  // Get all class/section combos assigned to this teacher
  const { data: assignments, error: aErr } = await supabase
    .from('teacher_assignments')
    .select('class_id, section_id')
    .eq('teacher_id', teacherId)
    .eq('school_id', schoolId)
    .eq('academic_year_id', academicYearId)

  if (aErr) throw aErr
  if (!assignments || assignments.length === 0) return []

  const classSectionPairs = assignments.map((a) => `${a.class_id}:${a.section_id}`)

  const { data: enrollments, error: eErr } = await supabase
    .from('student_enrollments')
    .select(
      `
      id, roll_number,
      students ( id, admission_number, first_name, last_name, gender, photo_url ),
      classes ( id, name ),
      sections ( id, name )
    `
    )
    .eq('school_id', schoolId)
    .eq('academic_year_id', academicYearId)
    .eq('status', 'ACTIVE')

  if (eErr) throw eErr

  return (enrollments ?? []).filter((e) =>
    classSectionPairs.includes(`${(e as { class_id?: string }).class_id ?? ''}:${(e as { section_id?: string }).section_id ?? ''}`)
  )
}
