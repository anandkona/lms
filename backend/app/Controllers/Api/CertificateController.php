<?php
declare(strict_types=1);

namespace App\Controllers\Api;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Core\TenantContext;

final class CertificateController
{
    public function listMine(Request $request): never
    {
        $stmt = Database::connection()->prepare(
            'SELECT * FROM certificates WHERE college_id = :cid AND student_id = :sid ORDER BY id DESC'
        );
        $stmt->execute(['cid' => TenantContext::requireCollegeId(), 'sid' => (int)TenantContext::userId()]);
        Response::json(['ok' => true, 'data' => $stmt->fetchAll()]);
    }

    public function issueCertificate(Request $request): never
    {
        $studentId = (int)$request->input('student_id', 0);
        if ($studentId <= 0) {
            Response::error('student_id is required', 422);
        }
        $certNo = 'CERT-' . TenantContext::requireCollegeId() . '-' . strtoupper(bin2hex(random_bytes(4)));
        $stmt = Database::connection()->prepare(
            'INSERT INTO certificates (college_id, template_id, student_id, certificate_number, file_path)
             VALUES (:cid, :tid, :sid, :cno, :fp) RETURNING id'
        );
        $stmt->execute([
            'cid' => TenantContext::requireCollegeId(),
            'tid' => $request->input('template_id'),
            'sid' => $studentId,
            'cno' => $certNo,
            'fp' => $certNo . '.pdf',
        ]);
        Response::json(['ok' => true, 'id' => (int)$stmt->fetchColumn(), 'certificate_number' => $certNo], 201);
    }

    public function verifyPublic(Request $request, array $params): never
    {
        $stmt = Database::connection()->prepare(
            'SELECT certificate_number, issued_at FROM certificates WHERE certificate_number = :cno LIMIT 1'
        );
        $stmt->execute(['cno' => (string)($params['number'] ?? '')]);
        $row = $stmt->fetch();
        if (!$row) {
            Response::error('Certificate not found', 404);
        }
        Response::json(['ok' => true, 'data' => $row]);
    }
}
