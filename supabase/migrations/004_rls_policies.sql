-- ============================================================
-- SchoolOS: Row Level Security Policies
-- CRITICAL: This enforces multi-tenant isolation at database level
-- ============================================================

-- Enable RLS on all tenant-owned tables
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_structures ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_fee_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE admissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- SCHOOLS TABLE
-- ============================================================
-- Super admins see all schools
-- School members see only their school
CREATE POLICY "super_admin_all_schools" ON schools
  FOR ALL USING (is_super_admin());

CREATE POLICY "school_member_view_own" ON schools
  FOR SELECT USING (id = get_user_school_id());

CREATE POLICY "school_admin_update_own" ON schools
  FOR UPDATE USING (
    id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

-- ============================================================
-- SCHOOL DOMAINS
-- ============================================================
CREATE POLICY "super_admin_all_domains" ON school_domains
  FOR ALL USING (is_super_admin());

CREATE POLICY "school_member_view_domain" ON school_domains
  FOR SELECT USING (school_id = get_user_school_id());

-- ============================================================
-- PROFILES
-- ============================================================
-- Users can read their own profile
CREATE POLICY "users_read_own_profile" ON profiles
  FOR SELECT USING (id = auth.uid());

-- Users can update their own profile (except role/school_id)
CREATE POLICY "users_update_own_profile" ON profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT role FROM profiles WHERE id = auth.uid())
    AND school_id = (SELECT school_id FROM profiles WHERE id = auth.uid())
  );

-- School admins/principals can view all profiles in their school
CREATE POLICY "admin_view_school_profiles" ON profiles
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STAFF')
  );

-- Super admins can manage all profiles
CREATE POLICY "super_admin_all_profiles" ON profiles
  FOR ALL USING (is_super_admin());

-- Service role (edge functions) can insert profiles for user creation
CREATE POLICY "service_role_insert_profiles" ON profiles
  FOR INSERT WITH CHECK (true);

-- ============================================================
-- ACADEMIC YEARS
-- ============================================================
CREATE POLICY "school_members_read_academic_years" ON academic_years
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_academic_years" ON academic_years
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_academic_years" ON academic_years
  FOR ALL USING (is_super_admin());

-- ============================================================
-- STUDENTS
-- ============================================================
-- School staff can see all students in their school
CREATE POLICY "school_staff_view_students" ON students
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STAFF')
  );

-- Students can see only their own record
CREATE POLICY "student_view_own" ON students
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'STUDENT'
    AND id = (
      SELECT se.student_id FROM student_enrollments se
      JOIN profiles p ON p.id = auth.uid()
      WHERE se.student_id = students.id
      LIMIT 1
    )
  );

-- Parents can see their linked children
CREATE POLICY "parent_view_linked_students" ON students
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'PARENT'
    AND id IN (
      SELECT sp.student_id FROM student_parents sp
      JOIN parents par ON par.id = sp.parent_id
      WHERE par.user_id = auth.uid()
    )
  );

-- Admin can manage students
CREATE POLICY "admin_manage_students" ON students
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_students" ON students
  FOR ALL USING (is_super_admin());

-- ============================================================
-- PARENTS
-- ============================================================
CREATE POLICY "school_staff_view_parents" ON parents
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STAFF')
  );

CREATE POLICY "parent_view_own" ON parents
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "admin_manage_parents" ON parents
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_parents" ON parents
  FOR ALL USING (is_super_admin());

-- ============================================================
-- STUDENT_PARENTS
-- ============================================================
CREATE POLICY "school_staff_view_student_parents" ON student_parents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM students s
      WHERE s.id = student_parents.student_id
        AND s.school_id = get_user_school_id()
    )
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STAFF')
  );

CREATE POLICY "parent_view_own_links" ON student_parents
  FOR SELECT USING (
    parent_id IN (SELECT id FROM parents WHERE user_id = auth.uid())
  );

CREATE POLICY "admin_manage_student_parents" ON student_parents
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM students s
      WHERE s.id = student_parents.student_id
        AND s.school_id = get_user_school_id()
    )
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

-- ============================================================
-- TEACHERS
-- ============================================================
CREATE POLICY "school_members_view_teachers" ON teachers
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_teachers" ON teachers
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_teachers" ON teachers
  FOR ALL USING (is_super_admin());

-- ============================================================
-- CLASSES
-- ============================================================
CREATE POLICY "school_members_view_classes" ON classes
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_classes" ON classes
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_classes" ON classes
  FOR ALL USING (is_super_admin());

-- ============================================================
-- SECTIONS
-- ============================================================
CREATE POLICY "school_members_view_sections" ON sections
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_sections" ON sections
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_sections" ON sections
  FOR ALL USING (is_super_admin());

-- ============================================================
-- STUDENT ENROLLMENTS
-- ============================================================
CREATE POLICY "school_staff_view_enrollments" ON student_enrollments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STAFF')
  );

-- Teachers see only their assigned class enrollments
CREATE POLICY "teacher_view_assigned_enrollments" ON student_enrollments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'TEACHER'
    AND section_id IN (
      SELECT ta.section_id FROM teacher_assignments ta
      JOIN teachers t ON t.id = ta.teacher_id
      WHERE t.user_id = auth.uid()
    )
  );

-- Students see own enrollment
CREATE POLICY "student_view_own_enrollment" ON student_enrollments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND student_id IN (
      SELECT s.id FROM students s
      JOIN student_parents sp ON sp.student_id = s.id
      JOIN parents p ON p.id = sp.parent_id
      WHERE p.user_id = auth.uid()
        OR (
          get_user_role() = 'STUDENT'
        )
    )
  );

CREATE POLICY "admin_manage_enrollments" ON student_enrollments
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_enrollments" ON student_enrollments
  FOR ALL USING (is_super_admin());

-- ============================================================
-- SUBJECTS
-- ============================================================
CREATE POLICY "school_members_view_subjects" ON subjects
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_subjects" ON subjects
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_subjects" ON subjects
  FOR ALL USING (is_super_admin());

-- ============================================================
-- TEACHER ASSIGNMENTS
-- ============================================================
CREATE POLICY "school_staff_view_assignments" ON teacher_assignments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'STAFF')
  );

CREATE POLICY "teacher_view_own_assignments" ON teacher_assignments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND teacher_id IN (SELECT id FROM teachers WHERE user_id = auth.uid())
  );

CREATE POLICY "admin_manage_assignments" ON teacher_assignments
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_assignments" ON teacher_assignments
  FOR ALL USING (is_super_admin());

-- ============================================================
-- EXAMS
-- ============================================================
CREATE POLICY "school_members_view_exams" ON exams
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_exams" ON exams
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_exams" ON exams
  FOR ALL USING (is_super_admin());

-- ============================================================
-- EXAM SUBJECTS
-- ============================================================
CREATE POLICY "school_members_view_exam_subjects" ON exam_subjects
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_exam_subjects" ON exam_subjects
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_exam_subjects" ON exam_subjects
  FOR ALL USING (is_super_admin());

-- ============================================================
-- MARKS
-- ============================================================
-- Teachers can enter/update marks for assigned subjects
CREATE POLICY "teacher_manage_assigned_marks" ON marks
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'TEACHER'
    AND exam_subject_id IN (
      SELECT es.id FROM exam_subjects es
      JOIN teacher_assignments ta ON ta.subject_id = es.subject_id AND ta.class_id = es.class_id
      JOIN teachers t ON t.id = ta.teacher_id
      WHERE t.user_id = auth.uid()
    )
  );

-- Admin/Principal can manage all marks
CREATE POLICY "admin_manage_all_marks" ON marks
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

-- Students can see only their own marks
CREATE POLICY "student_view_own_marks" ON marks
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'STUDENT'
    AND student_id IN (
      SELECT se.student_id FROM student_enrollments se
      JOIN profiles p ON p.id = auth.uid()
      WHERE p.school_id = se.school_id
        AND p.role = 'STUDENT'
      LIMIT 1
    )
  );

-- Parents can see marks of their linked children
CREATE POLICY "parent_view_linked_marks" ON marks
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'PARENT'
    AND student_id IN (
      SELECT sp.student_id FROM student_parents sp
      JOIN parents par ON par.id = sp.parent_id
      WHERE par.user_id = auth.uid()
    )
  );

CREATE POLICY "super_admin_all_marks" ON marks
  FOR ALL USING (is_super_admin());

-- ============================================================
-- ATTENDANCE
-- ============================================================
-- Teachers can mark attendance for assigned sections
CREATE POLICY "teacher_manage_attendance" ON attendance
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'TEACHER'
    AND section_id IN (
      SELECT ta.section_id FROM teacher_assignments ta
      JOIN teachers t ON t.id = ta.teacher_id
      WHERE t.user_id = auth.uid()
    )
  );

-- Admin/Principal manage all attendance
CREATE POLICY "admin_manage_attendance" ON attendance
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

-- Students see own attendance
CREATE POLICY "student_view_own_attendance" ON attendance
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'STUDENT'
    AND student_id IN (
      SELECT se.student_id FROM student_enrollments se
      JOIN profiles p ON p.id = auth.uid()
      WHERE p.school_id = se.school_id AND p.role = 'STUDENT'
      LIMIT 1
    )
  );

-- Parents see attendance of linked children
CREATE POLICY "parent_view_linked_attendance" ON attendance
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'PARENT'
    AND student_id IN (
      SELECT sp.student_id FROM student_parents sp
      JOIN parents par ON par.id = sp.parent_id
      WHERE par.user_id = auth.uid()
    )
  );

CREATE POLICY "super_admin_all_attendance" ON attendance
  FOR ALL USING (is_super_admin());

-- ============================================================
-- FEE STRUCTURES
-- ============================================================
CREATE POLICY "school_members_view_fee_structures" ON fee_structures
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_fee_structures" ON fee_structures
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT')
  );

CREATE POLICY "super_admin_all_fee_structures" ON fee_structures
  FOR ALL USING (is_super_admin());

-- ============================================================
-- STUDENT FEE ASSIGNMENTS
-- ============================================================
CREATE POLICY "staff_view_fee_assignments" ON student_fee_assignments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT', 'STAFF')
  );

CREATE POLICY "student_view_own_fees" ON student_fee_assignments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'STUDENT'
    AND student_id IN (
      SELECT se.student_id FROM student_enrollments se
      JOIN profiles p ON p.id = auth.uid()
      WHERE p.school_id = se.school_id AND p.role = 'STUDENT'
      LIMIT 1
    )
  );

CREATE POLICY "parent_view_linked_fees" ON student_fee_assignments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'PARENT'
    AND student_id IN (
      SELECT sp.student_id FROM student_parents sp
      JOIN parents par ON par.id = sp.parent_id
      WHERE par.user_id = auth.uid()
    )
  );

CREATE POLICY "accountant_manage_fee_assignments" ON student_fee_assignments
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT')
  );

CREATE POLICY "super_admin_all_fee_assignments" ON student_fee_assignments
  FOR ALL USING (is_super_admin());

-- ============================================================
-- FEE PAYMENTS
-- ============================================================
CREATE POLICY "staff_view_fee_payments" ON fee_payments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT', 'STAFF')
  );

CREATE POLICY "student_view_own_payments" ON fee_payments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'STUDENT'
    AND student_id IN (
      SELECT se.student_id FROM student_enrollments se
      JOIN profiles p ON p.id = auth.uid()
      WHERE p.school_id = se.school_id AND p.role = 'STUDENT'
      LIMIT 1
    )
  );

CREATE POLICY "parent_view_linked_payments" ON fee_payments
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() = 'PARENT'
    AND student_id IN (
      SELECT sp.student_id FROM student_parents sp
      JOIN parents par ON par.id = sp.parent_id
      WHERE par.user_id = auth.uid()
    )
  );

CREATE POLICY "accountant_manage_payments" ON fee_payments
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT')
  );

CREATE POLICY "super_admin_all_payments" ON fee_payments
  FOR ALL USING (is_super_admin());

-- ============================================================
-- ADMISSIONS
-- ============================================================
CREATE POLICY "staff_manage_admissions" ON admissions
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'STAFF')
  );

-- Allow public INSERT for applying (no auth required for admission form)
CREATE POLICY "public_submit_admission" ON admissions
  FOR INSERT WITH CHECK (true);

CREATE POLICY "super_admin_all_admissions" ON admissions
  FOR ALL USING (is_super_admin());

-- ============================================================
-- INVENTORY
-- ============================================================
CREATE POLICY "school_members_view_inventory_categories" ON inventory_categories
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_inventory_categories" ON inventory_categories
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'STAFF')
  );

CREATE POLICY "school_members_view_inventory_items" ON inventory_items
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_inventory_items" ON inventory_items
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'STAFF')
  );

CREATE POLICY "school_members_view_inventory_transactions" ON inventory_transactions
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_inventory_transactions" ON inventory_transactions
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'STAFF')
  );

CREATE POLICY "super_admin_all_inventory" ON inventory_categories
  FOR ALL USING (is_super_admin());

-- ============================================================
-- ANNOUNCEMENTS
-- ============================================================
-- Admin creates announcements
CREATE POLICY "admin_manage_announcements" ON announcements
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER')
  );

-- All school members see published announcements targeted to them
CREATE POLICY "members_view_announcements" ON announcements
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND published = TRUE
    AND (audience = 'ALL'
      OR (audience = 'TEACHERS' AND get_user_role() IN ('TEACHER', 'PRINCIPAL', 'SCHOOL_ADMIN'))
      OR (audience = 'STUDENTS' AND get_user_role() = 'STUDENT')
      OR (audience = 'PARENTS' AND get_user_role() = 'PARENT')
      OR (audience = 'STAFF' AND get_user_role() = 'STAFF')
    )
  );

CREATE POLICY "super_admin_all_announcements" ON announcements
  FOR ALL USING (is_super_admin());

-- ============================================================
-- DOCUMENTS
-- ============================================================
CREATE POLICY "staff_view_documents" ON documents
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'STAFF')
  );

CREATE POLICY "admin_manage_documents" ON documents
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_documents" ON documents
  FOR ALL USING (is_super_admin());

-- ============================================================
-- TIMETABLES
-- ============================================================
CREATE POLICY "school_members_view_timetables" ON timetables
  FOR SELECT USING (school_id = get_user_school_id());

CREATE POLICY "admin_manage_timetables" ON timetables
  FOR ALL USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "super_admin_all_timetables" ON timetables
  FOR ALL USING (is_super_admin());

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE POLICY "users_read_own_notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid() AND school_id = get_user_school_id());

CREATE POLICY "users_update_own_notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "admin_create_notifications" ON notifications
  FOR INSERT WITH CHECK (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER')
  );

-- ============================================================
-- AUDIT LOGS
-- ============================================================
-- Audit logs are append-only (insert only, no update/delete)
CREATE POLICY "school_admin_view_audit_logs" ON audit_logs
  FOR SELECT USING (
    school_id = get_user_school_id()
    AND get_user_role() IN ('SCHOOL_ADMIN', 'PRINCIPAL')
  );

CREATE POLICY "insert_audit_logs" ON audit_logs
  FOR INSERT WITH CHECK (
    school_id = get_user_school_id() OR is_super_admin()
  );

CREATE POLICY "super_admin_view_all_audit_logs" ON audit_logs
  FOR SELECT USING (is_super_admin());
