const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Game state variables
let frames = 0;
let score = 0;
let gameOver = false;
let difficultyMultiplier = 1;

// --- SOUND ENGINE (Web Audio API) ---
let audioCtx = null;

function initAudio() {
    // Browsers block audio until the user presses a key
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }
}

function playStepSound() {
    if (!audioCtx) return;
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    
    osc.type = "triangle"; // Soft thud sound
    osc.frequency.setValueAtTime(120, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.08);
    
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.08);
}

function playScoreSound() {
    if (!audioCtx) return;
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    
    osc.type = "sine"; // Clean ding sound
    osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5 note
    osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.05); // A5 note
    
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
}

function playSquashSound() {
    if (!audioCtx) return;
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    
    osc.type = "sawtooth"; // Crunchy heavy hit sound
    osc.frequency.setValueAtTime(300, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(30, audioCtx.currentTime + 0.4);
    
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.4);
}

// Input tracking
const keys = {
    A: false,
    D: false,
    Space: false
};

window.addEventListener("keydown", (e) => {
    initAudio(); // Start/Resume sound context safely on user input
    if (e.code === "KeyA" || e.key === "a" || e.key === "A") keys.A = true;
    if (e.code === "KeyD" || e.key === "d" || e.key === "D") keys.D = true;
    if (e.code === "Space") {
        if (gameOver) resetGame();
    }
});

window.addEventListener("keyup", (e) => {
    if (e.code === "KeyA" || e.key === "a" || e.key === "A") keys.A = false;
    if (e.code === "KeyD" || e.key === "d" || e.key === "D") keys.D = false;
});

// Blocky Human Player object
const player = {
    x: 184,
    y: 552,
    width: 32,
    height: 48,
    speed: 6,
    walkCycle: 0,
    isMoving: false,
    draw: function() {
        // --- COLORS ---
        const skin = "#ECA87C";
        const hair = "#412B1F";
        const shirt = "#00A2AA";
        const pants = "#4A46A5";
        const shoes = "#555555";

        // Calculate animation offsets if moving
        let limbSwing = this.isMoving ? Math.sin(this.walkCycle) * 6 : 0;
        let bodyBob = this.isMoving ? Math.abs(Math.sin(this.walkCycle)) * 2 : 0;

        // Current base coordinates factoring in head-bobbing
        const py = this.y + bodyBob;

        // --- ARMS (Swing out of phase with each other) ---
        ctx.fillStyle = shirt;
        ctx.fillRect(this.x, py + 16 + limbSwing, 8, 8); // Left sleeve
        ctx.fillRect(this.x + 24, py + 16 - limbSwing, 8, 8); // Right sleeve
        
        ctx.fillStyle = skin;
        ctx.fillRect(this.x, py + 24 + limbSwing, 8, 8); // Left hand
        ctx.fillRect(this.x + 24, py + 24 - limbSwing, 8, 8); // Right hand

        // --- LEGS & SHOES (Swing opposite to arms) ---
        ctx.fillStyle = pants;
        // Left Leg (Uses un-bobbed y position so feet stay grounded/moving realistically)
        ctx.fillRect(this.x + 8, this.y + 32 - limbSwing, 8, 12);
        // Right Leg
        ctx.fillRect(this.x + 16, this.y + 32 + limbSwing, 8, 12);
        
        ctx.fillStyle = shoes;
        ctx.fillRect(this.x + 8, this.y + 44 - limbSwing, 8, 4);  // Left Shoe
        ctx.fillRect(this.x + 16, this.y + 44 + limbSwing, 8, 4); // Right Shoe

        // --- BODY ---
        ctx.fillStyle = shirt;
        ctx.fillRect(this.x + 8, py + 16, 16, 16);

        // --- HEAD ---
        ctx.fillStyle = skin;
        ctx.fillRect(this.x + 8, py, 16, 16);

        // --- HAIR ---
        ctx.fillStyle = hair;
        ctx.fillRect(this.x + 8, py, 16, 4);
        ctx.fillRect(this.x + 8, py, 4, 8); 
        ctx.fillRect(this.x + 20, py, 4, 8); 

        // --- EYES ---
        ctx.fillStyle = "white";
        ctx.fillRect(this.x + 10, py + 6, 4, 4); 
        ctx.fillRect(this.x + 18, py + 6, 4, 4); 
        
        ctx.fillStyle = "#2D268C"; 
        ctx.fillRect(this.x + 12, py + 6, 2, 4); 
        ctx.fillRect(this.x + 18, py + 6, 2, 4); 
    },
    update: function() {
        this.isMoving = keys.A || keys.D;

        if (keys.A && this.x > 0) {
            this.x -= this.speed;
        }
        if (keys.D && this.x + this.width < canvas.width) {
            this.x += this.speed;
        }

        // Animate walk cycle and tick sound triggers
        if (this.isMoving) {
            this.walkCycle += 0.25;
            // Play footstep audio periodically during movement cycle
            if (frames % 14 === 0) {
                playStepSound();
            }
        } else {
            this.walkCycle = 0;
        }
    }
};

// Anvils array
let anvils = [];

class Anvil {
    constructor() {
        this.width = 50;
        this.height = 50;
        this.x = Math.random() * (canvas.width - this.width);
        this.y = -this.height;
        this.speed = (Math.random() * 3 + 3) * difficultyMultiplier; 
    }

    draw() {
        const iron = "#6e6e6e";
        const darkIron = "#404040";
        const lightIron = "#8c8c8c";

        // --- TOP FLAT SURFACE ---
        ctx.fillStyle = iron;
        ctx.fillRect(this.x, this.y, 50, 16);
        ctx.fillStyle = lightIron; 
        ctx.fillRect(this.x, this.y, 50, 2);
        ctx.fillStyle = darkIron;  
        ctx.fillRect(this.x, this.y + 14, 50, 2);

        // --- UPPER NECK ---
        ctx.fillStyle = darkIron;
        ctx.fillRect(this.x + 12, this.y + 16, 26, 6);

        // --- MIDDLE PILLAR ---
        ctx.fillStyle = iron;
        ctx.fillRect(this.x + 18, this.y + 22, 14, 12);
        ctx.fillStyle = darkIron; 
        ctx.fillRect(this.x + 18, this.y + 22, 2, 12);
        ctx.fillRect(this.x + 30, this.y + 22, 2, 12);

        // --- BASE STEP 1 ---
        ctx.fillStyle = darkIron;
        ctx.fillRect(this.x + 10, this.y + 34, 30, 6);

        // --- BASE STEP 2 (BOTTOM) ---
        ctx.fillStyle = iron;
        ctx.fillRect(this.x + 4, this.y + 40, 42, 10);
        ctx.fillStyle = lightIron; 
        ctx.fillRect(this.x + 4, this.y + 40, 42, 2);
    }

    update() {
        this.y += this.speed;
    }
}

// Handle collision
function checkCollision(p, a) {
    let hitMarginX = 4;
    let hitMarginY = 4;

    return (
        p.x + hitMarginX < a.x + a.width &&
        p.x + p.width - hitMarginX > a.x &&
        p.y + hitMarginY < a.y + a.height &&
        p.y + p.height > a.y + hitMarginY
    );
}

function resetGame() {
    player.x = 184;
    anvils = [];
    score = 0;
    frames = 0;
    difficultyMultiplier = 1;
    gameOver = false;
    gameLoop();
}

function gameLoop() {
    if (gameOver) return;

    // Clear Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update & Draw Player
    player.update();
    player.draw();

    // Spawn Anvils
    let spawnRate = Math.max(20, 60 - Math.floor(score / 5)); 
    if (frames % spawnRate === 0) {
        anvils.push(new Anvil());
    }

    // Update & Draw Anvils
    for (let i = 0; i < anvils.length; i++) {
        let anvil = anvils[i];
        anvil.update();
        anvil.draw();

        // Check for Game Over
        if (checkCollision(player, anvil)) {
            gameOver = true;
            playSquashSound(); // Play crunchy crash sound!
            
            // Draw SQUASHED human
            const ySquash = player.y + player.height - 10;
            ctx.fillStyle = "#ECA87C"; 
            ctx.fillRect(player.x - 10, ySquash, 12, 10);
            ctx.fillStyle = "#00A2AA"; 
            ctx.fillRect(player.x + 2, ySquash, 18, 10);
            ctx.fillStyle = "#4A46A5"; 
            ctx.fillRect(player.x + 20, ySquash, 12, 10);
            ctx.fillStyle = "#412B1F"; 
            ctx.fillRect(player.x - 12, ySquash + 4, 4, 4);
        }

        // Remove anvils that fall off screen and increase score
        if (anvil.y > canvas.height) {
            anvils.splice(i, 1);
            score++;
            i--; 
            playScoreSound(); // Play positive level/score ding!
            
            if (score % 10 === 0) {
                difficultyMultiplier += 0.1;
            }
        }
    }

    // Draw Score
    ctx.fillStyle = "black";
    ctx.font = "bold 20px Courier New";
    ctx.fillText("Score: " + score, 10, 30);

    // Game Over Screen
    if (gameOver) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = "#FF5555";
        ctx.font = "bold 40px Courier New";
        ctx.textAlign = "center";
        ctx.fillText("SQUASHED!", canvas.width / 2, canvas.height / 2 - 20);
        
        ctx.fillStyle = "white";
        ctx.font = "20px Courier New";
        ctx.fillText("Final Score: " + score, canvas.width / 2, canvas.height / 2 + 20);
        
        ctx.fillStyle = "#FFFF55";
        ctx.fillText("Press SPACE to Restart", canvas.width / 2, canvas.height / 2 + 60);
        ctx.textAlign = "left"; 
    }

    frames++;
    if (!gameOver) {
        requestAnimationFrame(gameLoop);
    }
}

// Start the game
gameLoop();