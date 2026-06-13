<?php
if (!isset($_GET['id'])) exit;

$conn = mysqli_connect('localhost', 'root', '', 'filevault');
$id = (int)$_GET['id'];

$result = mysqli_query($conn, "SELECT saved_name FROM files WHERE id = $id");
if ($row = mysqli_fetch_assoc($result)) {
    @unlink('uploads/' . $row['saved_name']);
    mysqli_query($conn, "DELETE FROM files WHERE id = $id");
}

mysqli_close($conn);
header('Location: gallery.php');
?>