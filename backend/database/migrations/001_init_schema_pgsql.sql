-- Agnes CRT Training & LMS Platform - PostgreSQL (Neon) Schema
-- Run in Neon SQL Editor on database: neondb, schema: public

-- 1. PLATFORM AND TENANCY
CREATE TABLE colleges (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) NULL,
    email VARCHAR(190) NOT NULL,
    phone VARCHAR(30) NULL,
    address TEXT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','expired','archived')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    deleted_at TIMESTAMP NULL
);

CREATE TABLE plans (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    default_student_quota INT NOT NULL DEFAULT 500,
    default_faculty_quota INT NOT NULL DEFAULT 50,
    default_admin_quota INT NOT NULL DEFAULT 5,
    price_monthly NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE subscriptions (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    plan_id BIGINT NOT NULL REFERENCES plans(id),
    starts_at DATE NOT NULL,
    ends_at DATE NOT NULL,
    grace_until DATE NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','grace','expired','suspended','cancelled')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    deleted_at TIMESTAMP NULL
);
CREATE INDEX idx_subscriptions_college ON subscriptions(college_id, status);

CREATE TABLE license_quotas (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL UNIQUE REFERENCES colleges(id),
    max_students INT NOT NULL DEFAULT 500,
    max_faculty INT NOT NULL DEFAULT 50,
    max_admins INT NOT NULL DEFAULT 5,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','locked')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NULL
);

CREATE TABLE platform_settings (
    id BIGSERIAL PRIMARY KEY,
    setting_key VARCHAR(120) NOT NULL UNIQUE,
    setting_value TEXT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. IDENTITY AND RBAC
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NULL REFERENCES colleges(id),
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(190) NOT NULL,
    phone VARCHAR(30) NULL,
    user_type VARCHAR(20) NOT NULL CHECK (user_type IN ('super_admin','college_admin','hod','faculty','student')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','suspended')),
    last_login_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    deleted_at TIMESTAMP NULL
);
CREATE INDEX idx_users_college_type ON users(college_id, user_type, status);

CREATE TABLE roles (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(60) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    scope VARCHAR(20) NOT NULL CHECK (scope IN ('platform','tenant','department','assigned','own')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE permissions (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(100) NOT NULL UNIQUE,
    module VARCHAR(60) NOT NULL,
    description VARCHAR(255) NOT NULL
);

CREATE TABLE role_permissions (
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    access_level CHAR(1) NOT NULL CHECK (access_level IN ('F','S','R')),
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE sessions (
    id VARCHAR(128) PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    college_id BIGINT NULL,
    ip_address VARCHAR(45) NULL,
    user_agent VARCHAR(255) NULL,
    payload TEXT NOT NULL,
    last_activity INT NOT NULL
);

-- 3. PROFILES
CREATE TABLE student_profiles (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id),
    roll_number VARCHAR(60) NOT NULL,
    backlogs_count SMALLINT NOT NULL DEFAULT 0,
    cgpa NUMERIC(4,2) NULL,
    graduation_year SMALLINT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    deleted_at TIMESTAMP NULL,
    UNIQUE (college_id, roll_number)
);

CREATE TABLE faculty_profiles (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id),
    employee_id VARCHAR(60) NOT NULL,
    qualification VARCHAR(190) NULL,
    specialization VARCHAR(190) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    deleted_at TIMESTAMP NULL,
    UNIQUE (college_id, employee_id)
);

-- 4. ACADEMICS
CREATE TABLE academic_years (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    name VARCHAR(50) NOT NULL,
    starts_at DATE NOT NULL,
    ends_at DATE NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    deleted_at TIMESTAMP NULL,
    UNIQUE (college_id, name)
);

CREATE TABLE batches (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    academic_year_id BIGINT NOT NULL REFERENCES academic_years(id),
    name VARCHAR(120) NOT NULL,
    capacity INT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    deleted_at TIMESTAMP NULL
);

-- 5. CURRICULUM, ASSESSMENTS, ATTENDANCE, AUDIT
CREATE TABLE courses (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    code VARCHAR(60) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT NULL,
    deleted_at TIMESTAMP NULL,
    UNIQUE (college_id, code)
);

CREATE TABLE materials (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    lesson_id BIGINT NULL,
    title VARCHAR(200) NOT NULL,
    material_type VARCHAR(20) NOT NULL,
    file_path VARCHAR(500) NULL,
    external_url VARCHAR(500) NULL,
    created_by BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL
);

CREATE TABLE assessments (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    course_id BIGINT NULL,
    title VARCHAR(200) NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 60,
    max_attempts SMALLINT NOT NULL DEFAULT 1,
    randomize_questions BOOLEAN NOT NULL DEFAULT TRUE,
    starts_at TIMESTAMP NULL,
    ends_at TIMESTAMP NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    created_by BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL
);

CREATE TABLE results (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    attempt_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    assessment_id BIGINT NOT NULL,
    total_marks NUMERIC(8,2) NOT NULL DEFAULT 0.00,
    obtained_marks NUMERIC(8,2) NOT NULL DEFAULT 0.00,
    is_released BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (college_id, attempt_id)
);

CREATE TABLE result_releases (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    assessment_id BIGINT NOT NULL,
    released_by BIGINT NOT NULL,
    released_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (college_id, assessment_id)
);

CREATE TABLE attendance (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NOT NULL REFERENCES colleges(id),
    session_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('present','absent','late','leave')),
    marked_by BIGINT NOT NULL,
    marked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (college_id, session_id, student_id)
);

CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    college_id BIGINT NULL,
    actor_user_id BIGINT NULL,
    action_type VARCHAR(100) NOT NULL,
    target_table VARCHAR(80) NULL,
    target_record_id BIGINT NULL,
    metadata_json TEXT NULL,
    ip_address VARCHAR(45) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_audit_college ON audit_logs(college_id, created_at);
