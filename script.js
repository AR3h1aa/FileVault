function showToast(message, success = true) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.background = success ? '#0a3' : '#c22';
    toast.style.display = 'block';
    setTimeout(() => toast.style.display = 'none', 5000);
}