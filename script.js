/* =========================================================
   GOKBORU: THE POWER — Game Engine (Vanilla JS + Canvas)
   ========================================================= */

(() => {
    "use strict";

    // -----------------------------
    // DOM Elements
    // -----------------------------
    const mainMenuScreen = document.getElementById("main-menu");
    const gameScreen = document.getElementById("game-screen");
    const howToModal = document.getElementById("how-to-play-modal");
    const endgameModal = document.getElementById("endgame-modal");

    const btnStartGame = document.getElementById("btn-start-game");
    const btnHowToPlay = document.getElementById("btn-how-to-play");
    const btnCloseHowTo = document.getElementById("btn-close-how-to");
    const btnMenuSound = document.getElementById("btn-menu-sound");

    const hudCoins = document.getElementById("hud-coins");
    const hudHealth = document.getElementById("hud-health");
    const hudWave = document.getElementById("hud-wave");
    const hudScore = document.getElementById("hud-score");

    const btnStartWave = document.getElementById("btn-start-wave");
    const btnPause = document.getElementById("btn-pause");
    const btnRestart = document.getElementById("btn-restart");
    const btnGameSound = document.getElementById("btn-game-sound");
    const btnBackMenu = document.getElementById("btn-back-menu");

    const towerCards = Array.from(document.querySelectorAll(".tower-card"));
    const btnCancelSelect = document.getElementById("btn-cancel-select");
    const hintText = document.getElementById("hint-text");

    const upgradePanel = document.getElementById("upgrade-panel");
    const upgradeTowerName = document.getElementById("upgrade-tower-name");
    const upgradeTowerLevel = document.getElementById("upgrade-tower-level");
    const upDmg = document.getElementById("up-dmg");
    const upRng = document.getElementById("up-rng");
    const upSpd = document.getElementById("up-spd");
    const upSpecialRow = document.getElementById("up-special-row");
    const upSplash = document.getElementById("up-splash");
    const btnUpgradeTower = document.getElementById("btn-upgrade-tower");
    const btnCloseUpgrade = document.getElementById("btn-close-upgrade");

    const statusBanner = document.getElementById("status-banner");
    const endgameCrest = document.getElementById("endgame-crest");
    const endgameTitle = document.getElementById("endgame-title");
    const endgameMessage = document.getElementById("endgame-message");
    const endgameScore = document.getElementById("endgame-score");
    const endgameHealth = document.getElementById("endgame-health");
    const endgameCoins = document.getElementById("endgame-coins");
    const btnPlayAgain = document.getElementById("btn-play-again");
    const btnEndgameMenu = document.getElementById("btn-endgame-menu");

    const canvas = document.getElementById("game-canvas");
    const ctx = canvas.getContext("2d");

    // -----------------------------
    // Web Audio API Sound Manager
    // -----------------------------
    class SoundManager {
        constructor() {
            this.enabled = true;
            this.ctx = null;
        }

        ensureContext() {
            if (!this.enabled) return null;
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                }
            }
            if (this.ctx && this.ctx.state === "suspended") {
                this.ctx.resume().catch(() => { });
            }
            return this.ctx;
        }

        playTone(freq, duration, type = "sine", volume = 0.12, endFreq = null) {
            const audio = this.ensureContext();
            if (!audio) return;
            const now = audio.currentTime;
            const osc = audio.createOscillator();
            const gain = audio.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (endFreq !== null) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
            }

            gain.gain.setValueAtTime(volume, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

            osc.connect(gain);
            gain.connect(audio.destination);
            osc.start(now);
            osc.stop(now + duration);
        }

        play(name) {
            if (!this.enabled) return;
            switch (name) {
                case "arrow":
                    this.playTone(620, 0.08, "triangle", 0.08, 280);
                    break;
                case "bursa":
                    this.playTone(180, 0.16, "sawtooth", 0.11, 75);
                    break;
                case "fire":
                    this.playTone(320, 0.22, "sawtooth", 0.09, 110);
                    break;
                case "build":
                    this.playTone(220, 0.1, "square", 0.08, 330);
                    break;
                case "upgrade":
                    this.playTone(440, 0.1, "triangle", 0.1, 660);
                    setTimeout(() => this.playTone(660, 0.14, "triangle", 0.1, 880), 80);
                    break;
                case "coin":
                    this.playTone(920, 0.09, "sine", 0.07, 1280);
                    break;
                case "castleHit":
                    this.playTone(110, 0.25, "sawtooth", 0.14, 55);
                    break;
                case "victory":
                    [523, 659, 784, 1046].forEach((f, idx) => {
                        setTimeout(() => this.playTone(f, 0.22, "triangle", 0.12), idx * 120);
                    });
                    break;
                case "defeat":
                    [330, 277, 220, 165].forEach((f, idx) => {
                        setTimeout(() => this.playTone(f, 0.28, "sawtooth", 0.1), idx * 150);
                    });
                    break;
                default:
                    this.playTone(500, 0.06, "sine", 0.06);
            }
        }
    }

    const sound = new SoundManager();

    // -----------------------------
    // Game Configuration & Data
    // -----------------------------
    const STARTING_COINS = 300;
    const STARTING_HEALTH = 100;
    const MAX_WAVES = 3;
    const MAX_TOWER_LEVEL = 3;

    // Path waypoints on the 900x500 canvas leading to the Castle
    const PATH_POINTS = [
        { x: -20, y: 115 },
        { x: 210, y: 115 },
        { x: 210, y: 385 },
        { x: 470, y: 385 },
        { x: 470, y: 140 },
        { x: 700, y: 140 },
        { x: 700, y: 315 },
        { x: 825, y: 315 }
    ];

    const CASTLE_POS = { x: 842, y: 315 };

    // Strategic building locations around the path
    const BUILD_SPOTS = [
        { id: 0, x: 130, y: 195 },
        { id: 1, x: 295, y: 195 },
        { id: 2, x: 295, y: 305 },
        { id: 3, x: 390, y: 305 },
        { id: 4, x: 555, y: 225 },
        { id: 5, x: 555, y: 385 },
        { id: 6, x: 615, y: 72 },
        { id: 7, x: 780, y: 220 }
    ];

    const TOWER_TYPES = {
        karacahisa: {
            name: "Karacahisa",
            role: "Archer Tower",
            cost: 80,
            upgradeBaseCost: 70,
            damage: 20,
            range: 140,
            fireRate: 1.45, // attacks per second
            splashRadius: 0,
            projectileSpeed: 430,
            color: "#d4af37"
        },
        bursa: {
            name: "Bursa",
            role: "Defensive Tower",
            cost: 120,
            upgradeBaseCost: 100,
            damage: 46,
            range: 170,
            fireRate: 0.78,
            splashRadius: 0,
            projectileSpeed: 370,
            color: "#7fb3ff"
        },
        iznik: {
            name: "Iznik",
            role: "Fire Tower",
            cost: 160,
            upgradeBaseCost: 130,
            damage: 26,
            range: 130,
            fireRate: 0.95,
            splashRadius: 72,
            projectileSpeed: 310,
            color: "#ff7b39"
        }
    };

    const ENEMY_TYPES = {
        normal: {
            name: "Normal Soldier",
            hp: 60,
            speed: 56,
            reward: 20,
            castleDamage: 10,
            score: 50,
            radius: 13,
            color: "#b83232"
        },
        cavalry: {
            name: "Fast Cavalry",
            hp: 45,
            speed: 105,
            reward: 25,
            castleDamage: 15,
            score: 75,
            radius: 14,
            color: "#d97724"
        },
        armored: {
            name: "Armored Soldier",
            hp: 155,
            speed: 36,
            reward: 40,
            castleDamage: 25,
            score: 120,
            radius: 16,
            color: "#6b7b8c"
        }
    };

    // Wave definitions (3 waves)
    const WAVES = [
        // Wave 1
        [
            { type: "normal", delay: 0.9 },
            { type: "normal", delay: 0.9 },
            { type: "normal", delay: 0.9 },
            { type: "cavalry", delay: 1.1 },
            { type: "normal", delay: 0.9 },
            { type: "normal", delay: 0.9 },
            { type: "cavalry", delay: 1.0 },
            { type: "normal", delay: 0.8 },
            { type: "normal", delay: 0.8 }
        ],
        // Wave 2
        [
            { type: "normal", delay: 0.75 },
            { type: "cavalry", delay: 0.75 },
            { type: "normal", delay: 0.75 },
            { type: "armored", delay: 1.2 },
            { type: "cavalry", delay: 0.7 },
            { type: "cavalry", delay: 0.7 },
            { type: "normal", delay: 0.75 },
            { type: "normal", delay: 0.75 },
            { type: "armored", delay: 1.1 },
            { type: "cavalry", delay: 0.7 },
            { type: "normal", delay: 0.75 },
            { type: "cavalry", delay: 0.7 }
        ],
        // Wave 3
        [
            { type: "armored", delay: 0.95 },
            { type: "cavalry", delay: 0.65 },
            { type: "cavalry", delay: 0.65 },
            { type: "normal", delay: 0.65 },
            { type: "armored", delay: 1.0 },
            { type: "normal", delay: 0.65 },
            { type: "cavalry", delay: 0.6 },
            { type: "cavalry", delay: 0.6 },
            { type: "armored", delay: 0.95 },
            { type: "normal", delay: 0.65 },
            { type: "armored", delay: 0.95 },
            { type: "cavalry", delay: 0.6 },
            { type: "normal", delay: 0.6 },
            { type: "armored", delay: 0.95 },
            { type: "cavalry", delay: 0.55 }
        ]
    ];

    // -----------------------------
    // Game State
    // -----------------------------
    let state = null;
    let animationFrameId = null;
    let lastTimestamp = 0;
    let bannerTimer = null;

    function createInitialState() {
        return {
            running: true,
            paused: false,
            gameOver: false,
            coins: STARTING_COINS,
            health: STARTING_HEALTH,
            score: 0,
            waveIndex: 0, // 0 = before Wave 1, 1..3 = active/completed wave number
            waveActive: false,
            spawnQueue: [],
            spawnTimer: 0,
            selectedBuildType: null,
            selectedTower: null,
            hoverSpot: null,
            towers: [],
            enemies: [],
            projectiles: [],
            effects: [],
            floatingTexts: [],
            castleFlash: 0,
            elapsedTime: 0
        };
    }

    // -----------------------------
    // UI Helpers
    // -----------------------------
    function showBanner(text, duration = 2200) {
        statusBanner.textContent = text;
        statusBanner.classList.remove("hidden");
        if (bannerTimer) clearTimeout(bannerTimer);
        bannerTimer = setTimeout(() => {
            statusBanner.classList.add("hidden");
        }, duration);
    }

    function updateSoundButtons() {
        const label = sound.enabled ? "Sound: ON" : "Sound: OFF";
        btnMenuSound.textContent = label;
        btnGameSound.textContent = label;
    }

    function updateHUD() {
        if (!state) return;
        hudCoins.textContent = state.coins;
        hudHealth.textContent = Math.max(0, state.health);
        hudWave.textContent = `${state.waveIndex} / ${MAX_WAVES}`;
        hudScore.textContent = state.score;

        // Update Start Wave button
        if (state.gameOver) {
            btnStartWave.disabled = true;
            btnStartWave.textContent = "Battle Ended";
        } else if (state.waveActive) {
            btnStartWave.disabled = true;
            btnStartWave.textContent = `Wave ${state.waveIndex} Active`;
        } else if (state.waveIndex >= MAX_WAVES) {
            btnStartWave.disabled = true;
            btnStartWave.textContent = "All Waves Done";
        } else {
            btnStartWave.disabled = false;
            btnStartWave.textContent = `Start Wave ${state.waveIndex + 1}`;
        }

        // Update Pause button
        btnPause.textContent = state.paused ? "Resume" : "Pause";
        btnPause.disabled = state.gameOver;

        // Update tower card affordability & selection state
        towerCards.forEach((card) => {
            const type = card.dataset.tower;
            const cfg = TOWER_TYPES[type];
            card.classList.toggle("selected", state.selectedBuildType === type);
            card.classList.toggle("cannot-afford", state.coins < cfg.cost);
        });

        btnCancelSelect.classList.toggle("hidden", !state.selectedBuildType);
        if (state.selectedBuildType) {
            const cfg = TOWER_TYPES[state.selectedBuildType];
            hintText.textContent = `Placing ${cfg.name} (${cfg.cost} coins) — click a golden build pad.`;
        } else {
            hintText.textContent = "Select a tower and click a golden build pad on the map.";
        }

        refreshUpgradePanel();
    }

    function getUpgradeCost(tower) {
        const cfg = TOWER_TYPES[tower.type];
        return cfg.upgradeBaseCost * tower.level;
    }

    function refreshUpgradePanel() {
        if (!state || !state.selectedTower) {
            upgradePanel.classList.add("hidden");
            return;
        }

        const t = state.selectedTower;
        const cfg = TOWER_TYPES[t.type];
        upgradePanel.classList.remove("hidden");
        upgradeTowerName.textContent = cfg.name;
        upgradeTowerLevel.textContent = `Lv ${t.level}`;
        upDmg.textContent = Math.round(t.damage);
        upRng.textContent = Math.round(t.range);
        upSpd.textContent = t.fireRate.toFixed(2);

        if (t.splashRadius > 0) {
            upSpecialRow.classList.remove("hidden");
            upSplash.textContent = Math.round(t.splashRadius);
        } else {
            upSpecialRow.classList.add("hidden");
        }

        if (t.level >= MAX_TOWER_LEVEL) {
            btnUpgradeTower.textContent = "Max Level";
            btnUpgradeTower.disabled = true;
        } else {
            const cost = getUpgradeCost(t);
            btnUpgradeTower.textContent = `Upgrade (${cost}g)`;
            btnUpgradeTower.disabled = state.coins < cost || state.gameOver;
        }
    }

    // -----------------------------
    // Screen & Modal Navigation
    // -----------------------------
    function startNewGame() {
        state = createInitialState();
        endgameModal.classList.add("hidden");
        mainMenuScreen.classList.remove("active");
        gameScreen.classList.add("active");
        updateHUD();
        showBanner("Build your defenses and press Start Wave 1!", 2600);

        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        lastTimestamp = performance.now();
        animationFrameId = requestAnimationFrame(gameLoop);
    }

    function returnToMainMenu() {
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
        state = null;
        endgameModal.classList.add("hidden");
        gameScreen.classList.remove("active");
        mainMenuScreen.classList.add("active");
    }

    // -----------------------------
    // Gameplay Actions
    // -----------------------------
    function selectTowerToBuild(type) {
        if (!state || state.gameOver) return;
        const cfg = TOWER_TYPES[type];
        if (state.coins < cfg.cost) {
            showBanner(`Not enough coins for ${cfg.name} (needs ${cfg.cost})!`, 1800);
            return;
        }
        state.selectedTower = null;
        state.selectedBuildType = state.selectedBuildType === type ? null : type;
        sound.play("click");
        updateHUD();
    }

    function tryBuildTowerAtSpot(spot) {
        if (!state || state.gameOver || !state.selectedBuildType) return;
        const occupied = state.towers.some((t) => t.spotId === spot.id);
        if (occupied) {
            showBanner("A tower is already built here!", 1500);
            return;
        }

        const cfg = TOWER_TYPES[state.selectedBuildType];
        if (state.coins < cfg.cost) {
            showBanner(`Need ${cfg.cost} coins to build ${cfg.name}!`, 1700);
            state.selectedBuildType = null;
            updateHUD();
            return;
        }

        state.coins -= cfg.cost;
        const newTower = {
            spotId: spot.id,
            x: spot.x,
            y: spot.y,
            type: state.selectedBuildType,
            level: 1,
            damage: cfg.damage,
            range: cfg.range,
            fireRate: cfg.fireRate,
            splashRadius: cfg.splashRadius,
            projectileSpeed: cfg.projectileSpeed,
            cooldown: 0,
            angle: 0
        };
        state.towers.push(newTower);
        state.selectedTower = newTower;
        state.selectedBuildType = null;

        sound.play("build");
        state.effects.push({ type: "ring", x: spot.x, y: spot.y, radius: 10, maxRadius: 34, alpha: 1, color: "#f2d06b" });
        updateHUD();
    }

    function upgradeSelectedTower() {
        if (!state || !state.selectedTower || state.gameOver) return;
        const t = state.selectedTower;
        if (t.level >= MAX_TOWER_LEVEL) return;

        const cost = getUpgradeCost(t);
        if (state.coins < cost) {
            showBanner(`Need ${cost} coins to upgrade!`, 1600);
            return;
        }

        state.coins -= cost;
        t.level += 1;

        if (t.type === "karacahisa") {
            t.damage += 11;
            t.range += 16;
            t.fireRate += 0.25;
        } else if (t.type === "bursa") {
            t.damage += 24;
            t.range += 18;
            t.fireRate += 0.14;
        } else if (t.type === "iznik") {
            t.damage += 15;
            t.range += 14;
            t.splashRadius += 14;
            t.fireRate += 0.12;
        }

        sound.play("upgrade");
        state.effects.push({ type: "ring", x: t.x, y: t.y, radius: 12, maxRadius: 42, alpha: 1, color: "#f2d06b" });
        state.floatingTexts.push({ x: t.x, y: t.y - 24, text: `Lv ${t.level}!`, color: "#f2d06b", life: 1.0 });
        updateHUD();
    }

    function startNextWave() {
        if (!state || state.gameOver || state.waveActive || state.waveIndex >= MAX_WAVES) return;

        state.waveIndex += 1;
        state.waveActive = true;
        state.spawnQueue = WAVES[state.waveIndex - 1].map((item) => ({ ...item }));
        state.spawnTimer = 0.2;

        if (state.paused) {
            state.paused = false;
        }

        sound.play("click");
        showBanner(`Wave ${state.waveIndex} Incoming!`, 2000);
        updateHUD();
    }

    function togglePause() {
        if (!state || state.gameOver) return;
        state.paused = !state.paused;
        sound.play("click");
        if (state.paused) {
            showBanner("Game Paused", 1500);
        } else {
            showBanner("Game Resumed", 1200);
        }
        updateHUD();
    }

    function triggerEndgame(victory) {
        state.gameOver = true;
        state.waveActive = false;

        if (victory) {
            // Bonus score for remaining health & coins
            state.score += state.health * 10 + state.coins;
            sound.play("victory");
            endgameCrest.textContent = "👑";
            endgameTitle.textContent = "Victory!";
            endgameMessage.textContent = "Glory to the fortress! You defeated all three enemy waves.";
        } else {
            sound.play("defeat");
            endgameCrest.textContent = "⚔️";
            endgameTitle.textContent = "Defeat";
            endgameMessage.textContent = "The castle gates have fallen. Rally your towers and try again!";
        }

        endgameScore.textContent = state.score;
        endgameHealth.textContent = Math.max(0, state.health);
        endgameCoins.textContent = state.coins;
        updateHUD();
        endgameModal.classList.remove("hidden");
    }

    // -----------------------------
    // Canvas Input Handling
    // -----------------------------
    function getCanvasCoords(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }

    function findSpotNear(x, y, maxDist = 28) {
        let best = null;
        let bestDist = maxDist;
        for (const spot of BUILD_SPOTS) {
            const d = Math.hypot(spot.x - x, spot.y - y);
            if (d <= bestDist) {
                bestDist = d;
                best = spot;
            }
        }
        return best;
    }

    canvas.addEventListener("mousemove", (e) => {
        if (!state) return;
        const pos = getCanvasCoords(e.clientX, e.clientY);
        state.hoverSpot = findSpotNear(pos.x, pos.y, 28);
    });

    canvas.addEventListener("mouseleave", () => {
        if (!state) return;
        state.hoverSpot = null;
    });

    canvas.addEventListener("click", (e) => {
        if (!state || state.gameOver) return;
        const pos = getCanvasCoords(e.clientX, e.clientY);
        const spot = findSpotNear(pos.x, pos.y, 30);

        if (spot) {
            const existingTower = state.towers.find((t) => t.spotId === spot.id);
            if (existingTower) {
                state.selectedBuildType = null;
                state.selectedTower = existingTower;
                sound.play("click");
                updateHUD();
                return;
            }
            if (state.selectedBuildType) {
                tryBuildTowerAtSpot(spot);
                return;
            }
            showBanner("Select a tower below first, then click a build pad.", 1800);
        } else {
            // Clicked empty terrain -> deselect tower
            if (state.selectedTower) {
                state.selectedTower = null;
                updateHUD();
            }
        }
    });

    // -----------------------------
    // Simulation Update
    // -----------------------------
    function spawnEnemy(typeKey) {
        const cfg = ENEMY_TYPES[typeKey];
        const start = PATH_POINTS[0];
        state.enemies.push({
            type: typeKey,
            x: start.x,
            y: start.y,
            waypointIndex: 1,
            hp: cfg.hp,
            maxHp: cfg.hp,
            speed: cfg.speed,
            reward: cfg.reward,
            castleDamage: cfg.castleDamage,
            score: cfg.score,
            radius: cfg.radius,
            color: cfg.color,
            hitFlash: 0
        });
    }

    function damageEnemy(enemy, amount) {
        enemy.hp -= amount;
        enemy.hitFlash = 0.12;
        if (enemy.hp <= 0 && !enemy.dead) {
            enemy.dead = true;
            state.coins += enemy.reward;
            state.score += enemy.score;
            sound.play("coin");
            state.floatingTexts.push({
                x: enemy.x,
                y: enemy.y - 16,
                text: `+${enemy.reward}g`,
                color: "#f2d06b",
                life: 0.9
            });
            state.effects.push({
                type: "ring",
                x: enemy.x,
                y: enemy.y,
                radius: 4,
                maxRadius: 22,
                alpha: 0.9,
                color: "#ff9b54"
            });
        }
    }

    function update(dt) {
        if (!state || state.paused || state.gameOver) return;

        state.elapsedTime += dt;
        if (state.castleFlash > 0) {
            state.castleFlash = Math.max(0, state.castleFlash - dt);
        }

        // 1. Wave Spawning
        if (state.waveActive && state.spawnQueue.length > 0) {
            state.spawnTimer -= dt;
            if (state.spawnTimer <= 0) {
                const next = state.spawnQueue.shift();
                spawnEnemy(next.type);
                state.spawnTimer = state.spawnQueue.length > 0 ? state.spawnQueue[0].delay : 0;
            }
        }

        // 2. Move Enemies along PATH_POINTS
        for (const enemy of state.enemies) {
            if (enemy.dead) continue;
            if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);

            const target = PATH_POINTS[enemy.waypointIndex];
            if (!target) continue;

            const dx = target.x - enemy.x;
            const dy = target.y - enemy.y;
            const dist = Math.hypot(dx, dy);
            const step = enemy.speed * dt;

            if (dist <= step) {
                enemy.x = target.x;
                enemy.y = target.y;
                enemy.waypointIndex += 1;

                // Reached the Castle!
                if (enemy.waypointIndex >= PATH_POINTS.length) {
                    enemy.dead = true;
                    state.health = Math.max(0, state.health - enemy.castleDamage);
                    state.castleFlash = 0.35;
                    sound.play("castleHit");
                    state.floatingTexts.push({
                        x: CASTLE_POS.x - 10,
                        y: CASTLE_POS.y - 44,
                        text: `-${enemy.castleDamage} HP`,
                        color: "#ff6b6b",
                        life: 1.0
                    });
                    updateHUD();

                    if (state.health <= 0) {
                        triggerEndgame(false);
                        return;
                    }
                }
            } else {
                enemy.x += (dx / dist) * step;
                enemy.y += (dy / dist) * step;
            }
        }

        // Remove dead enemies
        const beforeCount = state.enemies.length;
        state.enemies = state.enemies.filter((e) => !e.dead);
        if (state.enemies.length !== beforeCount) {
            updateHUD();
        }

        // 3. Towers Target & Fire
        for (const tower of state.towers) {
            tower.cooldown = Math.max(0, tower.cooldown - dt);
            if (tower.cooldown > 0) continue;

            // Target enemy closest to castle within range (highest waypointIndex, then closest to next waypoint)
            let target = null;
            let bestProgress = -1;

            for (const enemy of state.enemies) {
                const d = Math.hypot(enemy.x - tower.x, enemy.y - tower.y);
                if (d <= tower.range) {
                    const nextWp = PATH_POINTS[enemy.waypointIndex] || CASTLE_POS;
                    const distToWp = Math.hypot(nextWp.x - enemy.x, nextWp.y - enemy.y);
                    const progress = enemy.waypointIndex * 10000 - distToWp;
                    if (progress > bestProgress) {
                        bestProgress = progress;
                        target = enemy;
                    }
                }
            }

            if (target) {
                tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x);
                tower.cooldown = 1 / tower.fireRate;

                state.projectiles.push({
                    x: tower.x,
                    y: tower.y - 8,
                    target,
                    targetX: target.x,
                    targetY: target.y,
                    speed: tower.projectileSpeed,
                    damage: tower.damage,
                    splashRadius: tower.splashRadius,
                    type: tower.type
                });

                if (tower.type === "karacahisa") sound.play("arrow");
                else if (tower.type === "bursa") sound.play("bursa");
                else sound.play("fire");
            }
        }

        // 4. Update Projectiles
        for (const proj of state.projectiles) {
            if (proj.hit) continue;
            if (proj.target && !proj.target.dead) {
                proj.targetX = proj.target.x;
                proj.targetY = proj.target.y;
            }

            const dx = proj.targetX - proj.x;
            const dy = proj.targetY - proj.y;
            const dist = Math.hypot(dx, dy);
            const step = proj.speed * dt;

            if (dist <= step + 4) {
                proj.hit = true;
                if (proj.splashRadius > 0) {
                    // Iznik Fire Tower: Area Damage
                    for (const enemy of state.enemies) {
                        if (enemy.dead) continue;
                        const splashDist = Math.hypot(enemy.x - proj.targetX, enemy.y - proj.targetY);
                        if (splashDist <= proj.splashRadius) {
                            damageEnemy(enemy, proj.damage);
                        }
                    }
                    state.effects.push({
                        type: "fire",
                        x: proj.targetX,
                        y: proj.targetY,
                        radius: 10,
                        maxRadius: proj.splashRadius,
                        alpha: 0.9,
                        color: "#ff7b39"
                    });
                } else {
                    // Single-target hit
                    if (proj.target && !proj.target.dead) {
                        damageEnemy(proj.target, proj.damage);
                    } else {
                        // Hit nearest enemy at impact point if original target just died
                        const nearby = state.enemies.find(
                            (e) => !e.dead && Math.hypot(e.x - proj.targetX, e.y - proj.targetY) <= 22
                        );
                        if (nearby) damageEnemy(nearby, proj.damage);
                    }
                }
                updateHUD();
            } else {
                proj.x += (dx / dist) * step;
                proj.y += (dy / dist) * step;
            }
        }
        state.projectiles = state.projectiles.filter((p) => !p.hit);

        // 5. Visual Effects & Floating Text
        for (const fx of state.effects) {
            fx.radius += (fx.maxRadius - fx.radius) * Math.min(1, dt * 10);
            fx.alpha -= dt * 2.4;
        }
        state.effects = state.effects.filter((fx) => fx.alpha > 0.02);

        for (const ft of state.floatingTexts) {
            ft.y -= dt * 28;
            ft.life -= dt;
        }
        state.floatingTexts = state.floatingTexts.filter((ft) => ft.life > 0);

        // 6. Check Wave Completion & Victory
        if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
            state.waveActive = false;
            if (state.waveIndex >= MAX_WAVES) {
                triggerEndgame(true);
            } else {
                showBanner(`Wave ${state.waveIndex} Cleared! Prepare for Wave ${state.waveIndex + 1}.`, 2400);
                updateHUD();
            }
        }
    }

    // -----------------------------
    // Canvas Rendering
    // -----------------------------
    function drawBattlefield() {
        // Grass background with subtle royal-olive gradient
        const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        bgGrad.addColorStop(0, "#1d3d28");
        bgGrad.addColorStop(1, "#142b1c");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Decorative medieval stone border lines
        ctx.strokeStyle = "rgba(212, 175, 55, 0.25)";
        ctx.lineWidth = 2;
        ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

        // Subtle terrain bushes/stones
        const decor = [
            { x: 65, y: 310, r: 16 },
            { x: 95, y: 420, r: 22 },
            { x: 350, y: 80, r: 18 },
            { x: 380, y: 455, r: 14 },
            { x: 625, y: 450, r: 20 },
            { x: 825, y: 95, r: 22 }
        ];
        for (const d of decor) {
            ctx.fillStyle = "rgba(12, 28, 18, 0.45)";
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Winding Path (outer border + inner cobblestone)
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.strokeStyle = "#4b3822";
        ctx.lineWidth = 48;
        ctx.beginPath();
        PATH_POINTS.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();

        ctx.strokeStyle = "#8a6f47";
        ctx.lineWidth = 36;
        ctx.beginPath();
        PATH_POINTS.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();

        // Dashed center road guide
        ctx.save();
        ctx.setLineDash([10, 12]);
        ctx.strokeStyle = "rgba(248, 242, 228, 0.22)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        PATH_POINTS.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
        ctx.restore();

        // Entry banner arrow on left
        ctx.fillStyle = "#d4af37";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.fillText("ENEMY GATE ➔", 12, 82);
    }

    function drawBuildSpots() {
        for (const spot of BUILD_SPOTS) {
            const occupied = state.towers.some((t) => t.spotId === spot.id);
            if (occupied) continue;

            const isHovered = state.hoverSpot && state.hoverSpot.id === spot.id;
            const canPlace = Boolean(state.selectedBuildType);

            ctx.save();
            ctx.beginPath();
            ctx.arc(spot.x, spot.y, 22, 0, Math.PI * 2);
            ctx.fillStyle = isHovered && canPlace ? "rgba(242, 208, 107, 0.35)" : "rgba(14, 36, 71, 0.65)";
            ctx.fill();

            ctx.lineWidth = isHovered ? 3 : 2;
            ctx.strokeStyle = canPlace ? "#f2d06b" : "rgba(212, 175, 55, 0.55)";
            ctx.stroke();

            // Plus icon
            ctx.fillStyle = canPlace ? "#f2d06b" : "rgba(248, 242, 228, 0.65)";
            ctx.font = "bold 18px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("+", spot.x, spot.y + 1);
            ctx.restore();
        }
    }

    function drawCastle() {
        const cx = CASTLE_POS.x;
        const cy = CASTLE_POS.y;

        ctx.save();
        // Base fortress keep
        ctx.fillStyle = state.castleFlash > 0 ? "#b83232" : "#273752";
        ctx.strokeStyle = "#d4af37";
        ctx.lineWidth = 3;
        ctx.fillRect(cx - 34, cy - 42, 68, 84);
        ctx.strokeRect(cx - 34, cy - 42, 68, 84);

        // Battlements
        ctx.fillStyle = "#19263d";
        for (let i = -30; i <= 18; i += 16) {
            ctx.fillRect(cx + i, cy - 50, 10, 10);
        }

        // Ottoman Dome & Crescent
        ctx.fillStyle = "#d4af37";
        ctx.beginPath();
        ctx.arc(cx, cy - 42, 16, Math.PI, 0);
        ctx.fill();

        // Animated Flag
        const waveOffset = Math.sin(state.elapsedTime * 5) * 3;
        ctx.strokeStyle = "#f2d06b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 58);
        ctx.lineTo(cx, cy - 78);
        ctx.stroke();

        ctx.fillStyle = "#b83232";
        ctx.beginPath();
        ctx.moveTo(cx, cy - 78);
        ctx.lineTo(cx + 22, cy - 72 + waveOffset);
        ctx.lineTo(cx, cy - 65);
        ctx.closePath();
        ctx.fill();

        // Arched Gate
        ctx.fillStyle = "#3b2314";
        ctx.beginPath();
        ctx.arc(cx - 12, cy + 16, 12, Math.PI, 0);
        ctx.lineTo(cx, cy + 42);
        ctx.lineTo(cx - 24, cy + 42);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#f2d06b";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("CASTLE", cx, cy + 56);
        ctx.restore();
    }

    function drawTowers() {
        for (const tower of state.towers) {
            const isSelected = state.selectedTower === tower;

            // Range circle when selected
            if (isSelected) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(tower.x, tower.y, tower.range, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(212, 175, 55, 0.12)";
                ctx.fill();
                ctx.strokeStyle = "rgba(242, 208, 107, 0.7)";
                ctx.lineWidth = 1.5;
                ctx.setLineDash([6, 6]);
                ctx.stroke();
                ctx.restore();
            }

            ctx.save();
            ctx.translate(tower.x, tower.y);

            // Stone base
            ctx.fillStyle = "#162b4d";
            ctx.strokeStyle = isSelected ? "#ffffff" : "#d4af37";
            ctx.lineWidth = isSelected ? 3 : 2;
            ctx.beginPath();
            ctx.arc(0, 0, 21, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Tower-specific historical silhouette
            if (tower.type === "karacahisa") {
                // Archer watchtower
                ctx.fillStyle = "#8a5a2b";
                ctx.fillRect(-11, -11, 22, 22);
                ctx.strokeStyle = "#f2d06b";
                ctx.lineWidth = 1.5;
                ctx.strokeRect(-11, -11, 22, 22);
                // Bow/turret pointer
                ctx.rotate(tower.angle);
                ctx.strokeStyle = "#f8f2e4";
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(16, 0);
                ctx.stroke();
            } else if (tower.type === "bursa") {
                // Heavy stone bastion
                ctx.fillStyle = "#485e7a";
                ctx.beginPath();
                ctx.arc(0, 0, 14, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#a3c6ff";
                ctx.stroke();
                ctx.rotate(tower.angle);
                ctx.fillStyle = "#d4af37";
                ctx.fillRect(0, -4, 19, 8);
            } else {
                // Iznik Fire Tower with glowing brazier
                ctx.fillStyle = "#124e78";
                ctx.beginPath();
                ctx.arc(0, 0, 14, 0, Math.PI * 2);
                ctx.fill();
                const flicker = 7 + Math.sin(state.elapsedTime * 12 + tower.x) * 2;
                ctx.fillStyle = "#ff7b39";
                ctx.beginPath();
                ctx.arc(0, -2, flicker, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#ffe066";
                ctx.beginPath();
                ctx.arc(0, -2, flicker * 0.5, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();

            ctx.fillStyle = "#f2d06b";
            ctx.font = "bold 10px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`Lv${tower.level}`, tower.x, tower.y + 32);
        }
    }

    function drawEnemies() {
        for (const enemy of state.enemies) {
            ctx.save();
            ctx.translate(enemy.x, enemy.y);

            // Shadow
            ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
            ctx.beginPath();
            ctx.ellipse(0, enemy.radius - 1, enemy.radius * 0.9, 5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Body
            ctx.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : enemy.color;
            ctx.strokeStyle = enemy.type === "armored" ? "#d4af37" : "#1a1a1a";
            ctx.lineWidth = enemy.type === "armored" ? 2.5 : 1.5;
            ctx.beginPath();
            ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Distinguishing icon/helmet detail
            ctx.fillStyle = "#f8f2e4";
            ctx.font = "bold 11px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const emblem = enemy.type === "cavalry" ? "♞" : enemy.type === "armored" ? "🛡" : "⚔";
            ctx.fillText(emblem, 0, 1);

            // Health bar
            const barW = 28;
            const barH = 4;
            const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
            ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
            ctx.fillRect(-barW / 2, -enemy.radius - 10, barW, barH);
            ctx.fillStyle = hpRatio > 0.5 ? "#2ea06b" : hpRatio > 0.25 ? "#f2d06b" : "#e04848";
            ctx.fillRect(-barW / 2, -enemy.radius - 10, barW * hpRatio, barH);

            ctx.restore();
        }
    }

    function drawProjectilesAndEffects() {
        for (const p of state.projectiles) {
            ctx.save();
            if (p.type === "karacahisa") {
                ctx.fillStyle = "#f2d06b";
                ctx.beginPath();
                ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
                ctx.fill();
            } else if (p.type === "bursa") {
                ctx.fillStyle = "#a3c6ff";
                ctx.beginPath();
                ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = "#ff7b39";
                ctx.beginPath();
                ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#ffe066";
                ctx.beginPath();
                ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        for (const fx of state.effects) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, fx.alpha);
            ctx.strokeStyle = fx.color;
            ctx.lineWidth = fx.type === "fire" ? 4 : 2.5;
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
            ctx.stroke();
            if (fx.type === "fire") {
                ctx.fillStyle = "rgba(255, 123, 57, 0.22)";
                ctx.fill();
            }
            ctx.restore();
        }

        for (const ft of state.floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, ft.life * 1.4);
            ctx.fillStyle = ft.color;
            ctx.font = "bold 13px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }

        // Pause overlay on canvas
        if (state.paused) {
            ctx.save();
            ctx.fillStyle = "rgba(7, 20, 41, 0.55)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = "#f2d06b";
            ctx.font = "bold 34px Georgia, serif";
            ctx.textAlign = "center";
            ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2);
            ctx.restore();
        }
    }

    function render() {
        if (!state) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawBattlefield();
        drawBuildSpots();
        drawCastle();
        drawTowers();
        drawEnemies();
        drawProjectilesAndEffects();
    }

    // -----------------------------
    // Main Game Loop
    // -----------------------------
    function gameLoop(timestamp) {
        const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
        lastTimestamp = timestamp;

        update(dt);
        render();

        if (state) {
            animationFrameId = requestAnimationFrame(gameLoop);
        }
    }

    // -----------------------------
    // Event Listeners
    // -----------------------------
    btnStartGame.addEventListener("click", () => {
        sound.play("click");
        startNewGame();
    });

    btnHowToPlay.addEventListener("click", () => {
        sound.play("click");
        howToModal.classList.remove("hidden");
    });

    btnCloseHowTo.addEventListener("click", () => {
        sound.play("click");
        howToModal.classList.add("hidden");
    });

    function toggleSound() {
        sound.enabled = !sound.enabled;
        updateSoundButtons();
        if (sound.enabled) sound.play("click");
    }

    btnMenuSound.addEventListener("click", toggleSound);
    btnGameSound.addEventListener("click", toggleSound);

    btnStartWave.addEventListener("click", startNextWave);
    btnPause.addEventListener("click", togglePause);
    btnRestart.addEventListener("click", () => {
        sound.play("click");
        startNewGame();
    });
    btnBackMenu.addEventListener("click", () => {
        sound.play("click");
        returnToMainMenu();
    });

    towerCards.forEach((card) => {
        card.addEventListener("click", () => {
            selectTowerToBuild(card.dataset.tower);
        });
    });

    btnCancelSelect.addEventListener("click", () => {
        if (!state) return;
        state.selectedBuildType = null;
        sound.play("click");
        updateHUD();
    });

    btnUpgradeTower.addEventListener("click", upgradeSelectedTower);
    btnCloseUpgrade.addEventListener("click", () => {
        if (!state) return;
        state.selectedTower = null;
        updateHUD();
    });

    btnPlayAgain.addEventListener("click", () => {
        sound.play("click");
        startNewGame();
    });
    btnEndgameMenu.addEventListener("click", () => {
        sound.play("click");
        returnToMainMenu();
    });

    updateSoundButtons();
})();
