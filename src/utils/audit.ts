import { supabase } from '@/lib/supabase'

/**
 * Create an audit log entry for important actions.
 * Call this from mutation functions to track changes.
 */
export async function logAudit(
  schoolId: string,
  action: string,
  entityType: string,
  entityId?: string,
  oldValues?: Record<string, unknown>,
  newValues?: Record<string, unknown>
): Promise<void> {
  try {
    await supabase.rpc('create_audit_log', {
      p_school_id: schoolId,
      p_action: action,
      p_entity_type: entityType,
      p_entity_id: entityId ?? null,
      p_old_values: oldValues ? JSON.stringify(oldValues) : null,
      p_new_values: newValues ? JSON.stringify(newValues) : null,
    })
  } catch {
    // Audit failures should not break the main operation
    console.warn('[Audit] Failed to create audit log for action:', action)
  }
}

export const AuditActions = {
  // Students
  STUDENT_CREATED: 'STUDENT_CREATED',
  STUDENT_UPDATED: 'STUDENT_UPDATED',
  STUDENT_ENROLLED: 'STUDENT_ENROLLED',
  STUDENT_TRANSFERRED: 'STUDENT_TRANSFERRED',

  // Marks
  MARKS_ENTERED: 'MARKS_ENTERED',
  MARKS_UPDATED: 'MARKS_UPDATED',

  // Attendance
  ATTENDANCE_MARKED: 'ATTENDANCE_MARKED',
  ATTENDANCE_UPDATED: 'ATTENDANCE_UPDATED',

  // Fees
  FEE_PAYMENT_RECORDED: 'FEE_PAYMENT_RECORDED',
  FEE_STRUCTURE_CREATED: 'FEE_STRUCTURE_CREATED',
  FEE_ASSIGNED: 'FEE_ASSIGNED',

  // Teachers
  TEACHER_CREATED: 'TEACHER_CREATED',
  TEACHER_ASSIGNED: 'TEACHER_ASSIGNED',
  TEACHER_UPDATED: 'TEACHER_UPDATED',

  // School
  SCHOOL_CREATED: 'SCHOOL_CREATED',
  SCHOOL_UPDATED: 'SCHOOL_UPDATED',
  SCHOOL_SETTINGS_CHANGED: 'SCHOOL_SETTINGS_CHANGED',

  // Users
  USER_CREATED: 'USER_CREATED',
  USER_ROLE_CHANGED: 'USER_ROLE_CHANGED',
  USER_DEACTIVATED: 'USER_DEACTIVATED',

  // Admissions
  ADMISSION_STATUS_CHANGED: 'ADMISSION_STATUS_CHANGED',
  STUDENT_ADMITTED: 'STUDENT_ADMITTED',

  // Inventory
  INVENTORY_TRANSACTION: 'INVENTORY_TRANSACTION',
  INVENTORY_ITEM_CREATED: 'INVENTORY_ITEM_CREATED',

  // Auth
  USER_LOGIN: 'USER_LOGIN',
  USER_LOGOUT: 'USER_LOGOUT',
} as const
