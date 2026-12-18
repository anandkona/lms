-- Student login by roll number: one-time codes, failed-attempt log, and one roll number per college. Only adds things.
BEGIN;
CREATE TABLE IF NOT EXISTS auth_otps (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    purpose VARCHAR(12) NOT NULL,          -- 'activate' or 'reset'
    otp_hash VARCHAR(255) NOT NULL,        -- the code is never stored as typed
    token_hash CHAR(64),                   -- activation link (sha-256)
    attempts INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_auth_otps_user ON auth_otps(user_id, purpose, created_at);
CREATE INDEX IF NOT EXISTS idx_auth_otps_token ON auth_otps(token_hash);
CREATE TABLE IF NOT EXISTS auth_failures (id BIGSERIAL PRIMARY KEY, login_key VARCHAR(120) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_auth_failures_key ON auth_failures(login_key, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_student_roll ON users (college_id, lower(btrim(roll_number)))
    WHERE user_type = 'student' AND deleted_at IS NULL AND btrim(coalesce(roll_number, '')) <> '';
COMMIT;
