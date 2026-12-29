// 模式一：《蛋仔极速冲门跑酷》
// 60FPS 透视三车道高速跑酷 + 霸王龙紧贴追击 + 冲门变蛋仔大军 + 无敌彩虹狂飙 + 零暂停学习融合
window.ModeRunner = (function () {
  let rafId = null;
  let cleanupFns = [];

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    cleanupFns.forEach(fn => { try { fn(); } catch (e) {} });
    cleanupFns = [];
  }

  function start(container, subject, onExit) {
    stop();
    window.GameStore.startActivity('runner_3d');

    const state = window.GameStore.getState();
    const speedMode = (state.settings && state.settings.runnerSpeed) || 'normal';
    const baseSpeedMul = speedMode === 'chill' ? 0.78 : (speedMode === 'turbo' ? 1.2 : 1.0);

    const bodyItem = window.ThemesDB.getWardrobeItem(state.avatar.body) || window.ThemesDB.WARDROBE[0];
    const hatItem = window.ThemesDB.getWardrobeItem(state.avatar.hat);
    const themeDef = window.ThemesDB.THEMES[state.worldTheme] || window.ThemesDB.THEMES.pets;

    const THEME_STYLES = {
      pets: { skyTop: '#38BDF8', skyBot: '#BAE6FD', grass1: '#4ADE80', grass2: '#22C55E', prop: '🌻' },
      princess: { skyTop: '#A855F7', skyBot: '#FBCFE8', grass1: '#F472B6', grass2: '#DB2777', prop: '🏰' },
      dino: { skyTop: '#F97316', skyBot: '#FED7AA', grass1: '#65A30D', grass2: '#4D7C0F', prop: '🌴' },
      space: { skyTop: '#0F172A', skyBot: '#312E81', grass1: '#4338CA', grass2: '#3730A3', prop: '🪐' },
      candy: { skyTop: '#FB7185', skyBot: '#FEF08A', grass1: '#FDA4AF', grass2: '#F43F5E', prop: '🍭' }
    };
    const palette = THEME_STYLES[state.worldTheme] || THEME_STYLES.pets;

    container.innerHTML = `
      <div class="action-stage" id="runnerStage">
        <canvas id="runnerCanvas" class="action-canvas"></canvas>

        <div class="action-hud-top">
          <div class="hud-cluster">
            <button class="btn btn-sm btn-dark" id="btnRunExit">⬅️ 大厅</button>
            <div class="hud-chip">📏 <span id="runDist">0</span>m</div>
            <div class="hud-chip hud-chip-gold">🥚 大军 ×<span id="runSquad">1</span></div>
            <div class="hud-chip hud-chip-gold">🪙 +<span id="runCoins">0</span></div>
          </div>
          <div class="hud-cluster">
            <div class="hud-chip hud-chip-danger" id="runDinoChip">🦖 追击距离：安全</div>
            <button class="btn btn-sm btn-dark" id="btnRunFs" title="切换全屏">⛶</button>
          </div>
        </div>

        <div id="runnerQBanner" class="runner-q-banner hidden">
          <div class="rq-sub" id="rqSub">⚡ 冲向正确大门！变身蛋仔大军！</div>
          <div class="rq-main" id="rqMain"></div>
          <div id="rqAudioWrap" style="margin-top:4px"></div>
        </div>

        <div class="runner-touch-pad">
          <div class="pad-group">
            <button class="touch-act-btn" id="padLeft" aria-label="向左换道">⬅️<span class="t-lbl">左滑</span></button>
            <button class="touch-act-btn" id="padRight" aria-label="向右换道">➡️<span class="t-lbl">右滑</span></button>
          </div>
          <div class="pad-group">
            <button class="touch-act-btn big-jump" id="padJump" aria-label="跳跃">⬆️<span class="t-lbl">跳跃</span></button>
          </div>
        </div>

        <div id="runnerOverlay" class="action-overlay hidden"></div>
      </div>`;

    const canvas = container.querySelector('#runnerCanvas');
    const ctx = canvas.getContext('2d');
    const stageEl = container.querySelector('#runnerStage');
    const qBanner = container.querySelector('#runnerQBanner');
    const rqSub = container.querySelector('#rqSub');
    const rqMain = container.querySelector('#rqMain');
    const rqAudioWrap = container.querySelector('#rqAudioWrap');
    const overlayEl = container.querySelector('#runnerOverlay');

    let W = 800, H = 520, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      const rect = stageEl.getBoundingClientRect();
      W = Math.max(300, Math.floor(rect.width));
      H = Math.max(360, Math.floor(rect.height));
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);
    cleanupFns.push(() => window.removeEventListener('resize', resize));

    // 游戏状态
    let running = true;
    let gameOver = false;
    let elapsed = 0;
    let distance = 0;
    let runCoins = 0;
    let gatesCleared = 0;
    let lane = 1; // 0 左, 1 中, 2 右
    let laneVisual = 1;
    let jumpY = 0;
    let jumpVy = 0;
    let squad = 2; // 开局 2 只蛋仔更有安全感，撞门暴涨到十几只超爽！
    let dinoClose = 0.25; // 0 = 很远安全, 1 = 追上咬到
    let turboTimer = 0;
    let hurtFlash = 0;
    let shakeTime = 0;
    let shakeMag = 0;
    let speed = 0.42 * baseSpeedMul; // z-units per second
    let roadScroll = 0;

    let obstacles = []; // { lane, z, type: 'log'|'wall'|'coin', hit }
    let gates = [];     // { z, question, labels: [l0,l1,l2], ansLane, resolved }
    let particles = [];
    let popups = [];
    let props = [];
    for (let i = 0; i < 12; i++) {
      props.push({ side: i % 2 === 0 ? -1 : 1, z: i / 12 });
    }

    let nextObsTimer = 1.1;
    let nextGateTimer = 3.8; // 开局不到4秒立刻来第一波冲门刺激！

    function addShake(mag, time = 0.25) {
      shakeMag = Math.max(shakeMag, mag);
      shakeTime = Math.max(shakeTime, time);
    }

    function spawnParticles(x, y, color, count = 20) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 260;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 90,
          size: 4 + Math.random() * 6,
          color,
          life: 0.55 + Math.random() * 0.4
        });
      }
    }

    function addPopup(x, y, text, color = '#FDE047') {
      popups.push({ x, y, text, color, life: 1.05 });
    }

    // 透视投影：z=0 脚下，z=1 远处地平线
    function project(laneFloat, z, elevation = 0) {
      const horizonY = H * 0.30;
      const groundY = H * 0.87;
      const depth = 1 / (0.28 + z * 2.55); // z=0 -> 3.57, z=1 -> 0.35
      const norm = (depth - 1 / 2.83) / (1 / 0.28 - 1 / 2.83);
      const y = horizonY + (groundY - horizonY) * norm;
      const roadHalfW = Math.min(W * 0.46, 310) * (0.14 + 0.86 * norm);
      const laneOffset = (laneFloat - 1) * (roadHalfW * 0.66);
      const scale = 0.22 + 0.98 * norm;
      return {
        x: W * 0.5 + laneOffset,
        y: y - elevation * scale,
        scale,
        roadHalfW,
        norm
      };
    }

    function moveLane(dir) {
      if (!running || gameOver) return;
      const next = Math.max(0, Math.min(2, lane + dir));
      if (next !== lane) {
        lane = next;
        window.SoundFX.whoosh();
      }
    }

    function doJump() {
      if (!running || gameOver) return;
      if (jumpY <= 2) {
        jumpVy = 620;
        window.SoundFX.jump();
      }
    }

    function spawnGateWave() {
      const curState = window.GameStore.getState();
      const q = window.CurriculumDB.getQuestion(subject, curState.analytics.wrongPool);
      // 3条赛道只挑 1个正确答案 + 2个干扰项，让7-8岁孩子高速下能一眼看清！
      const rightText = q.options[q.ans];
      const wrongs = q.options.filter((_, idx) => idx !== q.ans).slice(0, 2);
      const three = [rightText, ...wrongs];
      for (let i = three.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [three[i], three[j]] = [three[j], three[i]];
      }
      const ansLane = three.indexOf(rightText);

      // 英语题门上显示清晰大图+简词
      gates.push({
        z: 1.05,
        question: q,
        labels: three,
        ansLane,
        resolved: false
      });

      // 显示顶部天空任务横幅 + 自动播英语发音
      qBanner.classList.remove('hidden');
      rqSub.textContent = `⚡ ${q.tag || '冲门挑战'} · 快变道撞进正确发光门！`;
      rqMain.textContent = q.q;
      if (q.speakText) {
        rqAudioWrap.innerHTML = `<button class="btn btn-sm btn-blue" id="btnRunReplayEn">🔊 再听一遍 (${q.speakText})</button>`;
        const b = rqAudioWrap.querySelector('#btnRunReplayEn');
        if (b) b.addEventListener('click', () => window.SoundFX.speak(q.speakText, q.speakLang || 'en-US'));
        window.SoundFX.speak(q.speakText, q.speakLang || 'en-US');
      } else {
        rqAudioWrap.innerHTML = '';
      }
    }

    function spawnObstacleOrCoins() {
      // 有大门快靠近时不放阻挡物，保证视觉清爽公平
      if (gates.some(g => !g.resolved && g.z > 0.62)) return;

      const r = Math.random();
      if (r < 0.45) {
        // 一排金币诱惑
        const l = Math.floor(Math.random() * 3);
        for (let k = 0; k < 4; k++) {
          obstacles.push({ lane: l, z: 1.0 + k * 0.08, type: 'coin', hit: false });
        }
      } else if (r < 0.78) {
        // 滚木/尖刺（可跳过去，也可变道）
        const l = Math.floor(Math.random() * 3);
        obstacles.push({ lane: l, z: 1.02, type: 'log', hit: false });
        if (Math.random() < 0.45) {
          const l2 = (l + 1 + Math.floor(Math.random() * 2)) % 3;
          obstacles.push({ lane: l2, z: 1.02, type: 'log', hit: false });
        }
      } else {
        // 高墙（必须左右变道躲避）
        const openLane = Math.floor(Math.random() * 3);
        for (let l = 0; l < 3; l++) {
          if (l !== openLane && Math.random() < 0.72) {
            obstacles.push({ lane: l, z: 1.02, type: 'wall', hit: false });
          }
        }
      }
    }

    function triggerGameOver() {
      gameOver = true;
      running = false;
      qBanner.classList.add('hidden');
      window.SoundFX.boom();

      const finalScore = Math.floor(distance) + gatesCleared * 50;
      const isNewRecord = window.GameStore.updateHighScore('runner_3d', finalScore);
      const bonusCoins = Math.max(15, runCoins);
      window.GameStore.grantReward({ coins: bonusCoins, stars: gatesCleared });

      overlayEl.classList.remove('hidden');
      overlayEl.innerHTML = `
        <div class="overlay-panel">
          <div style="font-size:52px">${gatesCleared >= 3 ? '🏆' : '🦖'}</div>
          <h2 style="margin:6px 0">${gatesCleared >= 3 ? '超神跑酷大逃亡！' : '哎呀，被霸王龙追上啦！'}</h2>
          ${isNewRecord ? '<div class="q-tag q-tag-review" style="display:inline-block;margin-bottom:8px">🎉 破个人最高纪录啦！</div>' : ''}
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0">
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">奔跑距离</div><strong style="font-size:20px">${Math.floor(distance)}m</strong></div>
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">冲破大门</div><strong style="font-size:20px;color:#16A34A">${gatesCleared} 扇</strong></div>
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">赚到金币</div><strong style="font-size:20px;color:#D97706">+${bonusCoins} 🪙</strong></div>
          </div>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px">
            <button class="btn btn-primary" id="btnRunAgain">🔥 再跑一局打破纪录！</button>
            <button class="btn btn-soft" id="btnRunBack">🏠 返回三大模式</button>
          </div>
        </div>`;

      overlayEl.querySelector('#btnRunAgain').addEventListener('click', () => start(container, subject, onExit));
      overlayEl.querySelector('#btnRunBack').addEventListener('click', () => { stop(); onExit(); });
    }

    function update(dt) {
      if (!running || gameOver) return;
      elapsed += dt;

      const curSpeed = speed * (turboTimer > 0 ? 1.55 : 1.0);
      speed = Math.min(0.68 * baseSpeedMul, (0.40 + elapsed * 0.0022) * baseSpeedMul);
      distance += curSpeed * dt * 42;
      roadScroll = (roadScroll + curSpeed * dt * 8) % 1;

      if (turboTimer > 0) turboTimer = Math.max(0, turboTimer - dt);
      if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt * 2.5);
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

      // 丝滑变道插值 + 跳跃重力
      laneVisual += (lane - laneVisual) * Math.min(1, dt * 16);
      if (jumpY > 0 || jumpVy !== 0) {
        jumpY += jumpVy * dt;
        jumpVy -= 1850 * dt;
        if (jumpY <= 0) {
          jumpY = 0;
          jumpVy = 0;
        }
      }

      // 霸王龙缓慢甩开
      dinoClose = Math.max(0.08, dinoClose - dt * (turboTimer > 0 ? 0.14 : 0.025));

      // 定时刷障碍和冲刺门
      nextObsTimer -= dt;
      if (nextObsTimer <= 0) {
        spawnObstacleOrCoins();
        nextObsTimer = Math.max(0.58, 1.15 - elapsed * 0.006);
      }

      nextGateTimer -= dt;
      if (nextGateTimer <= 0 && !gates.some(g => !g.resolved)) {
        spawnGateWave();
        nextGateTimer = 6.8;
      }

      // 路边景物移动
      props.forEach(p => {
        p.z -= curSpeed * dt;
        if (p.z < -0.05) p.z += 1.08;
      });

      // 障碍物与金币碰撞
      const playerPos = project(laneVisual, 0.04, jumpY * 0.16);
      obstacles.forEach(o => {
        o.z -= curSpeed * dt;
        if (!o.hit && o.z <= 0.09 && o.z >= -0.03) {
          const sameLane = Math.abs(o.lane - laneVisual) < 0.52;
          if (o.type === 'coin' && (sameLane || turboTimer > 0)) {
            o.hit = true;
            runCoins += 2;
            window.SoundFX.gem(Math.min(12, runCoins % 12));
            spawnParticles(playerPos.x, playerPos.y - 20, '#FACC15', 6);
          } else if (o.type !== 'coin' && sameLane) {
            if (o.type === 'log' && jumpY > 55) {
              // 完美跳过！
              o.hit = true;
              runCoins += 3;
              addPopup(playerPos.x, playerPos.y - 60, '完美飞跃 +3🪙', '#4ADE80');
              window.SoundFX.hop();
            } else if (turboTimer > 0) {
              // 无敌撞飞障碍！
              o.hit = true;
              runCoins += 5;
              addShake(8, 0.18);
              window.SoundFX.smash();
              spawnParticles(playerPos.x, playerPos.y - 25, '#38BDF8', 18);
              addPopup(playerPos.x, playerPos.y - 65, '💥 撞飞障碍 +5🪙', '#38BDF8');
            } else {
              o.hit = true;
              hurtFlash = 1;
              addShake(14, 0.3);
              window.SoundFX.hurt();
              spawnParticles(playerPos.x, playerPos.y - 20, '#FB7185', 20);
              if (squad > 1) {
                squad = Math.max(1, squad - 1);
                dinoClose = Math.min(0.95, dinoClose + 0.28);
                addPopup(playerPos.x, playerPos.y - 60, '💥 撞到啦! 蛋仔-1', '#FB7185');
              } else {
                dinoClose += 0.55;
                if (dinoClose >= 0.98) {
                  triggerGameOver();
                } else {
                  addPopup(playerPos.x, playerPos.y - 60, '🦖 霸王龙逼近！快躲！', '#FB7185');
                }
              }
            }
          }
        }
      });
      obstacles = obstacles.filter(o => o.z > -0.15 && !o.hit);

      // 发光答案冲刺门判定
      gates.forEach(g => {
        // 大门稍微慢一点给二年级充足反应时间 (~4.5秒)
        g.z -= curSpeed * 0.56 * dt;
        if (!g.resolved && g.z <= 0.08) {
          g.resolved = true;
          qBanner.classList.add('hidden');
          const pickedLane = lane;
          const isRight = pickedLane === g.ansLane;
          window.GameStore.recordAnswer(g.question, isRight);

          if (isRight) {
            gatesCleared++;
            squad = Math.min(18, squad + 2);
            runCoins += 15;
            turboTimer = 3.2;
            dinoClose = Math.max(0.05, dinoClose - 0.38);
            addShake(11, 0.28);
            window.SoundFX.turbo();
            spawnParticles(playerPos.x, playerPos.y - 30, '#FACC15', 32);
            spawnParticles(playerPos.x, playerPos.y - 30, '#38BDF8', 24);
            addPopup(W * 0.5, H * 0.42, '🌈 冲门成功！蛋仔大军 +2 · 无敌狂飙！', '#4ADE80');
          } else {
            hurtFlash = 1;
            addShake(14, 0.32);
            window.SoundFX.wrong();
            spawnParticles(playerPos.x, playerPos.y - 30, '#FB7185', 22);
            const rightAns = g.labels[g.ansLane];
            addPopup(W * 0.5, H * 0.40, `⚡ 错啦! 正解是【${rightAns}】`, '#FDE047');
            if (squad > 1) {
              squad = Math.max(1, squad - 2);
              dinoClose = Math.min(0.92, dinoClose + 0.3);
            } else {
              dinoClose += 0.5;
              if (dinoClose >= 0.98) triggerGameOver();
            }
          }
        }
      });
      gates = gates.filter(g => g.z > -0.15);

      // 粒子与飘字
      particles.forEach(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 600 * dt;
        p.life -= dt;
      });
      particles = particles.filter(p => p.life > 0);

      popups.forEach(p => { p.y -= 55 * dt; p.life -= dt; });
      popups = popups.filter(p => p.life > 0);

      // HUD 更新
      const distEl = container.querySelector('#runDist');
      const sqEl = container.querySelector('#runSquad');
      const cnEl = container.querySelector('#runCoins');
      const dnEl = container.querySelector('#runDinoChip');
      if (distEl) distEl.textContent = Math.floor(distance);
      if (sqEl) sqEl.textContent = squad;
      if (cnEl) cnEl.textContent = runCoins;
      if (dnEl) {
        dnEl.textContent = dinoClose > 0.65 ? '🦖 危险！恐龙贴脸啦！' : (dinoClose > 0.35 ? '🦖 恐龙正在追近！' : '🦖 恐龙被甩在后面');
      }
    }

    function drawEggyOnCanvas(x, y, scale, bobPhase, isLeader) {
      const r = 24 * scale;
      const bob = Math.abs(Math.sin(bobPhase)) * 7 * scale;
      ctx.save();
      ctx.translate(x, y - bob);

      // 阴影
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.95 + bob, r * 0.85, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // 无敌彩虹光环
      if (turboTimer > 0 && isLeader) {
        ctx.strokeStyle = `hsl(${(elapsed * 360) % 360}, 95%, 62%)`;
        ctx.lineWidth = 5 * scale;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 蛋仔圆身体
      ctx.fillStyle = isLeader ? (bodyItem.color || '#FFE599') : '#FFD6E0';
      ctx.strokeStyle = '#4A2C2A';
      ctx.lineWidth = Math.max(1.5, 3 * scale);
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 小眼睛与头饰标志
      ctx.fillStyle = '#2B1E38';
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.12, r * 0.14, 0, Math.PI * 2);
      ctx.arc(r * 0.32, -r * 0.12, r * 0.14, 0, Math.PI * 2);
      ctx.fill();

      if (isLeader && hatItem && hatItem.icon && hatItem.id !== 'hat_none') {
        ctx.font = `${Math.round(24 * scale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hatItem.icon, 0, -r * 1.15);
      }
      ctx.restore();
    }

    function draw() {
      ctx.save();
      if (shakeTime > 0) {
        const dx = (Math.random() - 0.5) * shakeMag;
        const dy = (Math.random() - 0.5) * shakeMag;
        ctx.translate(dx, dy);
      }

      const horizonY = H * 0.30;

      // 1. 炫彩天空
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, palette.skyTop);
      skyGrad.addColorStop(1, palette.skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, horizonY + 2);

      // 远景彩虹
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(W * 0.5, horizonY + 15, Math.min(W * 0.35, 210), Math.PI, 0);
      ctx.stroke();

      // 2. 透视草地条纹（极强速度感！）
      const bands = 14;
      for (let i = 0; i < bands; i++) {
        const z1 = (i + roadScroll) / bands;
        const z2 = (i + 1 + roadScroll) / bands;
        const p1 = project(1, Math.min(1, z1));
        const p2 = project(1, Math.min(1, z2));
        ctx.fillStyle = i % 2 === 0 ? palette.grass1 : palette.grass2;
        ctx.fillRect(0, p2.y, W, Math.max(2, p1.y - p2.y + 1));
      }

      // 3. 三车道透视霓虹赛道
      const topL = project(0, 1);
      const botL = project(0, 0);
      const topCenter = project(1, 1);
      const botCenter = project(1, 0);

      ctx.fillStyle = '#2B2446';
      ctx.beginPath();
      ctx.moveTo(topCenter.x - topCenter.roadHalfW, topCenter.y);
      ctx.lineTo(topCenter.x + topCenter.roadHalfW, topCenter.y);
      ctx.lineTo(botCenter.x + botCenter.roadHalfW, H);
      ctx.lineTo(botCenter.x - botCenter.roadHalfW, H);
      ctx.closePath();
      ctx.fill();

      // 赛道发光边线与分道虚线
      ctx.strokeStyle = turboTimer > 0 ? '#FDE047' : '#FF8FA3';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(topCenter.x - topCenter.roadHalfW, topCenter.y);
      ctx.lineTo(botCenter.x - botCenter.roadHalfW, H);
      ctx.moveTo(topCenter.x + topCenter.roadHalfW, topCenter.y);
      ctx.lineTo(botCenter.x + botCenter.roadHalfW, H);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 14]);
      [-0.33, 0.33].forEach(frac => {
        ctx.beginPath();
        ctx.moveTo(topCenter.x + topCenter.roadHalfW * frac, topCenter.y);
        ctx.lineTo(botCenter.x + botCenter.roadHalfW * frac, H);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // 4. 路边快速掠过的主题景物
      props.slice().sort((a, b) => b.z - a.z).forEach(pr => {
        const p = project(1 + pr.side * 2.15, pr.z);
        ctx.font = `${Math.round(38 * p.scale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(palette.prop, p.x, p.y);
      });

      // 5. 按远到近绘制障碍物、金币和冲刺大门
      const drawList = [];
      obstacles.forEach(o => drawList.push({ z: o.z, kind: 'obs', item: o }));
      gates.forEach(g => drawList.push({ z: g.z, kind: 'gate', item: g }));
      drawList.sort((a, b) => b.z - a.z);

      drawList.forEach(entry => {
        if (entry.kind === 'obs') {
          const o = entry.item;
          const p = project(o.lane, o.z);
          if (o.type === 'coin') {
            ctx.fillStyle = '#FACC15';
            ctx.strokeStyle = '#B45309';
            ctx.lineWidth = 2;
            const r = 13 * p.scale;
            const spinW = Math.max(0.25, Math.abs(Math.cos(elapsed * 6 + o.z * 10)));
            ctx.beginPath();
            ctx.ellipse(p.x, p.y - 18 * p.scale, r * spinW, r, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (o.type === 'log') {
            const w = 66 * p.scale;
            const h = 24 * p.scale;
            ctx.fillStyle = '#D97706';
            ctx.strokeStyle = '#78350F';
            ctx.lineWidth = 3 * p.scale;
            ctx.beginPath();
            ctx.roundRect(p.x - w / 2, p.y - h, w, h, 8 * p.scale);
            ctx.fill();
            ctx.stroke();
            ctx.font = `${Math.round(16 * p.scale)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('🪵 跳!', p.x, p.y - h * 0.25);
          } else if (o.type === 'wall') {
            const w = 68 * p.scale;
            const h = 68 * p.scale;
            ctx.fillStyle = '#EF4444';
            ctx.strokeStyle = '#FFF';
            ctx.lineWidth = 3 * p.scale;
            ctx.beginPath();
            ctx.roundRect(p.x - w / 2, p.y - h, w, h, 10 * p.scale);
            ctx.fill();
            ctx.stroke();
            ctx.font = `${Math.round(24 * p.scale)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('🚧', p.x, p.y - h * 0.42);
          }
        } else {
          // 发光三道冲刺大门
          const g = entry.item;
          const colors = [
            ['#FF6B8B', '#FF9A5A'],
            ['#38BDF8', '#3B82F6'],
            ['#34D399', '#10B981']
          ];
          for (let l = 0; l < 3; l++) {
            const p = project(l, g.z);
            const gw = Math.max(44, p.roadHalfW * 0.6);
            const gh = 86 * p.scale;
            const grad = ctx.createLinearGradient(p.x, p.y - gh, p.x, p.y);
            grad.addColorStop(0, colors[l][0]);
            grad.addColorStop(1, colors[l][1]);

            ctx.save();
            ctx.globalAlpha = 0.88;
            ctx.fillStyle = grad;
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = Math.max(2, 4 * p.scale);
            ctx.beginPath();
            ctx.roundRect(p.x - gw / 2, p.y - gh, gw, gh, 12 * p.scale);
            ctx.fill();
            ctx.stroke();
            ctx.globalAlpha = 1;

            // 自适应门上答案字体
            const lbl = String(g.labels[l] || '');
            const baseFont = lbl.length > 6 ? 14 : (lbl.length > 3 ? 18 : 24);
            const fontPx = Math.max(11, Math.round(baseFont * p.scale));
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `900 ${fontPx}px "Microsoft YaHei", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = 'rgba(0,0,0,0.45)';
            ctx.shadowBlur = 4;
            ctx.fillText(lbl, p.x, p.y - gh * 0.52, gw - 8);
            ctx.restore();
          }
        }
      });

      // 6. 蛋仔大军编队（最多渲染 9 只可视蛋仔，超拉风！）
      const showCount = Math.min(9, squad);
      const leaderPos = project(laneVisual, 0.04, jumpY * 0.16);
      for (let i = showCount - 1; i >= 1; i--) {
        const row = Math.ceil(i / 2);
        const side = i % 2 === 0 ? 1 : -1;
        drawEggyOnCanvas(
          leaderPos.x + side * (22 + row * 12),
          leaderPos.y + row * 10,
          0.74,
          elapsed * 14 + i * 1.1,
          false
        );
      }
      drawEggyOnCanvas(leaderPos.x, leaderPos.y, 1.05, elapsed * 14, true);

      // 7. 身后追击的大霸王龙（越危险越大越近！）
      if (dinoClose > 0.18) {
        const dinoY = H + 42 - dinoClose * 72;
        const dinoSize = Math.round(54 + dinoClose * 54);
        ctx.save();
        ctx.font = `${dinoSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        const stomp = Math.abs(Math.sin(elapsed * 11)) * 10;
        ctx.fillText('🦖', leaderPos.x, dinoY - stomp);
        ctx.restore();
      }

      // 8. 粒子与飘字
      particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });
      ctx.globalAlpha = 1;

      popups.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life * 1.4);
        ctx.font = '900 20px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#1E1B4B';
        ctx.lineWidth = 4;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      // 9. 无敌速度线 & 受伤红闪
      if (turboTimer > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const sx = i < 4 ? 14 + i * 16 : W - 14 - (i - 4) * 16;
          const sy = ((elapsed * 900 + i * 130) % H);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + 55);
          ctx.stroke();
        }
      }
      if (hurtFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${hurtFlash * 0.35})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }

    // 绑定全平台输入：键盘 + 滑屏手势 + 底部拇指大按钮
    const onKeyDown = e => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(1);
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        doJump();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    cleanupFns.push(() => window.removeEventListener('keydown', onKeyDown));

    let touchStartX = 0, touchStartY = 0;
    const onPointerDown = e => {
      if (e.target.closest('button')) return;
      touchStartX = e.clientX;
      touchStartY = e.clientY;
    };
    const onPointerUp = e => {
      if (e.target.closest('button')) return;
      const dx = e.clientX - touchStartX;
      const dy = e.clientY - touchStartY;
      if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) {
        moveLane(dx > 0 ? 1 : -1);
      } else if (dy < -28) {
        doJump();
      } else if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
        // 轻点左半屏向左，右半屏向右，超符合小孩直觉
        const rect = canvas.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width;
        if (relX < 0.35) moveLane(-1);
        else if (relX > 0.65) moveLane(1);
        else doJump();
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);
    cleanupFns.push(() => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
    });

    container.querySelector('#padLeft').addEventListener('click', () => moveLane(-1));
    container.querySelector('#padRight').addEventListener('click', () => moveLane(1));
    container.querySelector('#padJump').addEventListener('click', doJump);
    container.querySelector('#btnRunExit').addEventListener('click', () => { stop(); onExit(); });
    container.querySelector('#btnRunFs').addEventListener('click', () => window.AppUI.toggleFullscreen());

    let lastTs = performance.now();
    function loop(now) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      update(dt);
      draw();
      if (!gameOver) rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  return { start, stop };
})();
