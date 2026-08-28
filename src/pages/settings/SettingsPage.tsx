import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import {
  Building2,
  Palette,
  GraduationCap,
  Bell,
  Plus,
  Check,
  X,
  Upload,
  Loader2,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/useToast'
import type { School, AcademicYear } from '@/types/database'

// ─── general tab ─────────────────────────────────────────────────────────────

interface GeneralFormData {
  name: string
  principal_name: string
  phone: string
  email: string
  website: string
  address: string
  city: string
  state: string
  postal_code: string
  board: string
  school_type: string
  established_year: string
}

function GeneralTab({ school }: { school: School }) {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<GeneralFormData>({
    name: school.name,
    principal_name: school.principal_name ?? '',
    phone: school.phone ?? '',
    email: school.email ?? '',
    website: school.website ?? '',
    address: school.address ?? '',
    city: school.city ?? '',
    state: school.state ?? '',
    postal_code: school.postal_code ?? '',
    board: school.board ?? '',
    school_type: school.school_type ?? '',
    established_year: school.established_year ? String(school.established_year) : '',
  })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { error } = await supabase
        .from('schools')
        .update({
          name: form.name.trim(),
          principal_name: form.principal_name || null,
          phone: form.phone || null,
          email: form.email || null,
          website: form.website || null,
          address: form.address || null,
          city: form.city || null,
          state: form.state || null,
          postal_code: form.postal_code || null,
          board: form.board || null,
          school_type: form.school_type || null,
          established_year: form.established_year ? Number(form.established_year) : null,
        })
        .eq('id', school.id)
      if (error) throw error
      toast({ title: 'Settings saved successfully' })
      queryClient.invalidateQueries({ queryKey: ['school', school.id] })
    } catch (err: unknown) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to save settings',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const set = (key: keyof GeneralFormData) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h3 className="text-sm font-medium mb-4">School Information</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>School Name *</Label>
            <Input value={form.name} onChange={set('name')} required />
          </div>
          <div className="space-y-1">
            <Label>Principal Name</Label>
            <Input value={form.principal_name} onChange={set('principal_name')} />
          </div>
          <div className="space-y-1">
            <Label>Phone</Label>
            <Input value={form.phone} onChange={set('phone')} type="tel" />
          </div>
          <div className="space-y-1">
            <Label>Email</Label>
            <Input value={form.email} onChange={set('email')} type="email" />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <Label>Website</Label>
            <Input value={form.website} onChange={set('website')} type="url" placeholder="https://" />
          </div>
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="text-sm font-medium mb-4">Address</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 space-y-1">
            <Label>Street Address</Label>
            <Input value={form.address} onChange={set('address')} />
          </div>
          <div className="space-y-1">
            <Label>City</Label>
            <Input value={form.city} onChange={set('city')} />
          </div>
          <div className="space-y-1">
            <Label>State</Label>
            <Input value={form.state} onChange={set('state')} />
          </div>
          <div className="space-y-1">
            <Label>Postal Code</Label>
            <Input value={form.postal_code} onChange={set('postal_code')} />
          </div>
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="text-sm font-medium mb-4">Academic Details</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <Label>Board / Affiliation</Label>
            <Input value={form.board} onChange={set('board')} placeholder="e.g. CBSE, ICSE" />
          </div>
          <div className="space-y-1">
            <Label>School Type</Label>
            <Input value={form.school_type} onChange={set('school_type')} placeholder="e.g. PRIVATE" />
          </div>
          <div className="space-y-1">
            <Label>Established Year</Label>
            <Input
              value={form.established_year}
              onChange={set('established_year')}
              type="number"
              min={1800}
              max={new Date().getFullYear()}
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
          {saving ? 'Saving…' : 'Save Changes'}
        </Button>
      </div>
    </form>
  )
}

// ─── branding tab ─────────────────────────────────────────────────────────────

interface BrandingSettings {
  primaryColor: string
  secondaryColor: string
  tagline: string
}

function BrandingTab({ school }: { school: School }) {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const logoInputRef = useRef<HTMLInputElement>(null)
  const settings = (school.settings as Record<string, string> | null) ?? {}

  const [form, setForm] = useState<BrandingSettings>({
    primaryColor: settings.primaryColor ?? '#2563EB',
    secondaryColor: settings.secondaryColor ?? '#0EA5E9',
    tagline: settings.tagline ?? '',
  })
  const [logoUrl, setLogoUrl] = useState<string | null>(school.logo_url)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)

  // live preview: apply CSS variables
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--preview-primary', form.primaryColor)
    root.style.setProperty('--preview-secondary', form.secondaryColor)
    return () => {
      root.style.removeProperty('--preview-primary')
      root.style.removeProperty('--preview-secondary')
    }
  }, [form.primaryColor, form.secondaryColor])

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Please upload an image file', variant: 'destructive' })
      return
    }
    setUploadingLogo(true)
    try {
      const ext = file.name.split('.').pop()
      const path = `schools/${school.id}/logo.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('school-assets')
        .upload(path, file, { upsert: true })
      if (uploadError) throw uploadError

      const { data } = supabase.storage.from('school-assets').getPublicUrl(path)
      const url = data.publicUrl

      const { error: updateError } = await supabase
        .from('schools')
        .update({ logo_url: url })
        .eq('id', school.id)
      if (updateError) throw updateError

      setLogoUrl(url)
      toast({ title: 'Logo uploaded successfully' })
      queryClient.invalidateQueries({ queryKey: ['school', school.id] })
    } catch (err: unknown) {
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      })
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const newSettings = {
        ...(school.settings as Record<string, unknown> | null ?? {}),
        primaryColor: form.primaryColor,
        secondaryColor: form.secondaryColor,
        tagline: form.tagline,
      }
      const { error } = await supabase
        .from('schools')
        .update({ settings: newSettings })
        .eq('id', school.id)
      if (error) throw error
      toast({ title: 'Branding saved successfully' })
      queryClient.invalidateQueries({ queryKey: ['school', school.id] })
    } catch (err: unknown) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to save branding',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Controls */}
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-medium mb-4">Colors</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Primary Color</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.primaryColor}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, primaryColor: e.target.value }))
                    }
                    className="h-10 w-12 rounded cursor-pointer border border-input p-0.5"
                  />
                  <Input
                    value={form.primaryColor}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, primaryColor: e.target.value }))
                    }
                    placeholder="#2563EB"
                    className="font-mono text-sm"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Secondary Color</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.secondaryColor}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, secondaryColor: e.target.value }))
                    }
                    className="h-10 w-12 rounded cursor-pointer border border-input p-0.5"
                  />
                  <Input
                    value={form.secondaryColor}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, secondaryColor: e.target.value }))
                    }
                    placeholder="#0EA5E9"
                    className="font-mono text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-medium mb-4">Tagline</h3>
            <Input
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
              placeholder="e.g. Excellence in Education"
            />
          </div>

          <div>
            <h3 className="text-sm font-medium mb-4">Logo</h3>
            <div className="flex items-center gap-4">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="School logo"
                  className="h-16 w-16 rounded-lg object-contain border"
                />
              ) : (
                <div className="h-16 w-16 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-gray-400" />
                </div>
              )}
              <div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={uploadingLogo}
                >
                  {uploadingLogo ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  {uploadingLogo ? 'Uploading…' : 'Upload Logo'}
                </Button>
                <p className="text-xs text-muted-foreground mt-1">
                  PNG, JPG, SVG up to 2 MB
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div>
          <h3 className="text-sm font-medium mb-4">Live Preview</h3>
          <div className="rounded-xl border overflow-hidden shadow-sm">
            {/* Simulated header */}
            <div
              className="p-4 text-white flex items-center gap-3"
              style={{ backgroundColor: form.primaryColor }}
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Logo"
                  className="h-10 w-10 rounded-lg object-contain bg-white/20 p-1"
                />
              ) : (
                <div className="h-10 w-10 rounded-lg bg-white/20 flex items-center justify-center">
                  <Building2 className="h-5 w-5" />
                </div>
              )}
              <div>
                <p className="font-semibold text-sm leading-tight">{school.name}</p>
                {form.tagline && (
                  <p className="text-xs opacity-80">{form.tagline}</p>
                )}
              </div>
            </div>
            {/* Simulated nav */}
            <div
              className="px-4 py-2 flex gap-3"
              style={{ backgroundColor: form.secondaryColor }}
            >
              {['Dashboard', 'Students', 'Attendance'].map((item) => (
                <span
                  key={item}
                  className="text-xs text-white/90 px-2 py-1 rounded first:bg-white/20"
                >
                  {item}
                </span>
              ))}
            </div>
            {/* Simulated body */}
            <div className="p-4 bg-gray-50 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {['Students', 'Teachers', 'Classes'].map((label) => (
                  <div key={label} className="bg-white rounded-lg p-3 border text-center">
                    <p
                      className="text-xl font-bold"
                      style={{ color: form.primaryColor }}
                    >
                      —
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{label}</p>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-lg p-3 border">
                <div
                  className="h-2 rounded w-3/4"
                  style={{ backgroundColor: form.primaryColor, opacity: 0.2 }}
                />
                <div className="h-2 rounded w-1/2 mt-2 bg-gray-100" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
          {saving ? 'Saving…' : 'Save Branding'}
        </Button>
      </div>
    </div>
  )
}

// ─── academic tab ─────────────────────────────────────────────────────────────

function AcademicTab({ schoolId }: { schoolId: string }) {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ name: '', start_date: '', end_date: '' })
  const [saving, setSaving] = useState(false)

  const { data: years = [], isLoading } = useQuery({
    queryKey: ['academic-years', schoolId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('academic_years')
        .select('*')
        .eq('school_id', schoolId)
        .order('start_date', { ascending: false })
      if (error) throw error
      return data as AcademicYear[]
    },
  })

  const setCurrentMutation = useMutation({
    mutationFn: async (yearId: string) => {
      // Unset all
      await supabase
        .from('academic_years')
        .update({ is_current: false })
        .eq('school_id', schoolId)
      // Set chosen
      const { error } = await supabase
        .from('academic_years')
        .update({ is_current: true })
        .eq('id', yearId)
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'Current academic year updated' })
      queryClient.invalidateQueries({ queryKey: ['academic-years', schoolId] })
      queryClient.invalidateQueries({ queryKey: ['academic-year-current', schoolId] })
    },
    onError: (err: unknown) => {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to update',
        variant: 'destructive',
      })
    },
  })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.start_date || !form.end_date) {
      toast({ title: 'All fields are required', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const { error } = await supabase.from('academic_years').insert({
        school_id: schoolId,
        name: form.name.trim(),
        start_date: form.start_date,
        end_date: form.end_date,
        is_current: false,
        status: 'ACTIVE',
      })
      if (error) throw error
      toast({ title: 'Academic year created' })
      queryClient.invalidateQueries({ queryKey: ['academic-years', schoolId] })
      setDialogOpen(false)
      setForm({ name: '', start_date: '', end_date: '' })
    } catch (err: unknown) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to create',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium">Academic Years</h3>
          <p className="text-sm text-muted-foreground">
            Manage academic sessions. Mark one as the current active year.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          New Year
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading…</div>
      ) : (
        <div className="space-y-2">
          {years.map((year) => (
            <div
              key={year.id}
              className={cn(
                'flex items-center justify-between rounded-lg border p-4',
                year.is_current && 'border-primary bg-primary/5'
              )}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{year.name}</span>
                  {year.is_current && (
                    <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">
                      Current
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {format(new Date(year.start_date), 'dd MMM yyyy')} —{' '}
                  {format(new Date(year.end_date), 'dd MMM yyyy')}
                </p>
              </div>
              {!year.is_current && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentMutation.mutate(year.id)}
                  disabled={setCurrentMutation.isPending}
                >
                  <Check className="h-3.5 w-3.5 mr-1" />
                  Set Current
                </Button>
              )}
            </div>
          ))}
          {years.length === 0 && (
            <p className="text-center py-8 text-muted-foreground">
              No academic years configured.
            </p>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>New Academic Year</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1">
              <Label>Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. 2026-27"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Start Date *</Label>
                <Input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>End Date *</Label>
                <Input
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                <X className="h-4 w-4 mr-1" />
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Creating…' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ─── notifications tab ────────────────────────────────────────────────────────

function NotificationsTab() {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-medium">Notification Settings</h3>
        <p className="text-sm text-muted-foreground">
          Configure how and when notifications are sent to users.
        </p>
      </div>
      <div className="grid gap-3">
        {[
          { label: 'Attendance Alerts', description: 'Notify parents when student is absent' },
          { label: 'Fee Reminders', description: 'Send reminders before fee due dates' },
          { label: 'Exam Notifications', description: 'Alert students about upcoming exams' },
          { label: 'Announcement Emails', description: 'Email users when announcements are published' },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between rounded-lg border p-4"
          >
            <div>
              <p className="font-medium text-sm">{item.label}</p>
              <p className="text-xs text-muted-foreground">{item.description}</p>
            </div>
            <Badge variant="outline" className="text-xs text-muted-foreground">
              Coming Soon
            </Badge>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Email and SMS notification configuration will be available in an upcoming release.
      </p>
    </div>
  )
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const { schoolId, role } = useAuth()

  const { data: school, isLoading } = useQuery({
    queryKey: ['school', schoolId],
    queryFn: async () => {
      if (!schoolId) return null
      const { data, error } = await supabase
        .from('schools')
        .select('*')
        .eq('id', schoolId)
        .single()
      if (error) throw error
      return data as School
    },
    enabled: !!schoolId,
  })

  if (role !== 'SCHOOL_ADMIN' && role !== 'PRINCIPAL') {
    return (
      <div className="p-6 text-center text-muted-foreground">
        <p>You do not have permission to access school settings.</p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
        Loading settings…
      </div>
    )
  }

  if (!school) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        School not found.
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">School Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage {school.name}'s configuration, branding, and academic calendar
        </p>
      </div>

      <Tabs defaultValue="general">
        <TabsList className="mb-6">
          <TabsTrigger value="general" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            General
          </TabsTrigger>
          <TabsTrigger value="branding" className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Branding
          </TabsTrigger>
          <TabsTrigger value="academic" className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4" />
            Academic
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>General Information</CardTitle>
              <CardDescription>
                Update your school's basic information and contact details.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GeneralTab school={school} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="branding">
          <Card>
            <CardHeader>
              <CardTitle>Branding & Appearance</CardTitle>
              <CardDescription>
                Customise colors, logo, and tagline. Changes are previewed in real-time.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BrandingTab school={school} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="academic">
          <Card>
            <CardHeader>
              <CardTitle>Academic Configuration</CardTitle>
              <CardDescription>
                Manage academic years and set the active session.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {schoolId && <AcademicTab schoolId={schoolId} />}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Control which notifications are sent and to whom.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <NotificationsTab />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
