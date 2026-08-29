import { supabase } from '@/lib/supabase'
import type { AttendanceStatus } from '@/types/database'

export interface AttendanceRecord {
  school_id: string
  academic_year_id: string
  student_id: string
  class_id: string
  section_id: string
  attendance_date: string
  status: AttendanceStatus
  marked_by: string | null
  remarks?: string | null
}

export async function getAttendanceForDate(
  schoolId: string,
  classId: string,
  sectionId: string,
  date: string,
  academicYearId: string
) {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('school_id', schoolId)
    .eq('class_id', classId)
    .eq('section_id', sectionId)
    .eq('attendance_date', date)
    .eq('academic_year_id', academicYearId)

  if (error) throw error
  return data ?? []
}

export async function upsertAttendance(records: AttendanceRecord[]) {
  const { data, error } = await supabase
    .from('attendance')
    .upsert(records, {
      onConflict: 'school_id,student_id,class_id,section_id,attendance_date',
    })
  if (error) throw error
  return data
}

export async function getStudentAttendanceSummary(
  studentId: string,
  schoolId: string,
  fromDate: string,
  toDate: string
) {
  const { data, error } = await supabase
    .from('attendance')
    .select('attendance_date, status')
    .eq('school_id', schoolId)
    .eq('student_id', studentId)
    .gte('attendance_date', fromDate)
    .lte('attendance_date', toDate)
    .order('attendance_date')

  if (error) throw error
  return data ?? []
}

export async function getClassAttendanceSummary(
  classId: string,
  sectionId: string,
  schoolId: string,
  date: string
) {
  const { data, error } = await supabase
    .from('attendance')
    .select('student_id, status')
    .eq('school_id', schoolId)
    .eq('class_id', classId)
    .eq('section_id', sectionId)
    .eq('attendance_date', date)

  if (error) throw error
  return data ?? []
}

export async function getAttendanceDateRange(
  schoolId: string,
  classId: string,
  sectionId: string,
  fromDate: string,
  toDate: string,
  academicYearId: string
) {
  const { data, error } = await supabase
    .from('attendance')
    .select('student_id, attendance_date, status')
    .eq('school_id', schoolId)
    .eq('class_id', classId)
    .eq('section_id', sectionId)
    .eq('academic_year_id', academicYearId)
    .gte('attendance_date', fromDate)
    .lte('attendance_date', toDate)
    .order('attendance_date')

  if (error) throw error
  return data ?? []
}
