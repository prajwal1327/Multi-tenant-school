import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { ScrollText, Search, RefreshCw, Activity } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { AuditLog } from '@/types/database'

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'bg-green-100 text-green-700',
  UPDATE: 'bg-blue-100 text-blue-700',
  DELETE: 'bg-red-100 text-red-700',
  LOGIN: 'bg-purple-100 text-purple-700',
  LOGOUT: 'bg-gray-100 text-gray-700',
}

export default function AuditLogsPage() {
  const [search, setSearch] = useState('')
  const [entityFilter, setEntityFilter] = useState('all')

  const { data: logs = [], isLoading, refetch } = useQuery<AuditLog[]>({
    queryKey: ['sa-audit-logs'],
    queryFn: async () => {
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)
      return data ?? []
    },
    refetchInterval: 30000,
  })

  const entityTypes = ['all', ...Array.from(new Set(logs.map((l) => l.entity_type)))]

  const filtered = logs.filter((log) => {
    const matchesSearch =
      !search ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.entity_type.toLowerCase().includes(search.toLowerCase()) ||
      (log.entity_id ?? '').toLowerCase().includes(search.toLowerCase())
    const matchesEntity = entityFilter === 'all' || log.entity_type === entityFilter
    return matchesSearch && matchesEntity
  })

  const actionVerb = (action: string) => action.split('_').pop() ?? action

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            System-wide activity log — last 200 entries
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by action, entity, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={entityFilter} onValueChange={setEntityFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by entity" />
          </SelectTrigger>
          <SelectContent>
            {entityTypes.map((t) => (
              <SelectItem key={t} value={t}>
                {t === 'all' ? 'All entities' : t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Logs table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-20 gap-3 text-gray-400">
            <RefreshCw className="h-5 w-5 animate-spin" />
            <span>Loading audit logs...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
            <ScrollText className="h-10 w-10 opacity-30" />
            <p className="text-sm">No audit logs found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {/* Header row */}
            <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <div className="col-span-2">Time</div>
              <div className="col-span-2">Action</div>
              <div className="col-span-2">Entity</div>
              <div className="col-span-3">Entity ID</div>
              <div className="col-span-3">School</div>
            </div>
            {filtered.map((log) => {
              const verb = actionVerb(log.action)
              const colorClass = ACTION_COLORS[verb] ?? 'bg-gray-100 text-gray-700'
              return (
                <div
                  key={log.id}
                  className="grid grid-cols-12 gap-4 px-5 py-3.5 text-sm hover:bg-gray-50 transition-colors items-start"
                >
                  <div className="col-span-2 text-gray-500 text-xs leading-5">
                    <div>{format(new Date(log.created_at), 'dd MMM yyyy')}</div>
                    <div className="text-gray-400">{format(new Date(log.created_at), 'HH:mm:ss')}</div>
                  </div>
                  <div className="col-span-2">
                    <Badge className={`text-xs font-medium border-0 ${colorClass}`}>
                      {log.action}
                    </Badge>
                  </div>
                  <div className="col-span-2 font-medium text-gray-800">
                    {log.entity_type}
                  </div>
                  <div className="col-span-3 text-gray-500 font-mono text-xs truncate">
                    {log.entity_id ?? '—'}
                  </div>
                  <div className="col-span-3 text-gray-400 font-mono text-xs truncate">
                    {log.school_id ?? 'global'}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {filtered.length > 0 && (
        <p className="text-xs text-gray-400 text-right">
          Showing {filtered.length} of {logs.length} entries
        </p>
      )}
    </div>
  )
}
