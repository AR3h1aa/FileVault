<?php
include 'config.php';

$search = isset($_GET['search']) ? mysqli_real_escape_string($conn, $_GET['search']) : '';
$sort = isset($_GET['sort']) ? $_GET['sort'] : 'newest';

$orderBy = "uploaded_at DESC";
switch($sort) {
    case 'oldest': $orderBy = "uploaded_at ASC"; break;
    case 'size':   $orderBy = "file_size DESC"; break;
    case 'name':   $orderBy = "original_name ASC"; break;
}

$sql = "SELECT * FROM files 
        WHERE original_name LIKE '%$search%' 
        ORDER BY $orderBy";

$result = mysqli_query($conn, $sql);
$files = [];

while ($row = mysqli_fetch_assoc($result)) {
    $files[] = $row;
}

header('Content-Type: application/json');
echo json_encode($files);

mysqli_close($conn);
?>