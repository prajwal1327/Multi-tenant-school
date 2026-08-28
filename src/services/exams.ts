import { supabase } from '@/lib/supabase'
import type { ExamType } from '@/types/database'

export interface ExamInput {
  school_id: string
  academic_year_id: string
  name: string
  exam_type: ExamType
  start_date: string | null
  end_date: string | null
}

export interface ExamSubjectInput {
  school_id: string
  exam_id: string
  subject_id: string
  class_id: string
  max_marks: number
  passing_marks: number
  weightage: number | null
}

export interface MarkInput {
  school_id: string
  exam_id: string
  exam_subject_id: string
  student_id: string
  marks: number | null
  grade: string | null
  remarks: string | null
  entered_by: string | null
}

export function calculateGrade(marks: number, maxMarks: number): string {
  if (maxMarks === 0) return 'N/A'
  const pct = (marks / maxMarks) * 100
  if (pct >= 91) return 'A+'
  if (pct >= 81) return 'A'
  if (pct >= 71) return 'B+'
  if (pct >= 61) return 'B'
  if (pct >= 51) return 'C'
  if (pct >= 35) return 'D'
  return 'F'
}

export async function getExams(schoolId: string, academicYearId: string) {
  const { data, error } = await supabase
    .from('exams')
    .select('*')
    .eq('school_id', schoolId)
    .eq('academic_year_id', academicYearId)
    .order('start_date', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createExam(data: ExamInput) {
  const { data: result, error } = await supabase
    .from('exams')
    .insert(data)
    .select()
    .single()
  if (error) throw error
  return result
}

export async function updateExam(id: string, schoolId: string, data: Partial<ExamInput>) {
  const { data: result, error } = await supabase
    .from('exams')
    .update(data)
    .eq('id', id)
    .eq('school_id', schoolId)
    .select()
    .single()
  if (error) throw error
  return result
}

export async function deleteExam(id: string, schoolId: string) {
  const { error } = await supabase
    .from('exams')
    .delete()
    .eq('id', id)
    .eq('school_id', schoolId)
  if (error) throw error
}

export async function getExamSubjects(examId: string) {
  const { data, error } = await supabase
    .from('exam_subjects')
    .select('*, subjects(name, code), classes(name)')
    .eq('exam_id', examId)
  if (error) throw error
  return data ?? []
}

export async function saveExamSubjects(subjects: ExamSubjectInput[]) {
  const { data, error } = await supabase
    .from('exam_subjects')
    .upsert(subjects, { onConflict: 'exam_id,subject_id,class_id' })
  if (error) throw error
  return data
}

export async function saveMarks(marks: MarkInput[]) {
  const { data, error } = await supabase
    .from('marks')
    .upsert(marks, {
      onConflict: 'school_id,exam_id,exam_subject_id,student_id',
    })
  if (error) throw error
  return data
}

export async function getMarksForExamSubject(
  examId: string,
  examSubjectId: string,
  schoolId: string
) {
  const { data, error } = await supabase
    .from('marks')
    .select('*')
    .eq('school_id', schoolId)
    .eq('exam_id', examId)
    .eq('exam_subject_id', examSubjectId)
  if (error) throw error
  return data ?? []
}

export async function getStudentReport(studentId: string, examId: string, schoolId: string) {
  const { data, error } = await supabase
    .from('marks')
    .select(`
      *,
      exam_subjects(max_marks, passing_marks, subjects(name, code), classes(name))
    `)
    .eq('school_id', schoolId)
    .eq('exam_id', examId)
    .eq('student_id', studentId)
  if (error) throw error
  return data ?? []
}
