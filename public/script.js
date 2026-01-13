const urlInput = document.getElementById('urlInput');
const searchBtn = document.getElementById('searchBtn');
const errorMsg = document.getElementById('errorMsg');
const videoPreview = document.getElementById('videoPreview');
const thumbnail = document.getElementById('thumbnail');
const videoTitle = document.getElementById('videoTitle');
const duration = document.getElementById('duration');
const qualitySelect = document.getElementById('qualitySelect');
const downloadBtn = document.getElementById('downloadBtn');
const progressSection = document.getElementById('progressSection');
const progressStatus = document.getElementById('progressStatus');
const progressPercent = document.getElementById('progressPercent');
const progressBar = document.getElementById('progressBar');
const btnText = document.querySelector('.btn-text');
const loader = document.querySelector('.loader');

let currentVideoUrl = '';
let currentFormats = [];

// Helper: Format seconds to MM:SS
const formatTime = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
};

// UI State Management
const setLoading = (loading) => {
    if (loading) {
        btnText.classList.add('hidden');
        loader.classList.remove('hidden');
        searchBtn.disabled = true;
    } else {
        btnText.classList.remove('hidden');
        loader.classList.add('hidden');
        searchBtn.disabled = false;
    }
};

const showError = (message) => {
    errorMsg.textContent = message;
    errorMsg.classList.remove('hidden');
    videoPreview.classList.add('hidden');
};

const clearError = () => {
    errorMsg.classList.add('hidden');
    errorMsg.textContent = '';
};

// Event Listeners
searchBtn.addEventListener('click', async () => {
    const url = urlInput.value.trim();
    if (!url) return;

    clearError();
    setLoading(true);

    try {
        const response = await fetch(`/api/info?url=${encodeURIComponent(url)}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to fetch video info');
        }

        // Update UI with video info
        currentVideoUrl = url;
        currentFormats = data.formats;
        thumbnail.src = data.thumbnail;
        videoTitle.textContent = data.title;
        duration.textContent = formatTime(data.lengthSeconds);

        // Populate quality options
        qualitySelect.innerHTML = '';

        data.formats.forEach((format, index) => {
            const option = document.createElement('option');
            option.value = format.itag;
            const audioLabel = format.hasAudio ? '🔊' : '🔇';
            option.textContent = `${format.qualityLabel} ${audioLabel} (${format.container})`;
            qualitySelect.appendChild(option);
        });

        // Add a fallback option if no formats found
        if (qualitySelect.options.length === 0) {
            const option = document.createElement('option');
            option.value = '';
            option.textContent = 'Best Available';
            qualitySelect.appendChild(option);
        }

        videoPreview.classList.remove('hidden');

    } catch (err) {
        showError(err.message);
    } finally {
        setLoading(false);
    }
});

downloadBtn.addEventListener('click', () => {
    if (!currentVideoUrl) return;

    const itag = qualitySelect.value;
    const downloadUrl = `/api/download?url=${encodeURIComponent(currentVideoUrl)}&itag=${itag}`;

    // Start UI Progress Simulation
    progressSection.classList.remove('hidden');
    downloadBtn.disabled = true;
    progressStatus.textContent = 'Preparing download...';
    progressBar.style.width = '0%';
    progressPercent.textContent = '0%';

    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 90) progress = 90;

        progressBar.style.width = `${progress}%`;
        progressPercent.textContent = `${Math.floor(progress)}%`;
    }, 500);

    // Trigger download
    setTimeout(() => {
        window.location.href = downloadUrl;

        clearInterval(interval);
        progressBar.style.width = '100%';
        progressPercent.textContent = '100%';
        progressStatus.textContent = 'Download started!';

        setTimeout(() => {
            downloadBtn.disabled = false;
            progressSection.classList.add('hidden');
            progressBar.style.width = '0%';
        }, 3000);
    }, 1500);
});

// Allow Enter key to search
urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchBtn.click();
    }
});
