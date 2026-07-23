const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// =========================================================
// 📌 LETAKKAN LINK WEB APP GOOGLE APPS SCRIPT ANDA DI SINI
// =========================================================
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxKHWzGZIXye54C87IqRJewMAyygMqASgh0wl1PuJFHTnnjFKKYLYuqF3loU5lcpPd8/exec';

// --- TETAPAN AWAL GAME ---
let score = 0;
const targetScore = 100;
let lives = 3;
let timeLeft = 60;
let isGameOver = false;
let jaringCount = 0;

// Kelajuan Penyu
const normalSpeed = 6;
const slowSpeed = 3;
let currentSpeed = normalSpeed;

// --- MEMUATKAN IMEJ DARI FOLDER ASSETS ---
const images = {};
const imgSources = {
    bg: 'assets/back.png', // <--- IMEJ BACKGROUND LAUTAN
    penyu: 'assets/penyu.png',
    penyuSlow: 'assets/penyu2.png',
    botol: 'assets/botol.png',
    pastik: 'assets/pastik.png',
    sampah: 'assets/sampah.png',
    obor: 'assets/obor.png',
    sealion: 'assets/sealion.png',
    kapal: 'assets/kapal.png',
    scoreboard: 'assets/scoreboard2.png'
};

let loadedImages = 0;
const totalImages = Object.keys(imgSources).length;

for (let key in imgSources) {
    images[key] = new Image();
    images[key].src = imgSources[key];
    images[key].onload = () => {
        loadedImages++;
        if (loadedImages === totalImages) {
            initGame();
        }
    };
    images[key].onerror = () => {
        console.warn(`Imej ${imgSources[key]} tiada/gagal dimuatkan.`);
        loadedImages++;
        if (loadedImages === totalImages) {
            initGame();
        }
    };
}

// --- POSISI & KAWALAN PENYU ---
const player = {
    x: 195,
    y: 600,
    width: 60,
    height: 60,
    isSlowed: false
};

const keys = {};
window.addEventListener('keydown', e => keys[e.key] = true);
window.addEventListener('keyup', e => keys[e.key] = false);

// --- ITEM & MUSUH ---
let items = [];

const itemTypes = [
    { type: 'botol', img: 'botol', score: 10, lives: 0, speed: 3, weight: 40 },
    { type: 'pastik', img: 'pastik', score: 30, lives: 0, speed: 4, weight: 20 },
    { type: 'sampah', img: 'sampah', score: 50, lives: 0, speed: 5, weight: 5 },
    { type: 'obor', img: 'obor', score: -10, lives: 0, speed: 3, weight: 20 },
    { type: 'sealion', img: 'sealion', score: -20, lives: 0, speed: 4, weight: 10 },
    { type: 'kapal', img: 'kapal', score: 0, lives: -1, speed: 2, weight: 5 }
];

function spawnItem() {
    if (isGameOver) return;

    let totalWeight = itemTypes.reduce((acc, item) => acc + item.weight, 0);
    let randomNum = Math.random() * totalWeight;
    let selectedType = itemTypes[0];

    for (let item of itemTypes) {
        if (randomNum < item.weight) {
            selectedType = item;
            break;
        }
        randomNum -= item.weight;
    }

    items.push({
        ...selectedType,
        x: Math.random() * (canvas.width - 50),
        y: -50,
        width: 50,
        height: 50
    });
}

// --- LOGIK PERGERAKAN PENYU ---
function updatePlayer() {
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
        if (player.x > 0) player.x -= currentSpeed;
    }
    if (keys['ArrowRight'] || keys['d'] || keys['D']) {
        if (player.x < canvas.width - player.width) player.x += currentSpeed;
    }
    if (keys['ArrowUp'] || keys['w'] || keys['W']) {
        if (player.y > 0) player.y -= currentSpeed;
    }
    if (keys['ArrowDown'] || keys['s'] || keys['S']) {
        if (player.y < canvas.height - player.height) player.y += currentSpeed;
    }
}

// --- COLLISION DETECTION ---
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// --- LUKIS BACKGROUND (IMEJ / GRADIENT) ---
function drawBackground() {
    if (images.bg && images.bg.complete && images.bg.naturalWidth !== 0) {
        // Jika ada imej bg.png
        ctx.drawImage(images.bg, 0, 0, canvas.width, canvas.height);
    } else {
        // Jika tiada imej, lukis kecerunan lautan (gradient) yang cantik
        let gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#00c6ff'); // Biru atas
        gradient.addColorStop(1, '#0072ff'); // Biru bawah (dalam)
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}

// --- LUKIS SCOREBOARD ---
function drawUI() {
    if (images.scoreboard.complete && images.scoreboard.naturalWidth !== 0) {
        ctx.drawImage(images.scoreboard, 15, 15, 420, 50);
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Arial";
    ctx.shadowColor = "black";
    ctx.shadowBlur = 4;

    ctx.fillText(`Masa: ${timeLeft}s`, 35, 46);
    ctx.fillText(`Skor: ${score}/${targetScore}`, 175, 46);
    ctx.fillText(`Nyawa: ${lives}`, 335, 46);

    ctx.shadowBlur = 0;
}

// --- LOOP UTAMA PERMAINAN ---
function update() {
    if (isGameOver) return;

    // 1. Lukis Latar Belakang Dulu
    drawBackground();

    // 2. Kemaskini & Lukis Penyu
    updatePlayer();
    let currentPenyuImg = player.isSlowed ? images.penyuSlow : images.penyu;
    if (currentPenyuImg.complete && currentPenyuImg.naturalWidth !== 0) {
        ctx.drawImage(currentPenyuImg, player.x, player.y, player.width, player.height);
    }

    // 3. Lukis Item Jatuh
    for (let i = items.length - 1; i >= 0; i--) {
        let item = items[i];
        item.y += item.speed;

        let itemImg = images[item.img];
        if (itemImg && itemImg.complete && itemImg.naturalWidth !== 0) {
            ctx.drawImage(itemImg, item.x, item.y, item.width, item.height);
        }

        // Semak Perlanggaran
        if (checkCollision(player, item)) {
            score += item.score;
            score = Math.max(0, score);
            lives += item.lives;

            if (item.type === 'pastik') {
                jaringCount++;
                player.isSlowed = true;
                currentSpeed = slowSpeed;
                setTimeout(() => {
                    currentSpeed = normalSpeed;
                    player.isSlowed = false;
                }, 3000);
            }

            items.splice(i, 1);

            // SYARAT SKOR CAPAI 100
            if (score >= targetScore) {
                score = targetScore;
                endGame("PERMAINAN TAMAT (SKOR 100 CAPAI!)");
                return;
            }

            // SYARAT NYAWA HABIS
            if (lives <= 0) {
                endGame("GAME OVER (NYAWA HABIS)");
                return;
            }
        } 
        else if (item.y > canvas.height) {
            items.splice(i, 1);
        }
    }

    // 4. Lukis UI Skor
    drawUI();

    requestAnimationFrame(update);
}

// --- PEMASA 60 SAAT ---
function startTimer() {
    let timerInterval = setInterval(() => {
        if (isGameOver) {
            clearInterval(timerInterval);
            return;
        }
        timeLeft--;

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            endGame("PERMAINAN TAMAT (MASA HABIS)");
        }
    }, 1000);
}

// --- FUNGSI TAMAT PERMAINAN ---
function endGame(reason = "PERMAINAN TAMAT") {
    isGameOver = true;
    document.getElementById('endTitle').innerText = reason;
    document.getElementById('endTitle').style.color = "#2ed573";
    document.getElementById('finalStats').innerText = `Skor Akhir: ${score}\nJaring Dikutip: ${jaringCount}\nBaki Masa: ${timeLeft}s`;
    document.getElementById('gameOverScreen').style.display = 'flex';
}

// --- HANTAR DATA KE GOOGLE SHEETS ---
function submitScore() {
    const playerNameInput = document.getElementById('playerName');
    const playerName = playerNameInput.value.trim();

    if (!playerName) {
        alert('Sila masukkan nama anda terlebih dahulu!');
        return;
    }

    if (SCRIPT_URL === 'https://script.google.com/macros/s/AKfycbxaVws-RlNKPfKC4jeyn6kLarM8-luAqV2DZfWu2IAONi2AU6FLgF1QObV-_D-ygMSt/exec' || !SCRIPT_URL) {
        alert('Sila masukkan URL Google Apps Script anda pada SCRIPT_URL!');
        return;
    }

    const submitBtn = document.querySelector('.gameOverBox button');
    submitBtn.innerText = "Hantar...";
    submitBtn.disabled = true;

    const formData = new URLSearchParams();
    formData.append('nama_pelajar', playerName);
    formData.append('skor_akhir', score);
    formData.append('baki_masa', timeLeft);
    formData.append('jaring_dikutip', jaringCount);

    fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData.toString()
    })
    .then(() => {
        alert('Tahniah! Skor anda berjaya dihantar ke Google Sheets!');
        location.reload();
    })
    .catch(error => {
        console.error('Ralat:', error);
        alert('Gagal menghantar skor. Sila cuba lagi.');
        submitBtn.innerText = "Hantar Skor & Main Lagi";
        submitBtn.disabled = false;
    });
}

function initGame() {
    setInterval(spawnItem, 800);
    startTimer();
    requestAnimationFrame(update);
}