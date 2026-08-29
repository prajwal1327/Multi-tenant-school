-- ============================================================
-- SchoolOS: Fix Schema Gaps
-- Run this in Supabase SQL Editor
-- Adds missing columns + tables the frontend code expects
-- Safe to re-run: all DDL uses IF NOT EXISTS / IF EXISTS
-- ============================================================

-- ── schools: extra metadata columns ──────────────────────────
ALTER TABLE schools
  ADD COLUMN IF NOT EXISTS code TEXT,
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS principal_name TEXT,
  ADD COLUMN IF NOT EXISTS board TEXT,
  ADD COLUMN IF NOT EXISTS school_type TEXT,
  ADD COLUMN IF NOT EXISTS established_year INT,
  ADD COLUMN IF NOT EXISTS website TEXT,
  ADD COLUMN IF NOT EXISTS postal_code TEXT,
  ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb;

-- Drop the school_type check constraint (we use free-text, not enum)
ALTER TABLE schools DROP CONSTRAINT IF EXISTS schools_school_type_check;
ALTER TABLE schools DROP CONSTRAINT IF EXISTS schools_plan_check;

-- ── academic_years: status column ─────────────────────────────
ALTER TABLE academic_years
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';

-- ── profiles: phone number ────────────────────────────────────
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS phone TEXT;

-- ── teachers: auth user link + joining date ───────────────────
ALTER TABLE teachers
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS joining_date DATE,
  ADD COLUMN IF NOT EXISTS first_name TEXT,
  ADD COLUMN IF NOT EXISTS last_name TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT;

-- ── parents: auth user link ───────────────────────────────────
ALTER TABLE parents
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- ── students: extra fields ────────────────────────────────────
ALTER TABLE students
  ADD COLUMN IF NOT EXISTS middle_name TEXT,
  ADD COLUMN IF NOT EXISTS postal_code TEXT,
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- ── classes: academic year link ───────────────────────────────
ALTER TABLE classes
  ADD COLUMN IF NOT EXISTS academic_year_id UUID REFERENCES academic_years(id);

-- ── fee_structures: mandatory flag ───────────────────────────
ALTER TABLE fee_structures
  ADD COLUMN IF NOT EXISTS is_mandatory BOOLEAN DEFAULT true;

-- ── fee_payments: assignment link + reference + collector ─────
ALTER TABLE fee_payments
  ADD COLUMN IF NOT EXISTS fee_assignment_id UUID REFERENCES student_fee_assignments(id),
  ADD COLUMN IF NOT EXISTS reference_number TEXT,
  ADD COLUMN IF NOT EXISTS collected_by UUID REFERENCES auth.users(id);

-- ── teacher_assignments table ─────────────────────────────────
CREATE TABLE IF NOT EXISTS teacher_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id),
  academic_year_id UUID NOT NULL REFERENCES academic_years(id),
  teacher_id UUID NOT NULL REFERENCES teachers(id),
  class_id UUID NOT NULL REFERENCES classes(id),
  section_id UUID REFERENCES sections(id),
  subject_id UUID NOT NULL REFERENCES subjects(id),
  is_class_teacher BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE teacher_assignments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "school_isolation" ON teacher_assignments;
CREATE POLICY "school_isolation" ON teacher_assignments
  USING (school_id = get_user_school_id() OR is_super_admin());

-- ── inventory_transactions table ──────────────────────────────
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id),
  item_id UUID NOT NULL REFERENCES inventory_items(id),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('IN','OUT','ADJUSTMENT')),
  quantity INT NOT NULL,
  notes TEXT,
  transacted_by UUID REFERENCES auth.users(id),
  transacted_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "school_isolation" ON inventory_transactions;
CREATE POLICY "school_isolation" ON inventory_transactions
  USING (school_id = get_user_school_id() OR is_super_admin());

-- ── documents table ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id),
  student_id UUID REFERENCES students(id),
  teacher_id UUID REFERENCES teachers(id),
  name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  document_type TEXT,
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "school_isolation" ON documents;
CREATE POLICY "school_isolation" ON documents
  USING (school_id = get_user_school_id() OR is_super_admin());

-- ── school_domains table ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS school_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id),
  domain TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE school_domains ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public_read" ON school_domains;
CREATE POLICY "public_read" ON school_domains FOR SELECT USING (true);

-- ── admissions/applications table ────────────────────────────
CREATE TABLE IF NOT EXISTS admissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id),
  academic_year_id UUID REFERENCES academic_years(id),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  date_of_birth DATE,
  gender TEXT,
  applying_for_class TEXT,
  father_name TEXT,
  mother_name TEXT,
  parent_phone TEXT,
  parent_email TEXT,
  address TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','REVIEW','ACCEPTED','REJECTED','ENROLLED')),
  notes TEXT,
  applied_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE admissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "school_isolation" ON admissions;
CREATE POLICY "school_isolation" ON admissions
  USING (school_id = get_user_school_id() OR is_super_admin());

-- ── announcements: published + audience columns ───────────────
ALTER TABLE announcements
  ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS audience TEXT DEFAULT 'ALL',
  ADD COLUMN IF NOT EXISTS publish_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS expiry_date TIMESTAMPTZ;

-- Mark existing announcements as published
UPDATE announcements SET published = true WHERE published IS NULL;

-- ── audit_logs table ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id),
  user_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "super_admin_all" ON audit_logs;
CREATE POLICY "super_admin_all" ON audit_logs USING (is_super_admin());
DROP POLICY IF EXISTS "school_read" ON audit_logs;
CREATE POLICY "school_read" ON audit_logs FOR SELECT
  USING (school_id = get_user_school_id());
CREATE INDEX IF NOT EXISTS audit_logs_school_id_idx ON audit_logs(school_id);
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs(created_at DESC);

-- ── unique constraints for upserts ───────────────────────────
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'exam_subjects_exam_subject_class_unique'
  ) THEN
    ALTER TABLE exam_subjects ADD CONSTRAINT exam_subjects_exam_subject_class_unique
      UNIQUE (exam_id, subject_id, class_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'marks_student_exam_subject_unique'
  ) THEN
    ALTER TABLE marks ADD CONSTRAINT marks_student_exam_subject_unique
      UNIQUE (school_id, exam_id, exam_subject_id, student_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'attendance_unique_per_day'
  ) THEN
    ALTER TABLE attendance ADD CONSTRAINT attendance_unique_per_day
      UNIQUE (school_id, student_id, class_id, section_id, attendance_date);
  END IF;
END $$;

-- ── indexes for portal user lookups ──────────────────────────
CREATE INDEX IF NOT EXISTS students_user_id_idx ON students(user_id);
CREATE INDEX IF NOT EXISTS teachers_user_id_idx ON teachers(user_id);
CREATE INDEX IF NOT EXISTS parents_user_id_idx ON parents(user_id);

-- ── Demo data: link auth user to demo student ─────────────────
UPDATE students
SET user_id = '20bb06c9-90d0-497c-a81b-e263f3917cd6'
WHERE id = 'aaaaaaaa-0000-0000-0000-000000000051';

-- ── Demo school: add missing metadata ────────────────────────
UPDATE schools
SET code = 'DEMO01', principal_name = 'Dr. A. Kumar', board = 'CBSE',
    school_type = 'Secondary', established_year = 2005
WHERE id = 'aaaaaaaa-0000-0000-0000-000000000001';
