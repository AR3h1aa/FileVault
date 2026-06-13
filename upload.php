<?php include 'header.php'; ?>

<div class="container">
    <h1 style="text-align:center; margin-bottom:1rem">Large File Upload</h1>
    <p style="text-align:center; color:#0f0; margin-bottom:2rem">Up to 20 GB • Chunked • Resumable • Mobile Optimized</p>

    <div id="dropZone" class="card" style="padding:5rem 2rem; text-align:center; cursor:pointer">
        <h2>Drop file here or click to select</h2>
        <p style="color:#888">Maximum 20 GB per file</p>
        <input type="file" id="fileInput" style="display:none">
        <button class="btn" style="margin-top:1rem">Select File</button>
    </div>

    <div id="uploadArea" style="margin-top:2.5rem"></div>
</div>

<?php include 'footer.php'; ?>

<script src="script.js"></script>
<script>
// Global variables
let currentSessionId = null;
let isPaused = false;
let currentFile = null;
let uploadedChunks = 0;
let totalChunks = 0;
let startTime = null;
let lastUpdateTime = null;
let bytesUploaded = 0;

const CHUNK_SIZE = 20 * 1024 * 1024; // 20 MB

async function uploadFile(file) {
    currentFile = file;
    totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    currentSessionId = 'sess_' + Date.now() + Math.random().toString(36).slice(2);
    uploadedChunks = 0;
    bytesUploaded = 0;
    isPaused = false;
    startTime = Date.now();
    lastUpdateTime = Date.now();

    renderUploadUI();
    startUploading();
}

function renderUploadUI() {
    const area = document.getElementById('uploadArea');
    area.innerHTML = `
        <div class="card">
            <h3>${currentFile.name}</h3>
            <p><small>${(currentFile.size / (1024*1024*1024)).toFixed(2)} GB</small></p>
            
            <div id="progressContainer" style="margin:20px 0"></div>
            
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap">
                <button id="pauseBtn" class="btn" style="background:#ff9800">Pause</button>
                <button id="resumeBtn" class="btn" style="display:none">Resume</button>
                <button onclick="cancelUpload()" class="btn" style="background:#c22">Cancel</button>
            </div>
        </div>`;
    
    document.getElementById('pauseBtn').onclick = pauseUpload;
    document.getElementById('resumeBtn').onclick = resumeUpload;
}

function formatSpeed(bytesPerSecond) {
    if (bytesPerSecond > 1024*1024) {
        return (bytesPerSecond / (1024*1024)).toFixed(1) + ' MB/s';
    } else {
        return (bytesPerSecond / 1024).toFixed(1) + ' KB/s';
    }
}

function formatTime(seconds) {
    if (seconds < 60) return Math.ceil(seconds) + ' sec';
    const min = Math.floor(seconds / 60);
    const sec = Math.ceil(seconds % 60);
    return min + ' min ' + sec + ' sec';
}

function updateProgress() {
    const percent = Math.round((uploadedChunks / totalChunks) * 100);
    const elapsed = (Date.now() - startTime) / 1000;
    const speed = elapsed > 0 ? bytesUploaded / elapsed : 0;
    
    let eta = '—';
    if (speed > 0) {
        const remainingBytes = currentFile.size - bytesUploaded;
        const remainingSeconds = remainingBytes / speed;
        eta = formatTime(remainingSeconds);
    }

    document.getElementById('progressContainer').innerHTML = `
        <div style="height:20px; background:#222; border-radius:999px; overflow:hidden">
            <div style="height:100%; width:${percent}%; background:linear-gradient(90deg, #00f5ff, #0099ff); transition:width 0.4s"></div>
        </div>
        <div style="display:flex; justify-content:space-between; margin-top:8px; font-size:0.95rem">
            <span><strong>${percent}%</strong> — ${uploadedChunks}/${totalChunks} chunks</span>
            <span>${formatSpeed(speed)}</span>
        </div>
        <div style="text-align:center; margin-top:4px; color:#0f0">
            ETA: ${eta}
        </div>
    `;
}

async function startUploading(startFrom = 0) {
    uploadedChunks = startFrom;
    bytesUploaded = startFrom * CHUNK_SIZE;

    for (let i = startFrom; i < totalChunks; i++) {
        if (isPaused) return;
        
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, currentFile.size);
        const chunk = currentFile.slice(start, end);
        const chunkSize = end - start;

        let success = false;
        let retries = 0;

        while (!success && retries < 4 && !isPaused) {
            try {
                const formData = new FormData();
                formData.append('chunk', chunk);
                formData.append('session_id', currentSessionId);
                formData.append('chunk_index', i);
                formData.append('total_chunks', totalChunks);
                formData.append('original_name', currentFile.name);

                const res = await fetch('upload_handler.php', {
                    method: 'POST',
                    body: formData
                });

                if (res.ok) {
                    const data = await res.json();
                    success = true;
                    uploadedChunks = i + 1;
                    bytesUploaded += chunkSize;

                    updateProgress();

                    if (data.completed) {
                        showToast(`✅ ${currentFile.name} uploaded successfully!`, true);
                        return;
                    }
                }
            } catch (err) {
                retries++;
                await new Promise(r => setTimeout(r, 1500 * retries));
            }
        }

        if (!success && !isPaused) {
            showToast(`Upload paused at chunk ${i+1}. You can resume anytime.`, false);
            return;
        }
    }
}

function pauseUpload() {
    isPaused = true;
    document.getElementById('pauseBtn').style.display = 'none';
    document.getElementById('resumeBtn').style.display = 'inline-block';
}

function resumeUpload() {
    isPaused = false;
    document.getElementById('pauseBtn').style.display = 'inline-block';
    document.getElementById('resumeBtn').style.display = 'none';
    startUploading(uploadedChunks);
}

function cancelUpload() {
    if (confirm("Cancel this upload?")) {
        document.getElementById('uploadArea').innerHTML = '';
        currentSessionId = null;
    }
}

// Drag & Drop + Click
document.getElementById('dropZone').addEventListener('click', () => document.getElementById('fileInput').click());
document.getElementById('fileInput').addEventListener('change', e => {
    if (e.target.files[0]) uploadFile(e.target.files[0]);
});

const dz = document.getElementById('dropZone');
dz.addEventListener('dragover', e => { e.preventDefault(); dz.style.borderColor = '#00f5ff'; });
dz.addEventListener('dragleave', () => dz.style.borderColor = '');
dz.addEventListener('drop', e => {
    e.preventDefault();
    dz.style.borderColor = '';
    if (e.dataTransfer.files[0]) uploadFile(e.dataTransfer.files[0]);
});
</script>