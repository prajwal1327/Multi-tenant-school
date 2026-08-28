import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Plus,
  Search,
  School,
  Eye,
  Pencil,
  ChevronLeft,
  ChevronRight,
  Building2,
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
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import type { School as SchoolType, SchoolStatus } from '@/types/database'

const PAGE_SIZE = 10

const statusStyles: Record<SchoolStatus, string> = {
  ACTIVE: 'bg-green-100 text-green-700 border-0',
  INACTIVE: 'bg-gray-100 text-gray-600 border-0',
  SUSPENDED: 'bg-red-100 text-red-700 border-0',
}

export default function SchoolsList() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | SchoolStatus>('ALL')
  const [page, setPage] = useState(0)

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(0)
    }, 350)
    return () => clearTimeout(t)
  }, [search])

  // Schools query
  const { data, isLoading } = useQuery({
    queryKey: ['sa-schools-list', debouncedSearch, statusFilter, page],
    queryFn: async () => {
      let query = supabase
        .from('schools')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)

      if (debouncedSearch.trim()) {
        query = query.or(
          `name.ilike.%${debouncedSearch}%,code.ilike.%${debouncedSearch}%,city.ilike.%${debouncedSearch}%`
        )
      }

      if (statusFilter !== 'ALL') {
        query = query.eq('status', statusFilter)
      }

      const { data: schools, count, error } = await query
      if (error) throw error
      return { schools: schools as SchoolType[], count: count ?? 0 }
    },
  })

  const schools = data?.schools ?? []
  const totalCount = data?.count ?? 0
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  const handleStatusChange = useCallback((val: string) => {
    setStatusFilter(val as 'ALL' | SchoolStatus)
    setPage(0)
  }, [])

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Schools</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {totalCount.toLocaleString()} school{totalCount !== 1 ? 's' : ''} registered on the platform
          </p>
        </div>
        <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white">
          <Link to="/super-admin/schools/new">
            <Plus className="mr-2 h-4 w-4" />
            Create New School
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card className="border border-gray-100 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              <Input
                placeholder="Search by name, code, or city..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border border-gray-100 shadow-sm">
        <CardHeader className="border-b border-gray-50 pb-4">
          <CardTitle className="text-base font-semibold text-gray-900">All Schools</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/50">
                  <TableHead className="font-semibold text-gray-700 w-12">#</TableHead>
                  <TableHead className="font-semibold text-gray-700">School</TableHead>
                  <TableHead className="font-semibold text-gray-700">Code</TableHead>
                  <TableHead className="font-semibold text-gray-700">Location</TableHead>
                  <TableHead className="font-semibold text-gray-700">Board</TableHead>
                  <TableHead className="font-semibold text-gray-700">Status</TableHead>
                  <TableHead className="font-semibold text-gray-700">Created</TableHead>
                  <TableHead className="font-semibold text-gray-700 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: PAGE_SIZE }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-6" /></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Skeleton className="h-10 w-10 rounded-lg" />
                          <div className="space-y-1">
                            <Skeleton className="h-4 w-36" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : schools.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-16 text-center">
                      <Building2 className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                      <p className="text-gray-500 font-medium">
                        {debouncedSearch || statusFilter !== 'ALL'
                          ? 'No schools match your filters.'
                          : 'No schools registered yet.'}
                      </p>
                      {!debouncedSearch && statusFilter === 'ALL' && (
                        <Button asChild className="mt-4 bg-blue-600 hover:bg-blue-700 text-white" size="sm">
                          <Link to="/super-admin/schools/new">
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                            Add First School
                          </Link>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  schools.map((school, idx) => (
                    <TableRow
                      key={school.id}
                      className="hover:bg-gray-50/50 cursor-pointer"
                      onClick={() => navigate(`/super-admin/schools/${school.id}`)}
                    >
                      <TableCell className="text-gray-400 text-sm">
                        {page * PAGE_SIZE + idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {school.logo_url ? (
                            <img
                              src={school.logo_url}
                              alt={school.name}
                              className="h-10 w-10 rounded-lg object-cover border border-gray-100 flex-shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                              <School className="h-5 w-5 text-blue-600" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-gray-900 text-sm leading-tight">
                              {school.name}
                            </p>
                            {school.principal_name && (
                              <p className="text-xs text-gray-400 mt-0.5">{school.principal_name}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-gray-100 px-2 py-0.5 rounded font-mono text-gray-700">
                          {school.code}
                        </code>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {[school.city, school.state].filter(Boolean).join(', ') || '—'}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {school.board ?? '—'}
                      </TableCell>
                      <TableCell>
                        <Badge className={statusStyles[school.status] ?? 'bg-gray-100 text-gray-600 border-0'}>
                          {school.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {format(new Date(school.created_at), 'd MMM yyyy')}
                      </TableCell>
                      <TableCell>
                        <div
                          className="flex items-center gap-2 justify-end"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-gray-500 hover:text-blue-600"
                            asChild
                          >
                            <Link to={`/super-admin/schools/${school.id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-gray-500 hover:text-indigo-600"
                            asChild
                          >
                            <Link to={`/super-admin/schools/${school.id}`}>
                              <Pencil className="h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-500">
                Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} of{' '}
                {totalCount.toLocaleString()} schools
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
    </div>
  )
}
