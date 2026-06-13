<?php include 'header.php'; ?>

<div class="container">
    <h1 style="text-align:center; font-size:3rem; margin-bottom:1rem">Welcome to FileVault</h1>
    <p style="text-align:center; color:var(--gray); font-size:1.2rem">Fast local file sharing on your network</p>

    <?php
    $stats = mysqli_query($conn, "SELECT COUNT(*) as total, SUM(file_size) as total_size FROM files");
    $s = mysqli_fetch_assoc($stats);
    $total_size_mb = $s['total_size'] ? round($s['total_size']/1024/1024, 1) : 0;
    ?>

    <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:2rem; margin:3rem 0">
        <div class="card">
            <h2><?= $s['total'] ?? 0 ?></h2>
            <p>Total Files</p>
        </div>
        <div class="card">
            <h2><?= $total_size_mb ?> MB</h2>
            <p>Storage Used</p>
        </div>
    </div>

    <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(380px,1fr)); gap:2rem; margin-top:4rem">
        <div class="card" onclick="window.location.href='upload.php'">
            <h2 style="font-size:2rem; margin-bottom:1rem">↑ Upload Files</h2>
            <p>Multiple files supported • Drag & Drop • Live Progress</p>
            <button class="btn" style="margin-top:2rem">Start Uploading</button>
        </div>
        <div class="card" onclick="window.location.href='gallery.php'">
            <h2 style="font-size:2rem; margin-bottom:1rem">📁 Browse Gallery</h2>
            <p>Search, sort, preview and download all files</p>
            <button class="btn" style="margin-top:2rem">Open Gallery</button>
        </div>
    </div>
</div>

<?php include 'footer.php'; ?>