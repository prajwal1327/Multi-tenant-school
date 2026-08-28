import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  School,
  Users,
  GraduationCap,
  Building2,
  Phone,
  Mail,
  Globe,
  MapPin,
  CalendarDays,
  ToggleLeft,
  ToggleRight,
  Pencil,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { format } from 'date-fns'
import { useToast } from '@/hooks/useToast'
import type { School as SchoolType, Admission, AuditLog, Profile } from '@/types/database'

const statusStyles: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-700 border-0',
  INACTIVE: 'bg-gray-100 text-gray-600 border-0',
  SUSPENDED: 'bg-red-100 text-red-700 border-0',
}

// ── Info row ──────────────────────────────────────────────────────────────────

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3 py-2.5">
      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon className="h-4 w-4 text-gray-500" />
      </div>
      <div>
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-900">{value}</p>
      </div>
    </div>
  )
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function MiniStat({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: React.ElementType; color: string }) {
  return (
    <Card className="border border-gray-100 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function SchoolDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [editOpen, setEditOpen] = useState(false)
  const [statusConfirmOpen, setStatusConfirmOpen] = useState(false)
  const [editForm, setEditForm] = useState<Partial<SchoolType>>({})

  // Fetch school
  const { data: school, isLoading } = useQuery<SchoolType>({
    queryKey: ['sa-school', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schools')
        .select('*')
        .eq('id', id!)
        .single()
      if (error) throw error
      return data
    },
    enabled: !!id,
  })

  // Stats
  const { data: studentCount } = useQuery({
    queryKey: ['sa-school-student-count', id],
    queryFn: async () => {
      const { count } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('school_id', id!)
      return count ?? 0
    },
    enabled: !!id,
  })

  const { data: teacherCount } = useQuery({
    queryKey: ['sa-school-teacher-count', id],
    queryFn: async () => {
      const { count } = await supabase
        .from('teachers')
        .select('*', { count: 'exact', head: true })
        .eq('school_id', id!)
      return count ?? 0
    },
    enabled: !!id,
  })

  const { data: admissionCount } = useQuery({
    queryKey: ['sa-school-admission-count', id],
    queryFn: async () => {
      const { count } = await supabase
        .from('admissions')
        .select('*', { count: 'exact', head: true })
        .eq('school_id', id!)
      return count ?? 0
    },
    enabled: !!id,
  })

  // Recent admissions
  const { data: recentAdmissions } = useQuery<Admission[]>({
    queryKey: ['sa-school-admissions', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('admissions')
        .select('*')
        .eq('school_id', id!)
        .order('created_at', { ascending: false })
        .limit(5)
      return data ?? []
    },
    enabled: !!id,
  })

  // Audit logs
  const { data: auditLogs } = useQuery<AuditLog[]>({
    queryKey: ['sa-school-audit', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('school_id', id!)
        .order('created_at', { ascending: false })
        .limit(20)
      return data ?? []
    },
    enabled: !!id,
  })

  // School users
  const { data: schoolUsers } = useQuery<Profile[]>({
    queryKey: ['sa-school-users', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('school_id', id!)
        .order('role', { ascending: true })
      return data ?? []
    },
    enabled: !!id,
  })

  // Academic years
  const { data: academicYears } = useQuery({
    queryKey: ['sa-school-years', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('academic_years')
        .select('*')
        .eq('school_id', id!)
        .order('start_date', { ascending: false })
      return data ?? []
    },
    enabled: !!id,
  })

  // Toggle status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async () => {
      const newStatus = school?.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
      const { error } = await supabase
        .from('schools')
        .update({ status: newStatus })
        .eq('id', id!)
      if (error) throw error
      return newStatus
    },
    onSuccess: (newStatus) => {
      queryClient.invalidateQueries({ queryKey: ['sa-school', id] })
      toast({ title: `School ${newStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully.` })
      setStatusConfirmOpen(false)
    },
    onError: () => {
      toast({ title: 'Failed to update status', variant: 'destructive' })
    },
  })

  // Edit mutation
  const editMutation = useMutation({
    mutationFn: async (updates: Partial<SchoolType>) => {
      const { error } = await supabase
        .from('schools')
        .update(updates)
        .eq('id', id!)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sa-school', id] })
      toast({ title: 'School details updated successfully.' })
      setEditOpen(false)
    },
    onError: () => {
      toast({ title: 'Failed to update school', variant: 'destructive' })
    },
  })

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid sm:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

  if (!school) {
    return (
      <div className="p-6 text-center py-20">
        <Building2 className="h-12 w-12 mx-auto mb-3 text-gray-300" />
        <p className="text-gray-500 font-medium">School not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/super-admin/schools')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Schools
        </Button>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Breadcrumb & header */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="text-gray-500 hover:text-gray-700 mb-3 -ml-2"
          onClick={() => navigate('/super-admin/schools')}
        >
          <ArrowLeft className="mr-1.5 h-4 w-4" /> All Schools
        </Button>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            {school.logo_url ? (
              <img src={school.logo_url} alt={school.name} className="h-16 w-16 rounded-xl object-cover border border-gray-200" />
            ) : (
              <div className="h-16 w-16 rounded-xl bg-blue-100 flex items-center justify-center">
                <School className="h-8 w-8 text-blue-600" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-gray-900">{school.name}</h1>
                <Badge className={statusStyles[school.status] ?? 'bg-gray-100 text-gray-600 border-0'}>
                  {school.status}
                </Badge>
              </div>
              <p className="text-gray-500 text-sm mt-0.5">
                {school.code} · {school.board ?? 'N/A'} · Est. {school.established_year ?? 'N/A'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditForm({
                  name: school.name,
                  phone: school.phone ?? '',
                  email: school.email ?? '',
                  website: school.website ?? '',
                  address: school.address ?? '',
                  city: school.city ?? '',
                  state: school.state ?? '',
                })
                setEditOpen(true)
              }}
            >
              <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
            </Button>
            <Button
              variant={school.status === 'ACTIVE' ? 'outline' : 'default'}
              size="sm"
              className={school.status === 'ACTIVE' ? 'text-red-600 border-red-200 hover:bg-red-50' : 'bg-green-600 hover:bg-green-700 text-white'}
              onClick={() => setStatusConfirmOpen(true)}
            >
              {school.status === 'ACTIVE' ? (
                <><ToggleRight className="mr-1.5 h-3.5 w-3.5" />Deactivate</>
              ) : (
                <><ToggleLeft className="mr-1.5 h-3.5 w-3.5" />Activate</>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid sm:grid-cols-3 gap-4">
        <MiniStat
          label="Total Students"
          value={studentCount?.toLocaleString() ?? '—'}
          icon={GraduationCap}
          color="bg-blue-100 text-blue-600"
        />
        <MiniStat
          label="Total Teachers"
          value={teacherCount?.toLocaleString() ?? '—'}
          icon={Users}
          color="bg-indigo-100 text-indigo-600"
        />
        <MiniStat
          label="Total Admissions"
          value={admissionCount?.toLocaleString() ?? '—'}
          icon={FileText}
          color="bg-green-100 text-green-600"
        />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="bg-gray-100">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="academic">Academic</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs</TabsTrigger>
        </TabsList>

        {/* Overview tab */}
        <TabsContent value="overview" className="mt-5 space-y-5">
          <div className="grid lg:grid-cols-2 gap-5">
            <Card className="border border-gray-100 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-gray-900">School Information</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-gray-50">
                <InfoRow icon={Building2} label="School Type" value={school.school_type} />
                <InfoRow icon={School} label="Board" value={school.board} />
                <InfoRow icon={CalendarDays} label="Established" value={school.established_year?.toString()} />
                <InfoRow icon={MapPin} label="Address" value={[school.address, school.city, school.state, school.postal_code].filter(Boolean).join(', ')} />
                <InfoRow icon={Phone} label="Phone" value={school.phone} />
                <InfoRow icon={Mail} label="Email" value={school.email} />
                <InfoRow icon={Globe} label="Website" value={school.website} />
              </CardContent>
            </Card>

            {/* Recent Admissions */}
            <Card className="border border-gray-100 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold text-gray-900">Recent Admissions</CardTitle>
                <CardDescription>Last 5 applications</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {!recentAdmissions?.length ? (
                  <div className="py-8 text-center text-gray-400 text-sm">No admissions yet</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50/50">
                        <TableHead className="text-xs">App. No.</TableHead>
                        <TableHead className="text-xs">Student</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                        <TableHead className="text-xs">Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentAdmissions.map((a) => (
                        <TableRow key={a.id}>
                          <TableCell className="text-xs font-mono text-gray-600">{a.application_number}</TableCell>
                          <TableCell className="text-xs text-gray-900 font-medium">{a.student_name}</TableCell>
                          <TableCell>
                            <Badge className="text-xs bg-blue-50 text-blue-700 border-0">{a.status}</Badge>
                          </TableCell>
                          <TableCell className="text-xs text-gray-500">
                            {format(new Date(a.created_at), 'd MMM yy')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Users tab */}
        <TabsContent value="users" className="mt-5">
          <Card className="border border-gray-100 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-gray-900">School Users</CardTitle>
              <CardDescription>{schoolUsers?.length ?? 0} users in this school</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {!schoolUsers?.length ? (
                <div className="py-8 text-center text-gray-400 text-sm">No users found</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50/50">
                      <TableHead className="font-semibold text-gray-700">Name</TableHead>
                      <TableHead className="font-semibold text-gray-700">Email</TableHead>
                      <TableHead className="font-semibold text-gray-700">Role</TableHead>
                      <TableHead className="font-semibold text-gray-700">Status</TableHead>
                      <TableHead className="font-semibold text-gray-700">Joined</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schoolUsers.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium text-sm text-gray-900">{u.full_name}</TableCell>
                        <TableCell className="text-sm text-gray-600">{u.email}</TableCell>
                        <TableCell>
                          <Badge className="text-xs bg-indigo-50 text-indigo-700 border-0">{u.role}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={u.status === 'ACTIVE' ? 'text-xs bg-green-100 text-green-700 border-0' : 'text-xs bg-gray-100 text-gray-600 border-0'}>
                            {u.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-gray-500">
                          {format(new Date(u.created_at), 'd MMM yyyy')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Academic tab */}
        <TabsContent value="academic" className="mt-5">
          <Card className="border border-gray-100 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-gray-900">Academic Years</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {!academicYears?.length ? (
                <div className="py-8 text-center text-gray-400 text-sm">No academic years found</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50/50">
                      <TableHead className="font-semibold text-gray-700">Name</TableHead>
                      <TableHead className="font-semibold text-gray-700">Start</TableHead>
                      <TableHead className="font-semibold text-gray-700">End</TableHead>
                      <TableHead className="font-semibold text-gray-700">Status</TableHead>
                      <TableHead className="font-semibold text-gray-700">Current</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {academicYears.map((y) => (
                      <TableRow key={y.id}>
                        <TableCell className="font-medium text-sm text-gray-900">{y.name}</TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {format(new Date(y.start_date), 'd MMM yyyy')}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {format(new Date(y.end_date), 'd MMM yyyy')}
                        </TableCell>
                        <TableCell>
                          <Badge className={y.status === 'ACTIVE' ? 'text-xs bg-green-100 text-green-700 border-0' : 'text-xs bg-gray-100 text-gray-600 border-0'}>
                            {y.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {y.is_current ? (
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-gray-300" />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit tab */}
        <TabsContent value="audit" className="mt-5">
          <Card className="border border-gray-100 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-gray-900">Audit Logs</CardTitle>
              <CardDescription>Recent activity for this school</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {!auditLogs?.length ? (
                <div className="py-8 text-center text-gray-400 text-sm">No audit logs found</div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 p-4">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Clock className="h-4 w-4 text-gray-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {log.action}
                          <span className="text-gray-400 font-normal"> on {log.entity_type}</span>
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {format(new Date(log.created_at), "d MMM yyyy 'at' HH:mm")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit School Details</DialogTitle>
            <DialogDescription>Update the school's basic information.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {(
              [
                { key: 'name', label: 'School Name' },
                { key: 'phone', label: 'Phone', type: 'tel' },
                { key: 'email', label: 'Email', type: 'email' },
                { key: 'website', label: 'Website', type: 'url' },
                { key: 'address', label: 'Address' },
                { key: 'city', label: 'City' },
                { key: 'state', label: 'State' },
              ] as { key: keyof SchoolType; label: string; type?: string }[]
            ).map(({ key, label, type }) => (
              <div key={key} className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">{label}</Label>
                <Input
                  type={type ?? 'text'}
                  value={(editForm[key] as string | undefined) ?? ''}
                  onChange={(e) => setEditForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => editMutation.mutate(editForm)}
              disabled={editMutation.isPending}
            >
              {editMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status confirmation dialog */}
      <Dialog open={statusConfirmOpen} onOpenChange={setStatusConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {school.status === 'ACTIVE' ? 'Deactivate School' : 'Activate School'}
            </DialogTitle>
            <DialogDescription>
              {school.status === 'ACTIVE'
                ? `Deactivating "${school.name}" will prevent all school users from logging in. Are you sure?`
                : `Activating "${school.name}" will allow school users to login again.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusConfirmOpen(false)}>Cancel</Button>
            <Button
              className={school.status === 'ACTIVE' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-green-600 hover:bg-green-700 text-white'}
              onClick={() => toggleStatusMutation.mutate()}
              disabled={toggleStatusMutation.isPending}
            >
              {toggleStatusMutation.isPending
                ? 'Updating...'
                : school.status === 'ACTIVE'
                ? 'Deactivate'
                : 'Activate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
