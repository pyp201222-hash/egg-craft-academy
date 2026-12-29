// 模式二：《弹壳蛋仔 · 无限割草大乱斗》（10大战场Boss关 + 广告级爽快割草弹幕 + 磁铁/核弹/烤鸡掉落）
window.ModeSurvivor = (function () {
  let rafId = null;
  let cleanupFns = [];

  const STAGES = [
    { id: 1, name: '翡翠星光草坪', bossAt: 50, bg1: '#143326', bg2: '#1A4231', line: 'rgba(74, 222, 128, 0.16)', border: '#4ADE80', bossName: '巨型史莱姆王' },
    { id: 2, name: '草莓甜品广场', bossAt: 55, bg1: '#4A1835', bg2: '#5C1E42', line: 'rgba(251, 113, 133, 0.18)', border: '#FB7185', bossName: '奶油暴走魔王' },
    { id: 3, name: '粉晶公主城堡', bossAt: 60, bg1: '#2E144A', bg2: '#3B1B5E', line: 'rgba(216, 180, 254, 0.18)', border: '#E879F9', bossName: '暗影水晶领主' },
    { id: 4, name: '侏罗纪丛林阵', bossAt: 65, bg1: '#293218', bg2: '#364220', line: 'rgba(250, 204, 21, 0.16)', border: '#FACC15', bossName: '重甲霸王龙王' },
    { id: 5, name: '银河星际甲板', bossAt: 70, bg1: '#0B1120', bg2: '#131D36', line: 'rgba(56, 189, 248, 0.20)', border: '#38BDF8', bossName: '星际机甲统帅' },
    { id: 6, name: '极地冰晶要塞', bossAt: 75, bg1: '#0C2B3B', bg2: '#123A4F', line: 'rgba(125, 211, 252, 0.20)', border: '#67E8F9', bossName: '极寒冰霜巨兽' },
    { id: 7, name: '烈焰熔岩大桥', bossAt: 80, bg1: '#3B0E0E', bg2: '#4F1414', line: 'rgba(251, 146, 60, 0.20)', border: '#FB923C', bossName: '熔岩火魔领主' },
    { id: 8, name: '霓虹樱花古街', bossAt: 85, bg1: '#36132B', bg2: '#4A1A3B', line: 'rgba(244, 114, 182, 0.20)', border: '#F472B6', bossName: '暗夜忍龙大将' },
    { id: 9, name: '雷霆天空之城', bossAt: 90, bg1: '#17153B', bg2: '#231F59', line: 'rgba(167, 139, 250, 0.22)', border: '#A78BFA', bossName: '天雷暴君机甲' },
    { id: 10, name: '终极魔王王座', bossAt: 95, bg1: '#09090B', bg2: '#1C102B', line: 'rgba(244, 63, 94, 0.24)', border: '#F43F5E', bossName: '暗黑宇宙帝王' }
  ];

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    cleanupFns.forEach(fn => { try { fn(); } catch (e) {} });
    cleanupFns = [];
  }

  function start(container, subject, onExit, stageNum = 1) {
    stop();
    window.SoundFX.unlock();
    window.SoundFX.playBgm('survivor');
    window.GameStore.startActivity('survivor_io');

    const stageCfg = STAGES[Math.max(0, Math.min(STAGES.length - 1, stageNum - 1))];
    const state = window.GameStore.getState();
    const bodyItem = window.ThemesDB.getWardrobeItem(state.avatar.body) || window.ThemesDB.WARDROBE[0];

    container.innerHTML = `
      <div class="action-stage" id="survStage">
        <canvas id="survCanvas" class="action-canvas"></canvas>

        <div class="action-hud-top">
          <div class="hud-cluster">
            <button class="btn btn-sm btn-dark" id="btnSurvExit">⬅️ 选关</button>
            <div class="hud-chip">⚔️ 第${stageCfg.id}关·${stageCfg.name}</div>
            <div class="hud-chip hud-chip-gold">⚡ Lv.<span id="survLv">1</span></div>
            <div class="hud-chip">💥 <span id="survKills">0</span></div>
            <div class="hud-chip hud-chip-gold">🪙 <span id="survCoins">0</span></div>
          </div>
          <div class="hud-cluster">
            <div class="hud-chip" id="survBuffChip" style="display:none"></div>
            <div class="hud-chip hud-chip-danger">❤️ <span id="survHp">100</span>%</div>
            <button class="btn btn-sm btn-dark" id="btnSurvFs" title="切换全屏">⛶</button>
          </div>
        </div>

        <!-- 倒计时/Boss大血条 -->
        <div class="stage-progress-wrap" id="survBossWrap">
          <div class="stage-progress-track">
            <div id="survProgFill" class="stage-progress-fill" style="width:0%"></div>
          </div>
          <span id="survProgTxt" class="stage-progress-txt">👹 Boss 倒计时 ${stageCfg.bossAt}s</span>
        </div>

        <div style="position:absolute;bottom:calc(10px + var(--safe-bottom));left:50%;transform:translateX(-50%);z-index:12;background:rgba(15,12,30,0.72);color:#FFF;padding:4px 12px;border-radius:999px;font-size:11.5px;font-weight:800;pointer-events:none;white-space:nowrap">
          🕹️ 拖动走位 ｜ 6 大道具：🧲吸星 💣核弹 ❄️冰冻 🛡️无敌盾 ⚡加特林 🍗烤鸡！
        </div>

        <div id="survOverlay" class="action-overlay hidden"></div>
      </div>`;

    const canvas = container.querySelector('#survCanvas');
    const ctx = canvas.getContext('2d');
    const stageEl = container.querySelector('#survStage');
    const overlayEl = container.querySelector('#survOverlay');

    let W = 800, H = 560, dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    function resize() {
      const rect = stageEl.getBoundingClientRect();
      W = Math.max(300, Math.floor(rect.width));
      H = Math.max(400, Math.floor(rect.height));
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);
    cleanupFns.push(() => window.removeEventListener('resize', resize));

    const WORLD = 1900;
    const player = {
      x: WORLD / 2, y: WORLD / 2,
      hp: 100, maxHp: 100, speed: 235,
      invuln: 0, level: 1, xp: 0, xpNeed: 16,
      pickupRange: 105, facing: 1
    };

    const skills = { star: 1, blade: 1, lightning: 0, meteor: 0, nova: 0, boots: 0 };
    const SKILL_META = {
      star: { icon: '⭐', name: '散射等离子弹', desc: '疯狂多向连射高爆星弹' },
      blade: { icon: '⚔️', name: '极光回旋光剑', desc: '超炫刀光护体高速切片' },
      lightning: { icon: '⚡', name: '高压雷霆链', desc: '连锁电弧瞬间电焦一片' },
      meteor: { icon: '☄️', name: '烈焰陨石雨', desc: '红圈预警轰炸全屏怪潮' },
      nova: { icon: '🔥', name: '炫彩火焰环', desc: '周期向外震飞击退怪群' },
      boots: { icon: '🧲', name: '超导吸星靴', desc: '移动更快 + 超大磁力范围' }
    };

    let paused = false;
    let ended = false;
    let elapsed = 0;
    let kills = 0;
    let earnedCoins = 0;
    let bossSpawned = false;
    let bossRef = null;
    let shakeTime = 0, shakeMag = 0;
    let screenFlash = 0;
    let freezeTimer = 0;  // 极地冰冻时钟：全场怪兽冻住6秒
    let shieldTimer = 0;  // 无敌圣光护盾：8秒免伤+撞飞怪
    let frenzyTimer = 0;  // 狂暴加特林药水：7秒射速翻倍

    let bullets = [];
    let enemies = [];
    let gems = [];
    let pickups = []; // { x, y, kind: 'magnet'|'nuke'|'meat'|'freeze'|'shield'|'frenzy' }
    let shockwaves = [];
    let lightnings = [];
    let meteors = [];
    let particles = [];
    let popups = [];

    let starCd = 0;
    let lightCd = 1.4;
    let meteorCd = 2.4;
    let novaCd = 2.2;
    let spawnCd = 0.4;
    let pickupCd = 6.5;

    const keys = {};
    const joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };

    function addShake(mag, t = 0.22) {
      shakeMag = Math.max(shakeMag, mag);
      shakeTime = Math.max(shakeTime, t);
    }

    function spawnParticles(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 200;
        particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: 3 + Math.random() * 4.5, color, life: 0.32 + Math.random() * 0.35 });
      }
    }

    function addPopup(x, y, text, color = '#FFF') {
      popups.push({ x, y, text, color, life: 0.72 });
    }

    function spawnEnemy(isBoss = false) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.max(W, H) * 0.56 + 65;
      const x = Math.max(60, Math.min(WORLD - 60, player.x + Math.cos(ang) * dist));
      const y = Math.max(60, Math.min(WORLD - 60, player.y + Math.sin(ang) * dist));
      const kinds = ['slime', 'imp', 'bat', 'dino'];
      const diff = (1 + (stageCfg.id - 1) * 0.16) * (1 + elapsed / 60);

      if (isBoss) {
        bossSpawned = true;
        window.SoundFX.bossWarn();
        addShake(14, 0.45);
        addPopup(player.x, player.y - 70, `⚠️ 关底魔王【${stageCfg.bossName}】降临！`, '#FB7185');
        const hp = Math.round(280 * diff);
        bossRef = { x, y, r: 42, hp, maxHp: hp, speed: 94, kind: 'boss', isBoss: true, hitFlash: 0, seed: Math.random() * 10 };
        enemies.push(bossRef);
      } else {
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        const hp = Math.round((kind === 'dino' ? 26 : 15) * diff);
        enemies.push({
          x, y, r: kind === 'dino' ? 21 : 17,
          hp, maxHp: hp,
          speed: (kind === 'bat' ? 112 : 82) + Math.random() * 26 + Math.min(35, stageCfg.id * 3),
          kind, isBoss: false, hitFlash: 0, seed: Math.random() * 10
        });
      }
    }

    function spawnPickup() {
      const ang = Math.random() * Math.PI * 2;
      const d = 150 + Math.random() * 210;
      const x = Math.max(80, Math.min(WORLD - 80, player.x + Math.cos(ang) * d));
      const y = Math.max(80, Math.min(WORLD - 80, player.y + Math.sin(ang) * d));
      const pool = ['magnet', 'nuke', 'meat', 'freeze', 'shield', 'frenzy'];
      pickups.push({ x, y, kind: pool[Math.floor(Math.random() * pool.length)] });
    }

    function damageEnemy(e, dmg, kx = 0, ky = 0) {
      if (e.hp <= 0) return;
      e.hp -= dmg;
      e.hitFlash = 0.13;
      if (!e.isBoss) { e.x += kx; e.y += ky; }
      addPopup(e.x, e.y - e.r - 4, String(Math.round(dmg)), dmg >= 35 ? '#FDE047' : '#FFFFFF');

      if (e.hp <= 0) {
        kills++;
        spawnParticles(e.x, e.y, e.isBoss ? '#FACC15' : '#38BDF8', e.isBoss ? 36 : 9);
        if (e.isBoss) {
          addShake(18, 0.5);
          screenFlash = 0.8;
          finishStage(true);
        } else {
          if (gems.length < 70) {
            gems.push({ x: e.x, y: e.y, val: 4, isCoin: Math.random() < 0.28, megaMagnet: false });
          } else {
            // 满70颗宝石时自动把价值叠加到已有宝石上，保证同屏绝对不掉帧！
            gems[gems.length - 1].val += 4;
          }
        }
      }
    }

    function releaseJoystick() {
      if (joy.active && joy.id !== null) {
        try { canvas.releasePointerCapture(joy.id); } catch (e) {}
      }
      joy.active = false;
      joy.id = null;
      joy.dx = 0;
      joy.dy = 0;
    }

    function openLevelUpModal() {
      paused = true;
      releaseJoystick();
      window.SoundFX.gacha();
      const choices = Object.keys(SKILL_META).sort(() => Math.random() - 0.5).slice(0, 3);
      let picked = choices[0];

      function showPick() {
        overlayEl.classList.remove('hidden');
        overlayEl.innerHTML = `
          <div class="overlay-panel">
            <div class="q-tag q-tag-review" style="display:inline-block">⚡ 战斗升级 Lv.${player.level}</div>
            <h2 style="margin:6px 0 4px">选择你要强化的炫酷大招！</h2>
            <p style="margin:0;font-size:13px;color:var(--ink-sub)">点选技能后答对 1 道闪现题，立刻触发 <strong>🌟 金色双倍升级 + 全屏核爆冲击波</strong>！</p>
            <div class="skill-cards-row">
              ${choices.map(id => {
                const m = SKILL_META[id];
                return `
                  <button type="button" class="skill-card ${id === picked ? 'picked' : ''}" data-sk="${id}">
                    <span style="font-size:34px">${m.icon}</span>
                    <strong style="font-size:14px">${m.name}</strong>
                    <span class="q-tag">Lv.${skills[id]}</span>
                    <span style="font-size:11.5px;color:var(--ink-sub)">${m.desc}</span>
                  </button>`;
              }).join('')}
            </div>
            <button type="button" class="btn btn-primary" id="btnConfirmSkill" style="width:100%;margin-top:6px">
              ✅ 确认强化【${SKILL_META[picked].name}】，去答题觉醒！
            </button>
          </div>`;

        const bindSkillCard = btn => {
          window.SoundFX.click();
          picked = btn.dataset.sk;
          overlayEl.querySelectorAll('[data-sk]').forEach(el => el.classList.toggle('picked', el.dataset.sk === picked));
          const cb = overlayEl.querySelector('#btnConfirmSkill');
          if (cb) cb.textContent = `✅ 确认强化【${SKILL_META[picked].name}】，去答题觉醒！`;
        };
        overlayEl.querySelectorAll('[data-sk]').forEach(btn => {
          btn.addEventListener('click', e => { e.stopPropagation(); bindSkillCard(btn); });
        });
        const confirmSkillBtn = overlayEl.querySelector('#btnConfirmSkill');
        if (confirmSkillBtn) {
          confirmSkillBtn.addEventListener('click', e => {
            e.stopPropagation();
            window.SoundFX.hop();
            showQuiz();
          });
        }
      }

      function showQuiz() {
        const curState = window.GameStore.getState();
        const q = window.CurriculumDB.getQuestion(subject, curState.analytics.wrongPool);
        let selectedIdx = null;
        let submitted = false;

        overlayEl.innerHTML = `
          <div class="overlay-panel">
            <div class="q-tag" style="display:inline-block">🔥 ${SKILL_META[picked].icon} ${SKILL_META[picked].name} · 金色觉醒</div>
            <div style="font-size:clamp(18px,3.6vw,24px);font-weight:900;margin:10px 0 6px">${q.q}</div>
            ${q.visualHtml ? `<div style="display:flex;justify-content:center;margin:6px 0">${q.visualHtml}</div>` : ''}
            ${q.speakText ? `<div style="margin:6px 0"><button type="button" class="btn btn-sm btn-blue" id="btnSurvSpeak">🔊 听英语 (${q.speakText})</button></div>` : ''}
            <div class="options-2x2">
              ${q.options.map((opt, idx) => `<button type="button" class="opt-btn surv-opt" data-idx="${idx}">${opt}</button>`).join('')}
            </div>
            <div id="survQuizFb"></div>
            <div id="survQuizActions" style="margin-top:12px">
              <button type="button" class="btn btn-green" id="btnSurvConfirm" style="width:100%;opacity:0.55" disabled>
                👆 请先点选上面一个答案
              </button>
            </div>
          </div>`;

        if (q.speakText) {
          const sp = overlayEl.querySelector('#btnSurvSpeak');
          if (sp) sp.addEventListener('click', e => { e.stopPropagation(); window.SoundFX.speak(q.speakText, 'en-US'); });
          window.SoundFX.speak(q.speakText, 'en-US');
        }

        const confirmBtn = overlayEl.querySelector('#btnSurvConfirm');

        function resumeAfterQuiz(isRight) {
          overlayEl.classList.add('hidden');
          paused = false;
          if (isRight) {
            try {
              addShake(16, 0.36);
              screenFlash = 0.6;
              window.SoundFX.boom();
              shockwaves.push({ x: player.x, y: player.y, r: 20, maxR: 500, color: '#FACC15', alpha: 1 });
              enemies.forEach(e => {
                if (Math.hypot(e.x - player.x, e.y - player.y) < 500) damageEnemy(e, e.isBoss ? 90 : 999);
              });
              enemies = enemies.filter(e => e.hp > 0);
            } catch (err) {}
          }
        }

        function submitAnswer() {
          if (submitted || selectedIdx === null) return;
          submitted = true;
          const idx = selectedIdx;
          const isRight = idx === q.ans;
          try { window.GameStore.recordAnswer(q, isRight); } catch (err) {}

          overlayEl.querySelectorAll('.surv-opt').forEach((b, i) => {
            b.classList.remove('selected-opt');
            if (i === q.ans) b.classList.add('right');
            else if (i === idx) b.classList.add('wrong');
          });

          const fb = overlayEl.querySelector('#survQuizFb');
          const actWrap = overlayEl.querySelector('#survQuizActions');
          if (isRight) {
            skills[picked] += 2;
            player.hp = Math.min(player.maxHp, player.hp + 25);
            earnedCoins += 15;
            try { window.SoundFX.turbo(); } catch (e) {}
            fb.className = 'feedback-banner ok';
            fb.innerHTML = `🌟 金色觉醒成功！${SKILL_META[picked].name} 连升 2 级 + 回血 + 释放全屏清屏核爆！`;
          } else {
            skills[picked] += 1;
            try { window.SoundFX.wrong(); } catch (e) {}
            fb.className = 'feedback-banner bad';
            fb.innerHTML = `💡 正解是【${q.options[q.ans]}】(${q.tip || ''})，已获得普通 Lv.+1 技能，继续割草！`;
          }
          player.speed = 235 + skills.boots * 25;
          player.pickupRange = 105 + skills.boots * 48;

          let resumed = false;
          const goBack = () => {
            if (resumed) return;
            resumed = true;
            resumeAfterQuiz(isRight);
          };
          actWrap.innerHTML = `<button type="button" class="btn btn-primary" id="btnSurvResume" style="width:100%">⚔️ 立即返回战场释放大招！</button>`;
          actWrap.querySelector('#btnSurvResume').addEventListener('click', e => { e.stopPropagation(); goBack(); });
          const tid = setTimeout(goBack, isRight ? 1200 : 2000);
          cleanupFns.push(() => clearTimeout(tid));
        }

        overlayEl.querySelectorAll('.surv-opt').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            if (submitted) return;
            const idx = Number(btn.dataset.idx);
            if (selectedIdx === idx) {
              submitAnswer();
              return;
            }
            selectedIdx = idx;
            window.SoundFX.click();
            overlayEl.querySelectorAll('.surv-opt').forEach((b, i) => b.classList.toggle('selected-opt', i === idx));
            confirmBtn.disabled = false;
            confirmBtn.style.opacity = '1';
            confirmBtn.textContent = `✅ 确认选【${q.options[idx]}】！`;
          });
        });

        confirmBtn.addEventListener('click', e => {
          e.stopPropagation();
          submitAnswer();
        });
      }
      showPick();
    }

    function finishStage(victory) {
      if (ended) return;
      ended = true;
      paused = true;
      const score = kills * 12 + Math.floor(elapsed) * 6 + (victory ? 300 : 0);
      const isNew = window.GameStore.updateHighScore('survivor_io', score);
      const bonus = victory ? 50 + stageCfg.id * 10 : 12;
      const totalCoins = earnedCoins + bonus;
      window.GameStore.grantReward({ coins: totalCoins, stars: victory ? 3 : Math.max(1, player.level - 1) });

      let unlockedNext = false;
      if (victory && stageCfg.id < STAGES.length) {
        unlockedNext = window.GameStore.unlockNextStage('survivor_io', stageCfg.id + 1, STAGES.length);
      }

      if (victory) window.SoundFX.win();
      else window.SoundFX.boom();

      overlayEl.classList.remove('hidden');
      overlayEl.innerHTML = `
        <div class="overlay-panel">
          <div style="font-size:56px">${victory ? '👑' : '⚔️'}</div>
          <h2 style="margin:6px 0">${victory ? `第 ${stageCfg.id} 关魔王已击碎！完胜通关！` : '本场割草大战圆满收官！'}</h2>
          ${unlockedNext ? `<div class="q-tag q-tag-review" style="display:inline-block;margin-bottom:8px">🔓 已解锁第 ${stageCfg.id + 1} 关【${STAGES[stageCfg.id].name}】！</div>` : ''}
          ${isNew ? '<div class="q-tag" style="display:inline-block;margin-bottom:8px">🎉 刷新割草最高分！</div>' : ''}
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0">
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">割草斩杀</div><strong style="font-size:19px">${kills} 只</strong></div>
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">最终等级</div><strong style="font-size:19px;color:#7C3AED">Lv.${player.level}</strong></div>
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">战利品</div><strong style="font-size:19px;color:#D97706">+${totalCoins} 🪙</strong></div>
          </div>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px">
            ${victory && stageCfg.id < STAGES.length ? `<button class="btn btn-green" id="btnNextSurv">🚀 进攻第 ${stageCfg.id + 1} 关！</button>` : ''}
            <button class="btn btn-purple" id="btnRetrySurv">🔥 再刷一次本关</button>
            <button class="btn btn-soft" id="btnBackSurv">🗺️ 返回关卡地图</button>
          </div>
        </div>`;

      const nxt = overlayEl.querySelector('#btnNextSurv');
      if (nxt) nxt.addEventListener('click', () => start(container, subject, onExit, stageCfg.id + 1));
      overlayEl.querySelector('#btnRetrySurv').addEventListener('click', () => start(container, subject, onExit, stageCfg.id));
      overlayEl.querySelector('#btnBackSurv').addEventListener('click', () => { stop(); onExit(); });
    }

    function update(dt) {
      if (paused || ended) return;
      elapsed += dt;
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
      if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - dt * 2.4);
      if (freezeTimer > 0) freezeTimer = Math.max(0, freezeTimer - dt);
      if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
      if (frenzyTimer > 0) frenzyTimer = Math.max(0, frenzyTimer - dt);

      let mx = 0, my = 0;
      if (keys['ArrowLeft'] || keys['a'] || keys['A']) mx -= 1;
      if (keys['ArrowRight'] || keys['d'] || keys['D']) mx += 1;
      if (keys['ArrowUp'] || keys['w'] || keys['W']) my -= 1;
      if (keys['ArrowDown'] || keys['s'] || keys['S']) my += 1;
      if (joy.active && (Math.abs(joy.dx) > 4 || Math.abs(joy.dy) > 4)) { mx = joy.dx; my = joy.dy; }
      const len = Math.hypot(mx, my);
      if (len > 0.01) {
        if (Math.abs(mx) > 0.1) player.facing = mx > 0 ? 1 : -1;
        player.x = Math.max(36, Math.min(WORLD - 36, player.x + (mx / len) * player.speed * dt));
        player.y = Math.max(36, Math.min(WORLD - 36, player.y + (my / len) * player.speed * dt));
      }

      // 定时刷怪潮 & 关底 Boss
      spawnCd -= dt;
      if (spawnCd <= 0 && enemies.length < 95) {
        const batch = elapsed > 30 ? 3 : 2;
        for (let i = 0; i < batch; i++) spawnEnemy(false);
        spawnCd = Math.max(0.28, 0.92 - elapsed * 0.008 - stageCfg.id * 0.02);
      }
      if (!bossSpawned && elapsed >= stageCfg.bossAt) {
        spawnEnemy(true);
      }

      // 定时在战场刷新 6 大特殊道具！
      pickupCd -= dt;
      if (pickupCd <= 0 && pickups.length < 6) {
        spawnPickup();
        pickupCd = 7.5;
      }

      // 武器1：散射等离子星弹（狂暴药水射速翻倍！）
      starCd -= dt * (frenzyTimer > 0 ? 2.1 : 1.0);
      if (starCd <= 0 && enemies.length > 0) {
        const count = Math.min(7, 1 + Math.floor(skills.star * 0.8));
        const sorted = enemies.slice().sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
        const mainTarget = sorted[0];
        const baseAng = Math.atan2(mainTarget.y - player.y, mainTarget.x - player.x);
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.16;
          const ang = baseAng + spread;
          bullets.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 540, vy: Math.sin(ang) * 540, dmg: 16 + skills.star * 6, life: 1.4 });
        }
        window.SoundFX.laser();
        starCd = Math.max(0.20, 0.64 - skills.star * 0.055);
      }

      // 武器2：极光回旋光剑
      if (skills.blade > 0) {
        const bladeCount = Math.min(8, 1 + skills.blade);
        const orbitR = 78 + Math.min(30, skills.blade * 5);
        for (let i = 0; i < bladeCount; i++) {
          const ang = elapsed * (3.8 + skills.blade * 0.25) + (i * Math.PI * 2) / bladeCount;
          const bx = player.x + Math.cos(ang) * orbitR;
          const by = player.y + Math.sin(ang) * orbitR;
          enemies.forEach(e => {
            if (e.hp > 0 && e.hitFlash <= 0 && Math.hypot(e.x - bx, e.y - by) < e.r + 20) {
              damageEnemy(e, 15 + skills.blade * 5, Math.cos(ang) * 16, Math.sin(ang) * 16);
              window.SoundFX.whoosh();
            }
          });
        }
      }

      // 武器3：高压雷霆链
      if (skills.lightning > 0) {
        lightCd -= dt;
        if (lightCd <= 0 && enemies.length > 0) {
          const zaps = Math.min(7, 2 + skills.lightning);
          let px = player.x, py = player.y;
          const near = enemies.filter(e => Math.hypot(e.x - player.x, e.y - player.y) < 420).slice(0, zaps);
          near.forEach(t => {
            lightnings.push({ x1: px, y1: py, x2: t.x, y2: t.y, life: 0.25 });
            damageEnemy(t, 28 + skills.lightning * 11);
            px = t.x; py = t.y;
          });
          if (near.length) window.SoundFX.smash();
          lightCd = Math.max(0.8, 2.0 - skills.lightning * 0.15);
        }
      }

      // 武器4：烈焰陨石雨
      if (skills.meteor > 0) {
        meteorCd -= dt;
        if (meteorCd <= 0 && enemies.length > 0) {
          const cnt = Math.min(4, Math.ceil(skills.meteor / 2));
          for (let i = 0; i < cnt; i++) {
            const t = enemies[Math.floor(Math.random() * enemies.length)];
            meteors.push({ x: t.x, y: t.y, timer: 0.6, maxT: 0.6, radius: 85 + skills.meteor * 10 });
          }
          meteorCd = Math.max(1.2, 2.8 - skills.meteor * 0.2);
        }
      }

      // 武器5：炫彩火焰新星环
      if (skills.nova > 0) {
        novaCd -= dt;
        if (novaCd <= 0) {
          const rad = 140 + skills.nova * 22;
          shockwaves.push({ x: player.x, y: player.y, r: 20, maxR: rad, color: '#FB923C', alpha: 0.95 });
          window.SoundFX.turbo();
          enemies.forEach(e => {
            const dx = e.x - player.x, dy = e.y - player.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < rad) damageEnemy(e, 22 + skills.nova * 9, (dx / d) * 32, (dy / d) * 32);
          });
          novaCd = Math.max(1.4, 3.0 - skills.nova * 0.18);
        }
      }

      meteors.forEach(m => {
        m.timer -= dt;
        if (m.timer <= 0) {
          addShake(9, 0.22);
          window.SoundFX.boom();
          shockwaves.push({ x: m.x, y: m.y, r: 12, maxR: m.radius, color: '#F97316', alpha: 1 });
          spawnParticles(m.x, m.y, '#FACC15', 22);
          enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - m.x, e.y - m.y) < m.radius + e.r) {
              damageEnemy(e, 44 + skills.meteor * 16);
            }
          });
        }
      });
      meteors = meteors.filter(m => m.timer > 0);

      // 更新子弹
      bullets.forEach(b => {
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 11) {
            damageEnemy(e, b.dmg, (b.vx / 540) * 10, (b.vy / 540) * 10);
            b.life = 0;
            break;
          }
        }
      });
      bullets = bullets.filter(b => b.life > 0);

      // 更新怪物追击（冰冻时钟冻住全场；无敌圣光护盾直接撞飞小怪！）
      enemies.forEach(e => {
        if (e.hitFlash > 0) e.hitFlash -= dt;
        const dx = player.x - e.x, dy = player.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        if (freezeTimer <= 0) {
          e.x += (dx / d) * e.speed * dt;
          e.y += (dy / d) * e.speed * dt;
        }
        if (d < e.r + 22) {
          if (shieldTimer > 0) {
            damageEnemy(e, e.isBoss ? 12 : 60, -(dx / d) * 38, -(dy / d) * 38);
            window.SoundFX.smash();
          } else if (player.invuln <= 0) {
            player.hp = Math.max(0, player.hp - (e.isBoss ? 18 : 8));
            player.invuln = 0.55;
            addShake(11, 0.22);
            window.SoundFX.hurt();
            spawnParticles(player.x, player.y, '#FB7185', 14);
            if (player.hp <= 0) finishStage(false);
          }
        }
      });
      enemies = enemies.filter(e => e.hp > 0);

      // 捡地面 6 大爽游神级道具
      pickups.forEach(pk => {
        if (Math.hypot(pk.x - player.x, pk.y - player.y) < 36) {
          pk.used = true;
          if (pk.kind === 'magnet') {
            window.SoundFX.turbo();
            gems.forEach(g => { g.megaMagnet = true; });
            addPopup(player.x, player.y - 50, '🧲 全屏星河吸铁石发动！', '#38BDF8');
          } else if (pk.kind === 'nuke') {
            window.SoundFX.boom();
            addShake(18, 0.45);
            screenFlash = 0.85;
            shockwaves.push({ x: player.x, y: player.y, r: 20, maxR: 640, color: '#F43F5E', alpha: 1 });
            enemies.forEach(e => damageEnemy(e, e.isBoss ? 120 : 999));
            enemies = enemies.filter(e => e.hp > 0);
            addPopup(player.x, player.y - 50, '💣 超级核弹全屏清场！', '#FDE047');
          } else if (pk.kind === 'meat') {
            player.hp = Math.min(player.maxHp, player.hp + 40);
            window.SoundFX.correct();
            addPopup(player.x, player.y - 50, '🍗 香喷喷烤鸡 +40% 血量！', '#4ADE80');
          } else if (pk.kind === 'freeze') {
            freezeTimer = 6.0;
            window.SoundFX.freeze();
            shockwaves.push({ x: player.x, y: player.y, r: 20, maxR: 520, color: '#67E8F9', alpha: 0.95 });
            addPopup(player.x, player.y - 50, '❄️ 极地冰冻！全场怪兽冻住 6 秒！', '#67E8F9');
          } else if (pk.kind === 'shield') {
            shieldTimer = 8.0;
            window.SoundFX.turbo();
            addPopup(player.x, player.y - 50, '🛡️ 无敌圣光护盾！撞飞一切怪兽！', '#FDE047');
          } else if (pk.kind === 'frenzy') {
            frenzyTimer = 7.0;
            window.SoundFX.turbo();
            addPopup(player.x, player.y - 50, '⚡ 狂暴加特林！攻速翻倍扫射！', '#C084FC');
          }
        }
      });
      pickups = pickups.filter(pk => !pk.used);

      // 吸经验宝石与金币
      gems.forEach(g => {
        const dx = player.x - g.x, dy = player.y - g.y;
        const d = Math.hypot(dx, dy);
        if (g.megaMagnet || d < player.pickupRange) {
          const pullSpd = g.megaMagnet ? 720 : 520;
          g.x += (dx / (d || 1)) * pullSpd * dt;
          g.y += (dy / (d || 1)) * pullSpd * dt;
        }
        if (d < 26) {
          g.collected = true;
          if (g.isCoin) { earnedCoins += 3; window.SoundFX.gem(9); }
          else { player.xp += g.val; window.SoundFX.gem(Math.min(12, Math.floor(player.xp))); }
        }
      });
      gems = gems.filter(g => !g.collected);

      if (player.xp >= player.xpNeed && !ended) {
        player.xp -= player.xpNeed;
        player.level++;
        player.xpNeed = Math.round(player.xpNeed * 1.35 + 8);
        openLevelUpModal();
      }

      shockwaves.forEach(s => { s.r += (s.maxR - s.r) * Math.min(1, dt * 8) + 280 * dt; s.alpha -= dt * 2.3; });
      shockwaves = shockwaves.filter(s => s.alpha > 0);
      lightnings.forEach(l => { l.life -= dt; });
      lightnings = lightnings.filter(l => l.life > 0);
      particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
      particles = particles.filter(p => p.life > 0);
      popups.forEach(p => { p.y -= 44 * dt; p.life -= dt; });
      popups = popups.filter(p => p.life > 0);

      // HUD 与 Boss 血条更新
      const lvEl = container.querySelector('#survLv');
      if (lvEl) lvEl.textContent = player.level;
      const kEl = container.querySelector('#survKills');
      if (kEl) kEl.textContent = kills;
      const cEl = container.querySelector('#survCoins');
      if (cEl) cEl.textContent = earnedCoins;
      const hpEl = container.querySelector('#survHp');
      if (hpEl) hpEl.textContent = Math.ceil(player.hp);
      const buffEl = container.querySelector('#survBuffChip');
      if (buffEl) {
        const bs = [];
        if (freezeTimer > 0) bs.push(`❄️ 冰冻 ${Math.ceil(freezeTimer)}s`);
        if (shieldTimer > 0) bs.push(`🛡️ 无敌 ${Math.ceil(shieldTimer)}s`);
        if (frenzyTimer > 0) bs.push(`⚡ 加特林 ${Math.ceil(frenzyTimer)}s`);
        buffEl.style.display = bs.length ? 'inline-flex' : 'none';
        buffEl.textContent = bs.join(' · ');
      }

      const pf = container.querySelector('#survProgFill');
      const pt = container.querySelector('#survProgTxt');
      if (pf && pt) {
        if (bossRef && bossRef.hp > 0) {
          const bp = Math.max(0, Math.round((bossRef.hp / bossRef.maxHp) * 100));
          pf.style.width = bp + '%';
          pf.style.background = 'linear-gradient(90deg, #EF4444, #F43F5E)';
          pt.textContent = `👹 ${stageCfg.bossName} HP ${bp}%`;
        } else {
          const pct = Math.min(100, Math.round((elapsed / stageCfg.bossAt) * 100));
          pf.style.width = pct + '%';
          pt.textContent = `👹 魔王降临倒计时 ${Math.max(0, Math.ceil(stageCfg.bossAt - elapsed))}s`;
        }
      }
    }

    function draw() {
      ctx.save();
      if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);

      const camX = player.x - W / 2;
      const camY = player.y - H / 2;

      // 棋盘格精美战场地面
      ctx.fillStyle = stageCfg.bg1;
      ctx.fillRect(0, 0, W, H);
      const tile = 72;
      const startCol = Math.floor(camX / tile) - 1;
      const startRow = Math.floor(camY / tile) - 1;
      const cols = Math.ceil(W / tile) + 3;
      const rows = Math.ceil(H / tile) + 3;
      ctx.fillStyle = stageCfg.bg2;
      for (let r = startRow; r < startRow + rows; r++) {
        for (let c = startCol; c < startCol + cols; c++) {
          if ((r + c) % 2 === 0) ctx.fillRect(c * tile - camX, r * tile - camY, tile, tile);
        }
      }

      ctx.save();
      ctx.translate(-camX, -camY);

      // 发光战场边墙
      ctx.strokeStyle = stageCfg.border;
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, WORLD - 24, WORLD - 24);

      // 陨石红圈预警 + 天降火球尾焰
      meteors.forEach(m => {
        const prog = 1 - m.timer / m.maxT;
        ctx.strokeStyle = '#FB7185';
        ctx.fillStyle = `rgba(251, 113, 133, ${0.15 + prog * 0.25})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 下落火球
        const fy = m.y - (1 - prog) * 320;
        const fx = m.x + (1 - prog) * 140;
        ctx.fillStyle = '#F97316';
        ctx.beginPath(); ctx.arc(fx, fy, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath(); ctx.arc(fx, fy, 9, 0, Math.PI * 2); ctx.fill();
      });

      // 地面 6 大神级道具（零 shadowBlur，双层发光圈丝滑 60FPS！）
      const pkMeta = {
        magnet: { ico: '🧲', glow: '#38BDF8' },
        nuke: { ico: '💣', glow: '#F43F5E' },
        meat: { ico: '🍗', glow: '#4ADE80' },
        freeze: { ico: '❄️', glow: '#67E8F9' },
        shield: { ico: '🛡️', glow: '#FACC15' },
        frenzy: { ico: '⚡', glow: '#C084FC' }
      };
      pickups.forEach(pk => {
        const pm = pkMeta[pk.kind] || pkMeta.magnet;
        const rad = 21 + Math.sin(elapsed * 7) * 2.2;
        ctx.fillStyle = pm.glow;
        ctx.globalAlpha = 0.24;
        ctx.beginPath(); ctx.arc(pk.x, pk.y, rad + 7, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.strokeStyle = pm.glow; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(pk.x, pk.y, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '23px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(pm.ico, pk.x, pk.y + 1);
      });

      // 发光菱形经验宝石 & 金币（批量绘制、零 shadowBlur，80颗同屏 60FPS！）
      gems.forEach(g => {
        if (g.x < camX - 20 || g.x > camX + W + 20 || g.y < camY - 20 || g.y > camY + H + 20) return;
        ctx.fillStyle = g.isCoin ? '#FACC15' : '#38BDF8';
        ctx.beginPath();
        if (g.isCoin) {
          ctx.arc(g.x, g.y, 7, 0, Math.PI * 2);
        } else {
          ctx.moveTo(g.x, g.y - 9); ctx.lineTo(g.x + 7, g.y);
          ctx.lineTo(g.x, g.y + 9); ctx.lineTo(g.x - 7, g.y); ctx.closePath();
        }
        ctx.fill();
      });

      // 精细动画怪兽军团！（冰冻时覆盖冰晶壳）
      enemies.forEach(e => {
        if (e.x < camX - 70 || e.x > camX + W + 70 || e.y < camY - 70 || e.y > camY + H + 70) return;
        window.GameSprites.drawMonster(ctx, e, freezeTimer > 0 ? 0 : elapsed);
        if (freezeTimer > 0) {
          ctx.fillStyle = 'rgba(103, 232, 249, 0.42)';
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        if (!e.isBoss && e.hp < e.maxHp) {
          ctx.fillStyle = 'rgba(0,0,0,0.55)';
          ctx.fillRect(e.x - 16, e.y - e.r - 12, 32, 4);
          ctx.fillStyle = '#4ADE80';
          ctx.fillRect(e.x - 16, e.y - e.r - 12, 32 * Math.max(0, e.hp / e.maxHp), 4);
        }
      });

      // 极光回旋光剑阵（零 shadowBlur，双层发光剑身 + 刀光弧）
      if (skills.blade > 0) {
        const bladeCount = Math.min(8, 1 + skills.blade);
        const orbitR = 78 + Math.min(30, skills.blade * 5);
        for (let i = 0; i < bladeCount; i++) {
          const ang = elapsed * (3.8 + skills.blade * 0.25) + (i * Math.PI * 2) / bladeCount;
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
          ctx.lineWidth = 10;
          ctx.beginPath(); ctx.arc(player.x, player.y, orbitR, ang - 0.55, ang); ctx.stroke();
          const bx = player.x + Math.cos(ang) * orbitR;
          const by = player.y + Math.sin(ang) * orbitR;
          ctx.translate(bx, by);
          ctx.rotate(ang + Math.PI / 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.fillRect(-7, -23, 14, 46);
          ctx.fillStyle = '#E0F2FE';
          ctx.fillRect(-3.5, -19, 7, 38);
          ctx.restore();
        }
      }

      // 等离子星弹（零 shadowBlur，拖尾 + 高亮双层芯）
      bullets.forEach(b => {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03); ctx.stroke();
        ctx.fillStyle = 'rgba(245, 158, 11, 0.38)';
        ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
      });

      // 高压锯齿闪电链（双层粗青光 + 细白电芯）
      lightnings.forEach(l => {
        ctx.beginPath();
        ctx.moveTo(l.x1, l.y1);
        for (let s = 1; s <= 3; s++) {
          const t = s / 4;
          ctx.lineTo(l.x1 + (l.x2 - l.x1) * t + (Math.random() - 0.5) * 24, l.y1 + (l.y2 - l.y1) * t + (Math.random() - 0.5) * 24);
        }
        ctx.lineTo(l.x2, l.y2);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)'; ctx.lineWidth = 9; ctx.stroke();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3.5; ctx.stroke();
      });

      // 冲击波
      shockwaves.forEach(s => {
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      });

      // 高精细蛋仔英雄主角（带无敌护盾光罩 & 狂暴光环）
      window.GameSprites.drawHeroEggy(ctx, player.x, player.y, 0.96, {
        bodyColor: bodyItem.color,
        bellyColor: bodyItem.belly,
        hatId: state.avatar.hat,
        backId: state.avatar.back,
        phase: elapsed * (frenzyTimer > 0 ? 12 : 7),
        facing: player.facing,
        turbo: shieldTimer > 0 || frenzyTimer > 0,
        invuln: player.invuln > 0,
        isLeader: true
      });
      // 英雄血条
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(player.x - 26, player.y + 30, 52, 6);
      ctx.fillStyle = player.hp > 35 ? '#4ADE80' : '#FB7185';
      ctx.fillRect(player.x - 26, player.y + 30, 52 * (player.hp / player.maxHp), 6);

      // 粒子与伤害数字
      particles.forEach(p => {
        ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, p.life * 1.6);
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });
      ctx.globalAlpha = 1;

      popups.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life * 1.8);
        ctx.font = '900 16px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 3.5;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      ctx.restore();

      // 顶部炫蓝经验条
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(0, 0, W, 7);
      const xpGrad = ctx.createLinearGradient(0, 0, W, 0);
      xpGrad.addColorStop(0, '#38BDF8'); xpGrad.addColorStop(1, '#F472B6');
      ctx.fillStyle = xpGrad;
      ctx.fillRect(0, 0, W * Math.min(1, player.xp / player.xpNeed), 7);

      // 核弹全屏高光白闪
      if (screenFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${screenFlash * 0.45})`;
        ctx.fillRect(0, 0, W, H);
      }

      // 浮动虚拟摇杆
      if (joy.active) {
        ctx.strokeStyle = 'rgba(255,255,255,0.48)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 48, 0, Math.PI * 2); ctx.stroke();
        const jl = Math.hypot(joy.dx, joy.dy);
        const cl = Math.min(40, jl);
        ctx.fillStyle = 'rgba(255, 123, 84, 0.85)';
        ctx.beginPath(); ctx.arc(joy.ox + (jl ? (joy.dx / jl) * cl : 0), joy.oy + (jl ? (joy.dy / jl) * cl : 0), 22, 0, Math.PI * 2); ctx.fill();
      }

      ctx.restore();
    }

    const onKD = e => { keys[e.key] = true; };
    const onKU = e => { keys[e.key] = false; };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);
    cleanupFns.push(() => { window.removeEventListener('keydown', onKD); window.removeEventListener('keyup', onKU); });

    const onPD = e => {
      if (paused || e.target.closest('button')) return;
      const rect = canvas.getBoundingClientRect();
      joy.active = true; joy.id = e.pointerId;
      joy.ox = e.clientX - rect.left; joy.oy = e.clientY - rect.top;
      joy.dx = 0; joy.dy = 0;
      canvas.setPointerCapture(e.pointerId);
    };
    const onPM = e => {
      if (!joy.active || e.pointerId !== joy.id) return;
      const rect = canvas.getBoundingClientRect();
      joy.dx = (e.clientX - rect.left) - joy.ox;
      joy.dy = (e.clientY - rect.top) - joy.oy;
    };
    const onPU = e => { if (e.pointerId === joy.id) { joy.active = false; joy.dx = 0; joy.dy = 0; } };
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
      if (!ended) rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  return { STAGES, start, stop };
})();
