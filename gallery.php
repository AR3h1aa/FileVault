<?php
$conn = mysqli_connect('localhost', 'root', '', 'filevault');
if (!$conn) die("Connection failed");

$search = isset($_GET['search']) ? mysqli_real_escape_string($conn, $_GET['search']) : '';
$sort = isset($_GET['sort']) ? $_GET['sort'] : 'newest';

$order = "uploaded_at DESC";
if ($sort === 'oldest') $order = "uploaded_at ASC";
if ($sort === 'size') $order = "file_size DESC";
if ($sort === 'name') $order = "original_name ASC";

$sql = "SELECT * FROM files WHERE original_name LIKE '%$search%' ORDER BY $order";
$result = mysqli_query($conn, $sql);
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gallery • FileVault</title>
    <style>
        :root { --bg:#0f0f0f; --card:#1a1a1a; --accent:#00f5ff; }
        body { background:var(--bg); color:#eee; font-family:system-ui; margin:0; }
        .container { max-width:1200px; margin:0 auto; padding:20px; }
        input, select { padding:12px; background:#222; border:none; color:white; border-radius:8px; }
        .grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
            gap: 20px;
            margin-top: 30px;
        }
        .file-card {
            background: var(--card);
            border-radius: 12px;
            overflow: hidden;
            transition: 0.3s;
        }
        .file-card:hover { transform:scale(1.03); }
        .thumb {
            height: 180px;
            background: #111;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 3rem;
            position: relative;
        }
        .info {
            padding: 14px;
        }
        .delete-btn {
            background: #c33;
            color: white;
            border: none;
            padding: 6px 12px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 0.85rem;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1 style="color:var(--accent); text-align:center">File Gallery</h1>
        
        <div style="display:flex; gap:15px; margin:30px 0; flex-wrap:wrap">
            <input type="text" id="searchInput" placeholder="Search files..." value="<?=htmlspecialchars($search)?>" onkeyup="if(event.key==='Enter') location.search='search='+this.value">
            <select onchange="location.search='sort='+this.value">
                <option value="newest" <?= $sort==='newest'?'selected':'' ?>>Newest</option>
                <option value="oldest" <?= $sort==='oldest'?'selected':'' ?>>Oldest</option>
                <option value="size" <?= $sort==='size'?'selected':'' ?>>Largest</option>
                <option value="name" <?= $sort==='name'?'selected':'' ?>>Name A-Z</option>
            </select>
            <a href="index.php" style="color:var(--accent); text-decoration:none; margin-left:auto">← Home</a>
        </div>

        <div class="grid">
            <?php while($row = mysqli_fetch_assoc($result)): 
                $isImage = strpos($row['mime_type'], 'image') !== false;
                $thumb = $isImage ? "uploads/{$row['saved_name']}" : '📄';
            ?>
                <div class="file-card">
                    <div class="thumb">
                        <?php if($isImage): ?>
                            <img src="<?=htmlspecialchars($thumb)?>" style="width:100%; height:100%; object-fit:cover">
                        <?php else: ?>
                            <span style="font-size:4rem"><?= $thumb ?></span>
                        <?php endif; ?>
                    </div>
                    <div class="info">
                        <h3 style="font-size:1.05rem; margin-bottom:8px"><?=htmlspecialchars($row['original_name'])?></h3>
                        <p style="font-size:0.85rem; color:#888">
                            <?= number_format($row['file_size']/1024/1024, 2) ?> MB • 
                            <?= date('M j, Y H:i', strtotime($row['uploaded_at'])) ?>
                        </p>
                        <div style="margin-top:12px; display:flex; gap:8px">
                            <a href="uploads/<?=htmlspecialchars($row['saved_name'])?>" 
                               download class="btn" style="background:var(--accent); color:#000; text-decoration:none; padding:8px 16px; border-radius:6px; font-size:0.9rem">Download</a>
                            <button onclick="deleteFile(<?= $row['id'] ?>)" class="delete-btn">Delete</button>
                        </div>
                    </div>
                </div>
            <?php endwhile; ?>
        </div>
    </div>

    <script>
        function deleteFile(id) {
            if (confirm("Delete this file permanently?")) {
                fetch('delete.php?id=' + id)
                    .then(r => r.text())
                    .then(() => location.reload());
            }
        }
    </script>
</body>
</html>
<?php mysqli_close($conn); ?>