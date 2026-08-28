// Application-wide constants

export const APP_NAME = 'SchoolOS'
export const APP_VERSION = '1.0.0'
export const APP_URL = import.meta.env.VITE_APP_URL ?? 'http://localhost:5173'

// Pagination
export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100

// File upload limits
export const MAX_LOGO_SIZE = 5 * 1024 * 1024 // 5MB
export const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024 // 10MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
export const ALLOWED_DOCUMENT_TYPES = ['image/jpeg', 'image/png', 'application/pdf']

// Grading system (configurable per school in future)
export const GRADE_SCALE = [
  { min: 91, max: 100, grade: 'A+', points: 10 },
  { min: 81, max: 90, grade: 'A', points: 9 },
  { min: 71, max: 80, grade: 'B+', points: 8 },
  { min: 61, max: 70, grade: 'B', points: 7 },
  { min: 51, max: 60, grade: 'C', points: 6 },
  { min: 35, max: 50, grade: 'D', points: 5 },
  { min: 0, max: 34, grade: 'F', points: 0 },
]

export function calculateGrade(marks: number, maxMarks: number): string {
  const percentage = (marks / maxMarks) * 100
  const scale = GRADE_SCALE.find((s) => percentage >= s.min)
  return scale?.grade ?? 'F'
}

// Days of week for timetable
export const DAYS_OF_WEEK = [
  'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY',
] as const

export const DAY_LABELS: Record<string, string> = {
  MONDAY: 'Monday',
  TUESDAY: 'Tuesday',
  WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday',
  FRIDAY: 'Friday',
  SATURDAY: 'Saturday',
  SUNDAY: 'Sunday',
}

// Default school colors
export const DEFAULT_PRIMARY_COLOR = '#2563EB'
export const DEFAULT_SECONDARY_COLOR = '#0EA5E9'

// Storage bucket names
export const STORAGE_BUCKETS = {
  SCHOOL_ASSETS: 'school-assets',
  STUDENT_DOCUMENTS: 'student-documents',
  REPORT_CARDS: 'report-cards',
} as const

// Role labels for display
export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  SCHOOL_ADMIN: 'School Admin',
  PRINCIPAL: 'Principal',
  TEACHER: 'Teacher',
  ACCOUNTANT: 'Accountant',
  STAFF: 'Staff',
  STUDENT: 'Student',
  PARENT: 'Parent',
}

// Default class names for onboarding
export const DEFAULT_CLASSES = [
  'Nursery', 'LKG', 'UKG',
  'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5',
  'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10',
]

// Default subjects for onboarding
export const DEFAULT_SUBJECTS = [
  { name: 'Mathematics', code: 'MATH', type: 'CORE' },
  { name: 'Science', code: 'SCI', type: 'CORE' },
  { name: 'English', code: 'ENG', type: 'LANGUAGE' },
  { name: 'Hindi', code: 'HIN', type: 'LANGUAGE' },
  { name: 'Social Studies', code: 'SST', type: 'CORE' },
  { name: 'Computer Science', code: 'CS', type: 'CORE' },
  { name: 'Physical Education', code: 'PE', type: 'CO_CURRICULAR' },
  { name: 'Art & Craft', code: 'ART', type: 'ACTIVITY' },
]

// Attendance status display
export const ATTENDANCE_STATUS_LABELS: Record<string, string> = {
  PRESENT: 'Present',
  ABSENT: 'Absent',
  LATE: 'Late',
  EXCUSED: 'Excused',
}

// Fee frequency labels
export const FEE_FREQUENCY_LABELS: Record<string, string> = {
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  HALF_YEARLY: 'Half Yearly',
  ANNUALLY: 'Annually',
  ONE_TIME: 'One Time',
}
