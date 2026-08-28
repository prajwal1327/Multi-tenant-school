# SchoolOS — Multi-Tenant School Management SaaS

A production-quality, multi-tenant School Management Platform built with React, TypeScript, Vite, Tailwind CSS, shadcn/ui, and Supabase.

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Tech Stack](#tech-stack)
4. [Prerequisites](#prerequisites)
5. [Environment Setup](#environment-setup)
6. [Supabase Setup](#supabase-setup)
7. [Database Migrations](#database-migrations)
8. [Seed Data](#seed-data)
9. [Local Development](#local-development)
10. [School Onboarding](#school-onboarding)
11. [User Roles](#user-roles)
12. [Multi-Tenant Security](#multi-tenant-security)
13. [Cloudflare Pages Deployment](#cloudflare-pages-deployment)
14. [Production Deployment Checklist](#production-deployment-checklist)
15. [Demo Credentials](#demo-credentials)
16. [Troubleshooting](#troubleshooting)

---

## Project Overview

SchoolOS is a multi-tenant SaaS platform that allows multiple schools to use the same application while maintaining complete data isolation. Each school gets its own branded experience, but runs on the same codebase and database — separated at the row level using PostgreSQL Row Level Security (RLS).

### Key Features

- **Multi-tenant**: One codebase serves unlimited schools
- **Role-based access**: 8 distinct roles (SUPER_ADMIN, SCHOOL_ADMIN, PRINCIPAL, TEACHER, ACCOUNTANT, STAFF, STUDENT, PARENT)
- **Complete school management**: Students, Teachers, Classes, Attendance, Exams, Fees, Admissions, Inventory, Timetable
- **White-labeling**: Each school has its own logo, colors, and branding
- **Public website**: Each school gets a public-facing website from the same app
- **Security-first**: RLS enforces tenant isolation at the database level; no frontend trust
- **Reports**: CSV export, printable report cards

---

## Architecture

```
Browser
   ↓
Cloudflare Pages (CDN + SPA hosting)
   ↓
React SPA (Vite build)
   ↓
Supabase (Auth + PostgreSQL + Storage + Edge Functions)
   ↓
PostgreSQL with Row Level Security
```

### Multi-Tenant Model

```
School A (school_id = UUID-A)
School B (school_id = UUID-B)
School C (school_id = UUID-C)

Every table has: school_id UUID NOT NULL
Every RLS policy filters by: school_id = get_user_school_id()
get_user_school_id() reads from profiles table server-side.
Frontend CANNOT forge school_id — RLS enforces at DB level.
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS, shadcn/ui |
| Routing | React Router DOM v6 |
| Data Fetching | TanStack Query v5 |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Supabase (PostgreSQL, Auth, Storage) |
| Server Functions | Supabase Edge Functions (Deno) |
| Hosting | Cloudflare Pages |

---

## Prerequisites

- Node.js v20+ (install from nodejs.org)
- npm v10+
- A Supabase account (supabase.com) — free tier works for development
- A Cloudflare account (cloudflare.com) — free for Pages
- Git

---

## Environment Setup

1. Copy the example env file:

```bash
cp .env.example .env.local
```

2. Fill in your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here
VITE_APP_URL=http://localhost:5173
VITE_APP_ENV=development
```

> **NEVER add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`** unless using it for local migration scripts only, and even then, never commit it to Git. Add it to `.gitignore` explicitly.

---

## Supabase Setup

### 1. Create a new Supabase project

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Note your **Project URL** and **anon key** from Settings → API

### 2. Get credentials

From your Supabase dashboard → Settings → API:
- `Project URL` → `VITE_SUPABASE_URL`
- `anon (public)` key → `VITE_SUPABASE_PUBLISHABLE_KEY`

### 3. Configure Auth

In Supabase Dashboard → Authentication → Settings:
- Enable Email provider
- Set **Site URL** to your app URL (e.g., `https://your-app.pages.dev`)
- Add redirect URLs for login callbacks

---

## Database Migrations

Run migrations in order from the Supabase SQL editor or using Supabase CLI.

### Option A: Supabase Dashboard (simplest)

1. Go to Supabase Dashboard → SQL Editor
2. Run each file in order:

```
supabase/migrations/001_initial_schema.sql
supabase/migrations/002_indexes.sql
supabase/migrations/003_functions.sql
supabase/migrations/004_rls_policies.sql
supabase/migrations/005_storage.sql
```

### Option B: Supabase CLI

```bash
npx supabase db push
```

Or with the CLI installed:
```bash
supabase db reset
```

---

## Seed Data

After migrations, seed demo data:

```sql
-- Run in Supabase SQL Editor
-- Copy and paste contents of supabase/seed.sql
```

The seed creates two demo schools:
- **Sunrise Valley Academy** (School A — Hyderabad, CBSE, Blue theme)
- **Greenwood International School** (School B — Bengaluru, ICSE, Green theme)

User accounts must be created through the onboarding wizard (see below), not from seed.sql, because Supabase Auth handles passwords.

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type check
npm run typecheck

# Lint
npm run lint

# Build for production
npm run build
```

The dev server runs at `http://localhost:5173`.

---

## School Onboarding

### Method 1: Super Admin Web Wizard (recommended)

1. Create a Super Admin account:
   - Go to Supabase Dashboard → Authentication → Users → Add user
   - Create user with email/password
   - In SQL editor, insert their profile:
   ```sql
   INSERT INTO profiles (id, full_name, email, role, status)
   VALUES (
     '<user-uuid-from-auth>',
     'Super Admin',
     'superadmin@schoolos.app',
     'SUPER_ADMIN',
     'ACTIVE'
   );
   ```

2. Log in at `/login`
3. Navigate to `/super-admin/schools/new`
4. Complete the 5-step wizard:
   - Step 1: School Information
   - Step 2: Principal & Admin Account
   - Step 3: Academic Setup (classes, sections, subjects)
   - Step 4: Branding (colors, logo)
   - Step 5: Review & Create

### Method 2: Onboarding Script (CLI)

```bash
# Create and fill a config file
cp school-config.example.json my-school-config.json
# Edit my-school-config.json with your school details

# Set environment variable (service role, NOT anon key)
export SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Run onboarding
npm run onboard-school -- ./my-school-config.json
```

The script will output:
```
✅ School created: <school-id>
✅ Academic year created
✅ 13 classes created
✅ 26 sections created
✅ 8 subjects created
✅ Admin invite sent to: admin@your-school.edu
📋 School slug: your-school-name
🔗 Access URL: https://your-app.pages.dev/dashboard
```

---

## User Roles

| Role | Access |
|------|--------|
| `SUPER_ADMIN` | All schools, full platform control |
| `SCHOOL_ADMIN` | Full control of their school |
| `PRINCIPAL` | Read/manage most school data |
| `TEACHER` | Assigned classes, attendance, marks |
| `ACCOUNTANT` | Fees and payments only |
| `STAFF` | Limited access per permissions |
| `STUDENT` | Own profile, marks, attendance, fees |
| `PARENT` | Linked children's data only |

Login redirects:
- `SUPER_ADMIN` → `/super-admin`
- `SCHOOL_ADMIN`, `PRINCIPAL` → `/dashboard`
- `TEACHER` → `/dashboard`
- `ACCOUNTANT` → `/fees`
- `STUDENT` → `/student`
- `PARENT` → `/parent`

---

## Multi-Tenant Security

### How it works

1. Every tenant-owned table has a `school_id` column
2. RLS is enabled on **every table**
3. Helper functions (`get_user_school_id()`, `get_user_role()`) read from the `profiles` table using `auth.uid()` — the server-validated user ID
4. All policies use these functions to enforce isolation
5. **Frontend cannot inject a different `school_id`** — the database ignores it

### Security guarantees

- School A users get `school_id = A` from the database, not from the request
- If a School A user sends a query with `school_id = B`, the RLS policy rejects it
- Students can only see their own marks (policy checks `student_id = current_user_student_id`)
- Parents can only see their linked children
- Teachers can only enter marks for assigned subjects

### What is never exposed to the frontend

- `SUPABASE_SERVICE_ROLE_KEY` — only used in Edge Functions and local scripts
- Other schools' data — RLS blocks it at the PostgreSQL level
- Other users' passwords — handled entirely by Supabase Auth

---

## Cloudflare Pages Deployment

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial SchoolOS deployment"
git remote add origin https://github.com/your-org/schoolos.git
git push -u origin main
```

### 2. Connect to Cloudflare Pages

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com) → Pages → Create a project
2. Connect your GitHub repository
3. Build settings:
   - **Framework preset**: Vite
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Node.js version**: 20

### 3. Add Environment Variables

In Cloudflare Pages → Settings → Environment Variables:

```
VITE_SUPABASE_URL = https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY = your-anon-key
VITE_APP_URL = https://your-app.pages.dev
VITE_APP_ENV = production
```

**Do NOT add `SUPABASE_SERVICE_ROLE_KEY` here.**

### 4. Deploy

Push to `main` branch triggers automatic deployment.

Preview deployments are created for every pull request.

### 5. Custom Domain (optional)

In Cloudflare Pages → Custom Domains → Add domain.

For multi-school subdomain support (future):
```
schoola.your-app.com → Cloudflare Pages
schoolb.your-app.com → Cloudflare Pages
```

The application reads the school from the URL slug, not the domain (for MVP). Full custom domain support can be added via Cloudflare Workers.

---

## Production Deployment Checklist

- [ ] All migrations run in production Supabase project
- [ ] RLS enabled on all tables (verify with `SELECT tablename FROM pg_tables WHERE rowsecurity = false`)
- [ ] Storage buckets created (`school-assets`, `student-documents`, `report-cards`)
- [ ] Supabase Auth site URL set to production domain
- [ ] Cloudflare Pages environment variables set
- [ ] `.env.local` is NOT committed to Git (check `.gitignore`)
- [ ] Super Admin account created
- [ ] First school onboarded via wizard
- [ ] Login tested for each role
- [ ] RLS isolation tested across two schools
- [ ] Build succeeds: `npm run build`
- [ ] No console errors in production build

---

## Demo Credentials

After running seed.sql and creating users via the Super Admin wizard:

| Role | Email | Password | School |
|------|-------|----------|--------|
| Super Admin | superadmin@schoolos.app | Set during setup | Platform-wide |
| School A Admin | admin@sunrise-valley.edu.in | Set via invite | Sunrise Valley Academy |
| School B Admin | admin@greenwood-intl.edu.in | Set via invite | Greenwood International |

> **Note**: Passwords are set via Supabase Auth invitations. Use the Super Admin wizard to generate invite links, or set passwords directly in the Supabase Dashboard → Authentication → Users.

---

## Troubleshooting

### "Missing Supabase environment variables"
- Ensure `.env.local` exists and has both `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`
- Variables must start with `VITE_` to be exposed to Vite

### "JWT expired" errors
- Supabase sessions auto-refresh. If you see this in development, hard-refresh the browser.

### Login redirects to wrong page
- Check that the `profiles` table has the correct `role` for the user
- The redirect logic reads `profile.role` from Supabase, not from localStorage

### RLS blocking valid queries
- Verify the user's `school_id` in the `profiles` table matches the data being queried
- Use Supabase Dashboard → Authentication → Users to check the user's auth.uid()
- Then check `SELECT * FROM profiles WHERE id = '<auth-uid>'`

### "Cannot read property of null" on dashboard
- Profile or school may not have loaded yet. The app shows loading skeletons during data fetch.
- If persistent, check that the profile was created in the `profiles` table after signup.

### Build fails with TypeScript errors
```bash
npm run typecheck
```
Fix all reported errors before deploying.

### Blank white page after deployment
- Check that `dist/_redirects` contains `/* /index.html 200`
- This is required for Cloudflare Pages to handle SPA routing

---

## Security Documentation

### Authentication Flow
1. User submits email/password on `/login`
2. Supabase Auth validates and returns a JWT
3. App fetches `profiles` record using `auth.uid()` (server-side from JWT)
4. Profile contains `school_id` and `role` — these are database values, not user-supplied
5. All subsequent queries are automatically scoped by RLS

### Service Role Key Protection
The service role key bypasses RLS. It is ONLY used:
- In Supabase Edge Functions (injected by Supabase, never in code)
- In local migration scripts (never committed to Git)
- NEVER in the browser bundle
- NEVER in Cloudflare Pages environment variables

### Data Isolation Verification
```sql
-- Verify RLS is enabled on all tables
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND rowsecurity = false;
-- Expected: 0 rows
```

---

## Architecture Documentation

### File Structure

```
src/
├── components/
│   ├── ui/              # shadcn/ui components
│   ├── DataTable.tsx    # Reusable table with pagination
│   └── DashboardStats.tsx
├── hooks/
│   ├── useAuth.ts       # Auth state hook
│   ├── useSchool.ts     # School data hooks
│   └── useToast.ts
├── layouts/
│   ├── AppLayout.tsx    # Authenticated app layout
│   ├── PublicLayout.tsx # Public website layout
│   └── SuperAdminLayout.tsx
├── lib/
│   ├── supabase.ts      # Supabase client
│   └── utils.ts         # Utility functions
├── pages/
│   ├── auth/            # Login, Forgot Password
│   ├── public/          # Public website pages
│   ├── dashboard/       # School dashboard
│   ├── students/        # Student management
│   ├── teachers/        # Teacher management
│   ├── academics/       # Classes, subjects
│   ├── attendance/      # Attendance marking/viewing
│   ├── exams/           # Exams, marks, report cards
│   ├── fees/            # Fee management
│   ├── admissions/      # Admission workflow
│   ├── inventory/       # Inventory management
│   ├── timetable/       # Timetable and announcements
│   ├── reports/         # Reports and exports
│   ├── settings/        # School settings
│   ├── student-portal/  # Student-facing portal
│   ├── parent-portal/   # Parent-facing portal
│   └── super-admin/     # Platform admin
├── routes/
│   └── index.tsx        # All routes with lazy loading
├── services/            # Supabase query functions
├── store/
│   └── auth.ts          # Zustand auth store
└── types/
    └── database.ts      # TypeScript types from DB schema

supabase/
├── migrations/          # SQL migration files (run in order)
├── functions/           # Edge Functions
├── tests/               # RLS test scripts
└── seed.sql             # Demo data

scripts/
└── onboard-school.ts    # School onboarding CLI

.github/
└── workflows/
    └── deploy.yml       # GitHub Actions CI/CD
```

---

*SchoolOS — Built with ❤️ for schools everywhere.*
