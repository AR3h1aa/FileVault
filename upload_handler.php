<?php
include 'config.php';

header('Content-Type: application/json');

$sessionId     = $_POST['session_id'] ?? '';
$chunkIndex    = (int)($_POST['chunk_index'] ?? 0);
$totalChunks   = (int)($_POST['total_chunks'] ?? 0);
$originalName  = $_POST['original_name'] ?? 'unknown';

if (empty($sessionId) || !isset($_FILES['chunk'])) {
    echo json_encode(['error' => 'Missing data']);
    exit;
}

$chunkDir = CHUNK_DIR . preg_replace('/[^a-zA-Z0-9_-]/', '', $sessionId) . '/';
if (!is_dir($chunkDir)) mkdir($chunkDir, 0755, true);

$chunkPath = $chunkDir . 'chunk_' . $chunkIndex;

if (move_uploaded_file($_FILES['chunk']['tmp_name'], $chunkPath)) {
    // ذخیره وضعیت
    $sql = "INSERT INTO upload_sessions 
            (session_id, original_name, total_chunks, chunks_received, file_size)
            VALUES (?, ?, ?, 1, ?) 
            ON DUPLICATE KEY UPDATE chunks_received = chunks_received + 1, file_size = file_size + ?";
    
    $stmt = mysqli_prepare($conn, $sql);
    $chunkSize = $_FILES['chunk']['size'];
    mysqli_stmt_bind_param($stmt, "ssiii", $sessionId, $originalName, $totalChunks, $chunkSize, $chunkSize);
    mysqli_stmt_execute($stmt);

    // چک کردن کامل شدن
    $result = mysqli_query($conn, "SELECT chunks_received, total_chunks, original_name 
                                   FROM upload_sessions WHERE session_id = '$sessionId'");
    $row = mysqli_fetch_assoc($result);

    if ($row && $row['chunks_received'] >= $row['total_chunks']) {
        // ادغام نهایی
        $finalName = uniqid('fv_') . '_' . basename($row['original_name']);
        $finalPath = UPLOAD_DIR . $finalName;

        $out = fopen($finalPath, 'wb');
        for ($i = 0; $i < $row['total_chunks']; $i++) {
            $part = $chunkDir . 'chunk_' . $i;
            if (file_exists($part)) {
                $in = fopen($part, 'rb');
                stream_copy_to_stream($in, $out);
                fclose($in);
                unlink($part);
            }
        }
        fclose($out);
        rmdir($chunkDir);

        $size = filesize($finalPath);
        $type = mime_content_type($finalPath) ?: 'application/octet-stream';
        $origEsc = mysqli_real_escape_string($conn, $row['original_name']);

        mysqli_query($conn, "INSERT INTO files 
            (original_name, saved_name, file_size, mime_type, status) 
            VALUES ('$origEsc', '$finalName', $size, '$type', 'completed')");

        mysqli_query($conn, "DELETE FROM upload_sessions WHERE session_id = '$sessionId'");

        echo json_encode(['success' => true, 'completed' => true, 'filename' => $row['original_name']]);
    } else {
        echo json_encode([
            'success' => true, 
            'completed' => false, 
            'progress' => round(($row['chunks_received'] / $row['total_chunks']) * 100, 1)
        ]);
    }
} else {
    echo json_encode(['error' => 'Failed to save chunk']);
}
mysqli_close($conn);
?>