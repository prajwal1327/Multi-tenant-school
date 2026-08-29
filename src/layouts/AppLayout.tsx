import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  FileText,
  DollarSign,
  UserPlus,
  Package,
  Clock,
  Bell,
  BarChart3,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronDown,
  School,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/auth'
import { useAuth } from '@/hooks/useAuth'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { getInitials } from '@/lib/utils'
import type { UserRole } from '@/types/database'

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  roles: UserRole[]
}

const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STAFF'],
  },
  {
    label: 'Students',
    href: '/students',
    icon: GraduationCap,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STAFF'],
  },
  {
    label: 'Teachers',
    href: '/teachers',
    icon: Users,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL'],
  },
  {
    label: 'Classes & Subjects',
    href: '/classes',
    icon: BookOpen,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL'],
  },
  {
    label: 'Attendance',
    href: '/attendance',
    icon: ClipboardCheck,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER'],
  },
  {
    label: 'Exams & Marks',
    href: '/exams',
    icon: FileText,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER'],
  },
  {
    label: 'Fees',
    href: '/fees',
    icon: DollarSign,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT'],
  },
  {
    label: 'Admissions',
    href: '/admissions-mgmt',
    icon: UserPlus,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'STAFF'],
  },
  {
    label: 'Inventory',
    href: '/inventory',
    icon: Package,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'STAFF'],
  },
  {
    label: 'Timetable',
    href: '/timetable',
    icon: Clock,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STAFF'],
  },
  {
    label: 'Announcements',
    href: '/announcements',
    icon: Bell,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STAFF'],
  },
  {
    label: 'Reports',
    href: '/reports',
    icon: BarChart3,
    roles: ['SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT'],
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: Settings,
    roles: ['SCHOOL_ADMIN'],
  },
]

const roleLabelMap: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  SCHOOL_ADMIN: 'Admin',
  PRINCIPAL: 'Principal',
  TEACHER: 'Teacher',
  ACCOUNTANT: 'Accountant',
  STAFF: 'Staff',
  STUDENT: 'Student',
  PARENT: 'Parent',
}

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { profile, school, role } = useAuth()
  const reset = useAuthStore((s) => s.reset)
  const navigate = useNavigate()

  const visibleNavItems = navItems.filter(
    (item) => role && item.roles.includes(role)
  )

  const handleLogout = async () => {
    await supabase.auth.signOut()
    reset()
    navigate('/login')
  }

  const schoolSettings = school?.settings as Record<string, string> | null

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* School branding */}
        <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-4">
          {school?.logo_url ? (
            <img
              src={school.logo_url}
              alt={school.name}
              className="h-9 w-9 rounded-xl object-cover flex-shrink-0 ring-2 ring-white/10"
            />
          ) : (
            <div
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl text-white shadow-md"
              style={{ background: `linear-gradient(135deg, ${schoolSettings?.primaryColor ?? '#3b5bdb'}, ${schoolSettings?.secondaryColor ?? '#1971c2'})` }}
            >
              <School className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-sidebar-foreground leading-tight">
              {school?.name ?? 'School Portal'}
            </p>
            {school?.board && (
              <p className="truncate text-xs text-sidebar-foreground/50 mt-0.5">
                {school.board}
              </p>
            )}
          </div>
          <button
            className="ml-auto lg:hidden text-sidebar-foreground/50 hover:text-sidebar-foreground transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-sidebar-accent text-white shadow-sm'
                    : 'text-sidebar-foreground/65 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                )
              }
            >
              <item.icon className="h-4 w-4 flex-shrink-0 opacity-90" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User info at bottom */}
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 rounded-xl bg-sidebar-accent/40 px-3 py-2.5">
            <Avatar className="h-8 w-8 ring-2 ring-white/10">
              <AvatarImage src={profile?.avatar_url ?? undefined} />
              <AvatarFallback className="text-xs bg-sidebar-accent text-sidebar-foreground font-semibold">
                {getInitials(profile?.full_name ?? 'U')}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-sidebar-foreground">
                {profile?.full_name}
              </p>
              <p className="truncate text-xs text-sidebar-foreground/50">
                {role ? roleLabelMap[role] : profile?.email}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top navigation bar */}
        <header className="flex h-16 items-center justify-between border-b bg-background px-4 lg:px-6">
          <button
            className="lg:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>

          <div className="hidden lg:block">
            {/* Breadcrumb placeholder or page title goes here */}
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {/* Notifications button */}
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
            </Button>

            {/* User menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 px-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={profile?.avatar_url ?? undefined} />
                    <AvatarFallback className="text-xs">
                      {getInitials(profile?.full_name ?? 'U')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-medium leading-none">
                      {profile?.full_name}
                    </p>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div>
                    <p className="font-medium">{profile?.full_name}</p>
                    <p className="text-xs text-muted-foreground font-normal">
                      {profile?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="px-2 py-1">
                  <Badge variant="secondary" className="text-xs">
                    {role ? roleLabelMap[role] : ''}
                  </Badge>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/settings">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={handleLogout}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
