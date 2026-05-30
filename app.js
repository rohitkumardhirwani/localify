
// =========================
// LOCALIFY - FULL FIXED APP.JS
// Offline Music Player (Stable Version)
// =========================

const dbName = "localifyDB";
let db;

let songs = [];
let playlists = [];

let currentSongIndex = -1;
let isPlaying = false;

// =========================
// ELEMENTS
// =========================

const audio = document.getElementById("audioPlayer");

const fileInput = document.getElementById("fileInput");
const importInput = document.getElementById("importInput");

const songList = document.getElementById("songList");
const playlistList = document.getElementById("playlistList");

const playPauseBtn = document.getElementById("playPauseBtn");
const nextBtn = document.getElementById("nextBtn");
const prevBtn = document.getElementById("prevBtn");

const seekBar = document.getElementById("seekBar");
const volumeSlider = document.getElementById("volumeSlider");

const currentTitle = document.getElementById("currentTitle");
const currentArtist = document.getElementById("currentArtist");

const uploadBtn = document.getElementById("uploadBtn");
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");

// =========================
// INIT DATABASE
// =========================

function initDB() {
    const request = indexedDB.open(dbName, 1);

    request.onupgradeneeded = function (e) {
        db = e.target.result;

        if (!db.objectStoreNames.contains("songs")) {
            db.createObjectStore("songs", { keyPath: "id", autoIncrement: true });
        }

        if (!db.objectStoreNames.contains("playlists")) {
            db.createObjectStore("playlists", { keyPath: "id", autoIncrement: true });
        }
    };

    request.onsuccess = function (e) {
        db = e.target.result;
        loadSongs();
        loadPlaylists();
    };
}

// =========================
// SONG STORAGE
// =========================

function addSong(file) {
    const reader = new FileReader();

    reader.onload = function (e) {
        const song = {
            id: Date.now(),
            name: file.name,
            data: e.target.result
        };

        const tx = db.transaction("songs", "readwrite");
        tx.objectStore("songs").add(song);

        tx.oncomplete = () => loadSongs();
    };

    reader.readAsDataURL(file);
}

function loadSongs() {
    const tx = db.transaction("songs", "readonly");
    const store = tx.objectStore("songs");

    const request = store.getAll();

    request.onsuccess = function () {
        songs = request.result || [];
        renderSongs();
    };
}

function deleteSong(id) {
    const tx = db.transaction("songs", "readwrite");
    tx.objectStore("songs").delete(id);

    tx.oncomplete = () => loadSongs();
}

// =========================
// RENDER SONG LIST
// =========================

function renderSongs() {
    songList.innerHTML = "";

    songs.forEach((song, index) => {
        const div = document.createElement("div");
        div.className = "song-item";

        div.innerHTML = `
            <div>${index + 1}</div>
            <div>${song.name}</div>
            <div>--:--</div>
            <div class="song-actions">
                <button onclick="playSong(${index})">▶</button>
                <button onclick="deleteSong(${song.id})">🗑</button>
            </div>
        `;

        songList.appendChild(div);
    });
}

// =========================
// CORE PLAYER (FIXED)
// =========================

function playSong(index) {
    if (!songs.length) return;
    if (index < 0 || index >= songs.length) return;

    const song = songs[index];

    currentSongIndex = index;

    audio.src = song.data;
    audio.load();

    audio.play()
        .then(() => {
            isPlaying = true;
            updateUI(song);
            updatePlayButton();
        })
        .catch(err => {
            console.log("Play error:", err);
        });
}

function updateUI(song) {
    currentTitle.innerText = song.name;
    currentArtist.innerText = "Local File";
}

// =========================
// PLAY / PAUSE
// =========================

playPauseBtn.addEventListener("click", () => {
    if (!audio.src && songs.length) {
        playSong(0);
        return;
    }

    if (audio.paused) {
        audio.play();
        isPlaying = true;
    } else {
        audio.pause();
        isPlaying = false;
    }

    updatePlayButton();
});

function updatePlayButton() {
    playPauseBtn.innerHTML = isPlaying
        ? `<span class="material-symbols-rounded">pause</span>`
        : `<span class="material-symbols-rounded">play_arrow</span>`;
}

// =========================
// NEXT / PREV (SAFE LOOP)
// =========================

nextBtn.addEventListener("click", () => {
    if (!songs.length) return;

    let next = currentSongIndex + 1;
    if (next >= songs.length) next = 0;

    playSong(next);
});

prevBtn.addEventListener("click", () => {
    if (!songs.length) return;

    let prev = currentSongIndex - 1;
    if (prev < 0) prev = songs.length - 1;

    playSong(prev);
});

// =========================
// AUTO NEXT
// =========================

audio.addEventListener("ended", () => {
    nextBtn.click();
});

// =========================
// SEEK BAR FIX
// =========================

audio.addEventListener("timeupdate", () => {
    if (!audio.duration) return;

    seekBar.value = (audio.currentTime / audio.duration) * 100;

    document.getElementById("currentTime").innerText =
        formatTime(audio.currentTime);

    document.getElementById("duration").innerText =
        formatTime(audio.duration);
});

seekBar.addEventListener("input", () => {
    if (!audio.duration) return;
    audio.currentTime = (seekBar.value / 100) * audio.duration;
});

// =========================
// VOLUME
// =========================

volumeSlider.addEventListener("input", () => {
    audio.volume = volumeSlider.value;
});

// =========================
// FORMAT TIME
// =========================

function formatTime(sec) {
    if (!sec || isNaN(sec)) return "00:00";

    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);

    return `${m}:${s < 10 ? "0" + s : s}`;
}

// =========================
// UPLOAD SONGS
// =========================

uploadBtn.addEventListener("click", () => {
    fileInput.click();
});

fileInput.addEventListener("change", (e) => {
    for (let file of e.target.files) {
        addSong(file);
    }
});

// =========================
// PLAYLIST (BASIC)
// =========================

function addPlaylist(name) {
    const playlist = {
        id: Date.now(),
        name,
        songs: []
    };

    const tx = db.transaction("playlists", "readwrite");
    tx.objectStore("playlists").add(playlist);

    tx.oncomplete = () => loadPlaylists();
}

function loadPlaylists() {
    const tx = db.transaction("playlists", "readonly");
    const request = tx.objectStore("playlists").getAll();

    request.onsuccess = function () {
        playlists = request.result || [];
        renderPlaylists();
    };
}

function renderPlaylists() {
    playlistList.innerHTML = "";

    playlists.forEach(p => {
        const li = document.createElement("li");
        li.innerText = p.name;
        playlistList.appendChild(li);
    });
}

// =========================
// EXPORT (ZIP)
// =========================

exportBtn.addEventListener("click", async () => {
    const zip = new JSZip();

    songs.forEach(song => {
        zip.file(song.name, song.data.split(",")[1], { base64: true });
    });

    const blob = await zip.generateAsync({ type: "blob" });

    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "localify-library.zip";
    a.click();
});

// =========================
// IMPORT (ZIP)
// =========================

importBtn.addEventListener("click", () => {
    importInput.click();
});

importInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];

    const zip = await JSZip.loadAsync(file);

    zip.forEach(async (path, file) => {
        const base64 = await file.async("base64");

        const song = {
            id: Date.now() + Math.random(),
            name: path,
            data: "data:audio/mp3;base64," + base64
        };

        const tx = db.transaction("songs", "readwrite");
        tx.objectStore("songs").add(song);
    });

    setTimeout(loadSongs, 800);
});

// =========================
// INIT APP
// =========================

window.onload = () => {
    initDB();
};