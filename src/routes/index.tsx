import React, { Suspense } from 'react'
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom'
import { useAuthStore } from '@/store/auth'
import AppLayout from '@/layouts/AppLayout'
import SuperAdminLayout from '@/layouts/SuperAdminLayout'
import PublicLayout from '@/layouts/PublicLayout'
import type { UserRole } from '@/types/database'

// ─── Loading fallback ─────────────────────────────────────────────────────────

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

// Helper: wraps a lazy component in Suspense
function S({ C: Component }: { C: React.ComponentType }) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Component />
    </Suspense>
  )
}

// ─── Lazy page components (must be defined at module level) ──────────────────

// Public pages
const LazyHomePage = React.lazy(() => import('@/pages/public/HomePage'))
const LazyAboutPage = React.lazy(() => import('@/pages/public/AboutPage'))
const LazyAcademicsPage = React.lazy(() => import('@/pages/public/AcademicsPage'))
const LazyPublicAdmissionsPage = React.lazy(
  () => import('@/pages/public/PublicAdmissionsPage')
)
const LazyContactPage = React.lazy(() => import('@/pages/public/ContactPage'))

// Auth pages
const LazyLoginPage = React.lazy(() => import('@/pages/auth/LoginPage'))
const LazyForgotPasswordPage = React.lazy(
  () => import('@/pages/auth/ForgotPasswordPage')
)

// App (school staff) pages
const LazyDashboardPage = React.lazy(
  () => import('@/pages/dashboard/DashboardPage')
)
const LazyStudentsPage = React.lazy(() => import('@/pages/students/StudentsPage'))
const LazyStudentDetailPage = React.lazy(
  () => import('@/pages/students/StudentDetailPage')
)
const LazyTeachersPage = React.lazy(() => import('@/pages/teachers/TeachersPage'))
const LazyTeacherDetailPage = React.lazy(
  () => import('@/pages/teachers/TeacherDetailPage')
)
const LazyClassesPage = React.lazy(() => import('@/pages/academics/ClassesPage'))
const LazySubjectsPage = React.lazy(
  () => import('@/pages/academics/SubjectsPage')
)
const LazyAttendancePage = React.lazy(
  () => import('@/pages/attendance/AttendancePage')
)
const LazyExamsPage = React.lazy(() => import('@/pages/exams/ExamsPage'))
const LazyMarksPage = React.lazy(() => import('@/pages/exams/MarksPage'))
const LazyFeesPage = React.lazy(() => import('@/pages/fees/FeesPage'))
const LazyPaymentsPage = React.lazy(() => import('@/pages/fees/PaymentsPage'))
const LazyAdmissionsPage = React.lazy(
  () => import('@/pages/admissions/AdmissionsPage')
)
const LazyInventoryPage = React.lazy(
  () => import('@/pages/inventory/InventoryPage')
)
const LazyTimetablePage = React.lazy(
  () => import('@/pages/timetable/TimetablePage')
)
const LazyAnnouncementsPage = React.lazy(
  () => import('@/pages/timetable/AnnouncementsPage')
)
const LazyReportsPage = React.lazy(() => import('@/pages/reports/ReportsPage'))
const LazySettingsPage = React.lazy(
  () => import('@/pages/settings/SettingsPage')
)

// Student portal
const LazyStudentDashboard = React.lazy(
  () => import('@/pages/student-portal/StudentDashboard')
)
const LazyStudentMarks = React.lazy(
  () => import('@/pages/student-portal/StudentMarks')
)
const LazyStudentAttendance = React.lazy(
  () => import('@/pages/student-portal/StudentAttendance')
)
const LazyStudentFees = React.lazy(
  () => import('@/pages/student-portal/StudentFees')
)
const LazyStudentTimetable = React.lazy(
  () => import('@/pages/student-portal/StudentTimetable')
)
const LazyStudentAnnouncements = React.lazy(
  () => import('@/pages/student-portal/StudentAnnouncements')
)

// Parent portal
const LazyParentDashboard = React.lazy(
  () => import('@/pages/parent-portal/ParentDashboard')
)
const LazyParentChildren = React.lazy(
  () => import('@/pages/parent-portal/ParentChildren')
)
const LazyChildDetail = React.lazy(
  () => import('@/pages/parent-portal/ChildDetail')
)

// Super admin
const LazySuperAdminDashboard = React.lazy(
  () => import('@/pages/super-admin/SuperAdminDashboard')
)
const LazySchoolsList = React.lazy(
  () => import('@/pages/super-admin/SchoolsList')
)
const LazySchoolOnboarding = React.lazy(
  () => import('@/pages/super-admin/SchoolOnboarding')
)
const LazySchoolDetail = React.lazy(
  () => import('@/pages/super-admin/SchoolDetail')
)
const LazyUsersList = React.lazy(() => import('@/pages/super-admin/UsersList'))
const LazyAuditLogsPage = React.lazy(() => import('@/pages/super-admin/AuditLogsPage'))
const LazySuperAdminSettings = React.lazy(() => import('@/pages/super-admin/SuperAdminSettings'))

// ─── Route guards ─────────────────────────────────────────────────────────────

function ProtectedRoute() {
  const isLoading = useAuthStore((s) => s.isLoading)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

function RoleRoute({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const profile = useAuthStore((s) => s.profile)

  if (!profile || !allowedRoles.includes(profile.role)) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}

function PublicOnlyRoute() {
  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const isLoading = useAuthStore((s) => s.isLoading)

  if (isLoading) return null

  if (user && profile) {
    const redirectMap: Record<UserRole, string> = {
      SUPER_ADMIN: '/super-admin',
      SCHOOL_ADMIN: '/dashboard',
      PRINCIPAL: '/dashboard',
      TEACHER: '/dashboard',
      ACCOUNTANT: '/fees',
      STAFF: '/dashboard',
      STUDENT: '/student',
      PARENT: '/parent',
    }
    return <Navigate to={redirectMap[profile.role] ?? '/dashboard'} replace />
  }

  return <Outlet />
}

// ─── Router ───────────────────────────────────────────────────────────────────

export const router = createBrowserRouter([
  // ── Public website ──────────────────────────────────────────────────────────
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <S C={LazyHomePage} /> },
      { path: '/about', element: <S C={LazyAboutPage} /> },
      { path: '/academics', element: <S C={LazyAcademicsPage} /> },
      { path: '/contact', element: <S C={LazyContactPage} /> },
    ],
  },

  // Public admissions page (accessible without login, shares PublicLayout)
  {
    element: <PublicLayout />,
    children: [
      { path: '/admissions', element: <S C={LazyPublicAdmissionsPage} /> },
    ],
  },

  // ── Auth routes (redirects away if already logged in) ───────────────────────
  {
    element: <PublicOnlyRoute />,
    children: [
      { path: '/login', element: <S C={LazyLoginPage} /> },
      { path: '/forgot-password', element: <S C={LazyForgotPasswordPage} /> },
    ],
  },

  // ── Protected (authenticated) routes ────────────────────────────────────────
  {
    element: <ProtectedRoute />,
    children: [
      // ── School staff portal (AppLayout) ──────────────────────────────────
      {
        element: <AppLayout />,
        children: [
          { path: '/dashboard', element: <S C={LazyDashboardPage} /> },
          { path: '/students', element: <S C={LazyStudentsPage} /> },
          { path: '/students/:id', element: <S C={LazyStudentDetailPage} /> },
          { path: '/teachers', element: <S C={LazyTeachersPage} /> },
          { path: '/teachers/:id', element: <S C={LazyTeacherDetailPage} /> },
          { path: '/classes', element: <S C={LazyClassesPage} /> },
          { path: '/subjects', element: <S C={LazySubjectsPage} /> },
          { path: '/attendance', element: <S C={LazyAttendancePage} /> },
          { path: '/exams', element: <S C={LazyExamsPage} /> },
          { path: '/marks', element: <S C={LazyMarksPage} /> },
          { path: '/fees', element: <S C={LazyFeesPage} /> },
          { path: '/fees/payments', element: <S C={LazyPaymentsPage} /> },
          { path: '/admissions-mgmt', element: <S C={LazyAdmissionsPage} /> },
          { path: '/inventory', element: <S C={LazyInventoryPage} /> },
          { path: '/timetable', element: <S C={LazyTimetablePage} /> },
          { path: '/announcements', element: <S C={LazyAnnouncementsPage} /> },
          { path: '/reports', element: <S C={LazyReportsPage} /> },
          { path: '/settings', element: <S C={LazySettingsPage} /> },
        ],
      },

      // ── Student portal ────────────────────────────────────────────────────
      {
        element: <RoleRoute allowedRoles={['STUDENT']} />,
        children: [
          { path: '/student', element: <S C={LazyStudentDashboard} /> },
          { path: '/student/marks', element: <S C={LazyStudentMarks} /> },
          {
            path: '/student/attendance',
            element: <S C={LazyStudentAttendance} />,
          },
          { path: '/student/fees', element: <S C={LazyStudentFees} /> },
          {
            path: '/student/timetable',
            element: <S C={LazyStudentTimetable} />,
          },
          {
            path: '/student/announcements',
            element: <S C={LazyStudentAnnouncements} />,
          },
        ],
      },

      // ── Parent portal ─────────────────────────────────────────────────────
      {
        element: <RoleRoute allowedRoles={['PARENT']} />,
        children: [
          { path: '/parent', element: <S C={LazyParentDashboard} /> },
          {
            path: '/parent/children',
            element: <S C={LazyParentChildren} />,
          },
          {
            path: '/parent/children/:id',
            element: <S C={LazyChildDetail} />,
          },
        ],
      },

      // ── Super admin panel ─────────────────────────────────────────────────
      {
        element: <RoleRoute allowedRoles={['SUPER_ADMIN']} />,
        children: [
          {
            element: <SuperAdminLayout />,
            children: [
              {
                path: '/super-admin',
                element: <S C={LazySuperAdminDashboard} />,
              },
              {
                path: '/super-admin/schools',
                element: <S C={LazySchoolsList} />,
              },
              {
                path: '/super-admin/schools/new',
                element: <S C={LazySchoolOnboarding} />,
              },
              {
                path: '/super-admin/schools/:id',
                element: <S C={LazySchoolDetail} />,
              },
              {
                path: '/super-admin/users',
                element: <S C={LazyUsersList} />,
              },
              {
                path: '/super-admin/audit-logs',
                element: <S C={LazyAuditLogsPage} />,
              },
              {
                path: '/super-admin/settings',
                element: <S C={LazySuperAdminSettings} />,
              },
            ],
          },
        ],
      },
    ],
  },

  // ── Catch-all ───────────────────────────────────────────────────────────────
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
