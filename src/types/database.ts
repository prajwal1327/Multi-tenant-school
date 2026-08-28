export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type UserRole =
  | 'SUPER_ADMIN'
  | 'SCHOOL_ADMIN'
  | 'PRINCIPAL'
  | 'TEACHER'
  | 'ACCOUNTANT'
  | 'STAFF'
  | 'STUDENT'
  | 'PARENT'

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'
export type FeeStatus = 'PAID' | 'PENDING' | 'PARTIAL' | 'OVERDUE' | 'WAIVED'
export type AdmissionStatus = 'APPLIED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'WAITLISTED' | 'ENROLLED'
export type SchoolStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'TRANSFERRED' | 'GRADUATED'
export type ExamType = 'UNIT_TEST' | 'PERIODIC_TEST' | 'MID_TERM' | 'FINAL' | 'PRACTICAL' | 'INTERNAL'
export type InventoryTransactionType = 'PURCHASE' | 'ISSUE' | 'RETURN' | 'ADJUSTMENT' | 'DAMAGED' | 'DISPOSED'
export type AnnouncementAudience = 'ALL' | 'TEACHERS' | 'STUDENTS' | 'PARENTS' | 'STAFF'
export type SubjectType = 'CORE' | 'ELECTIVE' | 'LANGUAGE' | 'ACTIVITY' | 'CO_CURRICULAR'
export type Gender = 'MALE' | 'FEMALE' | 'OTHER'
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-'
export type PaymentMethod = 'CASH' | 'CHEQUE' | 'ONLINE' | 'UPI' | 'NEFT' | 'DD'
export type FeeFrequency = 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'ANNUALLY' | 'ONE_TIME'
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY'

export interface Database {
  public: {
    Tables: {
      schools: {
        Row: {
          id: string
          name: string
          code: string
          slug: string
          logo_url: string | null
          address: string | null
          city: string | null
          state: string | null
          country: string
          postal_code: string | null
          phone: string | null
          email: string | null
          website: string | null
          principal_name: string | null
          established_year: number | null
          board: string | null
          school_type: string | null
          status: SchoolStatus
          settings: Json
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['schools']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['schools']['Insert']>
      }
      school_domains: {
        Row: {
          id: string
          school_id: string
          domain: string
          is_primary: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['school_domains']['Row'], 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['school_domains']['Insert']>
      }
      profiles: {
        Row: {
          id: string
          school_id: string | null
          full_name: string
          email: string
          phone: string | null
          avatar_url: string | null
          role: UserRole
          status: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'> & {
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      academic_years: {
        Row: {
          id: string
          school_id: string
          name: string
          start_date: string
          end_date: string
          is_current: boolean
          status: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['academic_years']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['academic_years']['Insert']>
      }
      students: {
        Row: {
          id: string
          school_id: string
          admission_number: string
          student_number: string | null
          first_name: string
          middle_name: string | null
          last_name: string
          date_of_birth: string | null
          gender: Gender | null
          blood_group: BloodGroup | null
          photo_url: string | null
          email: string | null
          phone: string | null
          address: string | null
          city: string | null
          state: string | null
          postal_code: string | null
          admission_date: string | null
          status: StudentStatus
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['students']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['students']['Insert']>
      }
      parents: {
        Row: {
          id: string
          school_id: string
          user_id: string | null
          father_name: string | null
          mother_name: string | null
          guardian_name: string | null
          phone: string
          alternate_phone: string | null
          email: string | null
          address: string | null
          occupation: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['parents']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['parents']['Insert']>
      }
      student_parents: {
        Row: {
          student_id: string
          parent_id: string
          relationship: string
          is_primary: boolean
        }
        Insert: Database['public']['Tables']['student_parents']['Row']
        Update: Partial<Database['public']['Tables']['student_parents']['Row']>
      }
      teachers: {
        Row: {
          id: string
          school_id: string
          user_id: string | null
          employee_id: string
          qualification: string | null
          department: string | null
          joining_date: string | null
          designation: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['teachers']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['teachers']['Insert']>
      }
      classes: {
        Row: {
          id: string
          school_id: string
          academic_year_id: string
          name: string
          display_order: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['classes']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['classes']['Insert']>
      }
      sections: {
        Row: {
          id: string
          school_id: string
          class_id: string
          name: string
          capacity: number | null
          class_teacher_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['sections']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['sections']['Insert']>
      }
      student_enrollments: {
        Row: {
          id: string
          school_id: string
          academic_year_id: string
          student_id: string
          class_id: string
          section_id: string
          roll_number: string | null
          status: string
          enrollment_date: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['student_enrollments']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['student_enrollments']['Insert']>
      }
      subjects: {
        Row: {
          id: string
          school_id: string
          name: string
          code: string
          description: string | null
          subject_type: SubjectType
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['subjects']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['subjects']['Insert']>
      }
      teacher_assignments: {
        Row: {
          id: string
          school_id: string
          academic_year_id: string
          teacher_id: string
          class_id: string
          section_id: string
          subject_id: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['teacher_assignments']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['teacher_assignments']['Insert']>
      }
      exams: {
        Row: {
          id: string
          school_id: string
          academic_year_id: string
          name: string
          exam_type: ExamType
          start_date: string | null
          end_date: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['exams']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['exams']['Insert']>
      }
      exam_subjects: {
        Row: {
          id: string
          school_id: string
          exam_id: string
          subject_id: string
          class_id: string
          max_marks: number
          passing_marks: number
          weightage: number | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['exam_subjects']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['exam_subjects']['Insert']>
      }
      marks: {
        Row: {
          id: string
          school_id: string
          exam_id: string
          exam_subject_id: string
          student_id: string
          marks: number | null
          grade: string | null
          remarks: string | null
          entered_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['marks']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['marks']['Insert']>
      }
      attendance: {
        Row: {
          id: string
          school_id: string
          academic_year_id: string
          student_id: string
          class_id: string
          section_id: string
          attendance_date: string
          status: AttendanceStatus
          marked_by: string | null
          remarks: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['attendance']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['attendance']['Insert']>
      }
      fee_structures: {
        Row: {
          id: string
          school_id: string
          academic_year_id: string
          class_id: string | null
          name: string
          amount: number
          frequency: FeeFrequency
          due_date: string | null
          description: string | null
          is_mandatory: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['fee_structures']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['fee_structures']['Insert']>
      }
      student_fee_assignments: {
        Row: {
          id: string
          school_id: string
          student_id: string
          fee_structure_id: string
          amount: number
          discount: number
          final_amount: number
          status: FeeStatus
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['student_fee_assignments']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['student_fee_assignments']['Insert']>
      }
      fee_payments: {
        Row: {
          id: string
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
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['fee_payments']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['fee_payments']['Insert']>
      }
      admissions: {
        Row: {
          id: string
          school_id: string
          application_number: string
          academic_year_id: string
          applying_class_id: string | null
          student_name: string
          date_of_birth: string | null
          gender: Gender | null
          parent_name: string
          phone: string
          email: string | null
          address: string | null
          status: AdmissionStatus
          documents: Json
          remarks: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['admissions']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['admissions']['Insert']>
      }
      inventory_categories: {
        Row: {
          id: string
          school_id: string
          name: string
          description: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['inventory_categories']['Row'], 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['inventory_categories']['Insert']>
      }
      inventory_items: {
        Row: {
          id: string
          school_id: string
          category_id: string | null
          item_code: string
          name: string
          description: string | null
          quantity: number
          available_quantity: number
          unit: string
          location: string | null
          minimum_stock: number
          status: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['inventory_items']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['inventory_items']['Insert']>
      }
      inventory_transactions: {
        Row: {
          id: string
          school_id: string
          item_id: string
          transaction_type: InventoryTransactionType
          quantity: number
          issued_to: string | null
          returned_by: string | null
          reference: string | null
          remarks: string | null
          transaction_date: string
          created_by: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['inventory_transactions']['Row'], 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['inventory_transactions']['Insert']>
      }
      announcements: {
        Row: {
          id: string
          school_id: string
          title: string
          content: string
          audience: AnnouncementAudience
          published: boolean
          publish_date: string | null
          expiry_date: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['announcements']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['announcements']['Insert']>
      }
      documents: {
        Row: {
          id: string
          school_id: string
          student_id: string | null
          document_type: string
          file_name: string
          file_path: string
          file_size: number | null
          uploaded_by: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['documents']['Row'], 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['documents']['Insert']>
      }
      timetables: {
        Row: {
          id: string
          school_id: string
          academic_year_id: string
          class_id: string
          section_id: string
          subject_id: string
          teacher_id: string
          day_of_week: DayOfWeek
          start_time: string
          end_time: string
          room: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['timetables']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['timetables']['Insert']>
      }
      notifications: {
        Row: {
          id: string
          school_id: string
          user_id: string
          title: string
          message: string
          type: string
          is_read: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>
      }
      audit_logs: {
        Row: {
          id: string
          school_id: string | null
          user_id: string | null
          action: string
          entity_type: string
          entity_id: string | null
          old_values: Json | null
          new_values: Json | null
          ip_address: string | null
          user_agent: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['audit_logs']['Row'], 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['audit_logs']['Insert']>
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_school_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      is_super_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}

// Convenience type aliases
export type School = Database['public']['Tables']['schools']['Row']
export type Profile = Database['public']['Tables']['profiles']['Row']
export type AcademicYear = Database['public']['Tables']['academic_years']['Row']
export type Student = Database['public']['Tables']['students']['Row']
export type Parent = Database['public']['Tables']['parents']['Row']
export type Teacher = Database['public']['Tables']['teachers']['Row']
export type Class = Database['public']['Tables']['classes']['Row']
export type Section = Database['public']['Tables']['sections']['Row']
export type StudentEnrollment = Database['public']['Tables']['student_enrollments']['Row']
export type Subject = Database['public']['Tables']['subjects']['Row']
export type TeacherAssignment = Database['public']['Tables']['teacher_assignments']['Row']
export type Exam = Database['public']['Tables']['exams']['Row']
export type ExamSubject = Database['public']['Tables']['exam_subjects']['Row']
export type Mark = Database['public']['Tables']['marks']['Row']
export type Attendance = Database['public']['Tables']['attendance']['Row']
export type FeeStructure = Database['public']['Tables']['fee_structures']['Row']
export type StudentFeeAssignment = Database['public']['Tables']['student_fee_assignments']['Row']
export type FeePayment = Database['public']['Tables']['fee_payments']['Row']
export type Admission = Database['public']['Tables']['admissions']['Row']
export type InventoryCategory = Database['public']['Tables']['inventory_categories']['Row']
export type InventoryItem = Database['public']['Tables']['inventory_items']['Row']
export type InventoryTransaction = Database['public']['Tables']['inventory_transactions']['Row']
export type Announcement = Database['public']['Tables']['announcements']['Row']
export type Document = Database['public']['Tables']['documents']['Row']
export type Timetable = Database['public']['Tables']['timetables']['Row']
export type Notification = Database['public']['Tables']['notifications']['Row']
export type AuditLog = Database['public']['Tables']['audit_logs']['Row']
