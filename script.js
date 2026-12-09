
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const road = {
    x: 48,
    width: 264,
    laneWidth: 88
};

const player = {
    lane: 1,
    x: 0,
    y: 485,
    width: 43,
    height: 76,
    color: "#20dca0"
};

let enemies = [];
let score = 0;
let speed = 170;
let level = 1;

let running = false;
let paused = false;
let gameOver = false;

let roadOffset = 0;
let spawnTimer = 0;
let lastTime = 0;
let animationId = null;

let best = Number(localStorage.getItem("carBest")) || 0;

const scoreText = document.getElementById("score");
const speedText = document.getElementById("speed");
const levelText = document.getElementById("level");
const bestText = document.getElementById("best");

const overlay = document.getElementById("overlay");
const message = document.getElementById("message");
const description = document.getElementById("description");
const startBtn = document.getElementById("startBtn");

bestText.textContent = best;

function laneCenter(lane) {
    return road.x + road.laneWidth * lane + road.laneWidth / 2;
}

function updateStats() {
    scoreText.textContent = Math.floor(score);
    speedText.textContent = Math.round(speed);
    levelText.textContent = level;
    bestText.textContent = best;
}

function drawRoad() {

    ctx.fillStyle = "#31563b";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#383d44";
    ctx.fillRect(road.x, 0, road.width, H);

    // Yo'l chetlari

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(road.x, 0, 5, H);
    ctx.fillRect(road.x + road.width - 5, 0, 5, H);

    // Yo'l chiziqlari

    ctx.strokeStyle = "#ffffffaa";
    ctx.lineWidth = 4;
    ctx.setLineDash([28, 25]);
    ctx.lineDashOffset = -roadOffset;

    ctx.beginPath();

    ctx.moveTo(road.x + 88, 0);
    ctx.lineTo(road.x + 88, H);

    ctx.moveTo(road.x + 176, 0);
    ctx.lineTo(road.x + 176, H);

    ctx.stroke();

    ctx.setLineDash([]);
}

function drawCar(x, y, color) {

    const w = 43;
    const h = 76;

    // Mashina soyasi

    ctx.fillStyle = "#0006";
    ctx.fillRect(x + 4, y + 5, w, h);

    // Mashina tanasi

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();

    // Old oynasi

    ctx.fillStyle = "#bceeff";
    ctx.fillRect(x + 7, y + 12, 29, 18);

    // Orqa oynasi

    ctx.fillStyle = "#24485c";
    ctx.fillRect(x + 7, y + 42, 29, 14);

    // Faralar

    ctx.fillStyle = "#fff5b0";
    ctx.fillRect(x + 5, y + 3, 9, 5);
    ctx.fillRect(x + 29, y + 3, 9, 5);

    // G'ildiraklar

    ctx.fillStyle = "#101820";

    ctx.fillRect(x - 4, y + 15, 5, 16);
    ctx.fillRect(x + 42, y + 15, 5, 16);

    ctx.fillRect(x - 4, y + 52, 5, 16);
    ctx.fillRect(x + 42, y + 52, 5, 16);
}

function drawGame() {

    drawRoad();

    enemies.forEach(enemy => {
        drawCar(enemy.x, enemy.y, enemy.color);
    });

    player.x = laneCenter(player.lane) - 21.5;

    drawCar(player.x, player.y, player.color);
}

function spawnEnemy() {

    const lane = Math.floor(Math.random() * 3);

    if (enemies.some(e => e.lane === lane && e.y < 130)) {
        return;
    }

    const colors = [
        "#ff5555",
        "#ffc247",
        "#489cff",
        "#b77cff",
        "#f4f4f4"
    ];

    enemies.push({
        lane: lane,
        x: laneCenter(lane) - 21.5,
        y: -90,
        width: 43,
        height: 76,
        color: colors[Math.floor(Math.random() * colors.length)]
    });
}

function collision(a, b) {

    const padding = 9;

    return (
        a.x + padding < b.x + b.width - padding &&
        a.x + a.width - padding > b.x + padding &&
        a.y + padding < b.y + b.height - padding &&
        a.y + a.height - padding > b.y + padding
    );
}

function moveLeft() {

    if (!running || paused) return;

    player.lane = Math.max(0, player.lane - 1);
    drawGame();
}

function moveRight() {

    if (!running || paused) return;

    player.lane = Math.min(2, player.lane + 1);
    drawGame();
}

function gameLoop(time) {

    if (!running || paused) return;

    const dt = Math.min((time - lastTime) / 1000, 0.04);
    lastTime = time;

    score += dt * (speed / 12);

    speed = Math.min(170 + score * 0.65, 360);

    level = Math.min(1 + Math.floor(score / 180), 10);

    roadOffset = (roadOffset + speed * dt) % 53;

    spawnTimer += dt;

    const spawnRate = Math.max(
        0.48,
        1.15 - (level - 1) * 0.065
    );

    if (spawnTimer >= spawnRate) {
        spawnEnemy();
        spawnTimer = 0;
    }

    enemies.forEach(enemy => {
        enemy.y += speed * dt;
    });

    enemies = enemies.filter(enemy => enemy.y < H + 100);

    const playerBox = {
        x: laneCenter(player.lane) - 21.5,
        y: player.y,
        width: 43,
        height: 76
    };

    for (const enemy of enemies) {

        if (collision(playerBox, enemy)) {
            drawGame();
            endGame();
            return;
        }
    }

    updateStats();
    drawGame();

    animationId = requestAnimationFrame(gameLoop);
}

function startGame() {

    if (paused && !gameOver) {
        togglePause();
        return;
    }

    if (gameOver) resetGame();

    running = true;
    paused = false;
    gameOver = false;

    overlay.classList.add("hidden");

    lastTime = performance.now();

    cancelAnimationFrame(animationId);

    animationId = requestAnimationFrame(gameLoop);
}

function endGame() {

    running = false;
    gameOver = true;

    const finalScore = Math.floor(score);

    if (finalScore > best) {

        best = finalScore;

        localStorage.setItem("carBest", best);
    }

    updateStats();

    message.textContent = "GAME OVER";

    description.textContent =
        "Siz " + finalScore + " ball to'pladingiz!";

    startBtn.textContent = "PLAY AGAIN";

    overlay.classList.remove("hidden");
}

function resetGame() {

    cancelAnimationFrame(animationId);

    enemies = [];

    score = 0;
    speed = 170;
    level = 1;

    roadOffset = 0;
    spawnTimer = 0;

    player.lane = 1;

    running = false;
    paused = false;
    gameOver = false;

    message.textContent = "CAR RACING";

    description.textContent =
        "Mashinani boshqaring va to'siqlardan qoching!";

    startBtn.textContent = "START GAME";

    document.getElementById("pauseBtn").textContent = "PAUSE";

    overlay.classList.remove("hidden");

    updateStats();
    drawGame();
}

function togglePause() {

    if (!running && !paused) return;
    if (gameOver) return;

    paused = !paused;

    if (paused) {

        document.getElementById("pauseBtn").textContent = "RESUME";

        message.textContent = "PAUSED";
        description.textContent = "Davom etish uchun RESUME tugmasini bosing.";
        startBtn.textContent = "RESUME";

        overlay.classList.remove("hidden");

    } else {

        overlay.classList.add("hidden");

        document.getElementById("pauseBtn").textContent = "PAUSE";

        lastTime = performance.now();

        animationId = requestAnimationFrame(gameLoop);
    }
}

// Klaviatura boshqaruvi

document.addEventListener("keydown", function(e) {

    if (
        ["ArrowLeft", "ArrowRight", " ", "a", "A", "d", "D"].includes(e.key)
    ) {
        e.preventDefault();
    }

    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        moveLeft();
    }

    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        moveRight();
    }

    if (e.key === " " && (running || paused)) {
        togglePause();
    }

    if (e.key === "Enter" && !running && !paused) {
        startGame();
    }
});

// Tugmalar

document.getElementById("leftBtn")
    .addEventListener("click", moveLeft);

document.getElementById("rightBtn")
    .addEventListener("click", moveRight);

document.getElementById("restartBtn")
    .addEventListener("click", resetGame);

document.getElementById("pauseBtn")
    .addEventListener("click", togglePause);

startBtn.addEventListener("click", startGame);

// Dastlabki holat

resetGame();
