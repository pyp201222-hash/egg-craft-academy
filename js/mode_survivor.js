// 模式二 v11 旗舰版：《弹壳蛋仔 · 4200×4200 巨型奇遇割草大乱斗》
// - 地图面积扩大近 5 倍（4200×4200 多生态地标战场 + 右上角实时雷达小地图）
// - 新增战场互动奇遇机关：⛲ 治愈魔法圣泉（站圈回血）、🛢️ 连锁爆裂火药桶（引怪炸一片）、🎁 黄金奇遇宝箱（爆金币+满怒气）
// - 新增主动操作爽感：💨 主动【闪现冲刺】（无敌穿怪残影）+ 🌟 蓄力【终极必杀·彩虹万剑诀】+ 🐾 换装跟班萌宠协同射击！
// - 丝滑速度惯性摇杆 + 脚下方向导引环 + 零 shadowBlur 稳锁 60FPS
window.ModeSurvivor = (function () {
  let rafId = null;
  let cleanupFns = [];

  const STAGES = [
    { id: 1, name: '翡翠圣泉大平原', bossAt: 55, bg1: '#143326', bg2: '#1A4231', plaza: '#21543E', border: '#4ADE80', bossName: '巨型史莱姆王' },
    { id: 2, name: '草莓甜品大王国', bossAt: 60, bg1: '#4A1835', bg2: '#5C1E42', plaza: '#702652', border: '#FB7185', bossName: '奶油暴走魔王' },
    { id: 3, name: '粉晶公主圣殿群', bossAt: 65, bg1: '#2E144A', bg2: '#3B1B5E', plaza: '#4C2478', border: '#E879F9', bossName: '暗影水晶领主' },
    { id: 4, name: '侏罗纪火山盆地', bossAt: 70, bg1: '#293218', bg2: '#364220', plaza: '#47572B', border: '#FACC15', bossName: '重甲霸王龙王' },
    { id: 5, name: '银河星际母舰群', bossAt: 75, bg1: '#0B1120', bg2: '#131D36', plaza: '#1D2D52', border: '#38BDF8', bossName: '星际机甲统帅' },
    { id: 6, name: '极地冰晶大荒原', bossAt: 80, bg1: '#0C2B3B', bg2: '#123A4F', plaza: '#194E6B', border: '#67E8F9', bossName: '极寒冰霜巨兽' },
    { id: 7, name: '烈焰熔岩大峡谷', bossAt: 85, bg1: '#3B0E0E', bg2: '#4F1414', plaza: '#691B1B', border: '#FB923C', bossName: '熔岩火魔领主' },
    { id: 8, name: '霓虹樱花不夜城', bossAt: 90, bg1: '#36132B', bg2: '#4A1A3B', plaza: '#61234E', border: '#F472B6', bossName: '暗夜忍龙大将' },
    { id: 9, name: '雷霆云端神域', bossAt: 95, bg1: '#17153B', bg2: '#231F59', plaza: '#312C7A', border: '#A78BFA', bossName: '天雷暴君机甲' },
    { id: 10, name: '终极宇宙魔王城', bossAt: 100, bg1: '#09090B', bg2: '#1C102B', plaza: '#2D1A45', border: '#F43F5E', bossName: '暗黑宇宙帝王' }
  ];

  const PET_ICONS = {
    pet_kitty: '🐱', pet_puppy: '🐶', pet_unicorn: '🦄',
    pet_trex: '🦖', pet_alien: '👾', pet_bear: '🧸'
  };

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
    const petEmoji = PET_ICONS[state.avatar.pet] || '🐱';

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

        <!-- 倒计时 / Boss 大血条 -->
        <div class="stage-progress-wrap" id="survBossWrap">
          <div class="stage-progress-track">
            <div id="survProgFill" class="stage-progress-fill" style="width:0%"></div>
          </div>
          <span id="survProgTxt" class="stage-progress-txt">👹 Boss 倒计时 ${stageCfg.bossAt}s</span>
        </div>

        <!-- 右上角 4200×4200 巨型战场实时雷达小地图 -->
        <canvas id="survMinimap" width="102" height="102" style="position:absolute;right:12px;top:calc(84px + var(--safe-top));z-index:15;border-radius:16px;border:2px solid rgba(255,255,255,0.62);background:rgba(10,14,28,0.75);pointer-events:none"></canvas>

        <!-- 右下角双主动技能大键（闪现冲刺 + 终极必杀技） -->
        <div style="position:absolute;right:16px;bottom:calc(38px + var(--safe-bottom));z-index:19;display:flex;gap:12px;align-items:flex-end">
          <button type="button" class="touch-act-btn" id="btnSurvDash" style="width:66px;height:66px;border-radius:50%;background:linear-gradient(135deg,rgba(56,189,248,0.9),rgba(37,99,235,0.9))">
            💨<span class="t-lbl" id="lblSurvDash">闪现</span>
          </button>
          <button type="button" class="touch-act-btn big-jump" id="btnSurvUlt" style="width:78px;height:78px;opacity:0.65;background:linear-gradient(135deg,rgba(168,85,247,0.88),rgba(236,72,153,0.88))">
            🌟<span class="t-lbl" id="lblSurvUlt">必杀 0%</span>
          </button>
        </div>

        <div style="position:absolute;bottom:calc(8px + var(--safe-bottom));left:50%;transform:translateX(-50%);z-index:12;background:rgba(15,12,30,0.72);color:#FFF;padding:3px 12px;border-radius:999px;font-size:11px;font-weight:800;pointer-events:none;white-space:nowrap">
          🕹️ 拖动摇杆走位 ｜ ⛲圣泉回血 🛢️打爆火药桶 🎁开黄金箱 ｜ 右下角放【💨闪现】与【🌟必杀】！
        </div>

        <div id="survOverlay" class="action-overlay hidden"></div>
      </div>`;

    const canvas = container.querySelector('#survCanvas');
    const ctx = canvas.getContext('2d');
    const stageEl = container.querySelector('#survStage');
    const overlayEl = container.querySelector('#survOverlay');
    const mmCanvas = container.querySelector('#survMinimap');
    const mmCtx = mmCanvas.getContext('2d');
    const btnDash = container.querySelector('#btnSurvDash');
    const lblDash = container.querySelector('#lblSurvDash');
    const btnUlt = container.querySelector('#btnSurvUlt');
    const lblUlt = container.querySelector('#lblSurvUlt');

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

    // 4200×4200 超大开放割草地图（近 5 倍面积！）
    const WORLD = 4200;
    const player = {
      x: WORLD / 2, y: WORLD / 2,
      vx: 0, vy: 0,
      dirX: 1, dirY: 0,
      hp: 100, maxHp: 100, speed: 255,
      invuln: 0, level: 1, xp: 0, xpNeed: 16,
      pickupRange: 120, facing: 1,
      dashCd: 0, dashActive: 0,
      ultCharge: 35 // 开局自带 35% 必杀能量，很快就能体验第一次全屏万剑归宗！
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

    // 四大象限治愈魔法圣泉（站进去每秒回血！）
    const fountains = [
      { x: 1150, y: 1150, r: 115 },
      { x: 3050, y: 1150, r: 115 },
      { x: 1150, y: 3050, r: 115 },
      { x: 3050, y: 3050, r: 115 }
    ];

    // 战场互动火药桶与黄金奇遇宝箱
    let barrels = [];
    let chests = [];
    for (let i = 0; i < 14; i++) {
      barrels.push({
        x: 400 + Math.random() * (WORLD - 800),
        y: 400 + Math.random() * (WORLD - 800),
        r: 22
      });
    }
    for (let i = 0; i < 6; i++) {
      chests.push({
        x: 500 + Math.random() * (WORLD - 1000),
        y: 500 + Math.random() * (WORLD - 1000)
      });
    }

    let paused = false;
    let ended = false;
    let elapsed = 0;
    let kills = 0;
    let earnedCoins = 0;
    let bossSpawned = false;
    let bossRef = null;
    let shakeTime = 0, shakeMag = 0;
    let screenFlash = 0;
    let freezeTimer = 0;
    let shieldTimer = 0;
    let frenzyTimer = 0;

    let bullets = [];
    let afterimages = []; // 闪现冲刺残影
    let enemies = [];
    let gems = [];
    let pickups = [];
    let shockwaves = [];
    let lightnings = [];
    let meteors = [];
    let particles = [];
    let popups = [];

    let starCd = 0;
    let petCd = 0.5;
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
        const spd = 70 + Math.random() * 210;
        particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, size: 3 + Math.random() * 4.5, color, life: 0.32 + Math.random() * 0.35 });
      }
    }

    function addPopup(x, y, text, color = '#FFF') {
      popups.push({ x, y, text, color, life: 0.78 });
    }

    // 主动技能 1：💨 无敌闪现冲刺
    function triggerDash() {
      if (paused || ended || player.dashCd > 0) return;
      player.dashCd = 3.0;
      player.dashActive = 0.24;
      player.invuln = Math.max(player.invuln, 0.48);
      window.SoundFX.whoosh();
      addShake(6, 0.14);
      shockwaves.push({ x: player.x, y: player.y, r: 14, maxR: 110, color: '#38BDF8', alpha: 0.85 });
    }

    // 主动技能 2：🌟 终极必杀·彩虹万剑诀
    function triggerUltimate() {
      if (paused || ended || player.ultCharge < 100) {
        if (!paused && !ended) window.AppUI.toast(`⚡ 必杀能量 ${Math.floor(player.ultCharge)}%，打怪或开宝箱攒满 100% 即可释放！`, 1400);
        return;
      }
      player.ultCharge = 0;
      player.invuln = Math.max(player.invuln, 1.2);
      addShake(18, 0.45);
      screenFlash = 0.75;
      window.SoundFX.turbo();
      window.SoundFX.boom();
      addPopup(player.x, player.y - 64, '🌟 终极必杀·彩虹万剑归宗！！', '#FDE047');

      shockwaves.push({ x: player.x, y: player.y, r: 24, maxR: 560, color: '#F472B6', alpha: 1 });
      // 36 发环形彩虹穿透光弹横扫全屏！
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2;
        bullets.push({
          x: player.x, y: player.y,
          vx: Math.cos(ang) * 640, vy: Math.sin(ang) * 640,
          dmg: 65 + player.level * 12,
          life: 1.3,
          pierce: 3,
          color: `hsl(${i * 10}, 100%, 68%)`
        });
      }
      enemies.forEach(e => {
        if (Math.hypot(e.x - player.x, e.y - player.y) < 480) {
          damageEnemy(e, e.isBoss ? 110 : 999);
        }
      });
      enemies = enemies.filter(e => e.hp > 0);
    }

    function explodeBarrel(b) {
      addShake(14, 0.3);
      window.SoundFX.boom();
      shockwaves.push({ x: b.x, y: b.y, r: 16, maxR: 185, color: '#FB923C', alpha: 1 });
      spawnParticles(b.x, b.y, '#F97316', 24);
      addPopup(b.x, b.y - 26, '💥 爆裂火药桶！', '#FDE047');
      enemies.forEach(e => {
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < 185 + e.r) damageEnemy(e, e.isBoss ? 85 : 220, ((e.x - b.x) / (d || 1)) * 40, ((e.y - b.y) / (d || 1)) * 40);
      });
    }

    function spawnEnemy(isBoss = false) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.max(W, H) * 0.56 + 65;
      const x = Math.max(70, Math.min(WORLD - 70, player.x + Math.cos(ang) * dist));
      const y = Math.max(70, Math.min(WORLD - 70, player.y + Math.sin(ang) * dist));
      const kinds = ['slime', 'imp', 'bat', 'dino'];
      const diff = (1 + (stageCfg.id - 1) * 0.16) * (1 + elapsed / 62);

      if (isBoss) {
        bossSpawned = true;
        window.SoundFX.bossWarn();
        addShake(14, 0.45);
        addPopup(player.x, player.y - 70, `⚠️ 关底魔王【${stageCfg.bossName}】降临！`, '#FB7185');
        const hp = Math.round(310 * diff);
        bossRef = { x, y, r: 42, hp, maxHp: hp, speed: 96, kind: 'boss', isBoss: true, hitFlash: 0, seed: Math.random() * 10 };
        enemies.push(bossRef);
      } else {
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        const hp = Math.round((kind === 'dino' ? 26 : 15) * diff);
        enemies.push({
          x, y, r: kind === 'dino' ? 21 : 17,
          hp, maxHp: hp,
          speed: (kind === 'bat' ? 114 : 84) + Math.random() * 26 + Math.min(35, stageCfg.id * 3),
          kind, isBoss: false, hitFlash: 0, seed: Math.random() * 10
        });
      }
    }

    function spawnPickup() {
      const ang = Math.random() * Math.PI * 2;
      const d = 160 + Math.random() * 240;
      const x = Math.max(90, Math.min(WORLD - 90, player.x + Math.cos(ang) * d));
      const y = Math.max(90, Math.min(WORLD - 90, player.y + Math.sin(ang) * d));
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
        player.ultCharge = Math.min(100, player.ultCharge + 3.8);
        spawnParticles(e.x, e.y, e.isBoss ? '#FACC15' : '#38BDF8', e.isBoss ? 36 : 8);
        if (e.isBoss) {
          addShake(18, 0.5);
          screenFlash = 0.8;
          finishStage(true);
        } else {
          if (gems.length < 75) {
            gems.push({ x: e.x, y: e.y, val: 4, isCoin: Math.random() < 0.28, megaMagnet: false });
          } else {
            gems[gems.length - 1].val += 4;
          }
        }
      }
    }

    function releaseJoystick() {
      if (joy.active && joy.id !== null) {
        try { canvas.releasePointerCapture(joy.id); } catch (e) {}
      }
      joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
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
            <p style="margin:0;font-size:13px;color:var(--ink-sub)">点选技能后答对 1 道题，触发 <strong>🌟 金色双倍升级 + 全屏核爆冲击波</strong>！</p>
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

        overlayEl.querySelectorAll('[data-sk]').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            window.SoundFX.click();
            picked = btn.dataset.sk;
            overlayEl.querySelectorAll('[data-sk]').forEach(el => el.classList.toggle('picked', el.dataset.sk === picked));
            const cb = overlayEl.querySelector('#btnConfirmSkill');
            if (cb) cb.textContent = `✅ 确认强化【${SKILL_META[picked].name}】，去答题觉醒！`;
          });
        });
        overlayEl.querySelector('#btnConfirmSkill').addEventListener('click', e => {
          e.stopPropagation();
          window.SoundFX.hop();
          showQuiz();
        });
      }

      function showQuiz() {
        const curState = window.GameStore.getState();
        const q = window.CurriculumDB.getQuestion(subject, curState.analytics.wrongPool);
        let selectedIdx = null;
        let submitted = false;

        overlayEl.innerHTML = `
          <div class="overlay-panel">
            <div class="q-tag" style="display:inline-block">🔥 ${SKILL_META[picked].icon} ${SKILL_META[picked].name} · ${q.tag || '金色觉醒'}</div>
            <div style="font-size:clamp(17px,3.5vw,23px);font-weight:900;margin:10px 0 6px">${q.q}</div>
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
                if (Math.hypot(e.x - player.x, e.y - player.y) < 500) damageEnemy(e, e.isBoss ? 95 : 999);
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
            player.ultCharge = Math.min(100, player.ultCharge + 35);
            earnedCoins += 15;
            try { window.SoundFX.turbo(); } catch (e) {}
            fb.className = 'feedback-banner ok';
            fb.innerHTML = `🌟 金色觉醒！${SKILL_META[picked].name} 连升 2 级 + 必杀充能！${q.tip ? '<br>💡 ' + q.tip : ''}`;
          } else {
            skills[picked] += 1;
            try { window.SoundFX.wrong(); } catch (e) {}
            fb.className = 'feedback-banner bad';
            fb.innerHTML = `💡 正解是【${q.options[q.ans]}】(${q.tip || ''})，已获得普通 Lv.+1 技能！`;
          }
          player.speed = 255 + skills.boots * 25;
          player.pickupRange = 120 + skills.boots * 48;

          let resumed = false;
          const goBack = () => {
            if (resumed) return;
            resumed = true;
            resumeAfterQuiz(isRight);
          };
          actWrap.innerHTML = `<button type="button" class="btn btn-primary" id="btnSurvResume" style="width:100%">⚔️ 立即返回战场释放大招！</button>`;
          actWrap.querySelector('#btnSurvResume').addEventListener('click', e => { e.stopPropagation(); goBack(); });
          const tid = setTimeout(goBack, isRight ? 1500 : 2300);
          cleanupFns.push(() => clearTimeout(tid));
        }

        overlayEl.querySelectorAll('.surv-opt').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            if (submitted) return;
            const idx = Number(btn.dataset.idx);
            if (selectedIdx === idx) { submitAnswer(); return; }
            selectedIdx = idx;
            window.SoundFX.click();
            overlayEl.querySelectorAll('.surv-opt').forEach((b, i) => b.classList.toggle('selected-opt', i === idx));
            confirmBtn.disabled = false;
            confirmBtn.style.opacity = '1';
            confirmBtn.textContent = `✅ 确认选【${q.options[idx]}】！`;
          });
        });
        confirmBtn.addEventListener('click', e => { e.stopPropagation(); submitAnswer(); });
      }
      showPick();
    }

    function finishStage(victory) {
      if (ended) return;
      ended = true;
      paused = true;
      releaseJoystick();
      const score = kills * 12 + Math.floor(elapsed) * 6 + (victory ? 300 : 0);
      const isNew = window.GameStore.updateHighScore('survivor_io', score);
      const bonus = victory ? 55 + stageCfg.id * 10 : 12;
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

    function drawMinimap() {
      const S = 102;
      const scale = (S - 8) / WORLD;
      const toM = (wx, wy) => [4 + wx * scale, 4 + wy * scale];

      mmCtx.clearRect(0, 0, S, S);
      mmCtx.fillStyle = 'rgba(12, 18, 34, 0.86)';
      mmCtx.fillRect(0, 0, S, S);
      mmCtx.strokeStyle = stageCfg.border;
      mmCtx.lineWidth = 1.5;
      mmCtx.strokeRect(4, 4, S - 8, S - 8);

      // 四大治愈圣泉青色圈
      mmCtx.fillStyle = '#22D3EE';
      fountains.forEach(f => {
        const [fx, fy] = toM(f.x, f.y);
        mmCtx.beginPath(); mmCtx.arc(fx, fy, 3.2, 0, Math.PI * 2); mmCtx.fill();
      });

      // 黄金奇遇宝箱金点
      mmCtx.fillStyle = '#FACC15';
      chests.forEach(ch => {
        const [cx, cy] = toM(ch.x, ch.y);
        mmCtx.fillRect(cx - 2.5, cy - 2.5, 5, 5);
      });

      // 怪群红点 & Boss 大紫点
      enemies.forEach(e => {
        const [ex, ey] = toM(e.x, e.y);
        if (e.isBoss) {
          mmCtx.fillStyle = '#F43F5E';
          mmCtx.beginPath(); mmCtx.arc(ex, ey, 4.5, 0, Math.PI * 2); mmCtx.fill();
        } else {
          mmCtx.fillStyle = 'rgba(251, 113, 133, 0.75)';
          mmCtx.fillRect(ex - 1, ey - 1, 2, 2);
        }
      });

      // 玩家绿点
      const [px, py] = toM(player.x, player.y);
      mmCtx.fillStyle = '#4ADE80';
      mmCtx.beginPath(); mmCtx.arc(px, py, 3.8, 0, Math.PI * 2); mmCtx.fill();
      mmCtx.strokeStyle = '#FFF'; mmCtx.lineWidth = 1.2; mmCtx.stroke();
    }

    function update(dt) {
      if (paused || ended) return;
      elapsed += dt;
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
      if (player.dashActive > 0) player.dashActive = Math.max(0, player.dashActive - dt);
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
      if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - dt * 2.4);
      if (freezeTimer > 0) freezeTimer = Math.max(0, freezeTimer - dt);
      if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
      if (frenzyTimer > 0) frenzyTimer = Math.max(0, frenzyTimer - dt);

      // 丝滑惯性移动 + 闪现冲刺推进
      let mx = 0, my = 0;
      if (keys['ArrowLeft'] || keys['a'] || keys['A']) mx -= 1;
      if (keys['ArrowRight'] || keys['d'] || keys['D']) mx += 1;
      if (keys['ArrowUp'] || keys['w'] || keys['W']) my -= 1;
      if (keys['ArrowDown'] || keys['s'] || keys['S']) my += 1;
      if (joy.active && (Math.abs(joy.dx) > 5 || Math.abs(joy.dy) > 5)) { mx = joy.dx; my = joy.dy; }

      const len = Math.hypot(mx, my);
      let targetVx = 0, targetVy = 0;
      if (len > 0.01) {
        player.dirX = mx / len;
        player.dirY = my / len;
        if (Math.abs(mx) > 0.1) player.facing = mx > 0 ? 1 : -1;
        const mag = joy.active ? Math.min(1, len / 38) : 1;
        targetVx = player.dirX * player.speed * mag;
        targetVy = player.dirY * player.speed * mag;
      }
      if (player.dashActive > 0) {
        targetVx = player.dirX * 820;
        targetVy = player.dirY * 820;
        afterimages.push({ x: player.x, y: player.y, life: 0.22 });
      }
      // 丝滑阻尼加速（响应极快但带肉眼可见的微惯性柔顺感）
      player.vx += (targetVx - player.vx) * Math.min(1, dt * 18);
      player.vy += (targetVy - player.vy) * Math.min(1, dt * 18);
      player.x = Math.max(44, Math.min(WORLD - 44, player.x + player.vx * dt));
      player.y = Math.max(44, Math.min(WORLD - 44, player.y + player.vy * dt));

      afterimages.forEach(a => { a.life -= dt; });
      afterimages = afterimages.filter(a => a.life > 0);

      // 治愈魔法圣泉回血判定
      fountains.forEach(f => {
        if (Math.hypot(player.x - f.x, player.y - f.y) < f.r && player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + 14 * dt);
        }
      });

      // 黄金奇遇宝箱开启判定
      for (let i = chests.length - 1; i >= 0; i--) {
        const ch = chests[i];
        if (Math.hypot(player.x - ch.x, player.y - ch.y) < 42) {
          earnedCoins += 25;
          player.ultCharge = 100;
          window.SoundFX.win();
          spawnParticles(ch.x, ch.y, '#FACC15', 24);
          addPopup(ch.x, ch.y - 28, '🎁 奇遇宝箱！+25🪙 + 必杀满怒气！', '#FDE047');
          for (let k = 0; k < 5; k++) {
            gems.push({ x: ch.x + (Math.random() - 0.5) * 50, y: ch.y + (Math.random() - 0.5) * 50, val: 6, isCoin: false, megaMagnet: true });
          }
          // 在远处重新刷一个新宝箱
          ch.x = 500 + Math.random() * (WORLD - 1000);
          ch.y = 500 + Math.random() * (WORLD - 1000);
        }
      }

      spawnCd -= dt;
      if (spawnCd <= 0 && enemies.length < 95) {
        const batch = elapsed > 30 ? 3 : 2;
        for (let i = 0; i < batch; i++) spawnEnemy(false);
        spawnCd = Math.max(0.28, 0.92 - elapsed * 0.008 - stageCfg.id * 0.02);
      }
      if (!bossSpawned && elapsed >= stageCfg.bossAt) spawnEnemy(true);

      pickupCd -= dt;
      if (pickupCd <= 0 && pickups.length < 7) {
        spawnPickup();
        pickupCd = 7.5;
      }

      // 随身跟班萌宠自动发射爱心彩虹光束！
      const petX = player.x - player.facing * 42 + Math.cos(elapsed * 3) * 10;
      const petY = player.y - 34 + Math.sin(elapsed * 4) * 8;
      if (state.avatar.pet && state.avatar.pet !== 'pet_none') {
        petCd -= dt;
        if (petCd <= 0 && enemies.length > 0) {
          let nearest = enemies[0], bestD = 99999;
          enemies.forEach(e => {
            const d = Math.hypot(e.x - petX, e.y - petY);
            if (d < bestD) { bestD = d; nearest = e; }
          });
          if (bestD < 460) {
            const ang = Math.atan2(nearest.y - petY, nearest.x - petX);
            bullets.push({ x: petX, y: petY, vx: Math.cos(ang) * 580, vy: Math.sin(ang) * 580, dmg: 14 + player.level * 3, life: 1.1, pierce: 1, color: '#F472B6' });
            petCd = 0.85;
          }
        }
      }

      // 武器1：散射等离子星弹
      starCd -= dt * (frenzyTimer > 0 ? 2.1 : 1.0);
      if (starCd <= 0 && enemies.length > 0) {
        const count = Math.min(7, 1 + Math.floor(skills.star * 0.8));
        const sorted = enemies.slice().sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
        const baseAng = Math.atan2(sorted[0].y - player.y, sorted[0].x - player.x);
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (i - (count - 1) / 2) * 0.16;
          bullets.push({ x: player.x, y: player.y, vx: Math.cos(ang) * 550, vy: Math.sin(ang) * 550, dmg: 16 + skills.star * 6, life: 1.35, pierce: 1, color: '#FEF08A' });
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
          const near = enemies.filter(e => Math.hypot(e.x - player.x, e.y - player.y) < 430).slice(0, zaps);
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

      // 武器5：炫彩火焰环
      if (skills.nova > 0) {
        novaCd -= dt;
        if (novaCd <= 0) {
          const rad = 145 + skills.nova * 22;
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
          spawnParticles(m.x, m.y, '#FACC15', 18);
          enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - m.x, e.y - m.y) < m.radius + e.r) damageEnemy(e, 44 + skills.meteor * 16);
          });
        }
      });
      meteors = meteors.filter(m => m.timer > 0);

      // 子弹打怪 & 引爆火药桶！
      bullets.forEach(b => {
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        for (let k = barrels.length - 1; k >= 0; k--) {
          const br = barrels[k];
          if (Math.hypot(br.x - b.x, br.y - b.y) < br.r + 10) {
            explodeBarrel(br);
            // 远处重生新火药桶
            br.x = 400 + Math.random() * (WORLD - 800);
            br.y = 400 + Math.random() * (WORLD - 800);
            b.life = 0;
            break;
          }
        }
        if (b.life <= 0) return;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 11) {
            damageEnemy(e, b.dmg, (b.vx / 550) * 10, (b.vy / 550) * 10);
            b.pierce = (b.pierce || 1) - 1;
            if (b.pierce <= 0) { b.life = 0; break; }
          }
        }
      });
      bullets = bullets.filter(b => b.life > 0);

      // 怪物追击
      enemies.forEach(e => {
        if (e.hitFlash > 0) e.hitFlash -= dt;
        const dx = player.x - e.x, dy = player.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        if (freezeTimer <= 0) {
          e.x += (dx / d) * e.speed * dt;
          e.y += (dy / d) * e.speed * dt;
        }
        if (d < e.r + 22) {
          if (shieldTimer > 0 || player.dashActive > 0) {
            damageEnemy(e, e.isBoss ? 14 : 65, -(dx / d) * 42, -(dy / d) * 42);
            window.SoundFX.smash();
          } else if (player.invuln <= 0) {
            player.hp = Math.max(0, player.hp - (e.isBoss ? 18 : 8));
            player.invuln = 0.55;
            addShake(11, 0.22);
            window.SoundFX.hurt();
            spawnParticles(player.x, player.y, '#FB7185', 12);
            if (player.hp <= 0) finishStage(false);
          }
        }
      });
      enemies = enemies.filter(e => e.hp > 0);

      // 地面 6 大道具
      pickups.forEach(pk => {
        if (Math.hypot(pk.x - player.x, pk.y - player.y) < 36) {
          pk.used = true;
          if (pk.kind === 'magnet') {
            window.SoundFX.turbo();
            gems.forEach(g => { g.megaMagnet = true; });
            addPopup(player.x, player.y - 50, '🧲 全屏星河吸铁石发动！', '#38BDF8');
          } else if (pk.kind === 'nuke') {
            window.SoundFX.boom(); addShake(18, 0.45); screenFlash = 0.85;
            shockwaves.push({ x: player.x, y: player.y, r: 20, maxR: 640, color: '#F43F5E', alpha: 1 });
            enemies.forEach(e => damageEnemy(e, e.isBoss ? 120 : 999));
            enemies = enemies.filter(e => e.hp > 0);
            addPopup(player.x, player.y - 50, '💣 超级核弹全屏清场！', '#FDE047');
          } else if (pk.kind === 'meat') {
            player.hp = Math.min(player.maxHp, player.hp + 40);
            window.SoundFX.correct();
            addPopup(player.x, player.y - 50, '🍗 香喷喷烤鸡 +40% 血量！', '#4ADE80');
          } else if (pk.kind === 'freeze') {
            freezeTimer = 6.0; window.SoundFX.freeze();
            shockwaves.push({ x: player.x, y: player.y, r: 20, maxR: 520, color: '#67E8F9', alpha: 0.95 });
            addPopup(player.x, player.y - 50, '❄️ 极地冰冻 6 秒！', '#67E8F9');
          } else if (pk.kind === 'shield') {
            shieldTimer = 8.0; window.SoundFX.turbo();
            addPopup(player.x, player.y - 50, '🛡️ 无敌圣光护盾！', '#FDE047');
          } else if (pk.kind === 'frenzy') {
            frenzyTimer = 7.0; window.SoundFX.turbo();
            addPopup(player.x, player.y - 50, '⚡ 狂暴加特林！攻速翻倍！', '#C084FC');
          }
        }
      });
      pickups = pickups.filter(pk => !pk.used);

      // 经验宝石
      gems.forEach(g => {
        const dx = player.x - g.x, dy = player.y - g.y;
        const d = Math.hypot(dx, dy);
        if (g.megaMagnet || d < player.pickupRange) {
          const pullSpd = g.megaMagnet ? 760 : 540;
          g.x += (dx / (d || 1)) * pullSpd * dt;
          g.y += (dy / (d || 1)) * pullSpd * dt;
        }
        if (d < 26) {
          g.collected = true;
          if (g.isCoin) { earnedCoins += 3; window.SoundFX.gem(9); }
          else {
            player.xp += g.val;
            player.ultCharge = Math.min(100, player.ultCharge + 1.5);
            window.SoundFX.gem(Math.min(12, Math.floor(player.xp)));
          }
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

      // HUD 与主动技能按钮状态更新
      const lvEl = container.querySelector('#survLv');
      if (lvEl) lvEl.textContent = player.level;
      const kEl = container.querySelector('#survKills');
      if (kEl) kEl.textContent = kills;
      const cEl = container.querySelector('#survCoins');
      if (cEl) cEl.textContent = earnedCoins;
      const hpEl = container.querySelector('#survHp');
      if (hpEl) hpEl.textContent = Math.ceil(player.hp);

      if (lblDash && btnDash) {
        if (player.dashCd > 0) {
          lblDash.textContent = `${player.dashCd.toFixed(1)}s`;
          btnDash.style.opacity = '0.52';
        } else {
          lblDash.textContent = '闪现';
          btnDash.style.opacity = '1';
        }
      }
      if (lblUlt && btnUlt) {
        const pct = Math.floor(player.ultCharge);
        if (pct >= 100) {
          lblUlt.textContent = '释放必杀!';
          btnUlt.style.opacity = '1';
          btnUlt.style.borderColor = '#FDE047';
          btnUlt.style.transform = `scale(${(1 + Math.sin(elapsed * 8) * 0.06).toFixed(3)})`;
        } else {
          lblUlt.textContent = `必杀 ${pct}%`;
          btnUlt.style.opacity = '0.68';
          btnUlt.style.borderColor = 'rgba(255,255,255,0.72)';
          btnUlt.style.transform = 'scale(1)';
        }
      }

      const buffEl = container.querySelector('#survBuffChip');
      if (buffEl) {
        const bs = [];
        if (freezeTimer > 0) bs.push(`❄️冰冻 ${Math.ceil(freezeTimer)}s`);
        if (shieldTimer > 0) bs.push(`🛡️无敌 ${Math.ceil(shieldTimer)}s`);
        if (frenzyTimer > 0) bs.push(`⚡加特林 ${Math.ceil(frenzyTimer)}s`);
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

      drawMinimap();
    }

    function draw() {
      ctx.save();
      if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);

      const camX = player.x - W / 2;
      const camY = player.y - H / 2;

      // 巨型棋盘战场与中央星光大道十字石板路
      ctx.fillStyle = stageCfg.bg1;
      ctx.fillRect(0, 0, W, H);
      const tile = 84;
      const startCol = Math.floor(camX / tile) - 1;
      const startRow = Math.floor(camY / tile) - 1;
      const cols = Math.ceil(W / tile) + 3;
      const rows = Math.ceil(H / tile) + 3;
      for (let r = startRow; r < startRow + rows; r++) {
        for (let c = startCol; c < startCol + cols; c++) {
          const wx = c * tile, wy = r * tile;
          const onRoad = Math.abs(wx - WORLD / 2) < 170 || Math.abs(wy - WORLD / 2) < 170;
          if (onRoad) {
            ctx.fillStyle = stageCfg.plaza;
            ctx.fillRect(wx - camX, wy - camY, tile - 2, tile - 2);
          } else if ((r + c) % 2 === 0) {
            ctx.fillStyle = stageCfg.bg2;
            ctx.fillRect(wx - camX, wy - camY, tile, tile);
          }
        }
      }

      ctx.save();
      ctx.translate(-camX, -camY);

      // 战场边界能量墙
      ctx.strokeStyle = stageCfg.border;
      ctx.lineWidth = 12;
      ctx.strokeRect(12, 12, WORLD - 24, WORLD - 24);

      // ⛲ 四大治愈圣泉魔法阵
      fountains.forEach(f => {
        if (f.x < camX - 140 || f.x > camX + W + 140 || f.y < camY - 140 || f.y > camY + H + 140) return;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '32px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⛲', f.x, f.y);
        ctx.font = '900 12px "Microsoft YaHei", sans-serif'; ctx.fillStyle = '#A5F3FC';
        ctx.fillText('治愈圣泉 +HP', f.x, f.y + 30);
      });

      // 🛢️ 爆裂火药桶
      barrels.forEach(b => {
        if (b.x < camX - 50 || b.x > camX + W + 50 || b.y < camY - 50 || b.y > camY + H + 50) return;
        ctx.fillStyle = '#DC2626'; ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🧨', b.x, b.y);
      });

      // 🎁 黄金奇遇宝箱
      chests.forEach(ch => {
        if (ch.x < camX - 60 || ch.x > camX + W + 60 || ch.y < camY - 60 || ch.y > camY + H + 60) return;
        const pulse = 25 + Math.sin(elapsed * 6) * 3;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath(); ctx.arc(ch.x, ch.y, pulse + 8, 0, Math.PI * 2); ctx.fill();
        ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🎁', ch.x, ch.y);
      });

      // 陨石红圈
      meteors.forEach(m => {
        const prog = 1 - m.timer / m.maxT;
        ctx.strokeStyle = '#FB7185';
        ctx.fillStyle = `rgba(251, 113, 133, ${0.15 + prog * 0.25})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        const fy = m.y - (1 - prog) * 320, fx = m.x + (1 - prog) * 140;
        ctx.fillStyle = '#F97316'; ctx.beginPath(); ctx.arc(fx, fy, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FEF08A'; ctx.beginPath(); ctx.arc(fx, fy, 9, 0, Math.PI * 2); ctx.fill();
      });

      // 地面 6 大道具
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
        ctx.fillStyle = pm.glow; ctx.globalAlpha = 0.24;
        ctx.beginPath(); ctx.arc(pk.x, pk.y, rad + 7, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.strokeStyle = pm.glow; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(pk.x, pk.y, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '23px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(pm.ico, pk.x, pk.y + 1);
      });

      // 经验宝石
      gems.forEach(g => {
        if (g.x < camX - 20 || g.x > camX + W + 20 || g.y < camY - 20 || g.y > camY + H + 20) return;
        ctx.fillStyle = g.isCoin ? '#FACC15' : '#38BDF8';
        ctx.beginPath();
        if (g.isCoin) ctx.arc(g.x, g.y, 7, 0, Math.PI * 2);
        else {
          ctx.moveTo(g.x, g.y - 9); ctx.lineTo(g.x + 7, g.y);
          ctx.lineTo(g.x, g.y + 9); ctx.lineTo(g.x - 7, g.y); ctx.closePath();
        }
        ctx.fill();
      });

      // 怪兽军团
      enemies.forEach(e => {
        if (e.x < camX - 70 || e.x > camX + W + 70 || e.y < camY - 70 || e.y > camY + H + 70) return;
        window.GameSprites.drawMonster(ctx, e, freezeTimer > 0 ? 0 : elapsed);
        if (freezeTimer > 0) {
          ctx.fillStyle = 'rgba(103, 232, 249, 0.42)'; ctx.strokeStyle = '#E0F2FE'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        if (!e.isBoss && e.hp < e.maxHp) {
          ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(e.x - 16, e.y - e.r - 12, 32, 4);
          ctx.fillStyle = '#4ADE80'; ctx.fillRect(e.x - 16, e.y - e.r - 12, 32 * Math.max(0, e.hp / e.maxHp), 4);
        }
      });

      // 回旋光剑阵
      if (skills.blade > 0) {
        const bladeCount = Math.min(8, 1 + skills.blade);
        const orbitR = 78 + Math.min(30, skills.blade * 5);
        for (let i = 0; i < bladeCount; i++) {
          const ang = elapsed * (3.8 + skills.blade * 0.25) + (i * Math.PI * 2) / bladeCount;
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)'; ctx.lineWidth = 10;
          ctx.beginPath(); ctx.arc(player.x, player.y, orbitR, ang - 0.55, ang); ctx.stroke();
          const bx = player.x + Math.cos(ang) * orbitR, by = player.y + Math.sin(ang) * orbitR;
          ctx.translate(bx, by); ctx.rotate(ang + Math.PI / 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.45)'; ctx.fillRect(-7, -23, 14, 46);
          ctx.fillStyle = '#E0F2FE'; ctx.fillRect(-3.5, -19, 7, 38);
          ctx.restore();
        }
      }

      // 子弹与必杀剑气
      bullets.forEach(b => {
        if (b.x < camX - 30 || b.x > camX + W + 30 || b.y < camY - 30 || b.y > camY + H + 30) return;
        ctx.strokeStyle = b.color || '#FEF08A';
        ctx.globalAlpha = 0.55; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = b.color || '#FEF08A';
        ctx.beginPath(); ctx.arc(b.x, b.y, 6.2, 0, Math.PI * 2); ctx.fill();
      });

      // 闪电链
      lightnings.forEach(l => {
        ctx.beginPath(); ctx.moveTo(l.x1, l.y1);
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
        ctx.save(); ctx.strokeStyle = s.color; ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      });

      // 闪现残影
      afterimages.forEach(a => {
        ctx.fillStyle = `rgba(56, 189, 248, ${a.life * 1.8})`;
        ctx.beginPath(); ctx.arc(a.x, a.y, 20, 0, Math.PI * 2); ctx.fill();
      });

      // 角色脚下移动方向导引箭头圈（手感极清晰！）
      ctx.save();
      ctx.translate(player.x, player.y + 18);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
      const dirAng = Math.atan2(player.dirY, player.dirX);
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(Math.cos(dirAng) * 32, Math.sin(dirAng) * 32, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 蛋仔主角 + 协同作战跟班小宠物
      window.GameSprites.drawHeroEggy(ctx, player.x, player.y, 0.96, {
        bodyColor: bodyItem.color,
        bellyColor: bodyItem.belly,
        hatId: state.avatar.hat,
        backId: state.avatar.back,
        phase: elapsed * (frenzyTimer > 0 ? 12 : 7),
        facing: player.facing,
        turbo: shieldTimer > 0 || frenzyTimer > 0 || player.dashActive > 0,
        invuln: player.invuln > 0,
        isLeader: true
      });
      if (state.avatar.pet && state.avatar.pet !== 'pet_none') {
        const px = player.x - player.facing * 42 + Math.cos(elapsed * 3) * 10;
        const py = player.y - 34 + Math.sin(elapsed * 4) * 8;
        ctx.fillStyle = 'rgba(244, 114, 182, 0.28)';
        ctx.beginPath(); ctx.arc(px, py, 18, 0, Math.PI * 2); ctx.fill();
        ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(petEmoji, px, py);
      }

      // 英雄血条
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(player.x - 26, player.y + 30, 52, 6);
      ctx.fillStyle = player.hp > 35 ? '#4ADE80' : '#FB7185';
      ctx.fillRect(player.x - 26, player.y + 30, 52 * (player.hp / player.maxHp), 6);

      // 粒子与飘字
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

      // 顶部经验条
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(0, 0, W, 7);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(0, 0, W * Math.min(1, player.xp / player.xpNeed), 7);

      if (screenFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${screenFlash * 0.42})`;
        ctx.fillRect(0, 0, W, H);
      }

      if (joy.active) {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 48, 0, Math.PI * 2); ctx.stroke();
        const jl = Math.hypot(joy.dx, joy.dy);
        const cl = Math.min(40, jl);
        ctx.fillStyle = 'rgba(255, 123, 84, 0.88)';
        ctx.beginPath(); ctx.arc(joy.ox + (jl ? (joy.dx / jl) * cl : 0), joy.oy + (jl ? (joy.dy / jl) * cl : 0), 22, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    const onKD = e => {
      keys[e.key] = true;
      if (e.key === ' ' || e.key === 'Shift') { e.preventDefault(); triggerDash(); }
      if (e.key === 'e' || e.key === 'E' || e.key === 'q' || e.key === 'Q') triggerUltimate();
    };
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

    btnDash.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); triggerDash(); });
    btnUlt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); triggerUltimate(); });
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
