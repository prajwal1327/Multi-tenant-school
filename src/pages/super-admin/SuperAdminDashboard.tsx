import { useQuery } from '@tanstack/react-query'
import {
  School,
  Users,
  GraduationCap,
  TrendingUp,
  CalendarPlus,
  DollarSign,
  Activity,
  ArrowUpRight,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns'

// ── Stat card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ElementType
  iconBg: string
  iconColor: string
  loading?: boolean
  badge?: string
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline'
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconBg,
  iconColor,
  loading,
  badge,
}: StatCardProps) {
  return (
    <Card className="border border-gray-100 shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-24 mt-1" />
            ) : (
              <p className="text-3xl font-extrabold text-gray-900">
                {typeof value === 'number' ? value.toLocaleString() : value}
              </p>
            )}
            {subtitle && !loading && (
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
            )}
            {badge && (
              <Badge className="mt-2 text-xs bg-green-100 text-green-700 border-0">{badge}</Badge>
            )}
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
            <Icon className={`h-6 w-6 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function SuperAdminDashboard() {
  // Total schools
  const { data: schoolsData, isLoading: schoolsLoading } = useQuery({
    queryKey: ['sa-schools-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('schools')
        .select('*', { count: 'exact', head: true })
      return count ?? 0
    },
  })

  // Active schools
  const { data: activeSchools, isLoading: activeLoading } = useQuery({
    queryKey: ['sa-active-schools-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('schools')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'ACTIVE')
      return count ?? 0
    },
  })

  // Total students
  const { data: studentsCount, isLoading: studentsLoading } = useQuery({
    queryKey: ['sa-students-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
      return count ?? 0
    },
  })

  // Total teachers
  const { data: teachersCount, isLoading: teachersLoading } = useQuery({
    queryKey: ['sa-teachers-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('teachers')
        .select('*', { count: 'exact', head: true })
      return count ?? 0
    },
  })

  // New schools this month
  const { data: newSchoolsThisMonth, isLoading: newSchoolsLoading } = useQuery({
    queryKey: ['sa-new-schools-month'],
    queryFn: async () => {
      const now = new Date()
      const { count } = await supabase
        .from('schools')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', startOfMonth(now).toISOString())
        .lte('created_at', endOfMonth(now).toISOString())
      return count ?? 0
    },
  })

  // Schools created per month (last 6 months) for chart
  const { data: monthlyData, isLoading: chartLoading } = useQuery({
    queryKey: ['sa-schools-monthly'],
    queryFn: async () => {
      const months = Array.from({ length: 6 }, (_, i) => {
        const d = subMonths(new Date(), 5 - i)
        return {
          label: format(d, 'MMM yy'),
          start: startOfMonth(d).toISOString(),
          end: endOfMonth(d).toISOString(),
        }
      })

      const results = await Promise.all(
        months.map(async (m) => {
          const { count } = await supabase
            .from('schools')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', m.start)
            .lte('created_at', m.end)
          return { month: m.label, schools: count ?? 0 }
        })
      )
      return results
    },
  })

  // Recent schools
  const { data: recentSchools, isLoading: recentLoading } = useQuery({
    queryKey: ['sa-recent-schools'],
    queryFn: async () => {
      const { data } = await supabase
        .from('schools')
        .select('id, name, code, city, state, status, created_at')
        .order('created_at', { ascending: false })
        .limit(5)
      return data ?? []
    },
  })

  const statsCards = [
    {
      title: 'Total Schools',
      value: schoolsData ?? 0,
      subtitle: 'All registered schools',
      icon: School,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      loading: schoolsLoading,
    },
    {
      title: 'Active Schools',
      value: activeSchools ?? 0,
      subtitle: `${schoolsData ? Math.round(((activeSchools ?? 0) / schoolsData) * 100) : 0}% of total`,
      icon: Activity,
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600',
      loading: activeLoading,
    },
    {
      title: 'Total Students',
      value: studentsCount ?? 0,
      subtitle: 'Across all schools',
      icon: GraduationCap,
      iconBg: 'bg-indigo-100',
      iconColor: 'text-indigo-600',
      loading: studentsLoading,
    },
    {
      title: 'Total Teachers',
      value: teachersCount ?? 0,
      subtitle: 'Across all schools',
      icon: Users,
      iconBg: 'bg-purple-100',
      iconColor: 'text-purple-600',
      loading: teachersLoading,
    },
    {
      title: 'New This Month',
      value: newSchoolsThisMonth ?? 0,
      subtitle: format(new Date(), 'MMMM yyyy'),
      icon: CalendarPlus,
      iconBg: 'bg-yellow-100',
      iconColor: 'text-yellow-600',
      loading: newSchoolsLoading,
      badge: newSchoolsThisMonth && newSchoolsThisMonth > 0 ? `+${newSchoolsThisMonth} new` : undefined,
    },
    {
      title: 'Total Revenue',
      value: '—',
      subtitle: 'Billing integration pending',
      icon: DollarSign,
      iconBg: 'bg-rose-100',
      iconColor: 'text-rose-600',
      loading: false,
    },
  ]

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Platform Overview</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Super Admin Dashboard — {format(new Date(), 'EEEE, d MMMM yyyy')}
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {statsCards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      {/* Chart + recent schools */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Bar chart */}
        <Card className="lg:col-span-2 border border-gray-100 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-gray-900">
              Schools Registered — Last 6 Months
            </CardTitle>
            <CardDescription>Monthly school onboarding trend</CardDescription>
          </CardHeader>
          <CardContent>
            {chartLoading ? (
              <div className="flex items-end gap-4 h-52 pt-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="flex-1" style={{ height: `${30 + Math.random() * 60}%` }} />
                ))}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={monthlyData} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      fontSize: 12,
                    }}
                    cursor={{ fill: '#f0f7ff' }}
                  />
                  <Bar dataKey="schools" fill="#2563EB" radius={[4, 4, 0, 0]} name="Schools" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Recent schools */}
        <Card className="border border-gray-100 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold text-gray-900">Recent Schools</CardTitle>
                <CardDescription>Latest onboarded schools</CardDescription>
              </div>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            {recentLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="w-8 h-8 rounded-lg" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentSchools && recentSchools.length > 0 ? (
              <div className="space-y-4">
                {recentSchools.map((s) => (
                  <div key={s.id} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <School className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{s.name}</p>
                      <p className="text-xs text-gray-500 truncate">
                        {[s.city, s.state].filter(Boolean).join(', ') || s.code}
                      </p>
                    </div>
                    <Badge
                      className={
                        s.status === 'ACTIVE'
                          ? 'bg-green-100 text-green-700 border-0 text-xs'
                          : 'bg-gray-100 text-gray-600 border-0 text-xs'
                      }
                    >
                      {s.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                <School className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No schools yet</p>
              </div>
            )}
            <div className="mt-4 pt-4 border-t">
              <a
                href="/super-admin/schools"
                className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-medium"
              >
                View all schools <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
