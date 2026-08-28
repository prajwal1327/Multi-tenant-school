// Supabase Edge Function: create-school-user
// Called by School Admin / Super Admin to provision a new user account.
// Uses the service role key (injected by Supabase runtime) so it can
// bypass RLS and create auth users server-side.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

// ─── request body schema ──────────────────────────────────────────────────────

interface CreateUserPayload {
  email: string
  full_name: string
  phone?: string
  role: string
  school_id: string
  password?: string // if omitted, sends an invite link
}

// ─── helper: verify the caller JWT and extract their profile ──────────────────

async function verifyCallerJWT(
  authHeader: string | null,
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<{ id: string; role: string; school_id: string | null } | null> {
  if (!authHeader) return null

  const adminClient = createClient(supabaseUrl, serviceRoleKey)

  // Extract the bearer token
  const token = authHeader.replace(/^Bearer\s+/i, '')
  if (!token) return null

  // Validate the JWT by getting the user
  const { data: { user }, error } = await adminClient.auth.getUser(token)
  if (error || !user) return null

  // Fetch their profile to get role + school_id
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('id, role, school_id')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) return null
  return profile as { id: string; role: string; school_id: string | null }
}

// ─── helper: validate payload ─────────────────────────────────────────────────

function validatePayload(body: unknown): body is CreateUserPayload {
  if (typeof body !== 'object' || body === null) return false
  const b = body as Record<string, unknown>
  if (typeof b.email !== 'string' || !b.email.includes('@')) return false
  if (typeof b.full_name !== 'string' || !b.full_name.trim()) return false
  if (typeof b.school_id !== 'string' || !b.school_id) return false
  if (typeof b.role !== 'string' || !b.role) return false
  const allowedRoles = [
    'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT',
    'STAFF', 'STUDENT', 'PARENT',
  ]
  if (!allowedRoles.includes(b.role)) return false
  return true
}

// ─── main handler ─────────────────────────────────────────────────────────────

serve(async (req: Request) => {
  // Handle CORS pre-flight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:5173'

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables')
    }

    // ── Authenticate caller ──────────────────────────────────────────────────
    const authHeader = req.headers.get('Authorization')
    const caller = await verifyCallerJWT(authHeader, supabaseUrl, serviceRoleKey)

    if (!caller) {
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized — invalid or missing token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Only SUPER_ADMIN and SCHOOL_ADMIN may create users
    const allowedCallerRoles = ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL']
    if (!allowedCallerRoles.includes(caller.role)) {
      return new Response(
        JSON.stringify({ success: false, error: 'Forbidden — insufficient permissions' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ── Parse + validate body ────────────────────────────────────────────────
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!validatePayload(body)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid payload. Required: email, full_name, role, school_id',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { email, full_name, phone, role, school_id, password } = body as CreateUserPayload

    // A SCHOOL_ADMIN may only create users in their own school
    if (caller.role !== 'SUPER_ADMIN' && caller.school_id !== school_id) {
      return new Response(
        JSON.stringify({ success: false, error: 'Forbidden — cannot create users for another school' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // A SCHOOL_ADMIN may not create another SUPER_ADMIN or SCHOOL_ADMIN
    if (caller.role === 'SCHOOL_ADMIN' && (role === 'SUPER_ADMIN' || role === 'SCHOOL_ADMIN')) {
      return new Response(
        JSON.stringify({ success: false, error: 'Forbidden — cannot create users with that role' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ── Create the auth user (service role) ──────────────────────────────────
    const adminClient = createClient(supabaseUrl, serviceRoleKey)

    // Check if email already exists
    const { data: existingUsers } = await adminClient.auth.admin.listUsers()
    const emailExists = existingUsers?.users?.some(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    )
    if (emailExists) {
      return new Response(
        JSON.stringify({ success: false, error: `A user with email ${email} already exists` }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email: email.toLowerCase(),
      password: password ?? undefined,
      email_confirm: true, // skip email verification if we set a password
    })

    if (authError) {
      throw new Error(`Auth error: ${authError.message}`)
    }

    const userId = authData.user.id

    // ── Create profile record ─────────────────────────────────────────────────
    const { error: profileError } = await adminClient.from('profiles').insert({
      id: userId,
      school_id,
      full_name: full_name.trim(),
      email: email.toLowerCase(),
      phone: phone ?? null,
      role,
      status: 'ACTIVE',
    })

    if (profileError) {
      // Roll back: delete the auth user to avoid orphaned accounts
      await adminClient.auth.admin.deleteUser(userId)
      throw new Error(`Profile error: ${profileError.message}`)
    }

    // ── Send invite link if no password was provided ───────────────────────────
    let inviteLink: string | null = null
    if (!password) {
      try {
        const { data: linkData, error: linkError } = await adminClient.auth.admin.generateLink({
          type: 'invite',
          email: email.toLowerCase(),
          options: { redirectTo: `${appUrl}/login` },
        })
        if (linkError) {
          console.warn('Failed to generate invite link:', linkError.message)
        } else {
          inviteLink = linkData?.properties?.action_link ?? null
        }
      } catch (linkErr) {
        console.warn('Invite link generation failed (non-fatal):', linkErr)
      }
    }

    // ── Success response ──────────────────────────────────────────────────────
    return new Response(
      JSON.stringify({
        success: true,
        userId,
        email: email.toLowerCase(),
        message: password
          ? `User account created for ${full_name}`
          : `Invitation sent to ${email}`,
        inviteLink: inviteLink ?? undefined,
      }),
      {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred'
    console.error('[create-school-user] Error:', message)
    return new Response(
      JSON.stringify({ success: false, error: message }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
