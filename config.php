<?php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'filevault');
define('UPLOAD_DIR', 'uploads/');
define('CHUNK_DIR', 'chunks/');

define('MAX_FILE_SIZE', 20 * 1024 * 1024 * 1024); // 20 GB
define('CHUNK_SIZE', 20 * 1024 * 1024);           // 20 MB - good for mobile

$conn = mysqli_connect(DB_HOST, DB_USER, DB_PASS, DB_NAME);
if (!$conn) die("Connection failed");
mysqli_set_charset($conn, "utf8mb4");

if (!is_dir(UPLOAD_DIR)) mkdir(UPLOAD_DIR, 0755, true);
if (!is_dir(CHUNK_DIR))  mkdir(CHUNK_DIR, 0755, true);
?>