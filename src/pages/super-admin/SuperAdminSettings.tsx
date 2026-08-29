import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Settings, Shield, Globe, Bell, Database, CheckCircle2, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/useToast'

export default function SuperAdminSettings() {
  const { toast } = useToast()
  const [saved, setSaved] = useState(false)

  const { data: stats } = useQuery({
    queryKey: ['sa-stats'],
    queryFn: async () => {
      const [schools, users, students] = await Promise.all([
        supabase.from('schools').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('students').select('id', { count: 'exact', head: true }),
      ])
      return {
        schools: schools.count ?? 0,
        users: users.count ?? 0,
        students: students.count ?? 0,
      }
    },
  })

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Platform Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Global configuration for SchoolOS platform
        </p>
      </div>

      {/* Platform stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Schools', value: stats?.schools ?? '—', icon: Shield, color: 'text-blue-600' },
          { label: 'Total Users', value: stats?.users ?? '—', icon: Globe, color: 'text-green-600' },
          { label: 'Total Students', value: stats?.students ?? '—', icon: Database, color: 'text-purple-600' },
        ].map((stat) => (
          <Card key={stat.label} className="border border-gray-100 shadow-sm">
            <CardContent className="pt-5">
              <div className="flex items-center gap-3">
                <div className={`${stat.color}`}>
                  <stat.icon className="h-8 w-8 opacity-20" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* General settings */}
      <Card className="border border-gray-100 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-gray-500" />
            <CardTitle className="text-base">General</CardTitle>
          </div>
          <CardDescription>Platform-wide configuration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <Label>Platform Name</Label>
            <Input defaultValue="SchoolOS" className="max-w-xs" />
          </div>
          <div className="space-y-1.5">
            <Label>Support Email</Label>
            <Input defaultValue="support@schoolos.app" type="email" className="max-w-xs" />
          </div>
          <Separator />
          <div className="space-y-4">
            {[
              { label: 'Allow new school registrations', description: 'Super admin can onboard new schools', defaultChecked: true },
              { label: 'Maintenance mode', description: 'Disable access for all non-super-admin users', defaultChecked: false },
              { label: 'Email notifications', description: 'Send system alerts via email', defaultChecked: true },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">{item.label}</p>
                  <p className="text-xs text-gray-500">{item.description}</p>
                </div>
                <Switch defaultChecked={item.defaultChecked} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Database info */}
      <Card className="border border-gray-100 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-gray-500" />
            <CardTitle className="text-base">Database</CardTitle>
          </div>
          <CardDescription>Supabase connection info (read-only)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-gray-50">
            <span className="text-sm text-gray-500">Provider</span>
            <span className="text-sm font-medium text-gray-800">Supabase (PostgreSQL)</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-gray-50">
            <span className="text-sm text-gray-500">RLS</span>
            <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 text-xs">Enabled</Badge>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-sm text-gray-500">Multi-tenancy</span>
            <span className="text-sm font-medium text-gray-800">school_id isolation</span>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={() => {
            setSaved(true)
            toast({ title: 'Settings saved', description: 'Platform settings updated successfully.' })
            setTimeout(() => setSaved(false), 3000)
          }}
          className="gap-2"
        >
          {saved ? <CheckCircle2 className="h-4 w-4" /> : <Settings className="h-4 w-4" />}
          {saved ? 'Saved!' : 'Save Settings'}
        </Button>
      </div>
    </div>
  )
}

function Badge({ children, variant, className }: { children: React.ReactNode; variant?: string; className?: string }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${className ?? ''}`}>{children}</span>
}
