(() => {
  // ===== 基础配置 =====
  const TARGET_MONEY = 1201;

  // 加分项（喜欢的）
  const GOOD_ITEMS = [
    { emoji: "🌰", label: "蜂蜜坚果", value: 115, tip: "蜂蜜坚果 +115" },
    { emoji: "🍓", label: "草莓", value: 95, tip: "草莓味 +95" },
    { emoji: "🧋", label: "奶茶", value: 125, tip: "甜甜奶茶 +125" },
    { emoji: "⭐", label: "星星", value: 105, tip: "小星星 +105" },
    { emoji: "🌸", label: "花花", value: 110, tip: "给你花花，一秒开心！" },
    { emoji: "🍍", label: "菠萝", value: 90, tip: "甜菠萝 +90" },
    { emoji: "🍫", label: "巧克力", value: 100, tip: "巧克力 +100" }
  ];

  // 扣分项（不含虫子，高区分度红色警示样式）
  const BAD_ITEMS = [
    { emoji: "🍐", label: "芭乐", value: -55, tip: "哕！芭乐达咩！" },
    { emoji: "🫚", label: "腌生姜", value: -50, tip: "哕！腌生姜退退退！" },
    { emoji: "🌿", label: "香菜", value: -45, tip: "哕！香菜走开~" },
    { emoji: "🟣", label: "百香果", value: -45, tip: "哕！百香果不要！" },
    { emoji: "🥕", label: "胡萝卜", value: -40, tip: "哕！胡萝卜达咩~" }
  ];

  // 商店商品：730 + 300 + 101 + 70 = 1201
  const SHOP_ITEMS = [
    { id: "cake", emoji: "🎂", name: "生日蛋糕", desc: "甜甜的草莓蛋糕", price: 730 },
    { id: "candle", emoji: "🕯️", name: "许愿蜡烛", desc: "点亮今天的愿望", price: 300 },
    { id: "balloon", emoji: "🎈", name: "派对气球", desc: "气氛拉满", price: 101 },
    { id: "flower", emoji: "🌸", name: "一束花花", desc: "一秒开心", price: 70 }
  ];

  const FLOWER_QUOTES = [
    { text: "满屏花花都送给你，一秒开心", emoji: "🌸" },
    { text: "今天也要闪闪发光呀", emoji: "✨" },
    { text: "收下这片粉蓝小花海", emoji: "💐" },
    { text: "愿所有美好都如期而至", emoji: "💗" }
  ];

  // ===== 柔和八音盒短音 =====
  let soundEnabled = true;
  let audioCtx = null;

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const AudioContextCls = window.AudioContext || window.webkitAudioContext;
      if (AudioContextCls) audioCtx = new AudioContextCls();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playSoftTone(freq, duration = 0.13, gainMax = 0.04, type = "sine") {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainMax, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playChimeGood() {
    playSoftTone(587.33, 0.11, 0.038);
    setTimeout(() => playSoftTone(880, 0.14, 0.038), 55);
  }

  function playChimeBad() {
    playSoftTone(330, 0.11, 0.03, "triangle");
    setTimeout(() => playSoftTone(261.63, 0.13, 0.026, "triangle"), 60);
  }

  function playChimeCelebrate() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => playSoftTone(n, 0.22, 0.04), idx * 90);
    });
  }

  // ===== 轻量星空背景 =====
  function initBgStars() {
    const container = document.getElementById("bgStars");
    const symbols = ["✦", "✧", "·"];
    for (let i = 0; i < 14; i++) {
      const el = document.createElement("span");
      el.className = "bg-star";
      el.textContent = symbols[i % symbols.length];
      el.style.left = `${(i * 7.3 + 5) % 94}%`;
      el.style.top = `${(i * 13.7 + 4) % 92}%`;
      el.style.fontSize = `${10 + (i % 3) * 4}px`;
      el.style.setProperty("--dur", `${2.8 + (i % 4) * 0.7}s`);
      el.style.animationDelay = `${(i % 5) * 0.5}s`;
      container.appendChild(el);
    }
  }

  // ===== 场景切换 =====
  const screens = {
    intro: document.getElementById("screen-intro"),
    game: document.getElementById("screen-game"),
    shop: document.getElementById("screen-shop"),
    party: document.getElementById("screen-party")
  };

  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => {
      el.classList.toggle("active", k === name);
    });
  }

  // ===== 离屏贴图缓存：支持满屏 85+ 朵五瓣小花 60fps 丝滑不卡 =====
  const fxCanvas = document.getElementById("fxCanvas");
  const fxCtx = fxCanvas.getContext("2d");
  const FLOWER_PALETTES = [
    { petal: "#ff9ec4", center: "#ffe066" }, // 樱花粉
    { petal: "#ff7eb3", center: "#fff3bf" }, // 桃粉
    { petal: "#a5d8ff", center: "#ffe066" }, // 浅天蓝
    { petal: "#ffd8a8", center: "#ff8787" }, // 奶油橘
    { petal: "#e5dbff", center: "#ffd43b" }  // 淡薰衣草
  ];
  const CONFETTI_COLORS = ["#ff85b3", "#74c0fc", "#ffd43b", "#ffa8c8", "#a5d8ff"];

  function createFlowerSprite(petalColor, centerColor) {
    const off = document.createElement("canvas");
    const size = 36;
    off.width = size;
    off.height = size;
    const c = off.getContext("2d");
    const cx = size / 2;
    const cy = size / 2;
    c.fillStyle = petalColor;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      c.save();
      c.translate(cx + Math.cos(a) * 7.2, cy + Math.sin(a) * 7.2);
      c.rotate(a);
      c.beginPath();
      c.ellipse(0, 0, 7.2, 5.2, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = centerColor;
    c.beginPath();
    c.arc(cx, cy, 4.3, 0, Math.PI * 2);
    c.fill();
    return off;
  }

  function createStarSprite(color) {
    const off = document.createElement("canvas");
    const size = 28;
    off.width = size;
    off.height = size;
    const c = off.getContext("2d");
    c.translate(size / 2, size / 2);
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(a) * 10;
      const y = Math.sin(a) * 10;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
    return off;
  }

  const flowerSprites = FLOWER_PALETTES.map((p) => createFlowerSprite(p.petal, p.center));
  const starSprites = [createStarSprite("#ffd43b"), createStarSprite("#ff9ec4"), createStarSprite("#74c0fc")];

  let fxParticles = [];
  let fxRunning = false;

  function resizeFx() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    fxCanvas.width = window.innerWidth * dpr;
    fxCanvas.height = window.innerHeight * dpr;
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnCelebration(mode = "confetti", count = 30) {
    // 允许更多花花同屏，离屏 drawImage 极快完全不卡
    const maxCap = mode === "flower" ? 210 : 120;
    if (fxParticles.length > maxCap) {
      fxParticles.splice(0, fxParticles.length - (maxCap - count));
    }

    const w = window.innerWidth;
    const h = window.innerHeight;

    for (let i = 0; i < count; i++) {
      if (mode === "flower") {
        // 满屏大花雨：70% 从顶部漫天撒下，30% 从下方左右喷涌而出
        const fromBottom = i % 10 >= 7;
        const sprite = i % 7 === 0
          ? starSprites[i % starSprites.length]
          : flowerSprites[i % flowerSprites.length];
        fxParticles.push({
          kind: "sprite",
          sprite,
          x: fromBottom ? w * (0.1 + Math.random() * 0.8) : Math.random() * w,
          y: fromBottom ? h * (0.78 + Math.random() * 0.16) : -20 - Math.random() * 240,
          vx: (Math.random() - 0.5) * (fromBottom ? 5.2 : 1.6),
          vy: fromBottom ? -5.8 - Math.random() * 4.5 : 2.1 + Math.random() * 2.6,
          gravity: fromBottom ? 0.11 : 0.022,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: fromBottom ? 0.3 : 0.9 + Math.random() * 1.1,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.08,
          scale: 0.55 + Math.random() * 0.62,
          life: 105 + Math.random() * 65
        });
      } else {
        const useSprite = i % 3 !== 0;
        fxParticles.push({
          kind: useSprite ? "sprite" : "rect",
          sprite: useSprite
            ? (i % 2 === 0 ? flowerSprites[i % flowerSprites.length] : starSprites[i % starSprites.length])
            : null,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          x: w * (0.18 + Math.random() * 0.64),
          y: h * 0.42,
          vx: (Math.random() - 0.5) * 6.8,
          vy: -4.4 - Math.random() * 5.6,
          gravity: 0.14,
          swayPhase: 0,
          swayAmp: 0,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.12,
          scale: 0.55 + Math.random() * 0.45,
          life: 72 + Math.random() * 34
        });
      }
    }

    if (!fxRunning) {
      fxRunning = true;
      requestAnimationFrame(tickFx);
    }
  }

  function tickFx() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    fxCtx.clearRect(0, 0, w, h);

    let writeIdx = 0;
    for (let i = 0; i < fxParticles.length; i++) {
      const p = fxParticles[i];
      p.swayPhase += 0.06;
      p.x += p.vx + (p.swayAmp ? Math.sin(p.swayPhase) * p.swayAmp : 0);
      p.y += p.vy;
      p.vy += p.gravity;
      p.rot += p.vrot;
      p.life -= 1;

      if (p.life <= 0 || p.y > h + 40) continue;

      const alpha = p.life < 22 ? p.life / 22 : 1;
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);

      if (p.kind === "sprite") {
        const sz = p.sprite.width * p.scale;
        fxCtx.drawImage(p.sprite, -sz / 2, -sz / 2, sz, sz);
      } else {
        fxCtx.fillStyle = p.color;
        const s = 7 * p.scale;
        fxCtx.fillRect(-s, -s * 0.5, s * 2, s);
      }
      fxCtx.restore();

      fxParticles[writeIdx++] = p;
    }
    fxParticles.length = writeIdx;

    if (fxParticles.length > 0) {
      requestAnimationFrame(tickFx);
    } else {
      fxRunning = false;
    }
  }

  // ===== 第 1 步：动态 Q 版小人接物（左跑右跑 + 接住跳 + 星星眼 + 哕彩虹） =====
  const stageWrap = document.getElementById("gameStageWrap");
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const hudScoreEl = document.getElementById("hudScore");
  const progressFillEl = document.getElementById("progressFill");
  const gameTipBanner = document.getElementById("gameTipBanner");
  const goalModal = document.getElementById("goalModal");
  const btnPause = document.getElementById("btnPause");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const btnResume = document.getElementById("btnResume");

  let gameState = {
    running: false,
    paused: false,
    score: 0,
    width: 360,
    height: 520,
    playerX: 180,
    targetX: 180,
    vx: 0,
    facing: 1,         // 1 朝右，-1 朝左
    runPhase: 0,       // 跑动步频相位
    idleTime: 0,
    mood: "normal",    // normal | happy(星星眼) | bleh(哕彩虹)
    moodTimer: 0,
    catchBounce: 0,    // 接住瞬间的跳跃弹起
    items: [],
    popups: [],
    lastSpawn: 0,
    lastFrame: 0,
    keys: { left: false, right: false },
    shake: 0,
    movedOnce: false
  };

  function resizeGameCanvas() {
    const rect = stageWrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    gameState.width = rect.width;
    gameState.height = rect.height;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gameState.playerX = Math.min(Math.max(gameState.playerX, 42), rect.width - 42);
    gameState.targetX = gameState.playerX;
  }

  function updateHud() {
    hudScoreEl.textContent = `¥${gameState.score}`;
    const pct = Math.min(100, (gameState.score / TARGET_MONEY) * 100);
    progressFillEl.style.width = `${pct}%`;
  }

  function setPaused(paused) {
    if (!gameState.running) return;
    gameState.paused = paused;
    btnPause.textContent = paused ? "▶ 继续" : "⏸ 暂停";
    pauseOverlay.classList.toggle("hidden", !paused);
    if (!paused) {
      gameState.lastFrame = performance.now();
      gameState.lastSpawn = performance.now();
      requestAnimationFrame(gameLoop);
    }
  }

  function startGame() {
    showScreen("game");
    goalModal.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    btnPause.textContent = "⏸ 暂停";
    requestAnimationFrame(() => {
      resizeGameCanvas();
      gameState.score = 0;
      gameState.items = [];
      gameState.popups = [];
      gameState.playerX = gameState.width / 2;
      gameState.targetX = gameState.width / 2;
      gameState.vx = 0;
      gameState.facing = 1;
      gameState.runPhase = 0;
      gameState.mood = "normal";
      gameState.moodTimer = 0;
      gameState.catchBounce = 0;
      gameState.running = true;
      gameState.paused = false;
      gameState.lastSpawn = performance.now();
      gameState.lastFrame = performance.now();
      gameState.shake = 0;
      gameState.movedOnce = false;
      gameTipBanner.style.opacity = "1";
      updateHud();
      requestAnimationFrame(gameLoop);
    });
  }

  function spawnItem() {
    const isGood = Math.random() < 0.7;
    const pool = isGood ? GOOD_ITEMS : BAD_ITEMS;
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const margin = 36;
    const x = margin + Math.random() * (gameState.width - margin * 2);
    const speed = 135 + Math.random() * 80;
    gameState.items.push({
      ...tpl,
      isGood,
      x,
      y: -30,
      vy: speed,
      radius: 25,
      wobblePhase: Math.random() * Math.PI * 2
    });
  }

  function addPopup(x, y, text, color) {
    gameState.popups.push({
      x: Math.min(Math.max(x, 66), gameState.width - 66),
      y,
      text,
      color,
      life: 1.0
    });
  }

  function finishCatchGame() {
    gameState.running = false;
    gameState.paused = false;
    gameState.score = TARGET_MONEY;
    gameState.mood = "happy";
    gameState.moodTimer = 2;
    updateHud();
    playChimeCelebrate();
    spawnCelebration("confetti", 34);
    setTimeout(() => {
      goalModal.classList.remove("hidden");
    }, 340);
  }

  function gameLoop(now) {
    if (!gameState.running || gameState.paused) return;
    const dt = Math.min((now - gameState.lastFrame) / 1000, 0.05);
    gameState.lastFrame = now;
    gameState.idleTime += dt;

    const keySpeed = 370;
    if (gameState.keys.left) {
      gameState.targetX -= keySpeed * dt;
      markMoved();
    }
    if (gameState.keys.right) {
      gameState.targetX += keySpeed * dt;
      markMoved();
    }

    const pad = 42;
    gameState.targetX = Math.min(Math.max(gameState.targetX, pad), gameState.width - pad);
    const prevX = gameState.playerX;
    gameState.playerX += (gameState.targetX - gameState.playerX) * Math.min(1, dt * 16);
    gameState.vx = (gameState.playerX - prevX) / Math.max(dt, 0.001);

    // 根据跑动速度更新朝向与步伐相位
    if (Math.abs(gameState.vx) > 22) {
      gameState.facing = gameState.vx > 0 ? 1 : -1;
      gameState.runPhase += dt * Math.min(18, Math.abs(gameState.vx) * 0.055 + 8);
    }

    if (gameState.moodTimer > 0) {
      gameState.moodTimer = Math.max(0, gameState.moodTimer - dt);
      if (gameState.moodTimer === 0) gameState.mood = "normal";
    }
    if (gameState.catchBounce > 0) {
      gameState.catchBounce = Math.max(0, gameState.catchBounce - dt * 3.2);
    }

    if (now - gameState.lastSpawn > 680) {
      spawnItem();
      gameState.lastSpawn = now;
    }

    const playerY = gameState.height - 54;

    for (let i = gameState.items.length - 1; i >= 0; i--) {
      const it = gameState.items[i];
      it.y += it.vy * dt;
      it.wobblePhase += dt * 2.8;
      const drawX = it.x + Math.sin(it.wobblePhase) * 5;

      const dist = Math.hypot(drawX - gameState.playerX, it.y - (playerY - 12));
      if (dist < 36 + it.radius - 4) {
        if (it.isGood) {
          const remaining = TARGET_MONEY - gameState.score;
          const actualGain = Math.min(it.value, remaining);
          gameState.score += actualGain;
          gameState.mood = "happy";
          gameState.moodTimer = 0.92;
          gameState.catchBounce = 1.0;
          updateHud();
          playChimeGood();
          const msg = gameState.score >= TARGET_MONEY ? "✨ 刚好 ¥1201！" : it.tip;
          addPopup(gameState.playerX, playerY - 76, msg, "#d6336c");
          gameState.items.splice(i, 1);

          if (gameState.score >= TARGET_MONEY) {
            renderGame();
            finishCatchGame();
            return;
          }
        } else {
          const prev = gameState.score;
          gameState.score = Math.max(0, gameState.score + it.value);
          const lost = prev - gameState.score;
          gameState.mood = "bleh";
          gameState.moodTimer = 0.98;
          gameState.catchBounce = 0.5;
          updateHud();
          playChimeBad();
          gameState.shake = 0.22;
          addPopup(
            gameState.playerX,
            playerY - 76,
            lost > 0 ? `-¥${lost} ${it.tip}` : it.tip,
            "#c92a2a"
          );
          gameState.items.splice(i, 1);
        }
        continue;
      }

      if (it.y > gameState.height + 40) {
        gameState.items.splice(i, 1);
      }
    }

    for (let i = gameState.popups.length - 1; i >= 0; i--) {
      const p = gameState.popups[i];
      p.y -= 42 * dt;
      p.life -= dt * 1.25;
      if (p.life <= 0) gameState.popups.splice(i, 1);
    }

    if (gameState.shake > 0) {
      gameState.shake = Math.max(0, gameState.shake - dt);
    }

    renderGame();
    requestAnimationFrame(gameLoop);
  }

  // ===== 绘制动态 Q 版兔耳小朋友（左跑右跑 + 接住动作 + 星星眼 + 哕彩虹） =====
  function drawStarEye(c, x, y, r) {
    c.save();
    c.translate(x, y);
    c.fillStyle = "#ffd43b";
    c.strokeStyle = "#f08c00";
    c.lineWidth = 1.2;
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }

  // 100% 兼容所有安卓/苹果微信浏览器的圆角矩形辅助函数
  function drawRoundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }

  function drawChibiRunner(c, x, baseY) {
    const isMoving = Math.abs(gameState.vx) > 22;
    const step = isMoving ? Math.sin(gameState.runPhase) : 0;
    const bounce = isMoving ? Math.abs(Math.cos(gameState.runPhase)) * 4.5 : Math.sin(gameState.idleTime * 3.5) * 1.6;
    const catchJump = Math.sin(gameState.catchBounce * Math.PI) * 12;
    const lean = isMoving ? 0.08 : 0;
    const mood = gameState.mood;

    c.save();
    c.translate(x, baseY);

    // 地面软阴影
    c.fillStyle = "rgba(232, 89, 144, 0.16)";
    c.beginPath();
    c.ellipse(0, 32, 26 - catchJump * 0.4, 6.5, 0, 0, Math.PI * 2);
    c.fill();

    // 朝向镜像 + 跳动与前倾
    c.translate(0, -bounce - catchJump);
    c.scale(gameState.facing, 1);
    c.rotate(lean);

    // === 1. 后层长发 ===
    c.fillStyle = "#4b3b36";
    c.beginPath();
    c.ellipse(-2, -16, 22, 22, 0, 0, Math.PI * 2);
    c.fill();
    drawRoundRectPath(c, -21, -18, 42, 32, 14);
    c.fill();

    // === 2. 双腿（浅蓝牛仔裤）+ 粉白小羊拖鞋（跑动交替摆动） ===
    const leftLegAngle = step * 0.42;
    const rightLegAngle = -step * 0.42;

    // 后腿
    c.save();
    c.translate(-6, 14);
    c.rotate(leftLegAngle);
    c.fillStyle = "#8cb9e5";
    c.strokeStyle = "#5c4a46";
    c.lineWidth = 1.6;
    drawRoundRectPath(c, -5, 0, 10, 14, 4);
    c.fill();
    c.stroke();
    // 可爱白粉拖鞋
    c.fillStyle = "#fffdf9";
    c.beginPath();
    c.ellipse(2, 15, 8.5, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#ffb8d6";
    c.beginPath();
    c.ellipse(-4, 14, 3.5, 2, -0.3, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 前腿
    c.save();
    c.translate(6, 14);
    c.rotate(rightLegAngle);
    c.fillStyle = "#9ec5ec";
    c.strokeStyle = "#5c4a46";
    c.lineWidth = 1.6;
    drawRoundRectPath(c, -5, 0, 10, 14, 4);
    c.fill();
    c.stroke();
    // 可爱白粉拖鞋
    c.fillStyle = "#fffdf9";
    c.beginPath();
    c.ellipse(2, 15, 8.5, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#ffb8d6";
    c.beginPath();
    c.ellipse(-4, 14, 3.5, 2, -0.3, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // === 3. 身体：奶油白针织开衫 + 粉蓝领子 ===
    c.fillStyle = "#fff7e8";
    c.strokeStyle = "#5c4a46";
    c.lineWidth = 1.8;
    drawRoundRectPath(c, -14, -2, 28, 20, 9);
    c.fill();
    c.stroke();

    // 粉蓝可爱小领子
    c.fillStyle = "#ffd6e8";
    c.beginPath();
    c.ellipse(-5, 0, 6, 3.6, 0.25, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#cbe8ff";
    c.beginPath();
    c.ellipse(5, 0, 6, 3.6, -0.25, 0, Math.PI * 2);
    c.fill();

    // 小纽扣
    c.fillStyle = "#d9a77e";
    c.beginPath();
    c.arc(0, 7, 1.5, 0, Math.PI * 2);
    c.arc(0, 13, 1.5, 0, Math.PI * 2);
    c.fill();

    // === 4. 双臂（接住/开心时高举欢呼，跑动时自然摆动） ===
    const armRaise = (mood === "happy" || gameState.catchBounce > 0.2) ? -1.15 : (isMoving ? -step * 0.55 : 0.15);
    // 左臂
    c.save();
    c.translate(-13, 3);
    c.rotate(-0.45 - armRaise * 0.7);
    c.fillStyle = "#fff7e8";
    c.strokeStyle = "#5c4a46";
    c.lineWidth = 1.6;
    drawRoundRectPath(c, -4, 0, 8, 13, 4);
    c.fill();
    c.stroke();
    c.fillStyle = "#ffe5d6";
    c.beginPath();
    c.arc(0, 14, 3.5, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 右臂
    c.save();
    c.translate(13, 3);
    c.rotate(0.45 + armRaise * 0.7);
    c.fillStyle = "#fff7e8";
    c.strokeStyle = "#5c4a46";
    c.lineWidth = 1.6;
    drawRoundRectPath(c, -4, 0, 8, 13, 4);
    c.fill();
    c.stroke();
    c.fillStyle = "#ffe5d6";
    c.beginPath();
    c.arc(0, 14, 3.5, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // === 5. 头部 + 粉白毛绒兔耳朵发箍 ===
    const earWiggle = isMoving ? Math.sin(gameState.runPhase) * 0.14 - 0.12 : Math.sin(gameState.idleTime * 3) * 0.05;

    // 左兔耳
    c.save();
    c.translate(-9, -37);
    c.rotate(-0.2 + earWiggle);
    c.fillStyle = "#fffdf9";
    c.strokeStyle = "#5c4a46";
    c.lineWidth = 1.7;
    c.beginPath();
    c.ellipse(0, -10, 6.2, 13, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#ffc2dc";
    c.beginPath();
    c.ellipse(0, -9, 3.2, 8.2, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 右兔耳
    c.save();
    c.translate(9, -37);
    c.rotate(0.2 + earWiggle);
    c.fillStyle = "#fffdf9";
    c.strokeStyle = "#5c4a46";
    c.lineWidth = 1.7;
    c.beginPath();
    c.ellipse(0, -10, 6.2, 13, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#ffc2dc";
    c.beginPath();
    c.ellipse(0, -9, 3.2, 8.2, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 软萌圆脸
    c.fillStyle = "#ffe8dc";
    c.strokeStyle = "#5c4a46";
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(0, -19, 18.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // 空气刘海 & 两侧碎发
    c.fillStyle = "#4b3b36";
    c.beginPath();
    c.arc(0, -21, 19, Math.PI * 1.04, Math.PI * 1.96);
    c.lineTo(17, -19);
    c.quadraticCurveTo(10, -29, 3, -23);
    c.quadraticCurveTo(-1, -30, -5, -23);
    c.quadraticCurveTo(-12, -29, -17, -19);
    c.closePath();
    c.fill();

    // 粉色腮红
    c.fillStyle = mood === "bleh" ? "rgba(130, 201, 30, 0.35)" : "rgba(255, 135, 175, 0.45)";
    c.beginPath();
    c.ellipse(-10, -13.5, 4.2, 2.5, 0, 0, Math.PI * 2);
    c.ellipse(10, -13.5, 4.2, 2.5, 0, 0, Math.PI * 2);
    c.fill();

    // === 6. 三种表情：普通 / 星星眼 / 哕彩虹 ===
    if (mood === "happy") {
      // 闪亮金色星星眼！
      drawStarEye(c, -6.5, -17.5, 5.2);
      drawStarEye(c, 6.5, -17.5, 5.2);
      // 开心大笑嘴巴
      c.fillStyle = "#ff6b9d";
      c.beginPath();
      c.arc(1, -11.5, 4.2, 0, Math.PI);
      c.fill();
      // 头顶冒出两颗小星星
      drawStarEye(c, 22, -32, 4.5);
      drawStarEye(c, -21, -28, 3.6);
    } else if (mood === "bleh") {
      // 嫌弃挤眼 > <
      c.strokeStyle = "#4b3b36";
      c.lineWidth = 2;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-10, -20); c.lineTo(-5, -17.5); c.lineTo(-10, -15);
      c.moveTo(10, -20); c.lineTo(5, -17.5); c.lineTo(10, -15);
      c.stroke();

      // 张嘴哕出一道超萌七彩彩虹！
      c.fillStyle = "#d64580";
      c.beginPath();
      c.ellipse(2, -10.5, 4.5, 3.8, 0, 0, Math.PI * 2);
      c.fill();

      const rainbowColors = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#b197fc"];
      const wave = Math.sin(gameState.idleTime * 22) * 1.5;
      rainbowColors.forEach((col, idx) => {
        c.strokeStyle = col;
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(3, -10.5 + idx * 0.6);
        c.quadraticCurveTo(18 + idx * 1.1, -6 + wave, 24 + idx * 1.8, 16 + wave);
        c.stroke();
      });

      // 彩虹末端一团小云朵
      c.fillStyle = "rgba(255, 255, 255, 0.92)";
      c.beginPath();
      c.arc(28, 18, 6.5, 0, Math.PI * 2);
      c.arc(34, 19, 5, 0, Math.PI * 2);
      c.arc(22, 19, 5, 0, Math.PI * 2);
      c.fill();
    } else {
      // 普通可爱水灵灵大眼
      c.fillStyle = "#3b2c28";
      c.beginPath();
      c.arc(-6.5, -17.5, 3.2, 0, Math.PI * 2);
      c.arc(6.5, -17.5, 3.2, 0, Math.PI * 2);
      c.fill();
      // 眼中高光
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(-5.4, -18.6, 1.2, 0, Math.PI * 2);
      c.arc(7.6, -18.6, 1.2, 0, Math.PI * 2);
      c.fill();
      // 甜美微笑
      c.strokeStyle = "#5c4a46";
      c.lineWidth = 1.6;
      c.lineCap = "round";
      c.beginPath();
      c.arc(0.5, -13, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    }

    c.restore();
  }

  function renderGame() {
    const { width, height, playerX } = gameState;
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    if (gameState.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 6, 0);
    }

    // 底部草地/柔云
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.beginPath();
    ctx.arc(width * 0.2, height - 8, 62, 0, Math.PI * 2);
    ctx.arc(width * 0.55, height, 76, 0, Math.PI * 2);
    ctx.arc(width * 0.88, height - 10, 60, 0, Math.PI * 2);
    ctx.fill();

    // 掉落物（高区分度）
    for (const it of gameState.items) {
      const drawX = it.x + Math.sin(it.wobblePhase) * 5;
      ctx.save();

      if (it.isGood) {
        ctx.beginPath();
        ctx.arc(drawX, it.y, 25, 0, Math.PI * 2);
        ctx.fillStyle = "#fff9e6";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#ff7eb3";
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(drawX + 18, it.y - 17, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#20c997";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+", drawX + 18, it.y - 16.5);
      } else {
        ctx.beginPath();
        ctx.arc(drawX, it.y, 25, 0, Math.PI * 2);
        ctx.fillStyle = "#dee2e6";
        ctx.fill();
        ctx.lineWidth = 2.8;
        ctx.setLineDash([5, 3]);
        ctx.strokeStyle = "#e03131";
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(drawX + 18, it.y - 17, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = "#e03131";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("×", drawX + 18, it.y - 16.5);
      }

      ctx.font = "23px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(it.emoji, drawX, it.y);

      ctx.font = "700 11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = it.isGood ? "#d6336c" : "#c92a2a";
      ctx.fillText(it.label, drawX, it.y + 35);
      ctx.restore();
    }

    // 绘制活灵活现的 Q 版动态小人
    drawChibiRunner(ctx, playerX, height - 54);

    // 飘字反馈
    for (const p of gameState.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.font = "800 13px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function markMoved() {
    if (!gameState.movedOnce) {
      gameState.movedOnce = true;
      gameTipBanner.style.opacity = "0";
    }
  }

  function setTargetFromClientX(clientX) {
    const rect = canvas.getBoundingClientRect();
    gameState.targetX = clientX - rect.left;
    markMoved();
  }

  let pointerDown = false;
  stageWrap.addEventListener("pointerdown", (e) => {
    if (!gameState.running || gameState.paused) return;
    pointerDown = true;
    setTargetFromClientX(e.clientX);
  });
  window.addEventListener("pointermove", (e) => {
    if (!gameState.running || gameState.paused || !pointerDown) return;
    setTargetFromClientX(e.clientX);
  });
  window.addEventListener("pointerup", () => {
    pointerDown = false;
  });

  stageWrap.addEventListener("mousemove", (e) => {
    if (!gameState.running || gameState.paused) return;
    setTargetFromClientX(e.clientX);
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") gameState.keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") gameState.keys.right = true;
    if (e.key === " " && gameState.running) {
      e.preventDefault();
      setPaused(!gameState.paused);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") gameState.keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") gameState.keys.right = false;
  });

  btnPause.addEventListener("click", () => {
    playSoftTone(523.25, 0.08, 0.03);
    setPaused(!gameState.paused);
  });

  btnResume.addEventListener("click", () => {
    playSoftTone(659.25, 0.08, 0.03);
    setPaused(false);
  });

  // ===== 场景 3：生日小店 =====
  const shopBalanceEl = document.getElementById("shopBalance");
  const shopGridEl = document.getElementById("shopGrid");
  const shopHintEl = document.getElementById("shopHint");
  const bagItemsEl = document.getElementById("bagItems");
  const btnGoParty = document.getElementById("btnGoParty");

  let shopBalance = TARGET_MONEY;
  let boughtIds = new Set();

  function openShop() {
    shopBalance = TARGET_MONEY;
    boughtIds = new Set();
    shopBalanceEl.textContent = `¥${shopBalance}`;
    shopHintEl.textContent = "把清单上的 4 件小美好都买下来吧～";
    btnGoParty.classList.add("hidden");
    renderShop();
    showScreen("shop");
  }

  function renderShop() {
    shopGridEl.innerHTML = "";
    SHOP_ITEMS.forEach((item) => {
      const isBought = boughtIds.has(item.id);
      const card = document.createElement("div");
      card.className = `shop-item ${isBought ? "bought" : ""}`;
      card.innerHTML = `
        <div class="shop-item-emoji">${item.emoji}</div>
        <div class="shop-item-name">${item.name}</div>
        <div class="shop-item-desc">${item.desc}</div>
        <button class="shop-buy-btn ${isBought ? "done" : ""}" type="button" ${isBought ? "disabled" : ""}>
          ${isBought ? "已装袋 ✓" : `¥${item.price} 买下`}
        </button>
      `;
      const btn = card.querySelector("button");
      if (!isBought) {
        btn.addEventListener("click", () => buyItem(item));
      }
      shopGridEl.appendChild(card);
    });

    if (boughtIds.size === 0) {
      bagItemsEl.innerHTML = `<span class="bag-empty">还是空的</span>`;
    } else {
      bagItemsEl.innerHTML = "";
      SHOP_ITEMS.forEach((it) => {
        if (boughtIds.has(it.id)) {
          const span = document.createElement("span");
          span.className = "bag-chip";
          span.textContent = it.emoji;
          bagItemsEl.appendChild(span);
        }
      });
    }
  }

  function buyItem(item) {
    if (boughtIds.has(item.id)) return;
    boughtIds.add(item.id);
    shopBalance = Math.max(0, shopBalance - item.price);
    shopBalanceEl.textContent = `¥${shopBalance}`;
    playChimeGood();
    renderShop();

    if (boughtIds.size === SHOP_ITEMS.length) {
      shopHintEl.textContent = "刚好花光 ¥1201，一分不差 ✨";
      btnGoParty.classList.remove("hidden");
      playChimeCelebrate();
      spawnCelebration("confetti", 26);
    }
  }

  // ===== 场景 4：点蜡烛 & 切换精美生日贺卡 =====
  const partyCard = document.getElementById("partyCard");
  const candleStage = document.getElementById("candleStage");
  const cakeArea = document.getElementById("cakeArea");
  const candleTapHint = document.getElementById("candleTapHint");
  const partyTitle = document.getElementById("partyTitle");
  const partySub = document.getElementById("partySub");
  const finaleBox = document.getElementById("finaleBox");
  const gcQuote = document.getElementById("gcQuote");
  const btnGiveFlower = document.getElementById("btnGiveFlower");
  const btnReplay = document.getElementById("btnReplay");

  let candleStep = "unlit"; // unlit -> lit -> blown
  let flowerClickCount = 0;

  function setCenteredText(el, text, emoji = "") {
    el.textContent = text;
    el.dataset.emoji = emoji;
  }

  function openParty() {
    candleStep = "unlit";
    partyCard.classList.remove("card-mode");
    candleStage.classList.remove("hidden");
    finaleBox.classList.add("hidden");
    cakeArea.classList.remove("lit");
    candleTapHint.textContent = "👇 点蜡烛";
    candleTapHint.classList.remove("hidden");
    setCenteredText(partyTitle, "把买好的蜡烛点亮吧", "✨");
    setCenteredText(partySub, "轻点蜡烛，即可点亮", "");
    showScreen("party");
  }

  function lightCandles() {
    if (candleStep !== "unlit") return;
    candleStep = "lit";
    cakeArea.classList.add("lit");
    playChimeGood();
    candleTapHint.textContent = "👇 许好愿点我吹灭";
    setCenteredText(partyTitle, "蜡烛亮起来啦", "🕯️✨");
    setCenteredText(partySub, "闭上眼睛许个愿，再点一下蜡烛吹灭它", "");
  }

  function blowCandles() {
    if (candleStep !== "lit") return;
    candleStep = "blown";
    cakeArea.classList.remove("lit");
    candleTapHint.classList.add("hidden");
    playChimeCelebrate();
    spawnCelebration("confetti", 42);
    // 切换为精致手写体生日贺卡
    candleStage.classList.add("hidden");
    partyCard.classList.add("card-mode");
    finaleBox.classList.remove("hidden");
    setCenteredText(gcQuote, "愿所有美好都如期而至", "✨");
  }

  cakeArea.addEventListener("click", () => {
    if (candleStep === "unlit") lightCandles();
    else if (candleStep === "lit") blowCandles();
  });

  // 给你花花：一次撒 85 朵离屏预渲染五瓣小花，满屏花海且 60fps 丝滑不卡
  btnGiveFlower.addEventListener("click", () => {
    playChimeGood();
    spawnCelebration("flower", 85);
    const quote = FLOWER_QUOTES[flowerClickCount % FLOWER_QUOTES.length];
    flowerClickCount += 1;
    setCenteredText(gcQuote, quote.text, quote.emoji);
  });

  // ===== 按钮绑定 =====
  document.getElementById("btnStartGame").addEventListener("click", () => {
    playChimeGood();
    startGame();
  });

  document.getElementById("btnGoShop").addEventListener("click", () => {
    playChimeGood();
    goalModal.classList.add("hidden");
    openShop();
  });

  btnGoParty.addEventListener("click", () => {
    playChimeGood();
    openParty();
  });

  btnReplay.addEventListener("click", () => {
    playChimeGood();
    showScreen("intro");
  });

  const soundBtn = document.getElementById("soundToggle");
  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? "🔔 轻音" : "🔇 静音";
    if (soundEnabled) playSoftTone(659.25, 0.1, 0.032);
  });

  window.addEventListener("resize", () => {
    resizeFx();
    if (gameState.running) resizeGameCanvas();
  });

  initBgStars();
  resizeFx();
})();
