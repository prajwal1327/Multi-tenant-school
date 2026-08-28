/**
 * School Onboarding Script
 * ========================
 * Usage:  npm run onboard-school -- ./school-config.example.json
 *
 * Reads a JSON config file and:
 *   1. Creates the school record
 *   2. Creates the current academic year
 *   3. Creates classes
 *   4. Creates sections for each class
 *   5. Creates subjects
 *   6. Creates the initial school admin user (service role)
 *   7. On any failure, rolls back all created records
 *
 * Requires:
 *   VITE_SUPABASE_URL          in .env.local
 *   SUPABASE_SERVICE_ROLE_KEY  in .env.local (never committed)
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync, existsSync } from 'fs'
import { resolve } from 'path'

// ─── load env (manual .env.local parser — no dotenv dependency) ───────────────

function loadDotEnv(filePath: string) {
  if (!existsSync(filePath)) return
  const raw = readFileSync(filePath, 'utf-8')
  for (const line of raw.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    let value = trimmed.slice(eqIdx + 1).trim()
    // Strip surrounding quotes
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (key && !(key in process.env)) {
      process.env[key] = value
    }
  }
}

loadDotEnv(resolve(process.cwd(), '.env.local'))
loadDotEnv(resolve(process.cwd(), '.env'))

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    '\x1b[31m[ERROR]\x1b[0m Missing environment variables.\n' +
      'Please add VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local'
  )
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

// ─── console helpers ──────────────────────────────────────────────────────────

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  dim: '\x1b[2m',
}

function log(msg: string) { process.stdout.write(`  ${msg}\n`) }
function ok(msg: string) { log(`${C.green}✓${C.reset} ${msg}`) }
function warn(msg: string) { log(`${C.yellow}⚠${C.reset} ${msg}`) }
function fail(msg: string) { log(`${C.red}✗${C.reset} ${msg}`) }
function step(msg: string) { log(`${C.cyan}${C.bold}→${C.reset} ${msg}`) }
function banner(msg: string) {
  console.log(`\n${C.bold}${C.cyan}${'─'.repeat(60)}${C.reset}`)
  console.log(`${C.bold}  ${msg}${C.reset}`)
  console.log(`${C.bold}${C.cyan}${'─'.repeat(60)}${C.reset}\n`)
}

// ─── config schema ────────────────────────────────────────────────────────────

interface SubjectConfig {
  name: string
  code: string
  type: 'CORE' | 'ELECTIVE' | 'LANGUAGE' | 'ACTIVITY' | 'CO_CURRICULAR'
}

interface SchoolConfig {
  school: {
    name: string
    code: string
    slug: string
    address?: string
    city?: string
    state?: string
    postalCode?: string
    phone?: string
    email?: string
    website?: string
    principalName?: string
    establishedYear?: number
    board?: string
    schoolType?: string
  }
  branding?: {
    primaryColor?: string
    secondaryColor?: string
    tagline?: string
  }
  academic: {
    currentYear: string
    startDate: string
    endDate: string
    classes: string[]
    sectionsPerClass: string[]
    subjects: SubjectConfig[]
  }
  admin: {
    fullName: string
    email: string
    phone?: string
    password?: string
  }
}

// ─── rollback tracker ─────────────────────────────────────────────────────────

interface Rollback {
  type: string
  id: string
  table: string
}

const toRollback: Rollback[] = []

async function rollback() {
  if (toRollback.length === 0) return
  console.log(`\n${C.yellow}Rolling back ${toRollback.length} created record(s)…${C.reset}`)

  // Auth user must be deleted via admin API
  const authRollbacks = toRollback.filter((r) => r.type === 'auth_user')
  const tableRollbacks = toRollback.filter((r) => r.type === 'table').reverse()

  for (const r of tableRollbacks) {
    const { error } = await (supabase.from(r.table as 'schools') as ReturnType<typeof supabase.from>).delete().eq('id', r.id)
    if (error) {
      warn(`Failed to roll back ${r.table}:${r.id} — ${error.message}`)
    } else {
      log(`  Rolled back ${r.table}:${r.id}`)
    }
  }

  for (const r of authRollbacks) {
    const { error } = await supabase.auth.admin.deleteUser(r.id)
    if (error) {
      warn(`Failed to roll back auth user ${r.id} — ${error.message}`)
    } else {
      log(`  Rolled back auth user ${r.id}`)
    }
  }
}

// ─── main ─────────────────────────────────────────────────────────────────────

async function onboardSchool() {
  // ── read config ──────────────────────────────────────────────────────────────
  const configArg = process.argv[2]
  if (!configArg) {
    fail('Usage: npm run onboard-school -- <path-to-config.json>')
    process.exit(1)
  }

  let config: SchoolConfig
  try {
    const raw = readFileSync(resolve(configArg), 'utf-8')
    config = JSON.parse(raw) as SchoolConfig
  } catch (err) {
    fail(`Failed to read config: ${err instanceof Error ? err.message : String(err)}`)
    process.exit(1)
  }

  banner(`SchoolOS Onboarding — ${config.school.name}`)

  // ── validate required fields ─────────────────────────────────────────────────
  const required: Array<[string, unknown]> = [
    ['school.name', config.school.name],
    ['school.code', config.school.code],
    ['school.slug', config.school.slug],
    ['academic.currentYear', config.academic.currentYear],
    ['academic.startDate', config.academic.startDate],
    ['academic.endDate', config.academic.endDate],
    ['admin.email', config.admin.email],
    ['admin.fullName', config.admin.fullName],
  ]
  for (const [field, value] of required) {
    if (!value) {
      fail(`Missing required field: ${field}`)
      process.exit(1)
    }
  }

  let schoolId = ''
  let adminUserId = ''

  try {
    // ── Step 1: Create school ────────────────────────────────────────────────
    step('Step 1/7 — Creating school record')

    const settings = {
      primaryColor: config.branding?.primaryColor ?? '#2563EB',
      secondaryColor: config.branding?.secondaryColor ?? '#0EA5E9',
      tagline: config.branding?.tagline ?? '',
    }

    const { data: school, error: schoolError } = await supabase
      .from('schools')
      .insert({
        name: config.school.name,
        code: config.school.code.toUpperCase(),
        slug: config.school.slug.toLowerCase(),
        address: config.school.address ?? null,
        city: config.school.city ?? null,
        state: config.school.state ?? null,
        postal_code: config.school.postalCode ?? null,
        phone: config.school.phone ?? null,
        email: config.school.email ?? null,
        website: config.school.website ?? null,
        principal_name: config.school.principalName ?? null,
        established_year: config.school.establishedYear ?? null,
        board: config.school.board ?? null,
        school_type: config.school.schoolType ?? null,
        status: 'ACTIVE',
        settings,
        country: 'India',
      })
      .select('id')
      .single()

    if (schoolError) throw new Error(`School creation failed: ${schoolError.message}`)
    schoolId = school.id
    toRollback.push({ type: 'table', id: schoolId, table: 'schools' })
    ok(`School created — ID: ${schoolId}`)

    // ── Step 2: Create academic year ─────────────────────────────────────────
    step('Step 2/7 — Creating academic year')

    const { data: ayData, error: ayError } = await supabase
      .from('academic_years')
      .insert({
        school_id: schoolId,
        name: config.academic.currentYear,
        start_date: config.academic.startDate,
        end_date: config.academic.endDate,
        is_current: true,
        status: 'ACTIVE',
      })
      .select('id')
      .single()

    if (ayError) throw new Error(`Academic year creation failed: ${ayError.message}`)
    const academicYearId = ayData.id
    toRollback.push({ type: 'table', id: academicYearId, table: 'academic_years' })
    ok(`Academic year "${config.academic.currentYear}" created — ID: ${academicYearId}`)

    // ── Step 3: Create classes ───────────────────────────────────────────────
    step(`Step 3/7 — Creating ${config.academic.classes.length} classes`)

    const classIds: Record<string, string> = {}
    for (let i = 0; i < config.academic.classes.length; i++) {
      const className = config.academic.classes[i]
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .insert({
          school_id: schoolId,
          academic_year_id: academicYearId,
          name: className,
          display_order: i + 1,
        })
        .select('id')
        .single()

      if (classError) throw new Error(`Class "${className}" creation failed: ${classError.message}`)
      classIds[className] = classData.id
      toRollback.push({ type: 'table', id: classData.id, table: 'classes' })
    }
    ok(`${config.academic.classes.length} classes created`)

    // ── Step 4: Create sections ──────────────────────────────────────────────
    const totalSections = config.academic.classes.length * config.academic.sectionsPerClass.length
    step(`Step 4/7 — Creating ${totalSections} sections`)

    for (const className of config.academic.classes) {
      const classId = classIds[className]
      for (const sectionName of config.academic.sectionsPerClass) {
        const { data: sectionData, error: sectionError } = await supabase
          .from('sections')
          .insert({
            school_id: schoolId,
            class_id: classId,
            name: sectionName,
            capacity: 40,
          })
          .select('id')
          .single()

        if (sectionError) {
          throw new Error(
            `Section "${sectionName}" for "${className}" failed: ${sectionError.message}`
          )
        }
        toRollback.push({ type: 'table', id: sectionData.id, table: 'sections' })
      }
    }
    ok(`${totalSections} sections created`)

    // ── Step 5: Create subjects ──────────────────────────────────────────────
    step(`Step 5/7 — Creating ${config.academic.subjects.length} subjects`)

    for (const subject of config.academic.subjects) {
      const { data: subjectData, error: subjectError } = await supabase
        .from('subjects')
        .insert({
          school_id: schoolId,
          name: subject.name,
          code: subject.code.toUpperCase(),
          subject_type: subject.type,
          description: null,
        })
        .select('id')
        .single()

      if (subjectError) {
        throw new Error(`Subject "${subject.name}" creation failed: ${subjectError.message}`)
      }
      toRollback.push({ type: 'table', id: subjectData.id, table: 'subjects' })
    }
    ok(`${config.academic.subjects.length} subjects created`)

    // ── Step 6: Check for existing admin email ───────────────────────────────
    step('Step 6/7 — Creating school admin user')

    const { data: existingUsers } = await supabase.auth.admin.listUsers()
    const emailAlreadyExists = existingUsers?.users?.some(
      (u) => u.email?.toLowerCase() === config.admin.email.toLowerCase()
    )
    if (emailAlreadyExists) {
      warn(`User with email "${config.admin.email}" already exists — skipping auth user creation`)
    } else {
      const adminPassword = config.admin.password ?? generatePassword()

      const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
        email: config.admin.email.toLowerCase(),
        password: adminPassword,
        email_confirm: true,
      })

      if (authError) throw new Error(`Admin auth user creation failed: ${authError.message}`)
      adminUserId = authUser.user.id
      toRollback.push({ type: 'auth_user', id: adminUserId, table: 'auth.users' })

      const { error: profileError } = await supabase.from('profiles').insert({
        id: adminUserId,
        school_id: schoolId,
        full_name: config.admin.fullName,
        email: config.admin.email.toLowerCase(),
        phone: config.admin.phone ?? null,
        role: 'SCHOOL_ADMIN',
        status: 'ACTIVE',
      })

      if (profileError) throw new Error(`Admin profile creation failed: ${profileError.message}`)
      toRollback.push({ type: 'table', id: adminUserId, table: 'profiles' })

      ok(`Admin user created — ${config.admin.email}`)
      if (!config.admin.password) {
        log(`  ${C.yellow}${C.bold}Temporary password: ${adminPassword}${C.reset}`)
        log(`  ${C.dim}(Change on first login)${C.reset}`)
      }
    }

    // ── Step 7: Output summary ───────────────────────────────────────────────
    step('Step 7/7 — Onboarding complete')

    banner('Onboarding Successful!')
    console.log(`  ${C.bold}School:${C.reset}         ${config.school.name}`)
    console.log(`  ${C.bold}School ID:${C.reset}      ${schoolId}`)
    console.log(`  ${C.bold}Academic Year:${C.reset}  ${config.academic.currentYear}`)
    console.log(`  ${C.bold}Classes:${C.reset}        ${config.academic.classes.length}`)
    console.log(`  ${C.bold}Sections:${C.reset}       ${totalSections}`)
    console.log(`  ${C.bold}Subjects:${C.reset}       ${config.academic.subjects.length}`)
    console.log(`  ${C.bold}Admin Email:${C.reset}    ${config.admin.email}`)
    console.log()
    console.log(`  ${C.dim}Login at: ${process.env.APP_URL ?? 'http://localhost:5173'}/login${C.reset}`)
    console.log()

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    fail(`Onboarding failed: ${msg}`)
    await rollback()
    console.log(`\n${C.red}${C.bold}Onboarding aborted. All records rolled back.${C.reset}\n`)
    process.exit(1)
  }
}

// ─── utilities ────────────────────────────────────────────────────────────────

function generatePassword(length = 12): string {
  const chars =
    'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%^&*'
  let password = ''
  // Ensure at least one uppercase, lowercase, digit, and symbol
  password += 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]
  password += 'abcdefghjkmnpqrstuvwxyz'[Math.floor(Math.random() * 23)]
  password += '23456789'[Math.floor(Math.random() * 8)]
  password += '!@#$%^&*'[Math.floor(Math.random() * 8)]
  for (let i = 4; i < length; i++) {
    password += chars[Math.floor(Math.random() * chars.length)]
  }
  // Shuffle
  return password
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('')
}

// ─── run ──────────────────────────────────────────────────────────────────────

onboardSchool().catch((err) => {
  fail(`Unexpected error: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
})
