<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Auth;
use App\Core\Database;
use App\Core\QuotaGuard;
use App\Core\Validator;
use App\Core\Request;
use App\Core\Response;
use App\Services\ConflictException;
use App\Services\ConflictService;
use PDO;
use RuntimeException;

/**
 * Data API for the React app.
 *   GET  /api/data/bootstrap  → every table the signed-in user may read, in the app's own shape
 *   POST /api/data/sync       → { changes: { table: [row, ...] } } upserts in one transaction
 *
 * Table and column names come from config/app_tables.json (generated with migration 003).
 * Rules enforced here, never trusted from the browser:
 *   - tenant isolation: college users only see and write rows of their own college (college_id comes from the session)
 *   - role rules: students only their own records; staff not other users; platform tables only for the Super Admin
 *   - licence quota when users are added (license_quotas, kept in step with colleges.max_*)
 *   - passwords never leave the server and are never written through this API
 *   - an audit row for every change, with the real signed-in user
 */
final class DataController
{
    /** student-owned tables: column that must equal the student's own id */
    private const OWN = [
        'attempts' => 'student_id', 'submissions' => 'student_id', 'readiness' => 'student_id', 'resumes' => 'student_id',
        'notes' => 'student_id', 'bookmarks' => 'student_id', 'lesson_progress' => 'student_id', 'mock_interviews' => 'student_id',
        'reevaluations' => 'student_id', 'corrections' => 'student_id', 'reattempts' => 'student_id', 'attendance' => 'student_id',
        'user_prefs' => 'user_id', 'login_sessions' => 'user_id', 'ai_usage' => 'user_id',
        'certificates' => 'student_id', 'transfers' => 'student_id', // read-only for students: only their own
    ];
    /** tables a student may write (own rows only, see OWN) */
    private const STUDENT_WRITE = ['submissions', 'readiness', 'resumes', 'notes', 'bookmarks', 'lesson_progress', 'mock_interviews',
        'reevaluations', 'corrections', 'user_prefs', 'login_sessions', 'ai_usage', 'tickets', 'discussions', 'notifications', 'users', 'verifications', 'audit'];
    /** tables students do not receive at all */
    private const STUDENT_HIDDEN = ['audit', 'license_history', 'webhooks', 'backups', 'message_templates'];
    /** platform tables: only the Super Admin writes them */
    /** what the Super Admin may change: the platform itself, colleges and their first admin; never a college's academic data */
    private const SUPER_WRITE = ['colleges', 'plans', 'users', 'tickets', 'platform_announcements', 'platform_settings', 'backups', 'license_history', 'audit', 'notifications', 'user_prefs', 'login_sessions', 'ai_usage'];

    private const PLATFORM = ['plans', 'platform_settings', 'platform_announcements', 'backups'];
    /** tables only a College Admin (or Super Admin) writes inside a college */
    private const ADMIN_ONLY = ['college_settings', 'license_history', 'webhooks', 'certificate_templates'];
    /** high-volume tables that do not get a server audit row per change */
    private const NO_AUDIT = ['audit', 'login_sessions', 'lesson_progress', 'notifications', 'user_prefs', 'ai_usage', 'verifications', 'bookmarks', 'notes'];
    /** student-owned rows the HOD sees only for students of their department */
    private const BY_STUDENT = ['attempts', 'submissions', 'readiness', 'resumes', 'mock_interviews', 'certificates', 'corrections', 'reevaluations', 'attendance', 'transfers'];
    /** what an HOD may change: classes for their department's batches, and their own personal things */
    private const HOD_WRITE = ['sessions', 'users', 'notifications', 'audit', 'login_sessions', 'user_prefs', 'ai_usage', 'tickets', 'discussions', 'notes', 'bookmarks', 'verifications'];
    /** academic structure and programme set-up: the College Admin's job, read-only for faculty */
    private const FACULTY_NO_WRITE = ['years', 'programmes', 'departments', 'branches', 'semesters', 'sections', 'batches', 'transfers', 'training_groups', 'crt_tracks', 'message_templates'];
    /** the only tables where the app removes rows (everything else is soft-deleted with deleted_at) */
    private const HARD_DELETE = ['lesson_progress', 'bookmarks', 'batch_courses'];
    /** columns a user may not change on their own user row */
    private const LOCKED_USER_COLS = ['user_type', 'college_id', 'status', 'email', 'deleted_at'];

    private PDO $pdo;
    private array $meta;
    private array $types = [];
    /** rows checked and waiting to be written, per table: [id, row, exists] */
    private array $queue = [];
    /** existing rows loaded for this request, per table and id */
    private array $existing = [];
    /** audit rows written in one statement at the end */
    private array $auditQueue = [];
    /** new users in this request: [email, college, type, status] */
    private array $newUsers = [];
    private ?string $firstPasswordHash = null;

    /** column → the table it points to; the record it names must belong to the same college */
    private const REFS = ['batch_id' => 'batches', 'batch_ids' => 'batches', 'course_id' => 'courses', 'prerequisites' => 'courses', 'student_id' => 'users', 'student_ids' => 'users',
        'faculty_id' => 'users', 'department_id' => 'departments', 'programme_id' => 'programmes', 'year_id' => 'years', 'assessment_id' => 'assessments', 'assignment_id' => 'assignments',
        'attempt_id' => 'attempts', 'session_id' => 'sessions', 'attendance_id' => 'attendance', 'question_ids' => 'questions'];
    /** what only a trainer or admin may set on a student's own records: [column => value a new record must have] */
    private const STUDENT_LOCKED = ['submissions' => ['marks' => '', 'feedback' => '', 'graded_by' => '', 'status' => 'submitted'],
        'reevaluations' => ['new_score' => '', 'status' => 'pending'], 'corrections' => ['status' => 'pending']];

    /** ids being sent in this request, per app table (a record may point to one created alongside it) */
    private array $incoming = [];
    /** rows of this request by table, so a college row can be checked against its own history snapshot */
    private array $incomingRows = [];

    /** students created in this request: they get an activation e-mail */
    private array $newStudents = [];

    /** duplicate values already accepted in this request */
    private array $seenValues = [];

    public function __construct()
    {
        $this->pdo = Database::connection();
        $this->meta = json_decode((string)file_get_contents(dirname(__DIR__, 3) . '/config/app_tables.json'), true) ?: [];
    }

    /** In the last 30 days of access, each college's admin gets one notification a day. It is created the first time anyone
        of that college (or the Super Admin) opens the app that day; a failure here must never stop the app loading. */
    private function expiryAlerts(array $me): void
    {
        try {
            $own = $me['college_id'] !== null;
            $st = $this->pdo->prepare("INSERT INTO notifications (college_id, audience, title, body, type, created_at, read_by)
                SELECT c.id, 'college_admin',
                    CASE WHEN c.ends_at::text::date = CURRENT_DATE THEN 'Your access ends today'
                         ELSE 'Your access ends in ' || (c.ends_at::text::date - CURRENT_DATE) || ' day(s)' END,
                    'Access for ' || c.name || ' ends on ' || c.ends_at::text || '. After that the college is put on hold. Contact Agnes IT Solutions to add more time.',
                    'expiry', NOW(), '[]'
                FROM colleges c
                WHERE c.deleted_at IS NULL AND COALESCE(c.status, 'active') NOT IN ('suspended', 'archived')
                    AND NULLIF(c.ends_at::text, '') IS NOT NULL AND c.ends_at::text::date BETWEEN CURRENT_DATE AND CURRENT_DATE + 30"
                . ($own ? ' AND c.id = :c' : '') . "
                    AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.college_id = c.id AND n.type = 'expiry' AND n.created_at::date = CURRENT_DATE)");
            $st->execute($own ? ['c' => $me['college_id']] : []);
        } catch (\PDOException $e) {
            error_log('expiry alerts: ' . $e->getMessage());
        }
    }

    public function bootstrap(Request $request): never
    {
        $me = $this->me();
        Response::json(['ok' => true, 'user_id' => $me['id'], 'data' => $this->payload($me)]);
    }

    /** everything the signed-in person may read, in one database round trip. Also used by sign-in, which returns it
        with the login answer so the browser does not have to ask again (each request costs a network round trip). */
    public function payload(array $me): array
    {
        /* the expiry reminder is a write: once per session and day is enough, not on every 30-second refresh */
        if (($_SESSION['expiry_checked'] ?? '') !== date('Y-m-d') && in_array($me['user_type'], ['college_admin', 'super_admin'], true)) {
            $this->expiryAlerts($me);
            $_SESSION['expiry_checked'] = date('Y-m-d');
        }
        /* one round trip: every readable table as a JSON array in one row */
        $parts = [];
        $args = [];
        foreach ($this->meta as $app => $m) {
            $where = $this->readFilter($app, $m, $me, $args);
            /* the two history tables grow without limit and made up ~75% of the sign-in download: send only the newest rows
               (the app shows the latest audit entries, and each person's 8 latest sign-in sessions) */
            $from = $this->q($m['table']) . ' x' . ($where ? ' WHERE ' . $where : '');
            if ($where !== null && $app === 'audit') {
                $from = '(SELECT * FROM ' . $from . ' ORDER BY x.created_at DESC, x.id DESC LIMIT 300) x';
            } elseif ($where !== null && $app === 'login_sessions') {
                $t = $this->q($m['table']);
                $from = '(SELECT * FROM ' . $t . ' x WHERE ' . ($where ? '(' . $where . ') AND ' : '')
                    . 'x.id IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY id DESC) AS rn FROM ' . $t . ') r WHERE rn <= 8)) x';
            }
            $parts[] = $where === null
                ? "'[]'::json AS " . $this->q($app)
                : '(SELECT COALESCE(json_agg(x ORDER BY ' . ($app === 'audit' ? 'x.created_at DESC, x.id DESC' : 'x.id') . "), '[]'::json) FROM " . $from . ') AS ' . $this->q($app);
        }
        $st = $this->pdo->prepare('SELECT ' . implode(', ', $parts));
        $st->execute($args);
        $row = $st->fetch();
        $out = [];
        foreach ($this->meta as $app => $m) {
            $out[$app] = array_map(fn($r) => $this->toApp($m, $r, true), json_decode((string)$row[$app], true) ?: []);
        }
        /* secrets (AI key, SMTP password...) stay on the server: only the Super Admin sees them, to edit them */
        if ($me['user_type'] !== 'super_admin') {
            foreach ($out['platform_settings'] ?? [] as $i => $p) {
                if (preg_match('/(api_key|secret|password|token)$/', (string)($p['key'] ?? ''))) {
                    $out['platform_settings'][$i]['value'] = '';
                }
            }
        }
        /* answer keys of exam questions stay on the server until that exam's results are released */
        if ($me['user_type'] === 'student') {
            $hidden = [];
            foreach ($out['assessments'] ?? [] as $a) {
                if (empty($a['results_released']) && empty($a['deleted_at'])) { // archived exams no longer hold keys back
                    foreach ((array)($a['question_ids'] ?? []) as $qid) {
                        $hidden[(int)$qid] = true;
                    }
                }
            }
            foreach ($out['questions'] ?? [] as $i => $q) {
                if (isset($hidden[(int)$q['id']])) {
                    unset($out['questions'][$i]['answer'], $out['questions'][$i]['model_answer'], $out['questions'][$i]['explanation']);
                    $out['questions'][$i]['test_cases'] = array_slice((array)($q['test_cases'] ?? []), 0, 1); // the sample case only
                }
            }
        }
        /* the student's own released attempts: which questions were right or wrong and the marks earned,
           worked out here so the answer keys themselves never leave the server */
        if ($me['user_type'] === 'student') {
            $exams = array_column($out['assessments'] ?? [], null, 'id');
            foreach ($out['attempts'] ?? [] as $i => $t) {
                $a = $exams[$t['assessment_id']] ?? null;
                if ($a && !empty($a['results_released']) && in_array($t['status'] ?? '', ['graded', 'needs_grading'], true)) {
                    $out['attempts'][$i]['q_results'] = $this->grade($a, is_array($t['answers'] ?? null) ? $t['answers'] : (array)($t['answers'] ?? []), $me)[3];
                }
            }
        }
        /* audit rows written by the older AuditLogger carry only ids: add the names the app shows */
        $names = array_column($out['users'] ?? [], 'full_name', 'id');
        foreach ($out['audit'] ?? [] as $i => $a) {
            $out['audit'][$i]['actor'] ??= $names[$a['actor_id'] ?? 0] ?? ($a['actor_id'] === $me['id'] ? $me['full_name'] : 'system');
            $out['audit'][$i]['target'] ??= isset($a['target_table']) ? $a['target_table'] . '#' . $a['target_record_id'] : '';
        }
        return $out;
    }

    public function sync(Request $request): never
    {
        $me = $this->me();
        $changes = $request->body['changes'] ?? null;
        if (!is_array($changes)) {
            Response::error('changes must be an object of table → rows', 422);
        }
        $saved = 0;
        try {
            Database::transaction(function () use ($changes, $me, $request, &$saved): void {
                foreach ($changes as $app => $list) {
                    foreach (is_array($list) ? $list : [] as $r) {
                        if (is_array($r) && isset($r['id'])) {
                            $this->incoming[$app][(int)$r['id']] = true;
                            $this->incomingRows[$app][] = $r;
                        }
                    }
                }
                foreach ($this->meta as $app => $m) { // parent tables first (config order)
                    $rows = $changes[$app] ?? [];
                    if (!$rows) {
                        continue;
                    }
                    $this->prefetch($m['table'], array_map(fn($r) => is_array($r) ? ($r['id'] ?? null) : null, $rows));
                    foreach ($rows as $row) {
                        if (!is_array($row)) {
                            throw new RuntimeException("Bad row in $app");
                        }
                        $this->writeRow($app, $m, $row, $me, $request->ip);
                        $saved++;
                    }
                    $this->flushTable($app, $m);
                }
                $this->flushAudit();
                foreach (($request->body['deletes'] ?? []) as $app => $ids) {
                    $this->deleteRows((string)$app, is_array($ids) ? $ids : [], $me);
                    $saved += is_array($ids) ? count($ids) : 0;
                }
                foreach (array_keys($changes) as $t) {
                    if (!isset($this->meta[$t])) {
                        throw new RuntimeException("Unknown table: $t");
                    }
                }
            });
        } catch (ConflictException $e) { // a booking clashes: nothing was saved; the app shows the details
            Response::json(['ok' => false, 'error' => $e->getMessage(), 'conflicts' => $e->conflicts], 409);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), 403);
        }
        $this->inviteNewStudents();
        Response::json(['ok' => true, 'saved' => $saved]);
    }

    /** after the save is committed; a mail problem must not undo it (the College Admin can send the invitation again) */
    private function inviteNewStudents(): void
    {
        $service = $this->newStudents ? new \App\Services\StudentAuthService() : null;
        foreach (array_slice($this->newStudents, 0, \App\Core\Mailer::configured() ? 25 : 500) as $id) { // a large import is not held up by the mail server
            try {
                $service->invite($id);
            } catch (\Throwable $e) {
                error_log("invitation for user $id: " . $e->getMessage());
            }
        }
    }

    /* ---------------------------------------------------------------- exams (graded on the server) */

    /** POST /api/exams/{id}/start: checks the window, eligibility and attempts left; returns the open attempt */
    public function examStart(Request $request, array $params): never
    {
        $me = $this->student();
        $a = $this->appRow('assessments', (int)($params['id'] ?? 0), $me) ?? Response::error('Exam not found', 404);
        if (!in_array($a['status'] ?? '', ['scheduled', 'published', 'in_progress'], true)) { // scheduled exams open with their window
            Response::error('This exam is not open', 409);
        }
        $nowLocal = $this->localNow();
        if (!empty($a['start_at']) && $nowLocal < substr((string)$a['start_at'], 0, 16)) {
            Response::error('This exam has not started yet', 409);
        }
        if (!empty($a['end_at']) && $nowLocal > substr((string)$a['end_at'], 0, 16)) {
            Response::error('This exam has closed', 409);
        }
        $u = $this->appRow('users', $me['id'], $me);
        $eligible = in_array((int)($u['batch_id'] ?? 0), array_map('intval', (array)($a['batch_ids'] ?? [])), true)
            || in_array($me['id'], array_map('intval', (array)($a['student_ids'] ?? [])), true)
            || in_array((string)($u['department'] ?? ''), (array)($a['department_codes'] ?? []), true);
        if (!$eligible) {
            Response::error('This exam is not assigned to you', 403);
        }
        $mine = $this->pdo->prepare('SELECT * FROM assessment_attempts WHERE assessment_id = :a AND student_id = :s AND deleted_at IS NULL ORDER BY id');
        $mine->execute(['a' => $a['id'], 's' => $me['id']]);
        $rows = $mine->fetchAll();
        foreach ($rows as $r) {
            if ($r['status'] === 'in_progress') {
                Response::json(['ok' => true, 'attempt' => $this->toApp($this->meta['attempts'], $r)]);
            }
        }
        $extra = $this->pdo->prepare('SELECT count(*) FROM reattempts WHERE assessment_id = :a AND student_id = :s AND deleted_at IS NULL');
        $extra->execute(['a' => $a['id'], 's' => $me['id']]);
        if (count($rows) >= (int)($a['attempts_allowed'] ?? 1) + (int)$extra->fetchColumn()) {
            Response::error('No attempts left', 409);
        }
        $id = (int)(microtime(true) * 1000) * 1000 + random_int(0, 999);
        $row = ['college_id' => $me['college_id'], 'assessment_id' => (int)$a['id'], 'student_id' => $me['id'], 'answers' => new \stdClass(), 'status' => 'in_progress',
            'started_at' => gmdate('Y-m-d H:i:s'), 'seed' => random_int(1, 100000), 'tab_switches' => 0, 'created_at' => $nowLocal, 'created_by' => $me['id']];
        $this->insertRow('attempts', $id, $row);
        $this->auditQueue[] = [$me['college_id'], $me['id'], $me['full_name'], 'exams.start', 'assessment_attempts', $id, "assessment_attempts#$id", $request->ip];
        $this->flushAudit();
        Response::json(['ok' => true, 'attempt' => $this->toApp($this->meta['attempts'], $this->findRaw('assessment_attempts', $id))]);
    }

    /** POST /api/exams/attempts/{id}/save: autosave answers while the exam is open */
    public function examSave(Request $request, array $params): never
    {
        $me = $this->student();
        $t = $this->ownAttempt((int)($params['id'] ?? 0), $me);
        if ($t['status'] !== 'in_progress') {
            Response::json(['ok' => true, 'attempt' => $this->toApp($this->meta['attempts'], $t)]);
        }
        $answers = $request->body['answers'] ?? [];
        $this->pdo->prepare("UPDATE assessment_attempts SET answers = CAST(:ans AS jsonb), tab_switches = :tab,
            extra = COALESCE(extra, '{}'::jsonb) || jsonb_build_object('saved_at', CAST(:at AS text)) WHERE id = :id")
            ->execute(['ans' => json_encode(is_array($answers) && $answers ? $answers : new \stdClass()), 'tab' => (int)($request->body['tab_switches'] ?? 0), 'at' => $this->localNow(), 'id' => $t['id']]);
        Response::json(['ok' => true, 'attempt' => $this->toApp($this->meta['attempts'], $this->findRaw('assessment_attempts', (int)$t['id']))]);
    }

    /** POST /api/exams/attempts/{id}/submit: the server marks objective answers; written answers wait for the trainer */
    public function examSubmit(Request $request, array $params): never
    {
        $me = $this->student();
        $t = $this->ownAttempt((int)($params['id'] ?? 0), $me);
        if ($t['status'] !== 'in_progress') {
            Response::json(['ok' => true, 'attempt' => $this->toApp($this->meta['attempts'], $t)]);
        }
        $a = $this->appRow('assessments', (int)$t['assessment_id'], $me) ?? Response::error('Exam not found', 404);
        $answers = $request->body['answers'] ?? null;
        $answers = is_array($answers) ? $answers : (json_decode((string)$t['answers'], true) ?: []);
        $reason = in_array($request->body['reason'] ?? 'manual', ['manual', 'time', 'tab'], true) ? $request->body['reason'] : 'manual';
        [$score, $max, $pending] = $this->grade($a, $answers, $me);
        /* a submission long after the time limit (2 minutes grace) is recorded as late */
        $limit = strtotime((string)$t['started_at'] . ' UTC') + ((int)($a['duration'] ?? 0)) * 60 + 120;
        $late = !empty($a['duration']) && time() > $limit;
        $this->pdo->prepare("UPDATE assessment_attempts SET answers = CAST(:ans AS jsonb), score = :sc, auto_score = :sc2, max_score = :mx, manual_pending = CAST(:pend AS jsonb),
            status = :st, submitted_at = CAST(:at AS timestamp), auto_submitted = :auto,
            extra = COALESCE(extra, '{}'::jsonb) || jsonb_build_object('submit_reason', CAST(:why AS text), 'late', CAST(:late AS boolean), 'time_taken_sec', CAST(:secs AS integer)) WHERE id = :id")
            ->execute(['ans' => json_encode($answers ?: new \stdClass()), 'sc' => $score, 'sc2' => $score, 'mx' => $max, 'pend' => json_encode($pending),
                'st' => $pending ? 'needs_grading' : 'graded', 'at' => $this->localNow(), 'auto' => $reason !== 'manual' ? 'true' : 'false', 'why' => $reason, 'late' => $late ? 'true' : 'false', 'secs' => max(0, time() - (int)strtotime((string)$t['started_at'] . ' UTC')), 'id' => $t['id']]);
        $this->auditQueue[] = [$me['college_id'], $me['id'], $me['full_name'], 'exams.submit' . ($reason !== 'manual' ? ".auto.$reason" : ''), 'assessment_attempts', (int)$t['id'], 'assessment_attempts#' . $t['id'], $request->ip];
        $this->flushAudit();
        Response::json(['ok' => true, 'attempt' => $this->toApp($this->meta['attempts'], $this->findRaw('assessment_attempts', (int)$t['id']))]);
    }

    /** marks one attempt: [score, max marks, question ids waiting for manual grading] */
    private function grade(array $a, array $answers, array $me): array
    {
        $ids = array_values(array_map('intval', (array)($a['question_ids'] ?? [])));
        if (!$ids) {
            return [0, 0, []];
        }
        $st = $this->pdo->prepare('SELECT * FROM questions WHERE college_id = :c AND id IN (SELECT (jsonb_array_elements_text(CAST(:ids AS jsonb)))::bigint)');
        $st->execute(['c' => $me['college_id'], 'ids' => json_encode($ids)]);
        $qs = [];
        foreach ($st->fetchAll() as $r) {
            $qs[(int)$r['id']] = $this->toApp($this->meta['questions'], $r);
        }
        $score = 0.0; $max = 0.0; $pending = []; $per = [];
        foreach ($ids as $qid) {
            $q = $qs[$qid] ?? null;
            if (!$q) {
                continue;
            }
            $marks = (float)($q['marks'] ?? 1) ?: 1.0;
            $max += $marks;
            $ans = $answers[(string)$qid] ?? $answers[$qid] ?? null;
            if (in_array($q['question_type'] ?? '', ['short', 'long', 'coding'], true)) {
                $written = $ans !== null && trim(is_array($ans) ? implode(' ', $ans) : (string)$ans) !== '';
                if ($written) {
                    $pending[] = $qid;
                }
                $per[(string)$qid] = ['s' => $written ? 'written' : 'skipped', 'e' => $written ? null : 0];
                continue;
            }
            if ($ans === null || $ans === '' || (is_array($ans) && !$ans)) {
                $per[(string)$qid] = ['s' => 'skipped', 'e' => 0];
                continue;
            }
            $key = (array)($q['answer'] ?? []);
            if (($q['question_type'] ?? '') === 'fill') {
                $ok = in_array(mb_strtolower(trim((string)$ans)), array_map(fn($x) => mb_strtolower(trim((string)$x)), $key), true);
            } else {
                $got = array_map('intval', (array)$ans); sort($got);
                $want = array_map('intval', $key); sort($want);
                $ok = $got === $want;
            }
            $neg = isset($q['negative_marks']) && $q['negative_marks'] !== '' ? (float)$q['negative_marks'] : (float)($a['negative_marking'] ?? 0) * $marks;
            $score += $ok ? $marks : -$neg;
            $per[(string)$qid] = ['s' => $ok ? 'correct' : 'wrong', 'e' => $ok ? $marks : -$neg];
        }
        return [max(0, round($score, 2)), $max, $pending, $per];
    }

    private function student(): array
    {
        $me = $this->me();
        if ($me['user_type'] !== 'student') {
            Response::error('Only students take exams', 403);
        }
        return $me;
    }

    private function ownAttempt(int $id, array $me): array
    {
        $t = $this->findRaw('assessment_attempts', $id);
        if (!$t || (int)$t['student_id'] !== $me['id'] || (int)$t['college_id'] !== $me['college_id']) {
            Response::error('Attempt not found', 404);
        }
        return $t;
    }

    /** one row in the app's shape, only if it belongs to the user's college */
    private function appRow(string $app, int $id, array $me): ?array
    {
        $m = $this->meta[$app];
        $r = $this->findRaw($m['table'], $id);
        if (!$r || ($me['college_id'] !== null && $m['tenant'] && (int)$r['college_id'] !== $me['college_id'])) {
            return null;
        }
        return $this->toApp($m, $r);
    }

    private function insertRow(string $app, int $id, array $row): void
    {
        $this->queue[$this->meta[$app]['table']][] = [$id, $row, false];
        $this->flushTable($app, $this->meta[$app]);
    }

    /** the college's wall-clock time, the same form the app stores ("YYYY-MM-DD HH:MM") */
    private function localNow(): string
    {
        return (new \DateTimeImmutable('now', new \DateTimeZone(getenv('APP_TIMEZONE') ?: 'Asia/Kolkata')))->format('Y-m-d H:i');
    }

    /* ---------------------------------------------------------------- reading */

    /** WHERE clause for what this user may read of a table; null = nothing */
    private function readFilter(string $app, array $m, array $me, array &$args): ?string
    {
        $role = $me['user_type'];
        $cid = $me['college_id'];
        if ($role === 'student' && in_array($app, self::STUDENT_HIDDEN, true)) {
            return null;
        }
        if ($cid !== null && ($app === 'backups' || (in_array($app, ['audit', 'license_history'], true) && $role !== 'college_admin'))) {
            return null;
        }
        $where = [];
        if ($cid !== null) {
            $args['cid'] = $cid;
            if ($app === 'colleges') {
                $where[] = 'x.id = :cid';
            } elseif ($m['tenant']) {
                $where[] = 'x.college_id = :cid';
            }
        }
        if ($role === 'student') {
            if (isset(self::OWN[$app])) {
                $where[] = 'x.' . $this->q(self::OWN[$app]) . ' = :me';
                $args['me'] = $me['id'];
            } elseif ($app === 'users') {
                $where[] = "(x.id = :me OR x.user_type <> 'student')";
                $args['me'] = $me['id'];
            } elseif ($app === 'tickets') { // only the tickets the student raised
                $where[] = '(x.created_by = :me OR x.raised_by = :myname)';
                $args['me'] = $me['id'];
                $args['myname'] = $me['full_name'];
            }
        }
        if ($role === 'faculty') { // exams, attempts, assignments and submissions of their own courses only
            $args['me'] = $me['id'];
            $args['meArr'] = '[' . (int)$me['id'] . ']';
            $mine = "SELECT id FROM courses WHERE college_id = :cid AND faculty_id = :me";
            /* the trainer's own batches, classes and students (see FacultyScope): other batches, students, classes and registers are not sent at all */
            $batches = \App\Services\FacultyScope::BATCHES;
            $students = \App\Services\FacultyScope::STUDENTS;
            $exams = "SELECT id FROM assessments WHERE college_id = :cid AND (created_by = :me OR course_id IN ($mine))";
            $tasks = "SELECT id FROM assignments WHERE college_id = :cid AND (created_by = :me OR course_id IN ($mine))";
            if ($app === 'users') {
                $where[] = "(x.user_type <> 'student' OR x.batch_id IN ($batches))";
            } elseif ($app === 'batches') {
                $where[] = "x.id IN ($batches)";
            } elseif ($app === 'batch_courses') {
                $where[] = "(x.batch_id IN ($batches) OR x.course_id IN ($mine))";
            } elseif ($app === 'sessions') {
                $where[] = 'x.faculty_id = :me';
            } elseif ($app === 'courses') { // the courses they teach, and the courses of assessment requests sent to them
                $where[] = "(x.faculty_id = :me OR x.id IN (SELECT course_id FROM assessments WHERE college_id = :cid AND (extra->'assigned_to') @> CAST(:meArr AS jsonb)))";
            } elseif ($app === 'attendance') {
                $where[] = 'x.session_id IN (' . \App\Services\FacultyScope::SESSIONS . ')';
            } elseif (in_array($app, ['readiness', 'resumes', 'mock_interviews', 'certificates', 'corrections', 'transfers'], true)) {
                $where[] = "x.student_id IN ($students)";
            } elseif ($app === 'training_groups') {
                return null; // groups can mix students from any department; not part of a trainer's screens
            }
            if ($app === 'assessments') { // plus the assessment requests the College Admin assigned to them (kept in the extra JSON)
                $where[] = "(x.created_by = :me OR x.course_id IN ($mine) OR (x.extra->'assigned_to') @> CAST(:meArr AS jsonb))";
            } elseif (in_array($app, ['attempts', 'reevaluations', 'reattempts'], true)) {
                $where[] = "x.assessment_id IN ($exams)";
            } elseif ($app === 'assignments') {
                $where[] = "(x.created_by = :me OR x.course_id IN ($mine))";
            } elseif ($app === 'submissions') {
                $where[] = "x.assignment_id IN ($tasks)";
            }
        }
        if ($role === 'hod' && ($dept = $this->hodDepartment($me)) !== null) { // students of their own department
            $args['dept'] = $dept;
            if ($app === 'users') {
                $where[] = "(x.user_type <> 'student' OR x.department = :dept)";
            } elseif (in_array($app, self::BY_STUDENT, true)) {
                $where[] = "x.student_id IN (SELECT id FROM users WHERE college_id = :cid AND department = :dept)";
            }
        }
        return implode(' AND ', $where);
    }

    private ?string $deptCache = null;
    private function hodDepartment(array $me): ?string
    {
        if ($this->deptCache === null) {
            $st = $this->pdo->prepare('SELECT department FROM users WHERE id = :id');
            $st->execute(['id' => $me['id']]);
            $this->deptCache = (string)($st->fetchColumn() ?: '');
        }
        return $this->deptCache !== '' ? $this->deptCache : null;
    }

    private ?array $myCourses = null;
    /** ids of the courses this trainer teaches */
    private function facultyCourses(array $me): array
    {
        if ($this->myCourses === null) {
            $st = $this->pdo->prepare('SELECT id FROM courses WHERE college_id = :c AND faculty_id = :me AND deleted_at IS NULL');
            $st->execute(['c' => $me['college_id'], 'me' => $me['id']]);
            $this->myCourses = array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
        }
        return $this->myCourses;
    }

    /** one value of a stored row (null when the row does not exist) */
    private function rawField(string $table, mixed $id, string $col): mixed
    {
        if ($id === null || $id === '') {
            return null;
        }
        $r = $this->existing[$table][(int)$id] ?? $this->findRaw($table, (int)$id);
        return $r[$col] ?? null;
    }

    /** the extra JSON of a stored row as an array */
    private function extraOf(?array $row): array
    {
        $x = $row['extra'] ?? null;
        $x = is_string($x) ? json_decode($x, true) : $x;
        return is_array($x) ? $x : [];
    }

    /** is this user one of the people an assessment request was sent to? */
    private function isAssigned(?array $existing, array $me): bool
    {
        $list = $this->extraOf($existing)['assigned_to'] ?? [];
        return is_array($list) && in_array((int)$me['id'], array_map('intval', $list), true);
    }

    /** an assigned HOD or trainer may only accept or reject a pending request, never change who it went to; only the one who accepted it works on it */
    private function guardRequest(array $row, ?array $existing, array $me): void
    {
        if (!$existing) {
            return;
        }
        $old = $this->extraOf($existing);
        if (empty($old['assigned_to'])) {
            return; // an ordinary assessment, not a request
        }
        foreach (['assigned_to', 'requested_by', 'requested_at'] as $k) {
            if (array_key_exists($k, $row) && $this->norm($row[$k]) !== $this->norm($old[$k] ?? null)) {
                throw new RuntimeException('Only the College Admin can change who an assessment request is assigned to');
            }
        }
        $from = (string)($old['request_status'] ?? 'pending');
        $to = (string)($row['request_status'] ?? $from);
        if ($to !== $from && ($from !== 'pending' || !in_array($to, ['accepted', 'rejected'], true) || !$this->isAssigned($existing, $me))) {
            throw new RuntimeException('This assessment request cannot be changed that way');
        }
        if ($from === 'accepted' && !empty($old['accepted_by']) && (int)$old['accepted_by'] !== (int)$me['id']) {
            throw new RuntimeException('This assessment request was accepted by someone else');
        }
    }

    /** faculty may change only what belongs to the courses they teach (RBAC "S" scope) */
    private function guardFaculty(string $app, array $row, ?array $existing, array $me): void
    {
        $mine = $this->facultyCourses($me);
        $ownCourse = fn($courseId) => $courseId !== null && in_array((int)$courseId, $mine, true);
        $val = fn(string $k) => $row[$k] ?? ($existing[$k] ?? null);
        $deny = fn(string $what) => throw new RuntimeException("Faculty can only change $what of the courses they teach");
        if (in_array($app, self::FACULTY_NO_WRITE, true)) {
            throw new RuntimeException("Only the College Admin can change $app");
        }
        switch ($app) {
            case 'courses':
                if (!$existing) {
                    throw new RuntimeException('Only the College Admin creates courses');
                }
                if ((int)$existing['faculty_id'] !== $me['id']) {
                    $deny('the content');
                }
                break;
            case 'versions':
            case 'batch_courses':
                if (!$ownCourse($val('course_id'))) {
                    $deny('the settings');
                }
                break;
            case 'assessments':
                $own = $existing && (int)$existing['created_by'] === $me['id'];
                $assigned = $this->isAssigned($existing, $me); // an assessment request the College Admin sent to this trainer
                if (!$own && !$assigned && !$ownCourse($val('course_id'))) {
                    $deny('exams');
                }
                if ($existing && !$own && !$assigned && !$ownCourse($existing['course_id'] ?? null)) {
                    $deny('exams');
                }
                $this->guardRequest($row, $existing, $me);
                break;
            case 'attempts':
            case 'reevaluations':
            case 'reattempts':
                $a = $val('assessment_id');
                if (!$ownCourse($this->rawField('assessments', $a, 'course_id')) && (int)$this->rawField('assessments', $a, 'created_by') !== $me['id']) {
                    $deny('results');
                }
                break;
            case 'assignments':
                $own = $existing && (int)$existing['created_by'] === $me['id'];
                if (!$own && !$ownCourse($val('course_id'))) {
                    $deny('assignments');
                }
                break;
            case 'submissions':
                $as = $val('assignment_id');
                if (!$ownCourse($this->rawField('assignments', $as, 'course_id')) && (int)$this->rawField('assignments', $as, 'created_by') !== $me['id']) {
                    $deny('submissions');
                }
                break;
            case 'sessions':
                if ((int)$val('faculty_id') !== $me['id'] || ($existing && (int)$existing['faculty_id'] !== $me['id'])) {
                    throw new RuntimeException('Faculty can only schedule or change their own classes');
                }
                break;
            case 'attendance':
            case 'trainer_attendance':
                if ((int)$this->rawField('class_sessions', $val('session_id'), 'faculty_id') !== $me['id']) {
                    throw new RuntimeException('Faculty can only mark attendance for their own classes');
                }
                break;
            case 'questions':
                if ($existing && $existing['created_by'] !== null && (int)$existing['created_by'] !== $me['id']) {
                    throw new RuntimeException('Faculty can only edit the questions they wrote');
                }
                break;
        }
    }

    /** the HOD schedules classes for their department's batches; everything else they only view */
    private function guardHod(string $app, array $row, ?array $existing, array $me): void
    {
        if ($app === 'assessments') { // only the assessment requests assigned to this HOD
            if (!$existing || !$this->isAssigned($existing, $me)) {
                throw new RuntimeException('The HOD can only work on assessment requests assigned to them');
            }
            $this->guardRequest($row, $existing, $me);
            return;
        }
        if (!in_array($app, self::HOD_WRITE, true)) {
            throw new RuntimeException("The HOD can view $app but not change it");
        }
        if ($app === 'sessions') {
            $dept = $this->hodDepartment($me);
            foreach (array_unique(array_filter([$row['batch_id'] ?? null, $existing['batch_id'] ?? null])) as $b) {
                if ($dept !== null && (string)$this->rawField('batches', $b, 'department') !== $dept) {
                    throw new RuntimeException("The HOD can only schedule classes for $dept batches");
                }
            }
        }
    }

    /** database row → app row (column names, JSON, dates, numbers) */
    private function toApp(array $m, array $r, bool $fromJson = false): array
    {
        $types = $this->types($m['table']);
        $back = [];
        foreach ($m['columns'] as $appCol => $dbCol) { // a renamed column (audit 'at' → created_at) wins over a same-named one
            if (!isset($back[$dbCol]) || $appCol !== $dbCol) {
                $back[$dbCol] = $appCol;
            }
        }
        $row = [];
        foreach ($r as $col => $v) {
            if ($col === 'password_hash' || $col === 'extra') {
                continue;
            }
            $row[$back[$col] ?? $col] = $m['table'] === 'assessment_attempts' && $col === 'started_at' && $v
                ? substr(str_replace(' ', 'T', (string)$v), 0, 19) . 'Z' // stored in UTC; the timer needs the time zone
                : ($fromJson ? $this->fromJson($v, $types[$col] ?? 'text') : $this->fromDb($v, $types[$col] ?? 'text'));
        }
        /* PHP turns an empty JSON object into []: give the app back {} for fields that hold objects */
        foreach (['answers', 'manual_marks', 'features', 'readiness_weights', 'marks', 'prefs'] as $k) {
            if (array_key_exists($k, $row) && $row[$k] === [] && ($types[$m['columns'][$k] ?? $k] ?? '') === 'jsonb') {
                $row[$k] = new \stdClass();
            }
        }
        if (!empty($r['extra'])) {
            $extra = is_array($r['extra']) ? $r['extra'] : json_decode((string)$r['extra'], true);
            if (is_array($extra)) {
                $row = array_merge($extra, $row);
            }
        }
        return $row;
    }

    /** value already decoded by json_agg: only timestamps need the app's 'YYYY-MM-DD HH:MM' form */
    private function fromJson(mixed $v, string $type): mixed
    {
        if (is_string($v) && str_starts_with($type, 'timestamp')) {
            return substr(str_replace('T', ' ', $v), 0, 16);
        }
        return $v;
    }

    private function fromDb(mixed $v, string $type): mixed
    {
        if ($v === null) {
            return null;
        }
        return match ($type) {
            'jsonb', 'json' => json_decode((string)$v, true),
            'numeric', 'double precision', 'real' => (float)$v == (int)$v ? (int)$v : (float)$v,
            'timestamp without time zone', 'timestamp with time zone' => substr((string)$v, 0, 16),
            default => $v,
        };
    }

    /* ---------------------------------------------------------------- writing */

    private function writeRow(string $app, array $m, array $row, array $me, string $ip): void
    {
        $role = $me['user_type'];
        $cid = $me['college_id'];
        $t = $m['table'];
        $id = $row['id'] ?? null;
        if (!is_int($id) && !(is_string($id) && ctype_digit($id))) {
            throw new RuntimeException("$app row without a numeric id");
        }
        $id = (int)$id;
        $existing = $this->existing[$t][$id] ?? null;

        /* who may write what */
        if ($role === 'super_admin' && !in_array($app, self::SUPER_WRITE, true)) {
            throw new RuntimeException("The Super Admin does not manage $app; that belongs to each college");
        }
        $this->checkPhones($app, $row, $existing);
        $this->checkFields($app, $m, $row, $existing);
        if ($app === 'tickets' && !$existing && $role === 'college_admin') {
            $this->checkSeatRequest($row, (int)$cid);
        }
        if ($app === 'colleges' && $role === 'super_admin') {
            $this->checkCollege($row, $existing, $id);
        }
        if (in_array($app, self::PLATFORM, true) && $role !== 'super_admin') {
            throw new RuntimeException("Only the Super Admin can change $app");
        }
        if ($cid !== null) {
            if ($app === 'colleges') {
                if ($id !== $cid || $role !== 'college_admin' || !$existing) {
                    throw new RuntimeException('You cannot change this college');
                }
                foreach (['status', 'plan_id', 'starts_at', 'ends_at', 'grace_until', 'max_students', 'max_faculty', 'max_admins', 'features', 'code'] as $k) {
                    $row[$k] = $this->fromDb($existing[$k] ?? null, $this->types($t)[$k] ?? 'text'); // access period and seats stay with the Super Admin
                }
            } elseif ($m['tenant']) {
                if ($existing && $existing['college_id'] !== null && (int)$existing['college_id'] !== $cid) {
                    throw new RuntimeException("$app #$id belongs to another college");
                }
                $row['college_id'] = $cid;
            }
            if (in_array($app, self::ADMIN_ONLY, true) && $role !== 'college_admin') {
                throw new RuntimeException("Only the College Admin can change $app");
            }
        }
        if ($role === 'student') {
            if (!in_array($app, self::STUDENT_WRITE, true)) {
                throw new RuntimeException("Students cannot change $app");
            }
            if (isset(self::OWN[$app])) {
                $col = self::OWN[$app];
                if ((int)($row[$col] ?? 0) !== $me['id'] || ($existing && (int)$existing[$col] !== $me['id'])) {
                    throw new RuntimeException("Students can only change their own $app");
                }
            }
            if ($app === 'notifications') {
                $mine = fn(array $r) => (int)($r['user_id'] ?? 0) === $me['id'] && ($r['type'] ?? '') === 'reminder';
                if (!$existing) { // a student only creates their own reminders ("Class soon", "Assignment due")
                    if (!$mine($row)) {
                        throw new RuntimeException('Students cannot send notifications');
                    }
                } elseif (!$mine($existing)) { // anyone else's notification: only "read" and "dismissed" marks
                    $row = ['id' => $id, 'read_by' => $row['read_by'] ?? [], 'hidden_by' => $row['hidden_by'] ?? []] + $this->toApp($m, $existing);
                }
            }
        }
        if ($role === 'faculty') {
            $this->guardFaculty($app, $row, $existing, $me);
        }
        if ($role === 'hod') {
            $this->guardHod($app, $row, $existing, $me);
        }
        if ($app === 'users') {
            $row = $this->guardUser($row, $existing, $me);
        }
        if ($role === 'student' && isset(self::STUDENT_LOCKED[$app])) {
            $row = $this->lockResults($app, $m, $row, $existing);
        }
        if ($cid !== null && $m['tenant'] && $app !== 'audit') {
            $old = $existing ? $this->toApp($m, $existing) : [];
            $this->checkRefs($row, $old, (int)$cid);
            $this->checkMarks($app, $row, $old);
        }
        if ($app === 'audit') {
            if ($existing) {
                return; // the audit trail is append-only
            }
            $row['actor_id'] = $me['id'];
            $row['actor'] = $me['full_name'];
            $row['college_id'] = $cid ?? ($row['college_id'] ?? null);
            $row['ip'] = $ip;
        }

        if ($app === 'assessments' && $cid !== null) {
            $this->checkAssessmentScope($row, $existing ? $this->toApp($m, $existing) : [], $me);
        }
        if ($app === 'sessions' || $app === 'assessments') {
            $this->checkSchedule($app, $t, $row, $existing, $me, $id, $ip);
        }

        $this->queue[$t][] = [$id, $row, (bool)$existing];
        $this->existing[$t][$id] ??= $row + ['id' => $id]; // a second copy of the same row in this request updates it

        if (!in_array($app, self::NO_AUDIT, true)) {
            $this->auditQueue[] = [$cid ?? ($row['college_id'] ?? null), $me['id'], $me['full_name'], $existing ? "$app.update" : "$app.create", $t, $id, "$t#$id", $ip];
        }
    }

    /**
     * One department per assessment (request): the course, batches, individual students and the HODs / faculty it is sent to
     * must all belong to that department, and a trainer or HOD may only use what their own assignments allow.
     * Only fields that are new or changed are checked, so older records are never blocked.
     */
    private function checkAssessmentScope(array $row, array $old, array $me): void
    {
        $cid = (int)$me['college_id'];
        $role = $me['user_type'];
        $changed = fn(string $k) => array_key_exists($k, $row) && $this->norm($row[$k]) !== $this->norm($old[$k] ?? null);
        $isNew = !$old;
        $watch = ['department_codes', 'course_id', 'batch_ids', 'student_ids', 'assigned_to'];
        if (!$isNew && !array_filter($watch, $changed)) {
            return;
        }
        $merged = $row + $old;
        $codes = array_values(array_filter(array_map('strval', (array)($merged['department_codes'] ?? [])), fn($c) => $c !== ''));
        if (count($codes) > 1) {
            throw new RuntimeException('Choose only one department for an assessment');
        }
        $isRequest = !empty($merged['assigned_to']);
        if (!$codes) {
            if ($isRequest && ($isNew || $changed('assigned_to'))) {
                throw new RuntimeException('Choose the department for this assessment request');
            }
            return;
        }
        $dept = $codes[0];
        $one = function (string $sql, array $args): array|false {
            $st = $this->pdo->prepare($sql);
            $st->execute($args);
            return $st->fetch();
        };
        if (!$one('SELECT id FROM departments WHERE college_id = :c AND code = :d AND deleted_at IS NULL', ['c' => $cid, 'd' => $dept])) {
            throw new RuntimeException('The selected department is not part of your college');
        }
        if ($role === 'hod' && $dept !== (string)$this->hodDepartment($me)) {
            throw new RuntimeException('The HOD can only use their own department');
        }
        if ($role === 'faculty') {
            $allowed = $this->pdo->prepare("SELECT department FROM courses WHERE college_id = :cid AND faculty_id = :me AND deleted_at IS NULL
                UNION SELECT department FROM batches WHERE college_id = :cid AND deleted_at IS NULL AND id IN (" . \App\Services\FacultyScope::BATCHES . ")
                UNION SELECT department FROM users WHERE id = :me");
            $allowed->execute(['cid' => $cid, 'me' => $me['id']]);
            if (!in_array($dept, array_map('strval', $allowed->fetchAll(PDO::FETCH_COLUMN)), true) && !$this->isAssigned($old, $me)) {
                throw new RuntimeException('You are not assigned to that department');
            }
        }
        if (($isNew || $changed('course_id') || $changed('department_codes')) && !empty($merged['course_id'])) {
            $c = $one('SELECT department FROM courses WHERE id = :i AND college_id = :c AND deleted_at IS NULL', ['i' => (int)$merged['course_id'], 'c' => $cid]);
            if (!$c || (string)$c['department'] !== $dept) {
                throw new RuntimeException("The selected course does not belong to the $dept department");
            }
        }
        if ($isNew || $changed('batch_ids') || $changed('department_codes') || $changed('course_id')) {
            $linked = [];
            if (!empty($merged['course_id'])) {
                $links = $this->pdo->prepare('SELECT batch_id FROM batch_courses WHERE college_id = :c AND course_id = :i AND deleted_at IS NULL');
                $links->execute(['c' => $cid, 'i' => (int)$merged['course_id']]);
                $linked = array_map('intval', $links->fetchAll(PDO::FETCH_COLUMN));
            }
            $mineBatches = $role === 'faculty' ? \App\Services\FacultyScope::batchIds() : null;
            foreach ((array)($merged['batch_ids'] ?? []) as $b) {
                $r = $one('SELECT department FROM batches WHERE id = :i AND college_id = :c AND deleted_at IS NULL', ['i' => (int)$b, 'c' => $cid]);
                if (!$r || (string)$r['department'] !== $dept) {
                    throw new RuntimeException("A selected batch does not belong to the $dept department");
                }
                if ($linked && !in_array((int)$b, $linked, true)) {
                    throw new RuntimeException('A selected batch is not taught this course');
                }
                if ($mineBatches !== null && !in_array((int)$b, $mineBatches, true) && !$this->isAssigned($old, $me)) {
                    throw new RuntimeException('A selected batch is not one of your batches');
                }
            }
        }
        if ($isNew || $changed('assigned_to') || $changed('department_codes')) {
            foreach ((array)($merged['assigned_to'] ?? []) as $u) {
                $r = $one("SELECT user_type FROM users WHERE id = :i AND college_id = :c AND deleted_at IS NULL AND status = 'active'
                    AND (department = :d OR id IN (SELECT faculty_id FROM courses WHERE college_id = :c AND department = :d AND deleted_at IS NULL AND faculty_id IS NOT NULL))", ['i' => (int)$u, 'c' => $cid, 'd' => $dept]);
                if (!$r || !in_array($r['user_type'], ['hod', 'faculty'], true)) {
                    throw new RuntimeException("Every person the request is sent to must be an active HOD or faculty of the $dept department");
                }
            }
        }
        if ($isNew || $changed('student_ids') || $changed('department_codes')) {
            $mineStudents = $role === 'faculty' ? \App\Services\FacultyScope::studentIds() : null;
            foreach ((array)($merged['student_ids'] ?? []) as $sid) {
                $r = $one("SELECT department FROM users WHERE id = :i AND college_id = :c AND user_type = 'student' AND deleted_at IS NULL", ['i' => (int)$sid, 'c' => $cid]);
                if (!$r || (string)$r['department'] !== $dept) {
                    throw new RuntimeException("A selected student does not belong to the $dept department");
                }
                if ($mineStudents !== null && !in_array((int)$sid, $mineStudents, true)) {
                    throw new RuntimeException('A selected student is not one of your students');
                }
            }
        }
    }

    /** students cannot grade themselves or approve their own requests */
    private function lockResults(string $app, array $m, array $row, ?array $existing): array
    {
        $old = $existing ? $this->toApp($m, $existing) : null;
        foreach (self::STUDENT_LOCKED[$app] as $col => $fresh) {
            if ($old !== null) {
                if (array_key_exists($col, $row)) {
                    $row[$col] = $old[$col] ?? null; // keep what the trainer set
                }
            } elseif ((string)($row[$col] ?? '') !== '' && (string)$row[$col] !== $fresh) {
                throw new RuntimeException('Students cannot set ' . str_replace('_', ' ', $col));
            }
        }
        return $row;
    }

    /** every batch, course, person… that is newly picked must exist and belong to this college */
    private function checkRefs(array $row, array $old, int $cid): void
    {
        foreach (self::REFS as $col => $app) {
            if (!array_key_exists($col, $row) || !isset($this->meta[$app]) || $this->norm($old[$col] ?? null) === $this->norm($row[$col])) {
                continue;
            }
            $name = str_replace('_', ' ', preg_replace('/_ids?$/', '', $col));
            foreach (array_diff((array)$row[$col], (array)($old[$col] ?? [])) as $ref) {
                if ($ref === null || $ref === '' || (string)$ref === '0' || isset($this->incoming[$app][(int)$ref])) {
                    continue;
                }
                $found = is_numeric($ref) ? $this->findRaw($this->meta[$app]['table'], (int)$ref) : null;
                if (!$found || (($found['college_id'] ?? null) !== null && (int)$found['college_id'] !== $cid)) {
                    throw new RuntimeException("The selected $name is not part of your college");
                }
                if (in_array($col, ['student_id', 'student_ids'], true) && ($found['user_type'] ?? '') !== 'student') {
                    throw new RuntimeException('The selected person is not a student');
                }
            }
        }
    }

    /** awarded marks and scores stay between 0 and the most that can be earned */
    private function checkMarks(string $app, array $row, array $old): void
    {
        $changed = fn(string $col) => array_key_exists($col, $row) && $row[$col] !== null && $row[$col] !== '' && $this->norm($old[$col] ?? null) !== $this->norm($row[$col]);
        $within = function (mixed $v, float $max, string $what): void {
            if (!is_numeric($v) || (float)$v < 0 || (float)$v > $max) {
                throw new RuntimeException("$what must be between 0 and $max");
            }
        };
        $merged = $row + $old;
        if ($app === 'submissions' && $changed('marks')) {
            $within($row['marks'], (float)$this->rawField('assignments', $merged['assignment_id'] ?? 0, 'max_marks'), 'Marks');
        }
        if ($app === 'attempts') {
            foreach (['score', 'auto_score'] as $col) {
                if ($changed($col)) {
                    $within($row[$col], (float)($merged['max_score'] ?? 0), 'Score');
                }
            }
            if ($changed('manual_marks')) {
                foreach ((array)$row['manual_marks'] as $qid => $v) {
                    $within($v, (float)($this->rawField('questions', (int)$qid, 'marks') ?: 1), 'Marks for a question');
                }
            }
        }
        if ($app === 'reevaluations' && $changed('new_score')) {
            $within($row['new_score'], (float)$this->rawField('assessment_attempts', $merged['attempt_id'] ?? 0, 'max_score'), 'The new score');
        }
        if ($app === 'mock_interviews' && $changed('score')) {
            $within($row['score'], 100, 'Interview score');
        }
    }

    /** format, range, required and duplicate rules for the values being added or changed (old untouched data is left alone) */
    private function checkFields(string $app, array $m, array $row, ?array $existing): void
    {
        if (!isset(Validator::REQUIRED[$app])) {
            return;
        }
        $old = $existing ? $this->toApp($m, $existing) : [];
        $merged = $row + $old;
        $college = $this->me()['college_id'] ?? ($merged['college_id'] ?? null);
        foreach ($row as $col => $v) {
            if (!is_string($col) || ($existing && $this->norm($old[$col] ?? null) === $this->norm($v))) {
                continue;
            }
            if (in_array($col, Validator::REQUIRED[$app], true) && trim((string)(is_scalar($v) ? $v : '')) === '') {
                throw new RuntimeException(ucfirst(str_replace('_', ' ', $col)) . ' is required');
            }
            if ($problem = Validator::fieldProblem($app, $col, $v, $merged)) {
                throw new RuntimeException($problem);
            }
            if (in_array($col, Validator::UNIQUE[$app] ?? [], true) && is_scalar($v) && trim((string)$v) !== '' && isset($m['columns'][$col])) {
                $value = mb_strtolower(trim((string)$v));
                $key = "$app|$col|$college|$value";
                $sql = "SELECT 1 FROM {$this->q($m['table'])} WHERE lower(trim({$this->q($m['columns'][$col])})) = :v AND id <> :id AND deleted_at IS NULL";
                $args = ['v' => $value, 'id' => (int)$row['id']];
                if ($m['tenant'] && $college !== null) {
                    $sql .= ' AND college_id = :c';
                    $args['c'] = (int)$college;
                }
                $st = $this->pdo->prepare("$sql LIMIT 1");
                $st->execute($args);
                if (isset($this->seenValues[$key]) || $st->fetchColumn()) {
                    throw new RuntimeException(ucfirst(str_replace('_', ' ', $col)) . ' "' . trim((string)$v) . '" is already used');
                }
                $this->seenValues[$key] = true;
            }
        }
        if (in_array($app, ['years', 'semesters'], true) && (array_key_exists('starts_at', $row) || array_key_exists('ends_at', $row))
            && !empty($merged['starts_at']) && !empty($merged['ends_at']) && (string)$merged['ends_at'] <= (string)$merged['starts_at']) {
            throw new RuntimeException('The end date must be after the start date');
        }
    }

    /** every phone column that is being set or changed must be a real 10-digit mobile number */
    private function checkPhones(string $app, array $row, ?array $existing): void
    {
        foreach ($row as $col => $v) {
            if (!is_string($col) || !Validator::isPhoneColumn($col) || !is_string($v) || trim($v) === '') {
                continue;
            }
            if ($existing && (string)($existing[$col] ?? '') === $v) {
                continue; // unchanged old data is not re-judged
            }
            if (!Validator::isPhone($v)) {
                throw new RuntimeException('Phone number must be a valid 10-digit mobile number (' . str_replace('_', ' ', $col) . ')');
            }
        }
    }

    /** a new "Seat request: +N kind …" ticket needs a sensible number, and only one of each kind may be waiting */
    private function checkSeatRequest(array $row, int $cid): void
    {
        $subject = (string)($row['subject'] ?? '');
        if (!str_starts_with($subject, 'Seat request:')) {
            return;
        }
        if (!preg_match('/^Seat request: \+([1-9]\d{0,5}) (students|faculty \/ hod|college admins) /', $subject, $m)) {
            throw new RuntimeException('A seat request needs a whole number of extra seats, at least 1');
        }
        if ((int)$m[1] > 100000) {
            throw new RuntimeException('A seat request can ask for at most 100000 seats');
        }
        $st = $this->pdo->prepare("SELECT COUNT(*) FROM tickets WHERE college_id = :c AND deleted_at IS NULL AND COALESCE(status, 'open') <> 'resolved' AND subject LIKE :s");
        $st->execute(['c' => $cid, 's' => "Seat request: +% {$m[2]} %"]);
        if ((int)$st->fetchColumn() > 0) {
            throw new RuntimeException("A request for more {$m[2]} is already waiting for an answer");
        }
    }

    /** college rows written by the Super Admin: valid dates, a sensible subscription and quotas that never drop below seats in use */
    private function checkCollege(array $row, ?array $existing, int $id): void
    {
        $merged = $row + ($existing ?? []);
        /* A renewal or seat change arrives with a history row that holds the values the Super Admin was looking at ("previous").
           If the college has changed since (another admin saved first), refuse: nothing is saved and the screen reloads. */
        if ($existing) {
            $cols = ['max_students' => 'prev_students', 'max_faculty' => 'prev_faculty', 'max_admins' => 'prev_admins', 'starts_at' => 'prev_starts_at', 'ends_at' => 'prev_ends_at'];
            foreach ($this->incomingRows['license_history'] ?? [] as $h) {
                if ((int)($h['college_id'] ?? 0) !== $id || empty($h['snapshot'])) {
                    continue;
                }
                foreach ($cols as $col => $key) {
                    $now = $existing[$col] ?? null;
                    $was = $h[$key] ?? null;
                    $same = str_starts_with($col, 'max_') ? (string)(int)$now === (string)(int)$was : substr((string)$now, 0, 10) === substr((string)$was, 0, 10);
                    if (!$same) {
                        throw new RuntimeException('This college was changed by another admin while you were editing. Nothing was saved; the page now shows the latest values.');
                    }
                }
            }
        }
        foreach (['starts_at', 'ends_at'] as $k) {
            if (isset($row[$k]) && $row[$k] !== '' && !Validator::isDate((string)$row[$k])) {
                throw new RuntimeException("$k must be a real date (YYYY-MM-DD)");
            }
        }
        if (!$existing) {
            foreach (['name', 'code', 'email', 'location'] as $k) {
                if (trim((string)($row[$k] ?? '')) === '') {
                    throw new RuntimeException("College $k is required");
                }
            }
            if (!preg_match('/^[A-Z0-9]{3,10}$/', (string)$row['code'])) {
                throw new RuntimeException('College code must be 3-10 capital letters or digits');
            }
            if (empty($row['starts_at']) || empty($row['ends_at'])) {
                throw new RuntimeException('A new college needs a start and end date');
            }
            if ((string)$row['starts_at'] < date('Y-m-d')) {
                throw new RuntimeException('Access cannot start in the past');
            }
        }
        if (!empty($merged['starts_at']) && !empty($merged['ends_at']) && (string)$merged['ends_at'] < (string)$merged['starts_at']) {
            throw new RuntimeException('The end date cannot be before the start date');
        }
        $seat = ['max_students' => ["user_type = 'student'", 'student'], 'max_faculty' => ["user_type IN ('faculty','hod')", 'faculty'], 'max_admins' => ["user_type = 'college_admin'", 'admin']];
        foreach ($seat as $k => [$cond, $label]) {
            if (!array_key_exists($k, $row)) {
                continue;
            }
            if (!is_numeric($row[$k]) || (int)$row[$k] < 1) {
                throw new RuntimeException("The $label licence must be at least 1");
            }
            if ((float)$row[$k] > 100000 || floor((float)$row[$k]) !== (float)$row[$k]) {
                throw new RuntimeException("The $label seats must be a whole number up to 100000");
            }
            if ($existing && (int)$row[$k] < (int)($existing[$k] ?? 0)) { // business rule: seats can stay the same or grow, never shrink
                throw new RuntimeException('The ' . $label . ' seats can only stay the same or increase (now ' . (int)$existing[$k] . '). They cannot be reduced.');
            }
            if ($existing) {
                $st = $this->pdo->prepare("SELECT COUNT(*) FROM users WHERE college_id = :c AND $cond AND status = 'active' AND deleted_at IS NULL");
                $st->execute(['c' => $id]);
                $used = (int)$st->fetchColumn();
                if ((int)$row[$k] < $used) {
                    throw new RuntimeException("The $label licence cannot go below the $used seats already in use");
                }
            }
        }
    }

    /* ---------------------------------------------------------------- scheduling conflicts */

    /** a value as comparable text (JSON lists are decoded first so "[1, 2]" equals "[1,2]") */
    private function norm(mixed $v): string
    {
        if (is_string($v) && ($v[0] ?? '') === '[') {
            $v = json_decode($v, true) ?? $v;
        }
        return is_array($v) ? json_encode(array_values($v)) : (string)$v;
    }

    /**
     * Authoritative clash check for class/CRT sessions and fixed-time exams, run inside the sync transaction.
     * A per-college advisory lock makes two admins booking at the same moment queue up instead of both passing.
     * Only a College Admin may override, with a written reason that goes to the audit trail.
     */
    private function checkSchedule(string $app, string $t, array $row, ?array $existing, array $me, int $id, string $ip): void
    {
        $cid = $me['college_id'];
        if ($cid === null) {
            return;
        }
        $merged = $row + ($existing ?? []);
        $skip = $app === 'sessions' ? ['cancelled', 'completed'] : ['draft', 'closed'];
        if (in_array($merged['status'] ?? null, $skip, true)) {
            return;
        }
        $watch = $app === 'sessions' ? ['date', 'start', 'end', 'faculty_id', 'batch_id', 'room', 'mode', 'status'] : ['start_at', 'end_at', 'duration', 'batch_ids', 'student_ids', 'department_codes', 'status'];
        if ($existing) { // an update that touches nothing about time or resources is not re-validated (old data is never blocked by this)
            $changed = false;
            foreach ($watch as $k) {
                if (array_key_exists($k, $row) && $this->norm($row[$k]) !== $this->norm($existing[$k] ?? '')) {
                    $changed = true;
                }
            }
            if (!$changed) {
                return;
            }
        }
        ConflictService::lock($this->pdo, (int)$cid);
        if ($app === 'sessions') {
            $pending = [];
            foreach ($this->queue['class_sessions'] ?? [] as [$pid, $prow]) {
                if ($pid !== $id && !in_array($prow['status'] ?? null, ['cancelled'], true)) {
                    $pending[] = ['id' => $pid, 'title' => $prow['title'] ?? 'Session', 'start' => $prow['start'] ?? '', 'end' => $prow['end'] ?? '', 'faculty_id' => $prow['faculty_id'] ?? null,
                        'batch_id' => $prow['batch_id'] ?? null, 'room' => $prow['room'] ?? '', 'mode' => $prow['mode'] ?? '', 'date' => $prow['date'] ?? ''];
                }
            }
            $pending = array_values(array_filter($pending, fn($p) => $p['date'] === ($merged['date'] ?? null)));
            $conflicts = ConflictService::forSession($this->pdo, (int)$cid, $merged, $existing ? $id : null, $pending);
        } else {
            $conflicts = ConflictService::forExam($this->pdo, (int)$cid, $merged, $existing ? $id : null);
        }
        if (!$conflicts) {
            return;
        }
        $ov = $row['conflict_override'] ?? null;
        if (is_array($ov) && $me['user_type'] === 'college_admin' && strlen(trim((string)($ov['reason'] ?? ''))) >= 8) {
            $this->auditQueue[] = [$cid, $me['id'], $me['full_name'], 'conflict.override', $t, $id,
                "$t#$id · " . implode(',', array_column($conflicts, 'type')) . ' · reason: ' . trim((string)$ov['reason']), $ip];
            return;
        }
        throw new ConflictException($conflicts);
    }

    /** loads the rows of one table that this request may change, in one query */
    private function prefetch(string $t, array $ids): void
    {
        $ids = array_values(array_unique(array_filter(array_map(fn($x) => is_int($x) || (is_string($x) && ctype_digit($x)) ? (int)$x : null, $ids), fn($x) => $x !== null)));
        if (!$ids) {
            return;
        }
        $st = $this->pdo->prepare('SELECT * FROM ' . $this->q($t) . ' WHERE id IN (SELECT (jsonb_array_elements_text(CAST(:ids AS jsonb)))::bigint)');
        $st->execute(['ids' => json_encode($ids)]);
        foreach ($st->fetchAll() as $r) {
            $this->existing[$t][(int)$r['id']] = $r;
        }
    }

    /** writes the queued rows of one table: grouped INSERTs for new rows, grouped UPDATEs for existing ones */
    private function flushTable(string $app, array $m): void
    {
        $t = $m['table'];
        $items = $this->queue[$t] ?? [];
        unset($this->queue[$t]);
        if (!$items) {
            return;
        }
        if ($app === 'users') {
            $this->checkNewUsers();
        }
        $types = $this->types($t);
        $groups = [];
        foreach ($items as [$id, $row, $exists]) {
            $vals = $this->dbValues($t, $m, $row);
            $key = ($exists ? 'u:' : 'i:') . implode(',', array_keys($vals));
            $groups[$key][] = [$id, $vals];
        }
        foreach ($groups as $key => $list) {
            $exists = $key[0] === 'u';
            $cols = array_keys($list[0][1]);
            if ($exists && !$cols) {
                continue;
            }
            foreach (array_chunk($list, 200) as $chunk) {
                $params = [];
                $tuples = [];
                foreach ($chunk as $r => [$id, $vals]) {
                    $cells = [$exists ? "CAST(:r{$r}_id AS bigint)" : ":r{$r}_id"];
                    $params[":r{$r}_id"] = $id;
                    foreach ($cols as $c => $col) {
                        $cells[] = $exists ? "CAST(:r{$r}_c{$c} AS {$types[$col]})" : ":r{$r}_c{$c}";
                        $params[":r{$r}_c{$c}"] = $vals[$col];
                    }
                    $tuples[] = '(' . implode(', ', $cells) . ')';
                }
                $names = array_map(fn($c) => $this->q($c), $cols);
                if ($exists) {
                    $sql = 'UPDATE ' . $this->q($t) . ' AS t SET ' . implode(', ', array_map(fn($n) => "$n = v.$n", $names))
                        . ' FROM (VALUES ' . implode(', ', $tuples) . ') AS v(id' . ($names ? ', ' . implode(', ', $names) : '') . ') WHERE t.id = v.id';
                } else {
                    $sql = 'INSERT INTO ' . $this->q($t) . ' (id' . ($names ? ', ' . implode(', ', $names) : '') . ') VALUES ' . implode(', ', $tuples);
                }
                $st = $this->pdo->prepare($sql);
                foreach ($params as $k => $v) {
                    $st->bindValue($k, $v, match (true) { $v === null => PDO::PARAM_NULL, is_bool($v) => PDO::PARAM_BOOL, is_int($v) => PDO::PARAM_INT, default => PDO::PARAM_STR });
                }
                $st->execute();
            }
        }
        $ids = array_column($items, 0);
        $small = array_filter($items, fn($it) => !$it[2] && $it[0] < 1000000000000);
        if ($small) { // imports with explicit small ids: keep the table's id sequence ahead of them (see migration 004)
            $this->pdo->query("SELECT setval(pg_get_serial_sequence('" . $this->q($t) . "', 'id'), GREATEST((SELECT MAX(id) FROM " . $this->q($t) . ' WHERE id < 1000000000000), 1))');
        }
        if ($app === 'colleges') {
            foreach (array_unique($ids) as $id) {
                $this->mirrorCollege($id);
            }
        }
        if ($app === 'users') { // role link used by RbacMiddleware on the older /api routes
            $this->pdo->prepare('INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u JOIN roles r ON r.code = u.user_type
                WHERE u.id IN (SELECT (jsonb_array_elements_text(CAST(:ids AS jsonb)))::bigint) ON CONFLICT DO NOTHING')->execute(['ids' => json_encode(array_values(array_unique($ids)))]);
        }
    }

    /** one query for duplicate emails and one count per college and role for the licence quota */
    private function checkNewUsers(): void
    {
        $users = $this->newUsers;
        $this->newUsers = [];
        if (!$users) {
            return;
        }
        $emails = array_column($users, 0);
        if (count($emails) !== count(array_unique($emails))) {
            throw new RuntimeException('The same email appears twice in this change');
        }
        $st = $this->pdo->prepare('SELECT lower(email) FROM users WHERE lower(email) IN (SELECT jsonb_array_elements_text(CAST(:e AS jsonb)))');
        $st->execute(['e' => json_encode($emails)]);
        if ($taken = $st->fetchAll(PDO::FETCH_COLUMN)) {
            throw new RuntimeException('Email already in use: ' . implode(', ', $taken));
        }
        $need = [];
        foreach ($users as [, $college, $type, $status]) {
            if ($college !== null && $status === 'active') {
                $need["$college|$type"] = ($need["$college|$type"] ?? 0) + 1;
            }
        }
        foreach ($need as $k => $n) {
            [$college, $type] = explode('|', $k);
            QuotaGuard::assertAvailable($this->pdo, (int)$college, $type, $n);
        }
    }

    private function flushAudit(): void
    {
        if (!$this->auditQueue) {
            return;
        }
        foreach (array_chunk($this->auditQueue, 300) as $chunk) {
            $tuples = [];
            $params = [];
            foreach ($chunk as $i => $a) {
                $tuples[] = "(:c$i, :u$i, :n$i, :a$i, :t$i, :r$i, :g$i, :ip$i, NOW())";
                [$params["c$i"], $params["u$i"], $params["n$i"], $params["a$i"], $params["t$i"], $params["r$i"], $params["g$i"], $params["ip$i"]] = $a;
            }
            $this->pdo->prepare('INSERT INTO audit_logs (college_id, actor_user_id, actor, action_type, target_table, target_record_id, target, ip_address, created_at) VALUES ' . implode(', ', $tuples))->execute($params);
        }
        $this->auditQueue = [];
    }

    private function deleteRows(string $app, array $ids, array $me): void
    {
        if (!in_array($app, self::HARD_DELETE, true) || !isset($this->meta[$app])) {
            throw new RuntimeException("Rows of $app cannot be deleted");
        }
        $m = $this->meta[$app];
        foreach ($ids as $id) {
            $row = $this->findRaw($m['table'], (int)$id);
            if (!$row) {
                continue;
            }
            if ($me['college_id'] !== null && (int)$row['college_id'] !== $me['college_id']) {
                throw new RuntimeException("$app #$id belongs to another college");
            }
            if ($me['user_type'] === 'student') {
                $col = self::OWN[$app] ?? null;
                if (!$col || (int)$row[$col] !== $me['id']) {
                    throw new RuntimeException("Students can only remove their own $app");
                }
            }
            $this->pdo->prepare('DELETE FROM ' . $this->q($m['table']) . ' WHERE id = :id')->execute(['id' => (int)$id]);
        }
    }

    private function guardUser(array $row, ?array $existing, array $me): array
    {
        $role = $me['user_type'];
        unset($row['password_hash'], $row['password']);
        $own = $existing && (int)$existing['id'] === $me['id'];
        if (!in_array($role, ['super_admin', 'college_admin'], true)) {
            if (!$own) {
                throw new RuntimeException('You can only change your own profile');
            }
        }
        if ($own && ($existing['user_type'] ?? '') === 'student') {
            $row['roll_number'] = $existing['roll_number']; // it is the student's login ID
        }
        if ($own) {
            foreach (self::LOCKED_USER_COLS as $k) {
                $row[$k] = $existing[$k];
            }
        }
        if ($role === 'college_admin' && ($row['user_type'] ?? '') === 'super_admin') {
            throw new RuntimeException('Not allowed');
        }
        if ($role === 'super_admin' && !$own) { // the Super Admin only creates and edits each college's administrators
            $type = $existing['user_type'] ?? ($row['user_type'] ?? '');
            if ($type !== 'college_admin') {
                throw new RuntimeException('The Super Admin manages college administrators only');
            }
        }
        if (!$existing) {
            $email = strtolower(trim((string)($row['email'] ?? '')));
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                throw new RuntimeException('A valid email is required for a new user');
            }
            $row['email'] = $email;
            $college = $me['college_id'] ?? (isset($row['college_id']) ? (int)$row['college_id'] : null);
            $this->newUsers[] = [$email, $college, (string)($row['user_type'] ?? ''), (string)($row['status'] ?? 'active')]; // checked together in checkNewUsers()
            /* first password: the person sets their own with "Forgot password" (reset flow); until then this one works */
            $this->firstPasswordHash ??= password_hash(getenv('DEFAULT_USER_PASSWORD') ?: 'Welcome@123', PASSWORD_BCRYPT);
            $row['password_hash'] = $this->firstPasswordHash;
            if (($row['user_type'] ?? '') === 'student') {
                /* no shared first password for students: nobody can sign in until they choose one from the invitation */
                $row['password_hash'] = password_hash(bin2hex(random_bytes(24)), PASSWORD_BCRYPT, ['cost' => 4]);
                $this->newStudents[] = (int)$row['id'];
            } elseif (\App\Core\Mailer::configured()) {
                /* e-mail works: staff and College Admins also choose their own password from the invitation */
                $row['password_hash'] = password_hash(bin2hex(random_bytes(24)), PASSWORD_BCRYPT, ['cost' => 4]);
                $this->newStudents[] = (int)$row['id'];
            }
        }
        return $row;
    }

    /** app row → [database column => value], unknown fields kept in the extra JSON column */
    private function dbValues(string $t, array $m, array $row): array
    {
        $types = $this->types($t);
        $vals = [];
        $extra = [];
        foreach ($row as $k => $v) {
            if ($k === 'id' || $k === 'extra') {
                continue;
            }
            $col = $m['columns'][$k] ?? $k;
            if (!isset($types[$col])) {
                $extra[$k] = $v; // a field the schema does not have yet
                continue;
            }
            [$ok, $dbv] = $this->toDb($v, $types[$col]);
            if (!$ok) {
                $extra[$k] = $v;
                $dbv = null;
            }
            $vals[$col] = $dbv;
        }
        if (isset($types['extra'])) {
            $vals['extra'] = $extra ? json_encode($extra, JSON_UNESCAPED_UNICODE) : null;
        }
        ksort($vals); // same column order for rows with the same fields, so they share one statement
        return $vals;
    }

    /** app value → [fits the column?, database value] */
    private function toDb(mixed $v, string $type): array
    {
        if ($v === null) {
            return [true, null];
        }
        switch ($type) {
            case 'jsonb':
            case 'json':
                return [true, json_encode($v, JSON_UNESCAPED_UNICODE)];
            case 'boolean':
                return [true, filter_var($v, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? (bool)$v];
            case 'bigint':
            case 'integer':
            case 'smallint':
                if ($v === '') return [true, null];
                return is_numeric($v) && (float)$v == (int)$v ? [true, (int)$v] : [false, null];
            case 'double precision':
            case 'numeric':
            case 'real':
                if ($v === '') return [true, null];
                return is_numeric($v) ? [true, (string)$v] : [false, null];
            case 'date':
                if ($v === '') return [true, null];
                return is_string($v) && preg_match('/^\d{4}-\d\d-\d\d/', $v) ? [true, substr($v, 0, 10)] : [false, null];
            case 'timestamp without time zone':
            case 'timestamp with time zone':
                if ($v === '') return [true, null];
                return is_string($v) && preg_match('/^\d{4}-\d\d-\d\d([ T]\d\d:\d\d(:\d\d)?)?/', $v) ? [true, str_replace('T', ' ', $v)] : [false, null];
            default:
                return [true, is_array($v) ? json_encode($v, JSON_UNESCAPED_UNICODE) : (is_bool($v) ? ($v ? 'true' : 'false') : (string)$v)];
        }
    }

    /** keep the legacy quota and subscription tables (used by QuotaGuard and SubscriptionMiddleware) in step with the college row */
    private function mirrorCollege(int $id): void
    {
        $c = $this->findRaw('colleges', $id);
        if (!$c) {
            return;
        }
        $this->pdo->prepare(
            'INSERT INTO license_quotas (college_id, max_students, max_faculty, max_admins) VALUES (:id, :s, :f, :a)
             ON CONFLICT (college_id) DO UPDATE SET max_students = EXCLUDED.max_students, max_faculty = EXCLUDED.max_faculty, max_admins = EXCLUDED.max_admins, updated_at = NOW()'
        )->execute(['id' => $id, 's' => (int)($c['max_students'] ?? 500), 'f' => (int)($c['max_faculty'] ?? 50), 'a' => (int)($c['max_admins'] ?? 5)]);
        $c['plan_id'] = $c['plan_id'] ?: $this->pdo->query('SELECT id FROM plans ORDER BY id LIMIT 1')->fetchColumn();
        if (empty($c['plan_id']) || empty($c['starts_at']) || empty($c['ends_at'])) {
            return;
        }
        $status = in_array($c['status'], ['active', 'grace', 'expired', 'suspended'], true) ? $c['status'] : 'suspended';
        $sub = $this->pdo->prepare('SELECT id FROM subscriptions WHERE college_id = :id AND deleted_at IS NULL ORDER BY id DESC LIMIT 1');
        $sub->execute(['id' => $id]);
        $sid = $sub->fetchColumn();
        $args = ['plan' => $c['plan_id'], 's' => $c['starts_at'], 'e' => $c['ends_at'], 'g' => $c['grace_until'], 'st' => $status];
        if ($sid) {
            $this->pdo->prepare('UPDATE subscriptions SET plan_id = :plan, starts_at = :s, ends_at = :e, grace_until = :g, status = :st, updated_at = NOW() WHERE id = :sid')->execute($args + ['sid' => $sid]);
        } else {
            $this->pdo->prepare('INSERT INTO subscriptions (college_id, plan_id, starts_at, ends_at, grace_until, status) VALUES (:id, :plan, :s, :e, :g, :st)')->execute($args + ['id' => $id]);
        }
    }

    /* ---------------------------------------------------------------- helpers */

    private function me(): array
    {
        $u = Auth::user();
        if (!$u) {
            Response::error('Unauthenticated', 401);
        }
        if ($this->onHold($u)) {
            Response::error('Your college is on hold. Please contact Agnes IT Solutions. Your data is safe.', 402);
        }
        return $u;
    }

    /** a suspended, expired or archived college is locked; its data stays */
    public function onHold(array $u): bool
    {
        if ($u['college_id'] === null) {
            return false;
        }
        $st = $this->pdo->prepare('SELECT status, ends_at, grace_until FROM colleges WHERE id = :id');
        $st->execute(['id' => $u['college_id']]);
        $col = $st->fetch();
        $last = $col ? max((string)$col['ends_at'], (string)$col['grace_until']) : '';
        return !$col || in_array($col['status'], ['suspended', 'expired', 'archived'], true) || ($last !== '' && substr($last, 0, 10) < date('Y-m-d'));
    }

    private function findRaw(string $t, int $id): ?array
    {
        $st = $this->pdo->prepare('SELECT * FROM ' . $this->q($t) . ' WHERE id = :id');
        $st->execute(['id' => $id]);
        return $st->fetch() ?: null;
    }

    /** column → data type, from the database itself (so only real columns are ever written) */
    private function types(string $t): array
    {
        if (!$this->types) {
            /* the schema changes only through migrations (run_migration.php deletes this cache) */
            $cache = dirname(__DIR__, 3) . '/storage/cache/column_types.json';
            $this->types = is_file($cache) ? (json_decode((string)file_get_contents($cache), true) ?: []) : [];
            if (!$this->types) {
                foreach ($this->pdo->query("SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema = 'public'") as $c) {
                    $this->types[$c['table_name']][$c['column_name']] = $c['data_type'];
                }
                @mkdir(dirname($cache), 0775, true);
                @file_put_contents($cache, json_encode($this->types), LOCK_EX);
            }
        }
        return $this->types[$t] ?? [];
    }

    private function q(string $ident): string
    {
        if (!preg_match('/^[a-z_][a-z0-9_]*$/', $ident)) {
            throw new RuntimeException("Bad identifier: $ident");
        }
        return '"' . $ident . '"';
    }
}
