<?php
declare(strict_types=1);

use App\Controllers\Api\AcademicController;
use App\Controllers\Api\AiController;
use App\Controllers\Api\AssessmentController;
use App\Controllers\Api\AssignmentController;
use App\Controllers\Api\AttendanceController;
use App\Controllers\Api\AuthController;
use App\Controllers\Api\CertificateController;
use App\Controllers\Api\CollegeController;
use App\Controllers\Api\CourseController;
use App\Controllers\Api\CrtController;
use App\Controllers\Api\DataController;
use App\Controllers\Api\FileController;
use App\Controllers\Api\NotificationController;
use App\Controllers\Api\QuestionBankController;
use App\Controllers\Api\RbacController;
use App\Controllers\Api\ReadinessController;
use App\Controllers\Api\ReportController;
use App\Controllers\Api\MailController;
use App\Controllers\Api\PasswordRecoveryController;
use App\Controllers\Api\StudentAuthController;
use App\Controllers\Api\SuperAdminController;
use App\Core\Router;
use App\Middleware\AuthMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Middleware\RbacMiddleware;
use App\Middleware\SubscriptionMiddleware;
use App\Middleware\TenantMiddleware;

return static function (Router $router): void {
    // Health check: tells a deployer whether the database is reachable (no secrets are returned)
    $router->add('GET', '/api/health', static function (): never {
        $out = ['ok' => true, 'php' => PHP_VERSION, 'database' => false];
        $t0 = microtime(true);
        try {
            $pdo = \App\Core\Database::connection();
            $t1 = microtime(true);
            $pdo->query('SELECT 1')->fetchColumn();
            $t2 = microtime(true);
            $pdo->query('SELECT 1')->fetchColumn();
            $t3 = microtime(true);
            $out['database'] = true;
            /* timings only (milliseconds): connect = opening/reusing the connection, query = one round trip to the database */
            header(sprintf('Server-Timing: connect;dur=%.1f, query1;dur=%.1f, query2;dur=%.1f', ($t1 - $t0) * 1000, ($t2 - $t1) * 1000, ($t3 - $t2) * 1000));
        } catch (\Throwable $e) {
            $out['ok'] = false; // details stay in the server log, never in the response
        }
        \App\Core\Response::json($out, $out['ok'] ? 200 : 503);
    });
    // Public Auth endpoints
    $router->add('GET', '/api/auth/csrf', [AuthController::class, 'csrf']);
    $router->add('POST', '/api/auth/login', [AuthController::class, 'login'], [CsrfMiddleware::class]); // login CSRF: token from GET /api/auth/csrf
    // students: roll number + password, chosen through an e-mailed link and one-time code
    $router->add('POST', '/api/auth/student-login', [StudentAuthController::class, 'login'], [CsrfMiddleware::class]);
    // Forgot password: one recovery for every role
    $router->add('POST', '/api/auth/recovery/start', [PasswordRecoveryController::class, 'start'], [CsrfMiddleware::class]);
    $router->add('POST', '/api/auth/recovery/resend', [PasswordRecoveryController::class, 'resend'], [CsrfMiddleware::class]);
    $router->add('POST', '/api/auth/recovery/verify', [PasswordRecoveryController::class, 'verify'], [CsrfMiddleware::class]);
    $router->add('POST', '/api/auth/recovery/reset', [PasswordRecoveryController::class, 'reset'], [CsrfMiddleware::class]);
    $router->add('POST', '/api/auth/student/activate', [StudentAuthController::class, 'activate'], [CsrfMiddleware::class]);
    $router->add('POST', '/api/users/invite-batch', [StudentAuthController::class, 'inviteBatch'], [CsrfMiddleware::class, AuthMiddleware::class]);
    $router->add('POST', '/api/students/{id}/invite', [StudentAuthController::class, 'invite'], [CsrfMiddleware::class, AuthMiddleware::class]);
    $router->add('GET', '/api/mail-settings', [MailController::class, 'show'], [AuthMiddleware::class]);
    $router->add('GET', '/api/mail-settings/delivery', [MailController::class, 'delivery'], [AuthMiddleware::class]);
    $router->add('POST', '/api/mail-settings/test', [MailController::class, 'test'], [CsrfMiddleware::class, AuthMiddleware::class]);
    $router->add('POST', '/api/colleges/{id}/invite-admin', [MailController::class, 'inviteAdmin'], [CsrfMiddleware::class, AuthMiddleware::class]);
    $router->add('POST', '/api/auth/logout', [AuthController::class, 'logout'], [CsrfMiddleware::class, AuthMiddleware::class]);
    $router->add('GET', '/api/auth/me', [AuthController::class, 'me'], [AuthMiddleware::class]);
    $router->add('POST', '/api/auth/password', [AuthController::class, 'changePassword'], [CsrfMiddleware::class, AuthMiddleware::class]);
    $router->add('POST', '/api/auth/profile', [AuthController::class, 'updateProfile'], [CsrfMiddleware::class, AuthMiddleware::class]);

    // Data API for the React app: tenant, role and quota rules are enforced inside DataController
    $router->add('GET', '/api/data/bootstrap', [DataController::class, 'bootstrap'], [AuthMiddleware::class]);
    $router->add('POST', '/api/data/sync', [DataController::class, 'sync'], [CsrfMiddleware::class, AuthMiddleware::class]);
    // Exams: started, autosaved and graded on the server (students never receive answer keys before results are released)
    $router->add('POST', '/api/exams/{id}/start', [DataController::class, 'examStart'], [CsrfMiddleware::class, AuthMiddleware::class]);
    $router->add('POST', '/api/exams/attempts/{id}/save', [DataController::class, 'examSave'], [CsrfMiddleware::class, AuthMiddleware::class]);
    $router->add('POST', '/api/exams/attempts/{id}/submit', [DataController::class, 'examSubmit'], [CsrfMiddleware::class, AuthMiddleware::class]);
    // AI requests go through the server (provider key stays here; the provider refuses calls from web pages)
    $router->add('POST', '/api/ai/chat', [AiController::class, 'chat'], [CsrfMiddleware::class, AuthMiddleware::class]);

    // Super Admin (Platform-level)
    $superMw = [CsrfMiddleware::class, AuthMiddleware::class];
    $router->add('GET', '/api/super-admin/colleges', [SuperAdminController::class, 'listColleges'], [...$superMw, RbacMiddleware::require('colleges.manage', ['F'])]);
    $router->add('POST', '/api/super-admin/colleges', [SuperAdminController::class, 'onboardCollege'], [...$superMw, RbacMiddleware::require('colleges.manage', ['F'])]);
    $router->add('PATCH', '/api/super-admin/colleges/{id}/status', [SuperAdminController::class, 'updateCollegeStatus'], [...$superMw, RbacMiddleware::require('colleges.manage', ['F'])]);
    $router->add('POST', '/api/super-admin/colleges/{id}/quota', [SuperAdminController::class, 'updateQuota'], [...$superMw, RbacMiddleware::require('quotas.manage', ['F'])]);
    $router->add('GET', '/api/super-admin/settings', [SuperAdminController::class, 'listSettings'], [...$superMw, RbacMiddleware::require('colleges.manage', ['F'])]);
    $router->add('POST', '/api/super-admin/settings', [SuperAdminController::class, 'saveSetting'], [...$superMw, RbacMiddleware::require('colleges.manage', ['F'])]);
    $router->add('GET', '/api/super-admin/audit-logs', [SuperAdminController::class, 'listAuditLogs'], [...$superMw, RbacMiddleware::require('audit_logs.view', ['F', 'R'])]);
    $router->add('GET', '/api/super-admin/rbac', [RbacController::class, 'listMatrix'], [...$superMw, RbacMiddleware::require('colleges.manage', ['F'])]);
    $router->add('POST', '/api/super-admin/rbac', [RbacController::class, 'updateRolePermission'], [...$superMw, RbacMiddleware::require('colleges.manage', ['F'])]);

    // Tenant-scoped base middleware
    $tenantMw = [CsrfMiddleware::class, AuthMiddleware::class, TenantMiddleware::class, SubscriptionMiddleware::class];

    // College Users (Quota-enforced)
    $router->add('GET', '/api/college/users', [CollegeController::class, 'listUsers'], [...$tenantMw, RbacMiddleware::require('users.manage', ['F'])]);
    $router->add('POST', '/api/college/users', [CollegeController::class, 'createUser'], [...$tenantMw, RbacMiddleware::require('users.manage', ['F'])]);

    // Academics
    $router->add('GET', '/api/academics/years', [AcademicController::class, 'listYears'], [...$tenantMw, RbacMiddleware::require('academics.manage', ['F', 'R'])]);
    $router->add('POST', '/api/academics/years', [AcademicController::class, 'createYear'], [...$tenantMw, RbacMiddleware::require('academics.manage', ['F'])]);
    $router->add('GET', '/api/academics/batches', [AcademicController::class, 'listBatches'], [...$tenantMw, RbacMiddleware::require('academics.manage', ['F', 'R'])]);
    $router->add('POST', '/api/academics/batches', [AcademicController::class, 'createBatch'], [...$tenantMw, RbacMiddleware::require('academics.manage', ['F'])]);

    // Courses
    $router->add('GET', '/api/courses', [CourseController::class, 'listCourses'], [...$tenantMw, RbacMiddleware::require('courses.manage', ['F', 'S', 'R'])]);
    $router->add('POST', '/api/courses', [CourseController::class, 'createCourse'], [...$tenantMw, RbacMiddleware::require('courses.manage', ['F', 'S'])]);

    // Assessments & Results
    $router->add('GET', '/api/assessments', [AssessmentController::class, 'listAssessments'], [...$tenantMw, RbacMiddleware::require('assessments.manage', ['F', 'S'])]);
    $router->add('POST', '/api/assessments', [AssessmentController::class, 'createAssessment'], [...$tenantMw, RbacMiddleware::require('assessments.manage', ['F', 'S'])]);
    $router->add('POST', '/api/assessments/{id}/release-results', [AssessmentController::class, 'releaseResults'], [...$tenantMw, RbacMiddleware::require('results.manage', ['F', 'S'])]);
    $router->add('GET', '/api/results/me', [AssessmentController::class, 'myResults'], [...$tenantMw, RbacMiddleware::require('results.manage', ['F', 'S', 'R'])]);

    // Attendance
    $router->add('POST', '/api/attendance/mark', [AttendanceController::class, 'markAttendance'], [...$tenantMw, RbacMiddleware::require('attendance.mark', ['F', 'S'])]);
    $router->add('GET', '/api/attendance/sessions/{id}', [AttendanceController::class, 'sessionAttendance'], [...$tenantMw, RbacMiddleware::require('attendance.mark', ['F', 'S', 'R'])]);

    // Authorized File Downloads
    $router->add('POST', '/api/materials', [FileController::class, 'uploadMaterial'], [...$tenantMw, RbacMiddleware::require('courses.manage', ['F', 'S'])]);
    $router->add('GET', '/api/materials/{id}/view', [FileController::class, 'viewMaterial'], [...$tenantMw, RbacMiddleware::require('courses.manage', ['F', 'S', 'R'])]);
    $router->add('GET', '/api/materials/{id}/download', [FileController::class, 'downloadMaterial'], [...$tenantMw, RbacMiddleware::require('courses.manage', ['F', 'S', 'R'])]);

    // CRT Tracks
    $router->add('GET', '/api/crt/tracks', [CrtController::class, 'listTracks'], [...$tenantMw, RbacMiddleware::require('courses.manage', ['F', 'S', 'R'])]);
    $router->add('POST', '/api/crt/tracks', [CrtController::class, 'createTrack'], [...$tenantMw, RbacMiddleware::require('courses.manage', ['F', 'S'])]);

    // Question Bank
    $router->add('GET', '/api/questions', [QuestionBankController::class, 'listQuestions'], [...$tenantMw, RbacMiddleware::require('question_bank.manage', ['F', 'S', 'R'])]);
    $router->add('POST', '/api/questions', [QuestionBankController::class, 'createQuestion'], [...$tenantMw, RbacMiddleware::require('question_bank.manage', ['F', 'S'])]);

    // Assignments
    $router->add('GET', '/api/assignments', [AssignmentController::class, 'listAssignments'], [...$tenantMw, RbacMiddleware::require('assignments.manage', ['F', 'S', 'R'])]);
    $router->add('POST', '/api/assignments', [AssignmentController::class, 'createAssignment'], [...$tenantMw, RbacMiddleware::require('assignments.manage', ['F', 'S'])]);
    $router->add('POST', '/api/assignments/{id}/submit', [AssignmentController::class, 'submitAssignment'], [...$tenantMw, RbacMiddleware::require('assignments.manage', ['S'])]);

    // Readiness & Resumes
    $router->add('GET', '/api/readiness/me', [ReadinessController::class, 'myReadiness'], [...$tenantMw, RbacMiddleware::require('reports.view', ['F', 'S', 'R'])]);
    $router->add('POST', '/api/readiness/resume', [ReadinessController::class, 'saveResume'], [...$tenantMw, RbacMiddleware::require('assignments.manage', ['S'])]);

    // Notifications
    $router->add('GET', '/api/notifications', [NotificationController::class, 'listMine'], [AuthMiddleware::class]);
    $router->add('POST', '/api/notifications/{id}/read', [NotificationController::class, 'markRead'], [CsrfMiddleware::class, AuthMiddleware::class]);

    // Certificates & Public Verification
    $router->add('GET', '/api/certificates/me', [CertificateController::class, 'listMine'], [...$tenantMw, RbacMiddleware::require('certificates.manage', ['F', 'S', 'R'])]);
    $router->add('POST', '/api/certificates/issue', [CertificateController::class, 'issueCertificate'], [...$tenantMw, RbacMiddleware::require('certificates.manage', ['F', 'S'])]);
    $router->add('GET', '/api/certificates/verify/{number}', [CertificateController::class, 'verifyPublic']);

    // Reports
    $router->add('GET', '/api/reports/summary', [ReportController::class, 'collegeSummary'], [...$tenantMw, RbacMiddleware::require('reports.view', ['F', 'S'])]);
};
