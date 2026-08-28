import { supabase } from '@/lib/supabase'
import type { FeeFrequency, FeeStatus, PaymentMethod } from '@/types/database'

export interface FeeStructureInput {
  school_id: string
  academic_year_id: string
  class_id: string | null
  name: string
  amount: number
  frequency: FeeFrequency
  due_date: string | null
  description: string | null
  is_mandatory: boolean
}

export interface PaymentInput {
  school_id: string
  student_id: string
  fee_assignment_id: string | null
  receipt_number: string
  amount: number
  payment_date: string
  payment_method: PaymentMethod
  reference_number: string | null
  notes: string | null
  collected_by: string | null
}

export async function getFeeStructures(schoolId: string, academicYearId: string) {
  const { data, error } = await supabase
    .from('fee_structures')
    .select('*, classes(name)')
    .eq('school_id', schoolId)
    .eq('academic_year_id', academicYearId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function createFeeStructure(data: FeeStructureInput) {
  const { data: result, error } = await supabase
    .from('fee_structures')
    .insert(data)
    .select()
    .single()
  if (error) throw error
  return result
}

export async function updateFeeStructure(id: string, schoolId: string, data: Partial<FeeStructureInput>) {
  const { data: result, error } = await supabase
    .from('fee_structures')
    .update(data)
    .eq('id', id)
    .eq('school_id', schoolId)
    .select()
    .single()
  if (error) throw error
  return result
}

export async function deleteFeeStructure(id: string, schoolId: string) {
  const { error } = await supabase
    .from('fee_structures')
    .delete()
    .eq('id', id)
    .eq('school_id', schoolId)
  if (error) throw error
}

export async function assignFeesToClass(
  feeStructureId: string,
  classId: string,
  schoolId: string,
  academicYearId: string
) {
  const { data: enrollments, error: enrollError } = await supabase
    .from('student_enrollments')
    .select('student_id')
    .eq('school_id', schoolId)
    .eq('class_id', classId)
    .eq('academic_year_id', academicYearId)
    .eq('status', 'ACTIVE')

  if (enrollError) throw enrollError

  const { data: feeStructure, error: feeError } = await supabase
    .from('fee_structures')
    .select('amount')
    .eq('id', feeStructureId)
    .eq('school_id', schoolId)
    .single()

  if (feeError) throw feeError

  const assignments = (enrollments ?? []).map((e) => ({
    school_id: schoolId,
    student_id: e.student_id,
    fee_structure_id: feeStructureId,
    amount: feeStructure.amount,
    discount: 0,
    final_amount: feeStructure.amount,
    status: 'PENDING' as FeeStatus,
  }))

  if (assignments.length === 0) return []

  const { data, error } = await supabase
    .from('student_fee_assignments')
    .upsert(assignments, { onConflict: 'student_id,fee_structure_id' })
  if (error) throw error
  return data
}

export async function recordPayment(input: PaymentInput) {
  const { data: payment, error } = await supabase
    .from('fee_payments')
    .insert(input)
    .select()
    .single()
  if (error) throw error

  if (input.fee_assignment_id) {
    const { data: assignment } = await supabase
      .from('student_fee_assignments')
      .select('final_amount')
      .eq('id', input.fee_assignment_id)
      .eq('school_id', input.school_id)
      .single()

    if (assignment) {
      const { data: payments } = await supabase
        .from('fee_payments')
        .select('amount')
        .eq('fee_assignment_id', input.fee_assignment_id)

      const totalPaid = (payments ?? []).reduce((sum, p) => sum + p.amount, 0)
      let status: FeeStatus = 'PENDING'
      if (totalPaid >= assignment.final_amount) {
        status = 'PAID'
      } else if (totalPaid > 0) {
        status = 'PARTIAL'
      }

      await supabase
        .from('student_fee_assignments')
        .update({ status })
        .eq('id', input.fee_assignment_id)
        .eq('school_id', input.school_id)
    }
  }

  return payment
}

export async function getStudentFeesSummary(studentId: string, schoolId: string) {
  const { data, error } = await supabase
    .from('student_fee_assignments')
    .select('*, fee_structures(name, frequency, due_date)')
    .eq('school_id', schoolId)
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function generateReceipt(paymentId: string, schoolId: string) {
  const { data, error } = await supabase
    .from('fee_payments')
    .select(`
      *,
      students(first_name, last_name, admission_number),
      student_fee_assignments(fee_structures(name))
    `)
    .eq('id', paymentId)
    .eq('school_id', schoolId)
    .single()
  if (error) throw error
  return data
}

export async function generateReceiptNumber(schoolId: string): Promise<string> {
  const { count } = await supabase
    .from('fee_payments')
    .select('*', { count: 'exact', head: true })
    .eq('school_id', schoolId)
  const num = ((count ?? 0) + 1).toString().padStart(6, '0')
  return `RCP-${num}`
}
