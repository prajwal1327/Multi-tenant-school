import { useState, useEffect, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Users,
  Search,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  School,
  Filter,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import { useToast } from '@/hooks/useToast'
import type { Profile, UserRole, School as SchoolType } from '@/types/database'

const PAGE_SIZE = 10

const roleColors: Record<UserRole, string> = {
  SUPER_ADMIN: 'bg-red-100 text-red-700 border-0',
  SCHOOL_ADMIN: 'bg-purple-100 text-purple-700 border-0',
  PRINCIPAL: 'bg-indigo-100 text-indigo-700 border-0',
  TEACHER: 'bg-blue-100 text-blue-700 border-0',
  ACCOUNTANT: 'bg-yellow-100 text-yellow-700 border-0',
  STAFF: 'bg-gray-100 text-gray-600 border-0',
  STUDENT: 'bg-green-100 text-green-700 border-0',
  PARENT: 'bg-teal-100 text-teal-700 border-0',
}

const ALL_ROLES: UserRole[] = [
  'SUPER_ADMIN',
  'SCHOOL_ADMIN',
  'PRINCIPAL',
  'TEACHER',
  'ACCOUNTANT',
  'STAFF',
  'STUDENT',
  'PARENT',
]

type ProfileWithSchool = Profile & { school?: { name: string } | null }

export default function UsersList() {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL')
  const [schoolFilter, setSchoolFilter] = useState<string>('ALL')
  const [page, setPage] = useState(0)
  const [selectedUser, setSelectedUser] = useState<ProfileWithSchool | null>(null)
  const [profileDialogOpen, setProfileDialogOpen] = useState(false)

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(0)
    }, 350)
    return () => clearTimeout(t)
  }, [search])

  // Schools for filter dropdown
  const { data: schools } = useQuery<Pick<SchoolType, 'id' | 'name'>[]>({
    queryKey: ['sa-schools-for-filter'],
    queryFn: async () => {
      const { data } = await supabase
        .from('schools')
        .select('id, name')
        .order('name', { ascending: true })
      return data ?? []
    },
  })

  // Users query
  const { data, isLoading } = useQuery({
    queryKey: ['sa-users-list', debouncedSearch, roleFilter, schoolFilter, page],
    queryFn: async () => {
      let query = supabase
        .from('profiles')
        .select('*, school:schools(name)', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)

      if (debouncedSearch.trim()) {
        query = query.or(
          `full_name.ilike.%${debouncedSearch}%,email.ilike.%${debouncedSearch}%`
        )
      }

      if (roleFilter !== 'ALL') {
        query = query.eq('role', roleFilter)
      }

      if (schoolFilter !== 'ALL') {
        if (schoolFilter === 'NONE') {
          query = query.is('school_id', null)
        } else {
          query = query.eq('school_id', schoolFilter)
        }
      }

      const { data: users, count, error } = await query
      if (error) throw error
      return { users: (users ?? []) as ProfileWithSchool[], count: count ?? 0 }
    },
  })

  const users = data?.users ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // Toggle user status
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ userId, currentStatus }: { userId: string; currentStatus: string }) => {
      const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
      const { error } = await supabase
        .from('profiles')
        .update({ status: newStatus })
        .eq('id', userId)
      if (error) throw error
      return newStatus
    },
    onSuccess: (newStatus) => {
      queryClient.invalidateQueries({ queryKey: ['sa-users-list'] })
      toast({ title: `User ${newStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully.` })
      if (profileDialogOpen) setProfileDialogOpen(false)
    },
    onError: () => {
      toast({ title: 'Failed to update user status', variant: 'destructive' })
    },
  })

  const handleRoleChange = useCallback((val: string) => {
    setRoleFilter(val as 'ALL' | UserRole)
    setPage(0)
  }, [])

  const handleSchoolChange = useCallback((val: string) => {
    setSchoolFilter(val)
    setPage(0)
  }, [])

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Platform Users</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          {totalCount.toLocaleString()} user{totalCount !== 1 ? 's' : ''} registered on the platform
        </p>
      </div>

      {/* Filters */}
      <Card className="border border-gray-100 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              <Input
                placeholder="Search by name or email..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <Select value={roleFilter} onValueChange={handleRoleChange}>
              <SelectTrigger className="w-full sm:w-44">
                <Filter className="mr-2 h-3.5 w-3.5 text-gray-400" />
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Roles</SelectItem>
                {ALL_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={schoolFilter} onValueChange={handleSchoolChange}>
              <SelectTrigger className="w-full sm:w-56">
                <School className="mr-2 h-3.5 w-3.5 text-gray-400" />
                <SelectValue placeholder="All Schools" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Schools</SelectItem>
                <SelectItem value="NONE">No School (Super Admins)</SelectItem>
                {schools?.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border border-gray-100 shadow-sm">
        <CardHeader className="border-b border-gray-50 pb-4">
          <CardTitle className="text-base font-semibold text-gray-900">All Users</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/50">
                  <TableHead className="font-semibold text-gray-700">#</TableHead>
                  <TableHead className="font-semibold text-gray-700">User</TableHead>
                  <TableHead className="font-semibold text-gray-700">Role</TableHead>
                  <TableHead className="font-semibold text-gray-700">School</TableHead>
                  <TableHead className="font-semibold text-gray-700">Status</TableHead>
                  <TableHead className="font-semibold text-gray-700">Joined</TableHead>
                  <TableHead className="font-semibold text-gray-700 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: PAGE_SIZE }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-6" /></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Skeleton className="h-9 w-9 rounded-full" />
                            <div className="space-y-1.5">
                              <Skeleton className="h-3.5 w-32" />
                              <Skeleton className="h-3 w-40" />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  : users.length === 0
                  ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-16 text-center">
                        <Users className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                        <p className="text-gray-500 font-medium">
                          {debouncedSearch || roleFilter !== 'ALL' || schoolFilter !== 'ALL'
                            ? 'No users match your filters.'
                            : 'No users registered yet.'}
                        </p>
                      </TableCell>
                    </TableRow>
                  )
                  : users.map((user, idx) => (
                    <TableRow key={user.id} className="hover:bg-gray-50/50">
                      <TableCell className="text-gray-400 text-sm">
                        {page * PAGE_SIZE + idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {user.avatar_url ? (
                            <img
                              src={user.avatar_url}
                              alt={user.full_name}
                              className="h-9 w-9 rounded-full object-cover border border-gray-200 flex-shrink-0"
                            />
                          ) : (
                            <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 text-blue-700 font-semibold text-sm">
                              {user.full_name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-gray-900 text-sm">{user.full_name}</p>
                            <p className="text-xs text-gray-400">{user.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={roleColors[user.role] ?? 'bg-gray-100 text-gray-600 border-0'}>
                          {user.role.replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {user.school?.name ?? (user.role === 'SUPER_ADMIN' ? 'Platform' : '—')}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            user.status === 'ACTIVE'
                              ? 'bg-green-100 text-green-700 border-0'
                              : 'bg-gray-100 text-gray-500 border-0'
                          }
                        >
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {format(new Date(user.created_at), 'd MMM yyyy')}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs"
                            onClick={() => {
                              setSelectedUser(user)
                              setProfileDialogOpen(true)
                            }}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className={`h-8 text-xs ${
                              user.status === 'ACTIVE'
                                ? 'text-red-600 hover:text-red-700 hover:bg-red-50'
                                : 'text-green-600 hover:text-green-700 hover:bg-green-50'
                            }`}
                            onClick={() =>
                              toggleStatusMutation.mutate({
                                userId: user.id,
                                currentStatus: user.status,
                              })
                            }
                            disabled={toggleStatusMutation.isPending}
                          >
                            {user.status === 'ACTIVE' ? (
                              <><UserX className="h-3.5 w-3.5 mr-1" />Deactivate</>
                            ) : (
                              <><UserCheck className="h-3.5 w-3.5 mr-1" />Activate</>
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-500">
                Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} of{' '}
                {totalCount.toLocaleString()} users
              </p>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 0}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-gray-700 font-medium px-1">
                  {page + 1} / {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= totalPages - 1}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* User Profile Dialog */}
      <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>User Profile</DialogTitle>
            <DialogDescription>Details for {selectedUser?.full_name}</DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-4">
                {selectedUser.avatar_url ? (
                  <img
                    src={selectedUser.avatar_url}
                    alt={selectedUser.full_name}
                    className="h-16 w-16 rounded-full object-cover border border-gray-200"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-2xl">
                    {selectedUser.full_name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-gray-900">{selectedUser.full_name}</p>
                  <Badge className={roleColors[selectedUser.role] ?? 'bg-gray-100 text-gray-600 border-0'}>
                    {selectedUser.role.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Email</span>
                  <span className="font-medium text-gray-900 text-right max-w-[60%] truncate">{selectedUser.email}</span>
                </div>
                {selectedUser.phone && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Phone</span>
                    <span className="font-medium text-gray-900">{selectedUser.phone}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500">School</span>
                  <span className="font-medium text-gray-900">{selectedUser.school?.name ?? 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <Badge className={selectedUser.status === 'ACTIVE' ? 'bg-green-100 text-green-700 border-0' : 'bg-gray-100 text-gray-500 border-0'}>
                    {selectedUser.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Joined</span>
                  <span className="font-medium text-gray-900">
                    {format(new Date(selectedUser.created_at), 'd MMMM yyyy')}
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setProfileDialogOpen(false)}>Close</Button>
            {selectedUser && (
              <Button
                className={
                  selectedUser.status === 'ACTIVE'
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }
                onClick={() =>
                  toggleStatusMutation.mutate({
                    userId: selectedUser.id,
                    currentStatus: selectedUser.status,
                  })
                }
                disabled={toggleStatusMutation.isPending}
              >
                {selectedUser.status === 'ACTIVE' ? (
                  <><UserX className="mr-1.5 h-4 w-4" />Deactivate</>
                ) : (
                  <><UserCheck className="mr-1.5 h-4 w-4" />Activate</>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
