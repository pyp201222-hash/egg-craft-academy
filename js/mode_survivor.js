// 模式二：《蛋仔魔法割草大乱斗》（借鉴弹壳特攻队 / 吸血鬼幸存者）
// 60FPS 满屏割草 + 浮动虚拟摇杆/键盘走位 + 5大进化魔法武器 + 巨型Boss + 升级答对触发金色全屏清屏大招
window.ModeSurvivor = (function () {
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
    window.GameStore.startActivity('survivor_io');

    const state = window.GameStore.getState();
    const bodyItem = window.ThemesDB.getWardrobeItem(state.avatar.body) || window.ThemesDB.WARDROBE[0];
    const hatItem = window.ThemesDB.getWardrobeItem(state.avatar.hat);

    const ARENA_BG = {
      pets: { fill: '#1E3A2F', grid: 'rgba(134, 239, 172, 0.14)' },
      princess: { fill: '#3B1E4A', grid: 'rgba(244, 114, 182, 0.16)' },
      dino: { fill: '#2B3A1E', grid: 'rgba(250, 204, 21, 0.14)' },
      space: { fill: '#0F172A', grid: 'rgba(99, 102, 241, 0.22)' },
      candy: { fill: '#4A1D36', grid: 'rgba(253, 186, 116, 0.16)' }
    };
    const arenaStyle = ARENA_BG[state.worldTheme] || ARENA_BG.space;

    container.innerHTML = `
      <div class="action-stage" id="survStage">
        <canvas id="survCanvas" class="action-canvas"></canvas>

        <div class="action-hud-top">
          <div class="hud-cluster">
            <button class="btn btn-sm btn-dark" id="btnSurvExit">⬅️ 大厅</button>
            <div class="hud-chip">⏱️ <span id="survTime">00:00</span></div>
            <div class="hud-chip hud-chip-gold">⚡ Lv.<span id="survLv">1</span></div>
            <div class="hud-chip">💥 击败 <span id="survKills">0</span></div>
            <div class="hud-chip hud-chip-gold">🪙 +<span id="survCoins">0</span></div>
          </div>
          <div class="hud-cluster">
            <div class="hud-chip hud-chip-danger">❤️ <span id="survHp">100</span>%</div>
            <button class="btn btn-sm btn-dark" id="btnSurvFs" title="切换全屏">⛶</button>
          </div>
        </div>

        <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:12;background:rgba(18,16,36,0.68);color:#FFF;padding:4px 12px;border-radius:999px;font-size:11.5px;font-weight:800;pointer-events:none;white-space:nowrap">
          🕹️ 手机按住任意位置拖动走位 ｜ 电脑用方向键 / WASD ｜ 蛋仔自动释放魔法！
        </div>

        <div id="survOverlay" class="action-overlay hidden"></div>
      </div>`;

    const canvas = container.querySelector('#survCanvas');
    const ctx = canvas.getContext('2d');
    const stageEl = container.querySelector('#survStage');
    const overlayEl = container.querySelector('#survOverlay');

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

    // 世界与玩家数据
    const WORLD = 1800;
    const player = {
      x: WORLD / 2,
      y: WORLD / 2,
      hp: 100,
      maxHp: 100,
      speed: 220,
      invuln: 0,
      level: 1,
      xp: 0,
      xpNeed: 18,
      pickupRange: 95
    };

    const skills = {
      star: 1,      // 追踪星光弹
      blade: 1,     // 环绕光剑
      lightning: 0, // 连锁闪电
      meteor: 0,    // 彩虹陨石
      boots: 0      // 疾风磁铁
    };

    const SKILL_META = {
      star: { icon: '⭐', name: '追踪星光弹', desc: '自动连发更多魔法星弹' },
      blade: { icon: '⚔️', name: '旋转光剑阵', desc: '身边环绕更多激光剑切片' },
      lightning: { icon: '⚡', name: '雷霆闪电链', desc: '天降闪电连环电击怪群' },
      meteor: { icon: '☄️', name: '彩虹陨石雨', desc: '大范围爆炸清屏陨石' },
      boots: { icon: '🧲', name: '疾风吸金靴', desc: '跑得更快+超大磁铁吸宝石' }
    };

    let paused = false;
    let gameOver = false;
    let elapsed = 0;
    let kills = 0;
    let earnedCoins = 0;
    let shakeTime = 0;
    let shakeMag = 0;
    let shockwaves = []; // { x, y, r, maxR, color, alpha }
    let lightnings = []; // { x1, y1, x2, y2, life }
    let meteors = [];    // { x, y, timer, radius }
    let bullets = [];
    let enemies = [];
    let gems = [];       // { x, y, val, isCoin }
    let particles = [];
    let popups = [];

    let starCd = 0;
    let lightCd = 1.6;
    let meteorCd = 2.6;
    let spawnCd = 0.6;
    let nextBossAt = 35;

    // 键盘与虚拟摇杆输入
    const keys = {};
    const joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };

    function addShake(mag, time = 0.22) {
      shakeMag = Math.max(shakeMag, mag);
      shakeTime = Math.max(shakeTime, time);
    }

    function spawnParticles(x, y, color, count = 10) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 170;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3 + Math.random() * 4,
          color,
          life: 0.35 + Math.random() * 0.3
        });
      }
    }

    function addPopup(x, y, text, color = '#FFF') {
      popups.push({ x, y, text, color, life: 0.7 });
    }

    function spawnEnemy(isBoss = false) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.max(W, H) * 0.56 + 60;
      const x = Math.max(40, Math.min(WORLD - 40, player.x + Math.cos(ang) * dist));
      const y = Math.max(40, Math.min(WORLD - 40, player.y + Math.sin(ang) * dist));
      const types = ['👾', '👻', '🦇', '🦀', '🦖'];
      const diffScale = 1 + elapsed / 55;
      if (isBoss) {
        window.SoundFX.bossWarn();
        addPopup(player.x, player.y - 60, '⚠️ 巨型魔王 Boss 来袭！', '#FB7185');
        enemies.push({
          x, y, r: 34,
          hp: Math.round(135 * diffScale),
          maxHp: Math.round(135 * diffScale),
          speed: 88,
          emoji: '👹',
          isBoss: true,
          hitFlash: 0
        });
      } else {
        enemies.push({
          x, y, r: 17,
          hp: Math.round(16 * diffScale),
          maxHp: Math.round(16 * diffScale),
          speed: 74 + Math.random() * 34 + Math.min(45, elapsed * 0.35),
          emoji: types[Math.floor(Math.random() * types.length)],
          isBoss: false,
          hitFlash: 0
        });
      }
    }

    function damageEnemy(e, dmg, knockX = 0, knockY = 0) {
      e.hp -= dmg;
      e.hitFlash = 0.12;
      e.x += knockX;
      e.y += knockY;
      addPopup(e.x, e.y - e.r, String(Math.round(dmg)), dmg >= 30 ? '#FDE047' : '#FFFFFF');
      if (e.hp <= 0) {
        kills++;
        spawnParticles(e.x, e.y, e.isBoss ? '#FACC15' : '#38BDF8', e.isBoss ? 28 : 10);
        if (e.isBoss) {
          addShake(14, 0.35);
          window.SoundFX.win();
          earnedCoins += 30;
          addPopup(e.x, e.y - 24, '👑 Boss 击杀！+30🪙', '#FDE047');
          for (let k = 0; k < 8; k++) {
            gems.push({
              x: e.x + (Math.random() - 0.5) * 60,
              y: e.y + (Math.random() - 0.5) * 60,
              val: 6,
              isCoin: k % 2 === 0
            });
          }
        } else {
          gems.push({
            x: e.x, y: e.y,
            val: 4,
            isCoin: Math.random() < 0.25
          });
        }
      }
    }

    // 升级弹窗：先挑超级技能 -> 闪现1道暴击题 -> 答对金色双倍升级 + 全屏冲击波清屏！
    function openLevelUpModal() {
      paused = true;
      window.SoundFX.gacha();
      const allIds = Object.keys(SKILL_META);
      const choices = allIds.sort(() => Math.random() - 0.5).slice(0, 3);
      let pickedSkill = null;

      function renderSkillPick() {
        overlayEl.classList.remove('hidden');
        overlayEl.innerHTML = `
          <div class="overlay-panel">
            <div class="q-tag q-tag-review" style="display:inline-block">⚡ 蛋仔升级啦！Lv.${player.level}</div>
            <h2 style="margin:6px 0 4px">挑一个超强割草武器！</h2>
            <p style="margin:0;font-size:13px;color:var(--ink-sub)">选完后再秒答 1 题，答对直接触发 <strong>🌟 金色双倍觉醒 + 全屏清屏冲击波</strong>！</p>
            <div class="skill-cards-row">
              ${choices.map(id => {
                const m = SKILL_META[id];
                return `
                  <button class="skill-card" data-sk="${id}">
                    <span style="font-size:34px">${m.icon}</span>
                    <strong style="font-size:14px">${m.name}</strong>
                    <span class="q-tag">当前 Lv.${skills[id]}</span>
                    <span style="font-size:11.5px;color:var(--ink-sub)">${m.desc}</span>
                  </button>`;
              }).join('')}
            </div>
          </div>`;

        overlayEl.querySelectorAll('[data-sk]').forEach(btn => {
          btn.addEventListener('click', () => {
            window.SoundFX.click();
            pickedSkill = btn.dataset.sk;
            renderPowerQuiz();
          });
        });
      }

      function renderPowerQuiz() {
        const curState = window.GameStore.getState();
        const q = window.CurriculumDB.getQuestion(subject, curState.analytics.wrongPool);
        let answered = false;

        overlayEl.innerHTML = `
          <div class="overlay-panel">
            <div class="q-tag" style="display:inline-block">🔥 ${SKILL_META[pickedSkill].icon} ${SKILL_META[pickedSkill].name} · 金色觉醒挑战</div>
            <div style="font-size:clamp(18px,3.6vw,24px);font-weight:900;margin:10px 0 6px">${q.q}</div>
            ${q.visualHtml ? `<div style="display:flex;justify-content:center;margin:6px 0">${q.visualHtml}</div>` : ''}
            ${q.speakText ? `
              <div style="margin:6px 0">
                <button class="btn btn-sm btn-blue" id="btnSurvSpeak">🔊 再听一遍 (${q.speakText})</button>
              </div>` : ''}
            <div class="options-2x2">
              ${q.options.map((opt, idx) => `<button class="opt-btn surv-opt" data-idx="${idx}">${opt}</button>`).join('')}
            </div>
            <div id="survQuizFb"></div>
          </div>`;

        if (q.speakText) {
          const sp = overlayEl.querySelector('#btnSurvSpeak');
          if (sp) sp.addEventListener('click', () => window.SoundFX.speak(q.speakText, q.speakLang || 'en-US'));
          window.SoundFX.speak(q.speakText, q.speakLang || 'en-US');
        }

        overlayEl.querySelectorAll('.surv-opt').forEach(btn => {
          btn.addEventListener('click', () => {
            if (answered) return;
            answered = true;
            const idx = Number(btn.dataset.idx);
            const isRight = idx === q.ans;
            window.GameStore.recordAnswer(q, isRight);

            overlayEl.querySelectorAll('.surv-opt').forEach((b, i) => {
              if (i === q.ans) b.classList.add('right');
              else if (i === idx) b.classList.add('wrong');
            });

            const fb = overlayEl.querySelector('#survQuizFb');
            if (isRight) {
              skills[pickedSkill] += 2;
              player.hp = Math.min(player.maxHp, player.hp + 25);
              earnedCoins += 12;
              window.SoundFX.turbo();
              fb.className = 'feedback-banner ok';
              fb.innerHTML = `🌟 金色双倍觉醒！${SKILL_META[pickedSkill].name} 连升 2 级 + 回血 + 释放全屏清屏大招！`;
              setTimeout(() => {
                overlayEl.classList.add('hidden');
                paused = false;
                // 释放华丽全屏金色冲击波！
                addShake(16, 0.36);
                window.SoundFX.boom();
                shockwaves.push({ x: player.x, y: player.y, r: 20, maxR: 460, color: '#FACC15', alpha: 1 });
                enemies.forEach(e => {
                  const d = Math.hypot(e.x - player.x, e.y - player.y);
                  if (d < 460) damageEnemy(e, e.isBoss ? 75 : 999);
                });
                enemies = enemies.filter(e => e.hp > 0);
              }, 900);
            } else {
              skills[pickedSkill] += 1;
              window.SoundFX.wrong();
              fb.className = 'feedback-banner bad';
              fb.innerHTML = `💡 正解是【${q.options[q.ans]}】(${q.tip || ''})，已为你激活普通 Lv.+1 技能，继续冲！`;
              setTimeout(() => {
                overlayEl.classList.add('hidden');
                paused = false;
              }, 1500);
            }
            // 应用疾风磁铁加成
            player.speed = 220 + skills.boots * 24;
            player.pickupRange = 95 + skills.boots * 42;
          });
        });
      }

      renderSkillPick();
    }

    function triggerGameOver() {
      gameOver = true;
      paused = true;
      window.SoundFX.boom();
      const score = kills * 10 + Math.floor(elapsed) * 5;
      const isNew = window.GameStore.updateHighScore('survivor_io', score);
      const totalCoins = Math.max(15, earnedCoins);
      window.GameStore.grantReward({ coins: totalCoins, stars: Math.max(1, player.level - 1) });

      overlayEl.classList.remove('hidden');
      overlayEl.innerHTML = `
        <div class="overlay-panel">
          <div style="font-size:52px">${kills >= 35 ? '👑' : '⚔️'}</div>
          <h2 style="margin:6px 0">${kills >= 35 ? '超级魔法割草战神！' : '大乱斗圆满收官！'}</h2>
          ${isNew ? '<div class="q-tag q-tag-review" style="display:inline-block;margin-bottom:8px">🎉 刷新个人最高战绩！</div>' : ''}
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0">
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">击败小怪</div><strong style="font-size:20px">${kills} 只</strong></div>
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">到达等级</div><strong style="font-size:20px;color:#7C3AED">Lv.${player.level}</strong></div>
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">战利品</div><strong style="font-size:20px;color:#D97706">+${totalCoins} 🪙</strong></div>
          </div>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px">
            <button class="btn btn-purple" id="btnSurvAgain">🔥 再来一局爽快割草！</button>
            <button class="btn btn-soft" id="btnSurvBack">🏠 返回三大模式</button>
          </div>
        </div>`;

      overlayEl.querySelector('#btnSurvAgain').addEventListener('click', () => start(container, subject, onExit));
      overlayEl.querySelector('#btnSurvBack').addEventListener('click', () => { stop(); onExit(); });
    }

    function update(dt) {
      if (paused || gameOver) return;
      elapsed += dt;
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

      // 移动控制（键盘 + 虚拟摇杆）
      let mx = 0, my = 0;
      if (keys['ArrowLeft'] || keys['a'] || keys['A']) mx -= 1;
      if (keys['ArrowRight'] || keys['d'] || keys['D']) mx += 1;
      if (keys['ArrowUp'] || keys['w'] || keys['W']) my -= 1;
      if (keys['ArrowDown'] || keys['s'] || keys['S']) my += 1;
      if (joy.active && (Math.abs(joy.dx) > 4 || Math.abs(joy.dy) > 4)) {
        mx = joy.dx;
        my = joy.dy;
      }
      const len = Math.hypot(mx, my);
      if (len > 0.01) {
        player.x = Math.max(30, Math.min(WORLD - 30, player.x + (mx / len) * player.speed * dt));
        player.y = Math.max(30, Math.min(WORLD - 30, player.y + (my / len) * player.speed * dt));
      }

      // 刷怪与 Boss
      spawnCd -= dt;
      if (spawnCd <= 0 && enemies.length < 75) {
        const batch = elapsed > 40 ? 3 : (elapsed > 15 ? 2 : 1);
        for (let b = 0; b < batch; b++) spawnEnemy(false);
        spawnCd = Math.max(0.32, 1.05 - elapsed * 0.008);
      }
      if (elapsed >= nextBossAt) {
        spawnEnemy(true);
        nextBossAt += 40;
      }

      // 武器1：自动追踪星光弹
      starCd -= dt;
      if (starCd <= 0 && enemies.length > 0) {
        const count = Math.min(6, 1 + Math.floor(skills.star / 2));
        const sorted = enemies.slice().sort((a, b) =>
          Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y)
        );
        for (let i = 0; i < count; i++) {
          const target = sorted[i % sorted.length];
          const ang = Math.atan2(target.y - player.y, target.x - player.x);
          bullets.push({
            x: player.x, y: player.y,
            vx: Math.cos(ang) * 480,
            vy: Math.sin(ang) * 480,
            dmg: 14 + skills.star * 6,
            life: 1.5
          });
        }
        window.SoundFX.laser();
        starCd = Math.max(0.22, 0.72 - skills.star * 0.06);
      }

      // 武器2：环绕光剑切片
      if (skills.blade > 0) {
        const bladeCount = Math.min(7, 1 + skills.blade);
        const orbitR = 74 + Math.min(28, skills.blade * 5);
        for (let i = 0; i < bladeCount; i++) {
          const ang = elapsed * (3.4 + skills.blade * 0.25) + (i * Math.PI * 2) / bladeCount;
          const bx = player.x + Math.cos(ang) * orbitR;
          const by = player.y + Math.sin(ang) * orbitR;
          enemies.forEach(e => {
            if (e.hp > 0 && e.hitFlash <= 0 && Math.hypot(e.x - bx, e.y - by) < e.r + 18) {
              damageEnemy(e, 14 + skills.blade * 5, Math.cos(ang) * 14, Math.sin(ang) * 14);
              window.SoundFX.whoosh();
            }
          });
        }
      }

      // 武器3：雷霆连锁闪电
      if (skills.lightning > 0) {
        lightCd -= dt;
        if (lightCd <= 0 && enemies.length > 0) {
          const zaps = Math.min(6, 1 + skills.lightning);
          let px = player.x, py = player.y;
          const targets = enemies.filter(e => Math.hypot(e.x - player.x, e.y - player.y) < 380).slice(0, zaps);
          targets.forEach(t => {
            lightnings.push({ x1: px, y1: py, x2: t.x, y2: t.y, life: 0.24 });
            damageEnemy(t, 24 + skills.lightning * 10);
            px = t.x; py = t.y;
          });
          if (targets.length) window.SoundFX.smash();
          lightCd = Math.max(0.85, 2.2 - skills.lightning * 0.16);
        }
      }

      // 武器4：彩虹陨石雨
      if (skills.meteor > 0) {
        meteorCd -= dt;
        if (meteorCd <= 0 && enemies.length > 0) {
          const mCount = Math.min(4, Math.ceil(skills.meteor / 2));
          for (let i = 0; i < mCount; i++) {
            const t = enemies[Math.floor(Math.random() * enemies.length)];
            meteors.push({ x: t.x, y: t.y, timer: 0.65, radius: 75 + skills.meteor * 10 });
          }
          meteorCd = Math.max(1.3, 3.0 - skills.meteor * 0.2);
        }
      }

      meteors.forEach(m => {
        m.timer -= dt;
        if (m.timer <= 0) {
          addShake(8, 0.2);
          window.SoundFX.boom();
          shockwaves.push({ x: m.x, y: m.y, r: 10, maxR: m.radius, color: '#FF6B9D', alpha: 1 });
          spawnParticles(m.x, m.y, '#F97316', 18);
          enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - m.x, e.y - m.y) < m.radius + e.r) {
              damageEnemy(e, 38 + skills.meteor * 14);
            }
          });
        }
      });
      meteors = meteors.filter(m => m.timer > 0);

      // 更新子弹
      bullets.forEach(b => {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 10) {
            damageEnemy(e, b.dmg, (b.vx / 480) * 10, (b.vy / 480) * 10);
            b.life = 0;
            break;
          }
        }
      });
      bullets = bullets.filter(b => b.life > 0);

      // 更新敌人追击
      enemies.forEach(e => {
        if (e.hitFlash > 0) e.hitFlash -= dt;
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * e.speed * dt;
        e.y += (dy / d) * e.speed * dt;

        if (d < e.r + 20 && player.invuln <= 0) {
          player.hp = Math.max(0, player.hp - (e.isBoss ? 18 : 9));
          player.invuln = 0.55;
          addShake(10, 0.22);
          window.SoundFX.hurt();
          spawnParticles(player.x, player.y, '#FB7185', 14);
          if (player.hp <= 0) triggerGameOver();
        }
      });
      enemies = enemies.filter(e => e.hp > 0);

      // 磁铁吸经验宝石 & 金币
      gems.forEach(g => {
        const dx = player.x - g.x;
        const dy = player.y - g.y;
        const d = Math.hypot(dx, dy);
        if (d < player.pickupRange) {
          g.x += (dx / (d || 1)) * 460 * dt;
          g.y += (dy / (d || 1)) * 460 * dt;
        }
        if (d < 24) {
          g.collected = true;
          if (g.isCoin) {
            earnedCoins += 3;
            window.SoundFX.gem(8);
          } else {
            player.xp += g.val;
            window.SoundFX.gem(Math.min(12, Math.floor(player.xp)));
          }
        }
      });
      gems = gems.filter(g => !g.collected);

      // 升级判定
      if (player.xp >= player.xpNeed && !gameOver) {
        player.xp -= player.xpNeed;
        player.level++;
        player.xpNeed = Math.round(player.xpNeed * 1.38 + 8);
        openLevelUpModal();
      }

      // 特效更新
      shockwaves.forEach(s => { s.r += (s.maxR - s.r) * Math.min(1, dt * 8) + 260 * dt; s.alpha -= dt * 2.4; });
      shockwaves = shockwaves.filter(s => s.alpha > 0);
      lightnings.forEach(l => { l.life -= dt; });
      lightnings = lightnings.filter(l => l.life > 0);
      particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
      particles = particles.filter(p => p.life > 0);
      popups.forEach(p => { p.y -= 42 * dt; p.life -= dt; });
      popups = popups.filter(p => p.life > 0);

      // HUD
      const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
      const ss = String(Math.floor(elapsed % 60)).padStart(2, '0');
      const tEl = container.querySelector('#survTime');
      if (tEl) tEl.textContent = `${mm}:${ss}`;
      const lvEl = container.querySelector('#survLv');
      if (lvEl) lvEl.textContent = player.level;
      const kEl = container.querySelector('#survKills');
      if (kEl) kEl.textContent = kills;
      const cEl = container.querySelector('#survCoins');
      if (cEl) cEl.textContent = earnedCoins;
      const hpEl = container.querySelector('#survHp');
      if (hpEl) hpEl.textContent = Math.ceil(player.hp);
    }

    function draw() {
      ctx.save();
      if (shakeTime > 0) {
        ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
      }

      const camX = player.x - W / 2;
      const camY = player.y - H / 2;

      // 背景与像素网格地面
      ctx.fillStyle = arenaStyle.fill;
      ctx.fillRect(0, 0, W, H);

      const tile = 64;
      const startX = -((camX % tile) + tile) % tile;
      const startY = -((camY % tile) + tile) % tile;
      ctx.strokeStyle = arenaStyle.grid;
      ctx.lineWidth = 2;
      for (let x = startX; x < W; x += tile) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = startY; y < H; y += tile) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      ctx.save();
      ctx.translate(-camX, -camY);

      // 竞技场边界墙
      ctx.strokeStyle = '#FF5D8F';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, WORLD - 20, WORLD - 20);

      // 陨石预警圈
      meteors.forEach(m => {
        ctx.strokeStyle = '#FB7185';
        ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // 经验宝石与金币
      gems.forEach(g => {
        ctx.fillStyle = g.isCoin ? '#FACC15' : '#38BDF8';
        ctx.beginPath();
        if (g.isCoin) {
          ctx.arc(g.x, g.y, 7, 0, Math.PI * 2);
        } else {
          ctx.moveTo(g.x, g.y - 8);
          ctx.lineTo(g.x + 7, g.y);
          ctx.lineTo(g.x, g.y + 8);
          ctx.lineTo(g.x - 7, g.y);
          ctx.closePath();
        }
        ctx.fill();
      });

      // 敌人
      enemies.forEach(e => {
        if (e.x < camX - 60 || e.x > camX + W + 60 || e.y < camY - 60 || e.y > camY + H + 60) return;
        ctx.save();
        if (e.hitFlash > 0) ctx.filter = 'brightness(2.4)';
        ctx.font = `${e.isBoss ? 52 : 30}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(e.emoji, e.x, e.y);
        ctx.restore();

        if (e.isBoss || e.hp < e.maxHp) {
          const bw = e.isBoss ? 64 : 28;
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillRect(e.x - bw / 2, e.y - e.r - 12, bw, 5);
          ctx.fillStyle = e.isBoss ? '#F43F5E' : '#4ADE80';
          ctx.fillRect(e.x - bw / 2, e.y - e.r - 12, bw * Math.max(0, e.hp / e.maxHp), 5);
        }
      });

      // 环绕光剑绘制
      if (skills.blade > 0) {
        const bladeCount = Math.min(7, 1 + skills.blade);
        const orbitR = 74 + Math.min(28, skills.blade * 5);
        for (let i = 0; i < bladeCount; i++) {
          const ang = elapsed * (3.4 + skills.blade * 0.25) + (i * Math.PI * 2) / bladeCount;
          const bx = player.x + Math.cos(ang) * orbitR;
          const by = player.y + Math.sin(ang) * orbitR;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(ang + Math.PI / 2);
          ctx.fillStyle = '#38BDF8';
          ctx.shadowColor = '#38BDF8';
          ctx.shadowBlur = 12;
          ctx.fillRect(-4, -18, 8, 36);
          ctx.restore();
        }
      }

      // 星光子弹
      bullets.forEach(b => {
        ctx.fillStyle = '#FDE047';
        ctx.shadowColor = '#F59E0B';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // 闪电链
      lightnings.forEach(l => {
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        ctx.lineTo((l.x1 + l.x2) / 2 + (Math.random() - 0.5) * 24, (l.y1 + l.y2) / 2 + (Math.random() - 0.5) * 24);
        ctx.lineTo(l.x2, l.y2);
        ctx.stroke();
      });

      // 冲击波
      shockwaves.forEach(s => {
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // 蛋仔主角
      ctx.save();
      if (player.invuln > 0 && Math.floor(elapsed * 20) % 2 === 0) ctx.globalAlpha = 0.5;
      ctx.fillStyle = bodyItem.color || '#FFE599';
      ctx.strokeStyle = '#FFF';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(player.x, player.y, 21, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2B1E38';
      ctx.beginPath();
      ctx.arc(player.x - 6, player.y - 3, 3.2, 0, Math.PI * 2);
      ctx.arc(player.x + 6, player.y - 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (hatItem && hatItem.icon && hatItem.id !== 'hat_none') {
        ctx.font = '22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(hatItem.icon, player.x, player.y - 24);
      }
      // 血条
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(player.x - 24, player.y + 28, 48, 6);
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(player.x - 24, player.y + 28, 48 * (player.hp / player.maxHp), 6);
      ctx.restore();

      // 粒子与伤害数字
      particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life * 1.6);
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });
      ctx.globalAlpha = 1;

      popups.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life * 1.8);
        ctx.font = '900 16px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      ctx.restore();

      // 顶部满宽经验进度条
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(0, 0, W, 7);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(0, 0, W * Math.min(1, player.xp / player.xpNeed), 7);

      // 绘制手机虚拟摇杆
      if (joy.active) {
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(joy.ox, joy.oy, 48, 0, Math.PI * 2);
        ctx.stroke();

        const jLen = Math.hypot(joy.dx, joy.dy);
        const clamped = Math.min(40, jLen);
        const kx = joy.ox + (jLen ? (joy.dx / jLen) * clamped : 0);
        const ky = joy.oy + (jLen ? (joy.dy / jLen) * clamped : 0);
        ctx.fillStyle = 'rgba(255, 142, 83, 0.8)';
        ctx.beginPath();
        ctx.arc(kx, ky, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 绑定键盘 + 触屏浮动摇杆
    const onKD = e => { keys[e.key] = true; };
    const onKU = e => { keys[e.key] = false; };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);
    cleanupFns.push(() => {
      window.removeEventListener('keydown', onKD);
      window.removeEventListener('keyup', onKU);
    });

    const onPD = e => {
      if (paused || e.target.closest('button')) return;
      const rect = canvas.getBoundingClientRect();
      joy.active = true;
      joy.id = e.pointerId;
      joy.ox = e.clientX - rect.left;
      joy.oy = e.clientY - rect.top;
      joy.dx = 0;
      joy.dy = 0;
      canvas.setPointerCapture(e.pointerId);
    };
    const onPM = e => {
      if (!joy.active || e.pointerId !== joy.id) return;
      const rect = canvas.getBoundingClientRect();
      joy.dx = (e.clientX - rect.left) - joy.ox;
      joy.dy = (e.clientY - rect.top) - joy.oy;
    };
    const onPU = e => {
      if (e.pointerId === joy.id) {
        joy.active = false;
        joy.dx = 0;
        joy.dy = 0;
      }
    };
    canvas.addEventListener('pointerdown', onPD);
    canvas.addEventListener('pointermove', onPM);
    canvas.addEventListener('pointerup', onPU);
    canvas.addEventListener('pointercancel', onPU);
    cleanupFns.push(() => {
      canvas.removeEventListener('pointerdown', onPD);
      canvas.removeEventListener('pointermove', onPM);
      canvas.removeEventListener('pointerup', onPU);
      canvas.removeEventListener('pointercancel', onPU);
    });

    container.querySelector('#btnSurvExit').addEventListener('click', () => { stop(); onExit(); });
    container.querySelector('#btnSurvFs').addEventListener('click', () => window.AppUI.toggleFullscreen());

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
