import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format, parseISO, isAfter, isBefore } from 'date-fns'
import {
  Plus,
  Megaphone,
  Edit,
  Trash2,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Bell,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/useToast'
import type { Announcement, AnnouncementAudience } from '@/types/database'

// ─── helpers ─────────────────────────────────────────────────────────────────

const AUDIENCE_LABELS: Record<AnnouncementAudience, string> = {
  ALL: 'Everyone',
  TEACHERS: 'Teachers',
  STUDENTS: 'Students',
  PARENTS: 'Parents',
  STAFF: 'Staff',
}

const AUDIENCE_COLORS: Record<AnnouncementAudience, string> = {
  ALL: 'bg-blue-100 text-blue-700 border-blue-200',
  TEACHERS: 'bg-purple-100 text-purple-700 border-purple-200',
  STUDENTS: 'bg-green-100 text-green-700 border-green-200',
  PARENTS: 'bg-orange-100 text-orange-700 border-orange-200',
  STAFF: 'bg-gray-100 text-gray-700 border-gray-200',
}

function AudienceBadge({ audience }: { audience: AnnouncementAudience }) {
  return (
    <Badge className={AUDIENCE_COLORS[audience]}>
      {AUDIENCE_LABELS[audience]}
    </Badge>
  )
}

function isExpired(ann: Announcement): boolean {
  if (!ann.expiry_date) return false
  return isBefore(parseISO(ann.expiry_date), new Date())
}

// ─── form types ───────────────────────────────────────────────────────────────

interface AnnFormData {
  title: string
  content: string
  audience: AnnouncementAudience
  publish_date: string
  expiry_date: string
  published: boolean
}

const BLANK_FORM: AnnFormData = {
  title: '',
  content: '',
  audience: 'ALL',
  publish_date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  expiry_date: '',
  published: true,
}

// ─── announcement dialog ──────────────────────────────────────────────────────

interface AnnDialogProps {
  open: boolean
  onClose: () => void
  editAnn?: Announcement | null
  schoolId: string
  profileId: string
  onSuccess: () => void
}

function AnnouncementDialog({
  open,
  onClose,
  editAnn,
  schoolId,
  profileId,
  onSuccess,
}: AnnDialogProps) {
  const { toast } = useToast()
  const [form, setForm] = useState<AnnFormData>(
    editAnn
      ? {
          title: editAnn.title,
          content: editAnn.content,
          audience: editAnn.audience,
          publish_date: editAnn.publish_date
            ? format(parseISO(editAnn.publish_date), "yyyy-MM-dd'T'HH:mm")
            : format(new Date(), "yyyy-MM-dd'T'HH:mm"),
          expiry_date: editAnn.expiry_date
            ? format(parseISO(editAnn.expiry_date), "yyyy-MM-dd'T'HH:mm")
            : '',
          published: editAnn.published,
        }
      : { ...BLANK_FORM }
  )
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim() || !form.content.trim()) {
      toast({ title: 'Title and content are required', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        content: form.content.trim(),
        audience: form.audience,
        publish_date: form.publish_date ? new Date(form.publish_date).toISOString() : null,
        expiry_date: form.expiry_date ? new Date(form.expiry_date).toISOString() : null,
        published: form.published,
      }

      if (editAnn) {
        const { error } = await supabase
          .from('announcements')
          .update(payload)
          .eq('id', editAnn.id)
        if (error) throw error
        toast({ title: 'Announcement updated' })
      } else {
        const { error } = await supabase.from('announcements').insert({
          ...payload,
          school_id: schoolId,
          created_by: profileId,
        })
        if (error) throw error
        toast({ title: 'Announcement created' })
      }
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to save announcement',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editAnn ? 'Edit Announcement' : 'Create Announcement'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label>Title *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Announcement title"
              required
            />
          </div>

          <div className="space-y-1">
            <Label>Content *</Label>
            <Textarea
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              rows={5}
              placeholder="Write your announcement here…"
              required
            />
          </div>

          <div className="space-y-1">
            <Label>Audience</Label>
            <Select
              value={form.audience}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, audience: v as AnnouncementAudience }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(
                  ['ALL', 'TEACHERS', 'STUDENTS', 'PARENTS', 'STAFF'] as AnnouncementAudience[]
                ).map((a) => (
                  <SelectItem key={a} value={a}>
                    {AUDIENCE_LABELS[a]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Publish Date</Label>
              <Input
                type="datetime-local"
                value={form.publish_date}
                onChange={(e) => setForm((f) => ({ ...f, publish_date: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Expiry Date (optional)</Label>
              <Input
                type="datetime-local"
                value={form.expiry_date}
                onChange={(e) => setForm((f) => ({ ...f, expiry_date: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="published-toggle"
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
              className="h-4 w-4 rounded border-gray-300 accent-primary"
            />
            <Label htmlFor="published-toggle" className="cursor-pointer font-normal">
              Publish immediately (uncheck to save as draft)
            </Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : editAnn ? 'Save Changes' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── read-only card (student/parent) ─────────────────────────────────────────

function AnnouncementCard({ ann }: { ann: Announcement }) {
  const [expanded, setExpanded] = useState(false)
  const isLong = ann.content.length > 250

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base leading-snug">{ann.title}</CardTitle>
          <AudienceBadge audience={ann.audience} />
        </div>
        <p className="text-xs text-muted-foreground">
          {ann.publish_date
            ? format(parseISO(ann.publish_date), 'dd MMM yyyy, hh:mm a')
            : format(parseISO(ann.created_at), 'dd MMM yyyy, hh:mm a')}
        </p>
      </CardHeader>
      <CardContent>
        <p
          className={cn(
            'text-sm text-muted-foreground whitespace-pre-wrap',
            !expanded && isLong && 'line-clamp-3'
          )}
        >
          {ann.content}
        </p>
        {isLong && (
          <button
            className="mt-2 text-xs text-primary hover:underline flex items-center gap-1"
            onClick={() => setExpanded((e) => !e)}
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3 w-3" /> Show less
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" /> Read more
              </>
            )}
          </button>
        )}
      </CardContent>
    </Card>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function AnnouncementsPage() {
  const { schoolId, profile, role } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const canCreate = ['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STAFF'].includes(role ?? '')
  const isReadOnly = role === 'STUDENT' || role === 'PARENT'

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editAnn, setEditAnn] = useState<Announcement | null>(null)
  const [filterAudience, setFilterAudience] = useState<string>('all')
  const [filterPublished, setFilterPublished] = useState<string>('all')

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ['announcements', schoolId, role],
    queryFn: async () => {
      if (!schoolId) return []
      let q = supabase
        .from('announcements')
        .select('*')
        .eq('school_id', schoolId)
        .order('created_at', { ascending: false })

      if (role === 'STUDENT') {
        q = q.in('audience', ['ALL', 'STUDENTS']).eq('published', true).lte('publish_date', new Date().toISOString())
      } else if (role === 'PARENT') {
        q = q.in('audience', ['ALL', 'PARENTS']).eq('published', true).lte('publish_date', new Date().toISOString())
      } else if (role === 'TEACHER') {
        q = q.in('audience', ['ALL', 'TEACHERS', 'STAFF'])
      }

      const { data, error } = await q
      if (error) throw error
      return data as Announcement[]
    },
    enabled: !!schoolId,
  })

  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => {
      const { error } = await supabase
        .from('announcements')
        .update({ published })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: (_, { published }) => {
      toast({ title: published ? 'Announcement published' : 'Announcement unpublished' })
      queryClient.invalidateQueries({ queryKey: ['announcements', schoolId] })
    },
    onError: (err: unknown) => {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to update',
        variant: 'destructive',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('announcements').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'Announcement deleted' })
      queryClient.invalidateQueries({ queryKey: ['announcements', schoolId] })
    },
    onError: (err: unknown) => {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to delete',
        variant: 'destructive',
      })
    },
  })

  const filtered = useMemo(() => {
    return announcements.filter((a) => {
      const matchAudience = filterAudience === 'all' || a.audience === filterAudience
      const matchPublished =
        filterPublished === 'all' ||
        (filterPublished === 'published' && a.published) ||
        (filterPublished === 'draft' && !a.published)
      return matchAudience && matchPublished
    })
  }, [announcements, filterAudience, filterPublished])

  // ─── read-only view (student/parent) ─────────────────────────────────────

  if (isReadOnly) {
    const active = announcements.filter((a) => !isExpired(a))
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Bell className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Announcements</h1>
            <p className="text-sm text-muted-foreground">
              {active.length} active announcement{active.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading…</div>
        ) : active.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Megaphone className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>No announcements at this time.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {active.map((a) => (
              <AnnouncementCard key={a.id} ann={a} />
            ))}
          </div>
        )}
      </div>
    )
  }

  // ─── admin/teacher view ───────────────────────────────────────────────────

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Announcements</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Communicate with students, parents, teachers, and staff
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => { setEditAnn(null); setDialogOpen(true) }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Announcement
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <Select value={filterAudience} onValueChange={setFilterAudience}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Audience" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Audiences</SelectItem>
            {(['ALL', 'TEACHERS', 'STUDENTS', 'PARENTS', 'STAFF'] as AnnouncementAudience[]).map(
              (a) => (
                <SelectItem key={a} value={a}>
                  {AUDIENCE_LABELS[a]}
                </SelectItem>
              )
            )}
          </SelectContent>
        </Select>

        <Select value={filterPublished} onValueChange={setFilterPublished}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Megaphone className="h-12 w-12 mx-auto mb-4 opacity-20" />
          <p>No announcements found.</p>
          {canCreate && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => { setEditAnn(null); setDialogOpen(true) }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create your first announcement
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ann) => {
            const expired = isExpired(ann)
            return (
              <Card
                key={ann.id}
                className={cn(
                  'transition-shadow hover:shadow-sm',
                  expired && 'opacity-60',
                  !ann.published && 'border-dashed'
                )}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="font-semibold text-sm">{ann.title}</h3>
                        <AudienceBadge audience={ann.audience} />
                        {ann.published ? (
                          <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">
                            Published
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-xs text-muted-foreground"
                          >
                            Draft
                          </Badge>
                        )}
                        {expired && (
                          <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">
                            Expired
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">
                        {ann.publish_date
                          ? format(parseISO(ann.publish_date), 'dd MMM yyyy')
                          : format(parseISO(ann.created_at), 'dd MMM yyyy')}
                        {ann.expiry_date &&
                          ` · Expires ${format(parseISO(ann.expiry_date), 'dd MMM yyyy')}`}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {ann.content}
                      </p>
                    </div>

                    {canCreate && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              setEditAnn(ann)
                              setDialogOpen(true)
                            }}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              togglePublishMutation.mutate({
                                id: ann.id,
                                published: !ann.published,
                              })
                            }
                          >
                            {ann.published ? (
                              <>
                                <EyeOff className="h-4 w-4 mr-2" />
                                Unpublish
                              </>
                            ) : (
                              <>
                                <Eye className="h-4 w-4 mr-2" />
                                Publish
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => {
                              if (confirm('Delete this announcement?')) {
                                deleteMutation.mutate(ann.id)
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Dialog */}
      <AnnouncementDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditAnn(null) }}
        editAnn={editAnn}
        schoolId={schoolId ?? ''}
        profileId={profile?.id ?? ''}
        onSuccess={() => queryClient.invalidateQueries({ queryKey: ['announcements', schoolId] })}
      />
    </div>
  )
}
