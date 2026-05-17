/* =========================
   Config (easy to customize)
   ========================= */
const GAME_WIDTH = 400;
const GAME_HEIGHT = 600;
const PIPE_WIDTH = 60;
const PIPE_GAP = 250;        // vertical gap between top & bottom
const PIPE_INTERVAL = 3000;  // ms between pipe spawns
const PIPE_SPEED = 2.0;      // px per frame (tweak for difficulty)
const GRAVITY = 0.6;         // px per frame^2
const JUMP_VELOCITY = -11.5; // jump impulse
const BIRD_X = 80;           // bird's fixed x position

/* Asset paths - change these to customize images/sounds */
const ASSETS = {
    bird: "assets/zenitsu.jpg",
    pipeTop: "assets/download.jpg",
    pipeBottom: "assets/download.jpg",
    bgMusic: "assets/bg-sound.m4a",
    jump: "assets/zenitsuvoice.m4",
    hit: "assets/castle.mp3",
    bg: "assets/nezuko.jpg"
};

/* =========================
   DOM refs
   ========================= */
const birdEl = document.getElementById("bird");
const pipesRoot = document.getElementById("pipes");
const scoreEl = document.getElementById("score");
const startBtn = document.getElementById("startBtn");
const gameEl = document.getElementById("game");

/* Sounds */
const jumpSound = new Audio(ASSETS.jump);
const hitSound = new Audio(ASSETS.hit);
const bgMusic = new Audio(ASSETS.bgMusic);
bgMusic.loop = true;        // background music keeps playing
bgMusic.volume = 1.0;       // adjust volume (0.0 to 1.0)


/* Game state */
let birdY = 260;
let birdVel = 0;
let running = false;
let lastTime = 0;
let pipes = []; // array of {topEl, bottomEl, x, topHeight, scored}
let score = 0;
let spawnTimer = 0;

/* Initialize appearance */
birdEl.style.backgroundImage = `url(${ASSETS.bird})`;

/* Controls */
function doJump() {
    if (!running) return;
    birdVel = JUMP_VELOCITY;
    try { jumpSound.currentTime = 0; jumpSound.play(); } catch (e) { }
    birdEl.style.transform = "rotate(-18deg)"; // quick tilt up
    setTimeout(() => birdEl.style.transform = "", 150);
}
document.addEventListener("keydown", e => {
    if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (!running) startGame();
        doJump();
    }
});
document.addEventListener("pointerdown", () => {
    if (!running) startGame();
    doJump();
});
startBtn.addEventListener("click", startGame);

/* Start / Reset */
function startGame() {
    try {
        bgMusic.currentTime = 0;
        bgMusic.play();
    } catch (e) { }
    // reset state
    pipes.forEach(p => { p.topEl.remove(); p.bottomEl.remove(); });
    pipes = [];
    score = 0;
    scoreEl.textContent = score;
    birdY = 260;
    birdVel = 0;
    spawnTimer = 0;
    running = true;
    startBtn.style.display = "none";
    lastTime = performance.now();
    requestAnimationFrame(loop);
}

/* Spawn a pipe pair */
function spawnPipe() {
    const minTop = 50;
    const maxTop = GAME_HEIGHT - PIPE_GAP - 100;
    const topHeight = Math.floor(Math.random() * (maxTop - minTop + 1)) + minTop;

    const topImg = document.createElement("img");
    topImg.className = "pipe";
    topImg.src = ASSETS.pipeTop;
    topImg.style.left = GAME_WIDTH + "px";
    topImg.style.top = "0px";
    topImg.style.height = topHeight + "px";
    topImg.style.width = PIPE_WIDTH + "px";

    const bottomImg = document.createElement("img");
    bottomImg.className = "pipe";
    bottomImg.src = ASSETS.pipeBottom;
    bottomImg.style.left = GAME_WIDTH + "px";
    bottomImg.style.height = (GAME_HEIGHT - topHeight - PIPE_GAP) + "px";
    bottomImg.style.bottom = "0px";
    bottomImg.style.width = PIPE_WIDTH + "px";

    pipesRoot.appendChild(topImg);
    pipesRoot.appendChild(bottomImg);

    pipes.push({
        topEl: topImg,
        bottomEl: bottomImg,
        x: GAME_WIDTH,
        topHeight,
        scored: false
    });
}

/* Collision detection helper */
function checkCollision(bRect, pTopRect, pBottomRect) {
    // overlap test
    if (bRect.right > pTopRect.left &&
        bRect.left < pTopRect.right &&
        (bRect.top < pTopRect.bottom || bRect.bottom > pBottomRect.top)) {
        return true;
    }
    return false;
}

/* End game */
function endGame() {
    bgMusic.pause();
    if (!running) return;
    running = false;
    try { hitSound.currentTime = 0; hitSound.play(); } catch (e) { }
    startBtn.style.display = "inline-block";
    // small visual alert (avoid blocking alert())
    startBtn.textContent = `Restart — Score: ${score}`;
}

/* Main loop */
function loop(ts) {
    if (!running) return;
    const delta = ts - lastTime;
    lastTime = ts;

    // update bird
    birdVel += GRAVITY;
    birdY += birdVel;
    if (birdY < 0) birdY = 0;
    if (birdY + birdEl.offsetHeight > GAME_HEIGHT) {
        birdY = GAME_HEIGHT - birdEl.offsetHeight;
        birdVel = 0;
        endGame();
    }
    birdEl.style.top = `${Math.round(birdY)}px`;

    // spawn pipes on timer
    spawnTimer += delta;
    if (spawnTimer >= PIPE_INTERVAL) {
        spawnTimer = 0;
        spawnPipe();
    }

    // update pipes (single loop)
    for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= PIPE_SPEED;
        p.topEl.style.left = p.x + "px";
        p.bottomEl.style.left = p.x + "px";

        // scoring
        if (!p.scored && (p.x + PIPE_WIDTH) < BIRD_X) {
            p.scored = true;
            score += 1;
            scoreEl.textContent = score;
        }

        // collision checks using bounding rects
        const birdRect = birdEl.getBoundingClientRect();
        const topRect = p.topEl.getBoundingClientRect();
        const bottomRect = p.bottomEl.getBoundingClientRect();

        if (checkCollision(birdRect, topRect, bottomRect)) {
            endGame();
            return;
        }

        // remove off-screen pipes
        if (p.x + PIPE_WIDTH < -50) {
            p.topEl.remove();
            p.bottomEl.remove();
            pipes.splice(i, 1);
        }
    }

    requestAnimationFrame(loop);
}
