import { useAuthStore, selectRole, selectSchoolId, selectIsSuperAdmin, selectIsAdmin } from '@/store/auth'

export function useAuth() {
  const user = useAuthStore((s) => s.user)
  const session = useAuthStore((s) => s.session)
  const profile = useAuthStore((s) => s.profile)
  const school = useAuthStore((s) => s.school)
  const isLoading = useAuthStore((s) => s.isLoading)
  const setProfile = useAuthStore((s) => s.setProfile)
  const setSchool = useAuthStore((s) => s.setSchool)
  const reset = useAuthStore((s) => s.reset)

  const role = useAuthStore(selectRole)
  const schoolId = useAuthStore(selectSchoolId)
  const isSuperAdmin = useAuthStore(selectIsSuperAdmin)
  const isAdmin = useAuthStore(selectIsAdmin)

  const canManageStudents = ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STAFF'].includes(role ?? '')
  const canManageFees = ['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT'].includes(role ?? '')
  const canManageExams = ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER'].includes(role ?? '')
  const canViewReports = ['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT'].includes(role ?? '')

  return {
    user,
    session,
    profile,
    school,
    isLoading,
    setProfile,
    setSchool,
    reset,
    role,
    schoolId,
    isSuperAdmin,
    isAdmin,
    isTeacher: role === 'TEACHER',
    isAccountant: role === 'ACCOUNTANT',
    isStudent: role === 'STUDENT',
    isParent: role === 'PARENT',
    canManageStudents,
    canManageFees,
    canManageExams,
    canViewReports,
    isAuthenticated: !!user,
  }
}
