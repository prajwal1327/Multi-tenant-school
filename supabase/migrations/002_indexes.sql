-- ============================================================
-- SchoolOS: Performance Indexes
-- ============================================================

-- Schools
CREATE INDEX IF NOT EXISTS idx_schools_status ON schools(status);
CREATE INDEX IF NOT EXISTS idx_schools_code ON schools(code);
CREATE INDEX IF NOT EXISTS idx_schools_slug ON schools(slug);

-- School Domains
CREATE INDEX IF NOT EXISTS idx_school_domains_school_id ON school_domains(school_id);
CREATE INDEX IF NOT EXISTS idx_school_domains_domain ON school_domains(domain);

-- Profiles
CREATE INDEX IF NOT EXISTS idx_profiles_school_id ON profiles(school_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(status);

-- Academic Years
CREATE INDEX IF NOT EXISTS idx_academic_years_school_id ON academic_years(school_id);
CREATE INDEX IF NOT EXISTS idx_academic_years_is_current ON academic_years(school_id, is_current);

-- Students
CREATE INDEX IF NOT EXISTS idx_students_school_id ON students(school_id);
CREATE INDEX IF NOT EXISTS idx_students_admission_number ON students(school_id, admission_number);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(school_id, status);
CREATE INDEX IF NOT EXISTS idx_students_name ON students(school_id, first_name, last_name);

-- Parents
CREATE INDEX IF NOT EXISTS idx_parents_school_id ON parents(school_id);
CREATE INDEX IF NOT EXISTS idx_parents_user_id ON parents(user_id);

-- Student Parents
CREATE INDEX IF NOT EXISTS idx_student_parents_student_id ON student_parents(student_id);
CREATE INDEX IF NOT EXISTS idx_student_parents_parent_id ON student_parents(parent_id);

-- Teachers
CREATE INDEX IF NOT EXISTS idx_teachers_school_id ON teachers(school_id);
CREATE INDEX IF NOT EXISTS idx_teachers_user_id ON teachers(user_id);
CREATE INDEX IF NOT EXISTS idx_teachers_employee_id ON teachers(school_id, employee_id);
CREATE INDEX IF NOT EXISTS idx_teachers_status ON teachers(school_id, status);

-- Classes
CREATE INDEX IF NOT EXISTS idx_classes_school_id ON classes(school_id);
CREATE INDEX IF NOT EXISTS idx_classes_academic_year_id ON classes(academic_year_id);

-- Sections
CREATE INDEX IF NOT EXISTS idx_sections_school_id ON sections(school_id);
CREATE INDEX IF NOT EXISTS idx_sections_class_id ON sections(class_id);

-- Student Enrollments
CREATE INDEX IF NOT EXISTS idx_enrollments_school_id ON student_enrollments(school_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON student_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_class_id ON student_enrollments(class_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_section_id ON student_enrollments(section_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_academic_year_id ON student_enrollments(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON student_enrollments(school_id, status);

-- Subjects
CREATE INDEX IF NOT EXISTS idx_subjects_school_id ON subjects(school_id);

-- Teacher Assignments
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_school_id ON teacher_assignments(school_id);
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_teacher_id ON teacher_assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_class_id ON teacher_assignments(class_id);
CREATE INDEX IF NOT EXISTS idx_teacher_assignments_academic_year ON teacher_assignments(academic_year_id);

-- Exams
CREATE INDEX IF NOT EXISTS idx_exams_school_id ON exams(school_id);
CREATE INDEX IF NOT EXISTS idx_exams_academic_year_id ON exams(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_exams_status ON exams(school_id, status);

-- Exam Subjects
CREATE INDEX IF NOT EXISTS idx_exam_subjects_school_id ON exam_subjects(school_id);
CREATE INDEX IF NOT EXISTS idx_exam_subjects_exam_id ON exam_subjects(exam_id);

-- Marks
CREATE INDEX IF NOT EXISTS idx_marks_school_id ON marks(school_id);
CREATE INDEX IF NOT EXISTS idx_marks_exam_id ON marks(exam_id);
CREATE INDEX IF NOT EXISTS idx_marks_student_id ON marks(student_id);
CREATE INDEX IF NOT EXISTS idx_marks_exam_subject_id ON marks(exam_subject_id);

-- Attendance
CREATE INDEX IF NOT EXISTS idx_attendance_school_id ON attendance(school_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student_id ON attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(school_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_class_section ON attendance(class_id, section_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_attendance_academic_year ON attendance(academic_year_id);

-- Fee Structures
CREATE INDEX IF NOT EXISTS idx_fee_structures_school_id ON fee_structures(school_id);
CREATE INDEX IF NOT EXISTS idx_fee_structures_academic_year ON fee_structures(academic_year_id);

-- Student Fee Assignments
CREATE INDEX IF NOT EXISTS idx_sfa_school_id ON student_fee_assignments(school_id);
CREATE INDEX IF NOT EXISTS idx_sfa_student_id ON student_fee_assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_sfa_status ON student_fee_assignments(school_id, status);

-- Fee Payments
CREATE INDEX IF NOT EXISTS idx_fee_payments_school_id ON fee_payments(school_id);
CREATE INDEX IF NOT EXISTS idx_fee_payments_student_id ON fee_payments(student_id);
CREATE INDEX IF NOT EXISTS idx_fee_payments_date ON fee_payments(school_id, payment_date);
CREATE INDEX IF NOT EXISTS idx_fee_payments_receipt ON fee_payments(school_id, receipt_number);

-- Admissions
CREATE INDEX IF NOT EXISTS idx_admissions_school_id ON admissions(school_id);
CREATE INDEX IF NOT EXISTS idx_admissions_status ON admissions(school_id, status);
CREATE INDEX IF NOT EXISTS idx_admissions_academic_year ON admissions(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_admissions_created_at ON admissions(school_id, created_at DESC);

-- Inventory
CREATE INDEX IF NOT EXISTS idx_inventory_items_school_id ON inventory_items(school_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_category ON inventory_items(category_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_status ON inventory_items(school_id, status);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_school_id ON inventory_transactions(school_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_item_id ON inventory_transactions(item_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_date ON inventory_transactions(school_id, transaction_date DESC);

-- Announcements
CREATE INDEX IF NOT EXISTS idx_announcements_school_id ON announcements(school_id);
CREATE INDEX IF NOT EXISTS idx_announcements_audience ON announcements(school_id, audience);
CREATE INDEX IF NOT EXISTS idx_announcements_published ON announcements(school_id, published, publish_date);

-- Documents
CREATE INDEX IF NOT EXISTS idx_documents_school_id ON documents(school_id);
CREATE INDEX IF NOT EXISTS idx_documents_student_id ON documents(student_id);

-- Timetables
CREATE INDEX IF NOT EXISTS idx_timetables_school_id ON timetables(school_id);
CREATE INDEX IF NOT EXISTS idx_timetables_class_section ON timetables(class_id, section_id);
CREATE INDEX IF NOT EXISTS idx_timetables_teacher_id ON timetables(teacher_id);

-- Notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_school_id ON notifications(school_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- Audit Logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_school_id ON audit_logs(school_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(school_id, created_at DESC);
