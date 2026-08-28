-- ============================================================
-- SchoolOS: Supabase Storage Buckets & Policies
-- ============================================================

-- Create storage buckets
-- Run this in the Supabase Dashboard > Storage, or via the CLI

-- school-assets: Logos, favicons (semi-public, readable by anyone)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'school-assets',
  'school-assets',
  true,
  5242880, -- 5MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif', 'image/x-icon']
) ON CONFLICT (id) DO NOTHING;

-- student-documents: Private, sensitive documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'student-documents',
  'student-documents',
  false,
  10485760, -- 10MB
  ARRAY['image/jpeg', 'image/png', 'application/pdf', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- report-cards: Private, generated PDFs
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'report-cards',
  'report-cards',
  false,
  10485760,
  ARRAY['application/pdf']
) ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- Storage RLS Policies
-- ============================================================

-- school-assets: Anyone can view, only admin can upload
CREATE POLICY "Public can view school assets" ON storage.objects
  FOR SELECT USING (bucket_id = 'school-assets');

CREATE POLICY "Admins can upload school assets" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'school-assets'
    AND (is_super_admin() OR get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL'))
  );

CREATE POLICY "Admins can update school assets" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'school-assets'
    AND (is_super_admin() OR get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL'))
  );

-- student-documents: School staff can manage, students/parents can view own
CREATE POLICY "Staff can view student documents" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'student-documents'
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STAFF')
  );

CREATE POLICY "Staff can upload student documents" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'student-documents'
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'STAFF')
  );

CREATE POLICY "Staff can delete student documents" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'student-documents'
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

-- report-cards
CREATE POLICY "School members can view report cards" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'report-cards'
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STUDENT', 'PARENT')
  );

CREATE POLICY "Admins can upload report cards" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'report-cards'
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );
