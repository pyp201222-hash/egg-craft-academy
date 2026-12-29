// 模式一：《地铁蛋仔 · 极速冲门大逃亡》（10大主题关卡 + 地铁跑酷立体车厢 + 零重叠直选冲门 + 滑板磁铁）
window.ModeRunner = (function () {
  let rafId = null;
  let cleanupFns = [];

  const STAGES = [
    { id: 1, name: '阳光彩虹站', goal: 450, speed: 0.40, sky1: '#1D4ED8', sky2: '#38BDF8', sky3: '#BAE6FD', ground1: '#34D399', ground2: '#10B981', track: '#1E293B', rail: '#FACC15', city: '#60A5FA', train1: '#FF5E7E', train2: '#38BDF8' },
    { id: 2, name: '糖果梦幻快线', goal: 550, speed: 0.43, sky1: '#DB2777', sky2: '#F472B6', sky3: '#FDE68A', ground1: '#FDA4AF', ground2: '#FB7185', track: '#3B1837', rail: '#FDE047', city: '#F9A8D4', train1: '#F59E0B', train2: '#EC4899' },
    { id: 3, name: '水晶公主大桥', goal: 650, speed: 0.45, sky1: '#4C1D95', sky2: '#9333EA', sky3: '#F5D0FE', ground1: '#C084FC', ground2: '#A855F7', track: '#241447', rail: '#F472B6', city: '#E9D5FF', train1: '#A855F7', train2: '#F472B6' },
    { id: 4, name: '侏罗纪火山线', goal: 750, speed: 0.48, sky1: '#7C2D12', sky2: '#EA580C', sky3: '#FDE047', ground1: '#65A30D', ground2: '#4D7C0F', track: '#292524', rail: '#FB923C', city: '#B45309', train1: '#22C55E', train2: '#F97316' },
    { id: 5, name: '赛博银河列车', goal: 850, speed: 0.50, sky1: '#020617', sky2: '#1E1B4B', sky3: '#4338CA', ground1: '#312E81', ground2: '#1E1B4B', track: '#0F172A', rail: '#22D3EE', city: '#6366F1', train1: '#06B6D4', train2: '#8B5CF6' },
    { id: 6, name: '极光冰雪特快', goal: 950, speed: 0.53, sky1: '#0F172A', sky2: '#0D9488', sky3: '#99F6E4', ground1: '#E0F2FE', ground2: '#BAE6FD', track: '#1E3A5F', rail: '#38BDF8', city: '#7DD3FC', train1: '#3B82F6', train2: '#2DD4BF' },
    { id: 7, name: '樱花飞瀑高铁', goal: 1050, speed: 0.55, sky1: '#9D174D', sky2: '#F472B6', sky3: '#FFF1F2', ground1: '#86EFAC', ground2: '#4ADE80', track: '#312138', rail: '#FBCFE8', city: '#F9A8D4', train1: '#FB7185', train2: '#FBBF24' },
    { id: 8, name: '熔岩地下隧道', goal: 1150, speed: 0.57, sky1: '#450A0A', sky2: '#B91C1C', sky3: '#F97316', ground1: '#57534E', ground2: '#44403C', track: '#1C1917', rail: '#FACC15', city: '#991B1B', train1: '#EF4444', train2: '#F59E0B' },
    { id: 9, name: '星辰空中王国', goal: 1250, speed: 0.60, sky1: '#1E1B4B', sky2: '#6D28D9', sky3: '#38BDF8', ground1: '#818CF8', ground2: '#6366F1', track: '#17153B', rail: '#FDE047', city: '#A5B4FC', train1: '#8B5CF6', train2: '#38BDF8' },
    { id: 10, name: '终极宇宙争霸', goal: 1400, speed: 0.63, sky1: '#09090B', sky2: '#581C87', sky3: '#EC4899', ground1: '#4C1D95', ground2: '#2E1065', track: '#09090B', rail: '#F43F5E', city: '#C084FC', train1: '#F43F5E', train2: '#FACC15' }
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
    window.SoundFX.playBgm('runner');
    window.GameStore.startActivity('runner_3d');

    const stageCfg = STAGES[Math.max(0, Math.min(STAGES.length - 1, stageNum - 1))];
    const state = window.GameStore.getState();
    const speedMode = (state.settings && state.settings.runnerSpeed) || 'normal';
    const speedMul = speedMode === 'chill' ? 0.8 : (speedMode === 'turbo' ? 1.18 : 1.0);
    const bodyItem = window.ThemesDB.getWardrobeItem(state.avatar.body) || window.ThemesDB.WARDROBE[0];

    container.innerHTML = `
      <div class="action-stage" id="runnerStage">
        <canvas id="runnerCanvas" class="action-canvas"></canvas>

        <!-- 顶部进度与状态栏 -->
        <div class="action-hud-top">
          <div class="hud-cluster">
            <button class="btn btn-sm btn-dark" id="btnRunExit">⬅️ 选关</button>
            <div class="hud-chip">🚩 第${stageCfg.id}关·${stageCfg.name}</div>
            <div class="hud-chip hud-chip-gold">🥚 ×<span id="runSquad">2</span></div>
            <div class="hud-chip hud-chip-gold">🪙 <span id="runCoins">0</span></div>
          </div>
          <div class="hud-cluster">
            <div class="hud-chip" id="runBuffChip" style="display:none"></div>
            <button class="btn btn-sm btn-dark" id="btnRunFs" title="切换全屏">⛶</button>
          </div>
        </div>

        <!-- 关卡终点进度条 -->
        <div class="stage-progress-wrap">
          <div class="stage-progress-track">
            <div id="runProgFill" class="stage-progress-fill" style="width:0%"></div>
          </div>
          <span id="runProgTxt" class="stage-progress-txt">0 / ${stageCfg.goal}m 🏁</span>
        </div>

        <!-- 天空悬停题板（不遮挡跑道、带小闹钟图形槽与大号重播英语发音键） -->
        <div id="runnerQBanner" class="runner-q-banner hidden">
          <div class="rq-sub" id="rqSub">⚡ 直接点下方 A / B / C 或左右滑屏撞进正确大门！</div>
          <div class="rq-main" id="rqMain"></div>
          <div id="rqVisualWrap" class="rq-visual"></div>
          <div id="rqAudioWrap" style="margin-top:4px"></div>
        </div>

        <!-- 零重叠直选冲门大卡片（大门出现时亮起，点哪张瞬间切到对应车道！） -->
        <div id="runnerChoiceDock" class="runner-choice-dock hidden"></div>

        <!-- 常规滑屏+拇指快捷按钮 -->
        <div class="runner-touch-pad" id="runnerPad">
          <div class="pad-group">
            <button class="touch-act-btn" id="padLeft">⬅️<span class="t-lbl">左道</span></button>
            <button class="touch-act-btn" id="padRight">➡️<span class="t-lbl">右道</span></button>
          </div>
          <div class="pad-group">
            <button class="touch-act-btn big-jump" id="padJump">⬆️<span class="t-lbl">跳跃</span></button>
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
    const rqVisualWrap = container.querySelector('#rqVisualWrap');
    const rqAudioWrap = container.querySelector('#rqAudioWrap');
    const choiceDock = container.querySelector('#runnerChoiceDock');
    const runnerPad = container.querySelector('#runnerPad');
    const overlayEl = container.querySelector('#runnerOverlay');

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

    // 游戏状态
    let running = true;
    let ended = false;
    let gatePaused = false; // 答题冲门自动暂停，给孩子充足时间看闹钟、听英语和思考！
    let elapsed = 0;
    let distance = 0;
    let runCoins = 0;
    let gatesCleared = 0;
    let lane = 1;
    let laneVisual = 1;
    let jumpY = 0;
    let jumpVy = 0;
    let squad = 2;
    let hoverboard = 6.0; // 开局赠送 6 秒炫光悬浮滑板
    let magnetTimer = 0;
    let jetpackTimer = 0; // 火箭冲天喷射包（腾空无敌 + 空中金币雨）
    let bootsTimer = 0;   // 超级弹簧鞋（直接跳过高铁顶！）
    let doubleTimer = 0;  // 双倍积分金币星
    let turboTimer = 0;
    let hurtFlash = 0;
    let shakeTime = 0;
    let shakeMag = 0;
    let speed = stageCfg.speed * speedMul;
    let trackScroll = 0;

    let entities = []; // { lane, z, type: 'train'|'barrier'|'coin'|'magnet'|'board', color1, color2, hit }
    let activeGate = null; // { z, question, labels:[3], ansLane, resolved }
    let particles = [];
    let popups = [];
    let arches = [0.2, 0.55, 0.9]; // 霓虹隧道拱门

    let nextObsTimer = 0.9;
    let nextGateTimer = 3.2;

    function addShake(mag, time = 0.25) {
      shakeMag = Math.max(shakeMag, mag);
      shakeTime = Math.max(shakeTime, time);
    }

    function spawnParticles(x, y, color, count = 20) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 280;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 100,
          size: 4 + Math.random() * 6,
          color,
          life: 0.5 + Math.random() * 0.45
        });
      }
    }

    function addPopup(x, y, text, color = '#FDE047') {
      popups.push({ x, y, text, color, life: 1.1 });
    }

    function project(laneFloat, z, elev = 0) {
      const safeZ = Math.max(0.0, Math.min(1.2, z));
      const horizonY = H * 0.28;
      const groundY = H * 0.84;
      const depth = 1 / (0.26 + safeZ * 2.45);
      const norm = Math.max(0, (depth - 1 / 2.71) / (1 / 0.26 - 1 / 2.71));
      const y = horizonY + (groundY - horizonY) * norm;
      const roadHalfW = Math.min(W * 0.49, 360) * (0.16 + 0.84 * norm);
      const laneSpacing = roadHalfW * 0.67;
      const scale = Math.max(0.12, 0.22 + 0.98 * norm);
      return {
        x: W * 0.5 + (laneFloat - 1) * laneSpacing,
        y: y - elev * scale,
        scale,
        roadHalfW,
        laneSpacing,
        norm
      };
    }

    function resolveActiveGate() {
      if (!activeGate || activeGate.resolved) return;
      activeGate.resolved = true;
      gatePaused = false;
      const gate = activeGate;
      activeGate = null;

      const isRight = lane === gate.ansLane;
      try { window.GameStore.recordAnswer(gate.question, isRight); } catch (e) {}

      qBanner.classList.add('hidden');
      choiceDock.classList.add('hidden');
      if (runnerPad) runnerPad.classList.remove('hidden');

      // 清理紧贴门后的危险障碍，保证恢复奔跑瞬间绝不误撞
      entities = entities.filter(o => o.type === 'coin' || o.z > 0.52);

      const playerPos = project(laneVisual, 0.04, jumpY * 0.16);
      if (isRight) {
        gatesCleared++;
        squad = Math.min(18, squad + 2);
        runCoins += doubleTimer > 0 ? 36 : 18;
        turboTimer = 3.2;
        addShake(11, 0.26);
        window.SoundFX.turbo();
        spawnParticles(playerPos.x, playerPos.y - 30, '#FACC15', 30);
        spawnParticles(playerPos.x, playerPos.y - 30, '#38BDF8', 22);
        addPopup(W * 0.5, H * 0.38, '🌈 完美破门！蛋仔大军 +2 · 彩虹无敌狂飙！', '#4ADE80');
      } else {
        hurtFlash = 1;
        addShake(13, 0.28);
        window.SoundFX.wrong();
        const ansTxt = gate.labels[gate.ansLane];
        addPopup(W * 0.5, H * 0.38, `⚡ 正解是【${ansTxt}】`, '#FDE047');
        if (hoverboard > 0) {
          hoverboard = 0;
        } else if (squad > 1) {
          squad = Math.max(1, squad - 1);
        } else {
          finishRun(false);
        }
      }
    }

    function setLaneDirect(targetLane, instantDash = false) {
      if (!running || ended) return;
      const clamped = Math.max(0, Math.min(2, targetLane));
      lane = clamped;
      window.SoundFX.whoosh();
      updateChoiceDockHighlight();
      if (instantDash && activeGate && !activeGate.resolved) {
        laneVisual = clamped;
        resolveActiveGate();
      }
    }

    function moveLane(dir) { setLaneDirect(lane + dir); }

    function doJump() {
      if (!running || ended) return;
      if (jumpY <= 2 && jetpackTimer <= 0) {
        jumpVy = bootsTimer > 0 ? 940 : 660;
        window.SoundFX.jump();
      }
    }

    function updateChoiceDockHighlight() {
      if (!activeGate) return;
      choiceDock.querySelectorAll('.rc-btn').forEach(btn => {
        const l = Number(btn.dataset.lane);
        btn.classList.toggle('locked-lane', l === lane);
      });
    }

    function spawnGateWave() {
      const curState = window.GameStore.getState();
      const q = window.CurriculumDB.getQuestion(subject, curState.analytics.wrongPool);
      const rightText = q.options[q.ans];
      const wrongs = q.options.filter((_, idx) => idx !== q.ans).slice(0, 2);
      const three = [rightText, ...wrongs];
      for (let i = three.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [three[i], three[j]] = [three[j], three[i]];
      }
      const ansLane = three.indexOf(rightText);

      activeGate = { z: 0.42, question: q, labels: three, ansLane, resolved: false };
      gatePaused = true;
      // 清除阻挡在门前的障碍，保持三道门画面清爽
      entities = entities.filter(o => o.type === 'coin' || o.z > 0.58);
      if (runnerPad) runnerPad.classList.add('hidden');

      qBanner.classList.remove('hidden');
      rqSub.textContent = `⏸️ ${q.tag || '冲门挑战'} · 已自动暂停，慢慢想！选好点下方冲破大门！`;
      rqMain.textContent = q.q;
      if (rqVisualWrap) {
        rqVisualWrap.innerHTML = q.visualHtml || '';
        rqVisualWrap.style.display = q.visualHtml ? 'flex' : 'none';
      }
      if (q.speakText) {
        rqAudioWrap.innerHTML = `<button class="btn btn-sm btn-blue" id="btnRunSpeak">🔊 听英语 (${q.speakText})</button>`;
        const sb = rqAudioWrap.querySelector('#btnRunSpeak');
        if (sb) sb.addEventListener('click', e => { e.stopPropagation(); window.SoundFX.speak(q.speakText, 'en-US'); });
        window.SoundFX.speak(q.speakText, 'en-US');
      } else {
        rqAudioWrap.innerHTML = '';
      }

      // 渲染零重叠 3 列直选冲门大按钮 + 底部显式“确认冲刺”大按钮
      const letters = ['A', 'B', 'C'];
      choiceDock.classList.remove('hidden');
      choiceDock.innerHTML = `
        <div class="rc-grid">
          ${three.map((txt, idx) => `
            <button type="button" class="rc-btn rc-${idx} ${lane === idx ? 'locked-lane' : ''}" data-lane="${idx}">
              <span class="rc-badge">${letters[idx]}</span>
              <span class="rc-txt">${txt}</span>
            </button>`).join('')}
        </div>
        <button type="button" class="btn btn-gold rc-confirm-btn" id="btnGateConfirm">⚡ 确认选【${letters[lane]}】并立刻冲破大门！</button>`;

      const updateConfirmLabel = () => {
        const cb = choiceDock.querySelector('#btnGateConfirm');
        if (cb) cb.textContent = `⚡ 确认选【${letters[lane]}】并立刻冲破大门！`;
      };

      choiceDock.onpointerdown = e => e.stopPropagation();
      choiceDock.querySelectorAll('.rc-btn').forEach(btn => {
        btn.addEventListener('click', e => {
          e.preventDefault();
          e.stopPropagation();
          const targetL = Number(btn.dataset.lane);
          if (targetL === lane) {
            setLaneDirect(targetL, true);
          } else {
            setLaneDirect(targetL, false);
            updateConfirmLabel();
          }
        });
      });

      const confirmBtn = choiceDock.querySelector('#btnGateConfirm');
      if (confirmBtn) {
        confirmBtn.addEventListener('click', e => {
          e.preventDefault();
          e.stopPropagation();
          setLaneDirect(lane, true);
        });
      }
    }

    function spawnTrackEntity() {
      if (activeGate && activeGate.z > 0.45) return;
      const r = Math.random();
      if (r < 0.42) {
        // 一长串炫彩旋转金币
        const l = Math.floor(Math.random() * 3);
        for (let k = 0; k < 5; k++) {
          entities.push({ lane: l, z: 1.0 + k * 0.065, type: 'coin', hit: false });
        }
      } else if (r < 0.60) {
        // 5大炫酷关卡特殊道具：悬浮滑板 / 吸金磁铁 / 火箭喷射包 / 超级弹簧鞋 / 双倍金币星！
        const l = Math.floor(Math.random() * 3);
        const itemTypes = ['board', 'magnet', 'jetpack', 'boots', 'star2x'];
        entities.push({ lane: l, z: 1.02, type: itemTypes[Math.floor(Math.random() * itemTypes.length)], hit: false });
      } else if (r < 0.78) {
        // 地铁跑酷立体双柱可跳跃栏杆
        const l = Math.floor(Math.random() * 3);
        entities.push({ lane: l, z: 1.02, type: 'barrier', hit: false });
      } else {
        // 地铁跑酷 3D 立体彩绘高铁车厢（必定留出至少一条安全道！）
        const openLane = Math.floor(Math.random() * 3);
        for (let l = 0; l < 3; l++) {
          if (l !== openLane && Math.random() < 0.75) {
            entities.push({
              lane: l,
              z: 1.04,
              type: 'train',
              color1: l % 2 === 0 ? stageCfg.train1 : stageCfg.train2,
              color2: '#FDE047',
              hit: false
            });
          }
        }
      }
    }

    function finishRun(victory) {
      ended = true;
      running = false;
      qBanner.classList.add('hidden');
      choiceDock.classList.add('hidden');

      const score = Math.floor(distance) + gatesCleared * 60 + (victory ? 200 : 0);
      const isNew = window.GameStore.updateHighScore('runner_3d', score);
      const bonus = victory ? 45 + stageCfg.id * 8 : 10;
      const totalCoins = runCoins + bonus;
      window.GameStore.grantReward({ coins: totalCoins, stars: victory ? 3 : Math.max(1, gatesCleared) });

      let unlockedNext = false;
      if (victory && stageCfg.id < STAGES.length) {
        unlockedNext = window.GameStore.unlockNextStage('runner_3d', stageCfg.id + 1, STAGES.length);
      }

      if (victory) window.SoundFX.win();
      else window.SoundFX.boom();

      overlayEl.classList.remove('hidden');
      overlayEl.innerHTML = `
        <div class="overlay-panel">
          <div style="font-size:56px">${victory ? '🏆' : '💥'}</div>
          <h2 style="margin:6px 0">${victory ? `第 ${stageCfg.id} 关【${stageCfg.name}】完美通关！` : '哎呀撞车啦，差点就到终点！'}</h2>
          ${unlockedNext ? `<div class="q-tag q-tag-review" style="display:inline-block;margin-bottom:8px">🔓 已解锁第 ${stageCfg.id + 1} 关【${STAGES[stageCfg.id].name}】！</div>` : ''}
          ${isNew ? '<div class="q-tag" style="display:inline-block;margin-bottom:8px">🎉 破历史最高分！</div>' : ''}
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0">
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">冲刺距离</div><strong style="font-size:19px">${Math.floor(distance)}m</strong></div>
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">冲破大门</div><strong style="font-size:19px;color:#16A34A">${gatesCleared} 扇</strong></div>
            <div class="card" style="padding:10px"><div style="font-size:11px;color:var(--ink-sub)">获得金币</div><strong style="font-size:19px;color:#D97706">+${totalCoins} 🪙</strong></div>
          </div>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px">
            ${victory && stageCfg.id < STAGES.length ? `<button class="btn btn-green" id="btnNextStage">🚀 挑战第 ${stageCfg.id + 1} 关！</button>` : ''}
            <button class="btn btn-primary" id="btnRetryStage">🔄 再跑一次本关</button>
            <button class="btn btn-soft" id="btnBackStages">🗺️ 返回关卡地图</button>
          </div>
        </div>`;

      const nxt = overlayEl.querySelector('#btnNextStage');
      if (nxt) nxt.addEventListener('click', () => start(container, subject, onExit, stageCfg.id + 1));
      overlayEl.querySelector('#btnRetryStage').addEventListener('click', () => start(container, subject, onExit, stageCfg.id));
      overlayEl.querySelector('#btnBackStages').addEventListener('click', () => { stop(); onExit(); });
    }

    function update(dt) {
      if (!running || ended) return;

      // 答题子弹时间自动暂停：蛋仔丝滑切道预览，但列车/赛道/道具计时全部定格！
      if (gatePaused) {
        laneVisual += (lane - laneVisual) * Math.min(1, dt * 18);
        particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 640 * dt; p.life -= dt; });
        particles = particles.filter(p => p.life > 0);
        popups.forEach(p => { p.y -= 52 * dt; p.life -= dt; });
        popups = popups.filter(p => p.life > 0);
        return;
      }

      elapsed += dt;

      const curSpeed = speed * (jetpackTimer > 0 ? 1.65 : (turboTimer > 0 ? 1.52 : 1.0));
      distance += curSpeed * dt * 44;
      trackScroll = (trackScroll + curSpeed * dt * 11) % 1;

      if (distance >= stageCfg.goal) {
        finishRun(true);
        return;
      }

      if (turboTimer > 0) turboTimer = Math.max(0, turboTimer - dt);
      if (hoverboard > 0) hoverboard = Math.max(0, hoverboard - dt);
      if (magnetTimer > 0) magnetTimer = Math.max(0, magnetTimer - dt);
      if (jetpackTimer > 0) {
        jetpackTimer = Math.max(0, jetpackTimer - dt);
        jumpY += (185 - jumpY) * Math.min(1, dt * 10);
        jumpVy = 0;
        // 喷气飞行时空中下起金币雨！
        if (Math.random() < dt * 7) {
          entities.push({ lane: Math.floor(Math.random() * 3), z: 0.75, type: 'coin', hit: false });
        }
      }
      if (bootsTimer > 0) bootsTimer = Math.max(0, bootsTimer - dt);
      if (doubleTimer > 0) doubleTimer = Math.max(0, doubleTimer - dt);
      if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt * 2.5);
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

      laneVisual += (lane - laneVisual) * Math.min(1, dt * 18);
      if (jetpackTimer <= 0 && (jumpY > 0 || jumpVy !== 0)) {
        jumpY += jumpVy * dt;
        jumpVy -= 1950 * dt;
        if (jumpY <= 0) { jumpY = 0; jumpVy = 0; }
      }

      arches = arches.map(az => {
        let nz = az - curSpeed * dt;
        if (nz < -0.05) nz += 1.08;
        return nz;
      });

      nextObsTimer -= dt;
      if (nextObsTimer <= 0) {
        spawnTrackEntity();
        nextObsTimer = Math.max(0.55, 1.08 - stageCfg.id * 0.035);
      }

      nextGateTimer -= dt;
      if (nextGateTimer <= 0 && !activeGate && distance < stageCfg.goal - 90) {
        spawnGateWave();
        nextGateTimer = 6.2;
      }

      const playerPos = project(laneVisual, 0.04, jumpY * 0.16);

      // 道具、金币与高铁/栏杆碰撞
      entities.forEach(o => {
        o.z -= curSpeed * dt;
        if (o.hit) return;
        if (o.type === 'coin' && o.z < 0.25 && o.z > -0.04 && (magnetTimer > 0 || turboTimer > 0 || jetpackTimer > 0 || Math.abs(o.lane - laneVisual) < 0.54)) {
          o.hit = true;
          runCoins += doubleTimer > 0 ? 4 : 2;
          window.SoundFX.gem(runCoins % 12);
          spawnParticles(playerPos.x, playerPos.y - 22, '#FACC15', 5);
          return;
        }
        if (o.z <= 0.09 && o.z >= -0.03 && Math.abs(o.lane - laneVisual) < 0.50) {
          if (o.type === 'board') {
            o.hit = true; hoverboard = 10; window.SoundFX.turbo();
            addPopup(playerPos.x, playerPos.y - 68, '🛹 炫光悬浮滑板！防撞护盾！', '#38BDF8'); return;
          }
          if (o.type === 'magnet') {
            o.hit = true; magnetTimer = 9; window.SoundFX.gacha();
            addPopup(playerPos.x, playerPos.y - 68, '🧲 超级吸金磁铁！', '#F472B6'); return;
          }
          if (o.type === 'jetpack') {
            o.hit = true; jetpackTimer = 5.5; window.SoundFX.turbo();
            addShake(8, 0.2);
            addPopup(playerPos.x, playerPos.y - 72, '🚀 火箭喷射冲天！空中金币雨！', '#FB923C'); return;
          }
          if (o.type === 'boots') {
            o.hit = true; bootsTimer = 10; window.SoundFX.hop();
            addPopup(playerPos.x, playerPos.y - 68, '👟 超级弹簧鞋！能直接跳过高铁！', '#4ADE80'); return;
          }
          if (o.type === 'star2x') {
            o.hit = true; doubleTimer = 10; window.SoundFX.gacha();
            addPopup(playerPos.x, playerPos.y - 68, '⭐ 双倍金币星！所有收益 ×2！', '#FDE047'); return;
          }
          if (jetpackTimer > 0) {
            return; // 火箭高空飞行免疫一切地面障碍！
          }
          if (o.type === 'train' && jumpY > 115) {
            o.hit = true;
            runCoins += doubleTimer > 0 ? 12 : 6;
            window.SoundFX.hop();
            addPopup(playerPos.x, playerPos.y - 68, '👟 飞跃高铁车顶 +6🪙！', '#4ADE80');
            return;
          }
          if (o.type === 'barrier' && jumpY > 52) {
            o.hit = true;
            runCoins += 4;
            window.SoundFX.hop();
            addPopup(playerPos.x, playerPos.y - 64, '✨ 帅气飞跃 +4🪙', '#4ADE80');
            return;
          }
          if (turboTimer > 0) {
            o.hit = true;
            runCoins += 6;
            addShake(9, 0.18);
            window.SoundFX.smash();
            spawnParticles(playerPos.x, playerPos.y - 30, '#38BDF8', 22);
            addPopup(playerPos.x, playerPos.y - 68, '💥 撞飞列车 +6🪙', '#38BDF8');
            return;
          }
          o.hit = true;
          if (hoverboard > 0) {
            hoverboard = 0;
            addShake(11, 0.25);
            window.SoundFX.smash();
            spawnParticles(playerPos.x, playerPos.y - 20, '#38BDF8', 24);
            addPopup(playerPos.x, playerPos.y - 68, '🛡️ 滑板爆盾抵消撞击！', '#38BDF8');
          } else {
            hurtFlash = 1;
            addShake(14, 0.3);
            window.SoundFX.hurt();
            spawnParticles(playerPos.x, playerPos.y - 20, '#FB7185', 22);
            if (squad > 1) {
              squad--;
              addPopup(playerPos.x, playerPos.y - 64, '💥 擦碰啦！蛋仔大军 -1', '#FB7185');
            } else {
              finishRun(false);
            }
          }
        }
      });
      entities = entities.filter(o => o.z > 0.0 && !o.hit);

      // 冲门判定
      if (activeGate) {
        activeGate.z -= curSpeed * 0.50 * dt;
        if (!activeGate.resolved && activeGate.z <= 0.08) {
          resolveActiveGate();
        }
      }

      particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 640 * dt; p.life -= dt; });
      particles = particles.filter(p => p.life > 0);
      popups.forEach(p => { p.y -= 52 * dt; p.life -= dt; });
      popups = popups.filter(p => p.life > 0);

      // 更新 HUD
      const pct = Math.min(100, Math.round((distance / stageCfg.goal) * 100));
      const pf = container.querySelector('#runProgFill');
      const pt = container.querySelector('#runProgTxt');
      if (pf) pf.style.width = pct + '%';
      if (pt) pt.textContent = `${Math.floor(distance)} / ${stageCfg.goal}m 🏁`;
      const sq = container.querySelector('#runSquad');
      if (sq) sq.textContent = squad;
      const cn = container.querySelector('#runCoins');
      if (cn) cn.textContent = runCoins;

      const buffChip = container.querySelector('#runBuffChip');
      if (buffChip) {
        const buffs = [];
        if (jetpackTimer > 0) buffs.push(`🚀 火箭 ${Math.ceil(jetpackTimer)}s`);
        if (turboTimer > 0) buffs.push(`🌈 无敌 ${Math.ceil(turboTimer)}s`);
        if (hoverboard > 0) buffs.push(`🛹 滑板 ${Math.ceil(hoverboard)}s`);
        if (bootsTimer > 0) buffs.push(`👟 弹簧鞋 ${Math.ceil(bootsTimer)}s`);
        if (magnetTimer > 0) buffs.push(`🧲 磁铁 ${Math.ceil(magnetTimer)}s`);
        if (doubleTimer > 0) buffs.push(`⭐×2 ${Math.ceil(doubleTimer)}s`);
        buffChip.style.display = buffs.length ? 'inline-flex' : 'none';
        buffChip.textContent = buffs.join(' · ');
      }
    }

    function draw() {
      ctx.save();
      if (shakeTime > 0) {
        ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
      }

      const horizonY = H * 0.28;

      // 1. 绚丽三色天空 + 城市/城堡天际线剪影
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, stageCfg.sky1);
      skyGrad.addColorStop(0.55, stageCfg.sky2);
      skyGrad.addColorStop(1, stageCfg.sky3);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, horizonY + 2);

      // 发光太阳/星球
      const sunGrad = ctx.createRadialGradient(W * 0.5, horizonY * 0.72, 6, W * 0.5, horizonY * 0.72, 72);
      sunGrad.addColorStop(0, 'rgba(255, 255, 240, 0.95)');
      sunGrad.addColorStop(0.4, 'rgba(253, 224, 71, 0.45)');
      sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(W * 0.5, horizonY * 0.72, 72, 0, Math.PI * 2);
      ctx.fill();

      // 远景城市摩天楼剪影
      ctx.fillStyle = stageCfg.city;
      ctx.globalAlpha = 0.42;
      const bWidths = [34, 48, 28, 56, 40, 30, 52, 36, 44, 32, 46, 38];
      let bx = 0;
      for (let i = 0; bx < W; i++) {
        const bw = bWidths[i % bWidths.length];
        const bh = 28 + ((i * 23) % 52);
        ctx.fillRect(bx, horizonY - bh, bw - 3, bh + 2);
        bx += bw;
      }
      ctx.globalAlpha = 1;

      // 2. 高速透视草地/背景地面条纹
      const bands = 16;
      for (let i = 0; i < bands; i++) {
        const z1 = (i + trackScroll) / bands;
        const z2 = (i + 1 + trackScroll) / bands;
        const p1 = project(1, Math.min(1, z1));
        const p2 = project(1, Math.min(1, z2));
        ctx.fillStyle = i % 2 === 0 ? stageCfg.ground1 : stageCfg.ground2;
        ctx.fillRect(0, p2.y, W, Math.max(2, p1.y - p2.y + 1));
      }

      // 3. 地铁三轨底座 + 枕木 + 发光金属轨道
      const topC = project(1, 1);
      const botC = project(1, 0);
      ctx.fillStyle = stageCfg.track;
      ctx.beginPath();
      ctx.moveTo(topC.x - topC.roadHalfW * 1.06, topC.y);
      ctx.lineTo(topC.x + topC.roadHalfW * 1.06, topC.y);
      ctx.lineTo(botC.x + botC.roadHalfW * 1.06, H);
      ctx.lineTo(botC.x - botC.roadHalfW * 1.06, H);
      ctx.closePath();
      ctx.fill();

      // 枕木横条（极强地铁跑酷动感！）
      ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
      for (let i = 0; i < 18; i++) {
        const z = (i + trackScroll) / 18;
        const p = project(1, z);
        const hBar = Math.max(1.5, 5 * p.scale);
        ctx.fillRect(p.x - p.roadHalfW * 0.96, p.y, p.roadHalfW * 1.92, hBar);
      }

      // 每条车道的双金属铁轨
      for (let l = 0; l < 3; l++) {
        [-0.22, 0.22].forEach(off => {
          const pTop = project(l + off, 1);
          const pBot = project(l + off, 0);
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(pTop.x, pTop.y);
          ctx.lineTo(pBot.x, H);
          ctx.stroke();
        });
      }

      // 赛道两侧发光能量护栏（零 shadowBlur，用双层宽细线实现霓虹光效）
      const railCol = turboTimer > 0 ? '#FDE047' : stageCfg.rail;
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = railCol;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(topC.x - topC.roadHalfW * 1.02, topC.y); ctx.lineTo(botC.x - botC.roadHalfW * 1.02, H);
      ctx.moveTo(topC.x + topC.roadHalfW * 1.02, topC.y); ctx.lineTo(botC.x + botC.roadHalfW * 1.02, H);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();

      // 4. 疾驰掠过的炫光霓虹拱门灯带
      arches.slice().sort((a, b) => b - a).forEach(az => {
        if (az < 0.02 || az > 0.98) return;
        const p = project(1, az);
        const archH = 148 * p.scale;
        ctx.save();
        ctx.strokeStyle = stageCfg.rail;
        ctx.globalAlpha = 0.28 + 0.45 * p.norm;
        ctx.lineWidth = Math.max(2, 6 * p.scale);
        ctx.beginPath();
        ctx.moveTo(p.x - p.roadHalfW * 1.05, p.y);
        ctx.lineTo(p.x - p.roadHalfW * 1.05, p.y - archH);
        ctx.lineTo(p.x + p.roadHalfW * 1.05, p.y - archH);
        ctx.lineTo(p.x + p.roadHalfW * 1.05, p.y);
        ctx.stroke();
        ctx.restore();
      });

      // 5. 终点拱门（离终点 < 90m 时从远方震撼出现！）
      const remainM = stageCfg.goal - distance;
      if (remainM < 90) {
        const fz = Math.max(0.05, remainM / 90);
        const fp = project(1, fz);
        const fh = 130 * fp.scale;
        ctx.save();
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(fp.x - fp.roadHalfW, fp.y - fh, fp.roadHalfW * 2, 26 * fp.scale);
        ctx.fillStyle = '#1E1B4B';
        ctx.font = `900 ${Math.max(11, Math.round(18 * fp.scale))}px "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('🏁 终点冲刺 🏁', fp.x, fp.y - fh + 19 * fp.scale);
        ctx.restore();
      }

      // 6. 远到近绘制实体（仅绘制视野内 z > 0.01 的实体，杜绝透视越界）
      const drawables = entities.filter(o => o.z > 0.01).map(o => ({ z: o.z, kind: 'ent', item: o }));
      if (activeGate && activeGate.z > 0.01) drawables.push({ z: activeGate.z, kind: 'gate', item: activeGate });
      drawables.sort((a, b) => b.z - a.z);

      drawables.forEach(d => {
        if (d.kind === 'ent') {
          const o = d.item;
          const p = project(o.lane, o.z);
          if (o.type === 'coin') {
            const r = 13 * p.scale;
            const spinW = Math.max(0.28, Math.abs(Math.cos(elapsed * 7 + o.z * 12)));
            ctx.fillStyle = '#FDE047';
            ctx.strokeStyle = '#B45309';
            ctx.lineWidth = Math.max(1.5, 2.5 * p.scale);
            ctx.beginPath();
            ctx.ellipse(p.x, p.y - 20 * p.scale, r * spinW, r, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
          } else if (['board', 'magnet', 'jetpack', 'boots', 'star2x'].includes(o.type)) {
            const bob = Math.sin(elapsed * 8) * 6 * p.scale;
            const metaMap = {
              board: { ico: '🛹', glow: '#38BDF8' },
              magnet: { ico: '🧲', glow: '#F472B6' },
              jetpack: { ico: '🚀', glow: '#FB923C' },
              boots: { ico: '👟', glow: '#4ADE80' },
              star2x: { ico: '⭐', glow: '#FACC15' }
            };
            const pm = metaMap[o.type];
            ctx.save();
            ctx.fillStyle = pm.glow;
            ctx.globalAlpha = 0.25;
            ctx.beginPath(); ctx.arc(p.x, p.y - 28 * p.scale + bob, 27 * p.scale, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
            ctx.fillStyle = 'rgba(255,255,255,0.95)';
            ctx.strokeStyle = pm.glow;
            ctx.lineWidth = 3 * p.scale;
            ctx.beginPath();
            ctx.arc(p.x, p.y - 28 * p.scale + bob, 21 * p.scale, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.font = `${Math.round(25 * p.scale)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pm.ico, p.x, p.y - 27 * p.scale + bob);
            ctx.restore();
          } else if (o.type === 'barrier') {
            window.GameSprites.drawJumpBarrier(ctx, p.x, p.y, p.laneSpacing * 0.84, 38 * p.scale, p.scale);
          } else if (o.type === 'train') {
            window.GameSprites.drawSubwayTrain(ctx, p.x, p.y, p.laneSpacing * 0.88, 92 * p.scale, o.color1, o.color2, p.scale);
          }
        } else {
          // 零重叠三道能量玻璃门（严格限制在各自车道宽度内！）
          const g = d.item;
          const gateColors = [
            ['#FF5E7E', '#FF8E53'],
            ['#38BDF8', '#2563EB'],
            ['#34D399', '#059669']
          ];
          const letters = ['A', 'B', 'C'];
          for (let l = 0; l < 3; l++) {
            const p = project(l, g.z);
            const gw = Math.max(16, p.laneSpacing * 0.84); // 绝不可能和相邻门重叠！
            const gh = 92 * p.scale;
            const isSel = l === lane;

            ctx.save();
            const grad = ctx.createLinearGradient(p.x, p.y - gh, p.x, p.y);
            grad.addColorStop(0, gateColors[l][0]);
            grad.addColorStop(1, gateColors[l][1]);
            ctx.globalAlpha = isSel ? 0.94 : 0.78;
            ctx.fillStyle = grad;
            ctx.strokeStyle = isSel ? '#FDE047' : '#FFFFFF';
            ctx.lineWidth = Math.max(1.5, (isSel ? 5 : 3) * p.scale);
            window.GameSprites.rrect(ctx, p.x - gw / 2, p.y - gh, gw, gh, 12 * p.scale);
            ctx.fill();
            ctx.stroke();
            ctx.globalAlpha = 1;

            // 顶部 A / B / C 圆形徽章
            const badgeR = Math.max(7, 13 * p.scale);
            ctx.fillStyle = isSel ? '#FDE047' : '#1E1B4B';
            ctx.beginPath();
            ctx.arc(p.x, p.y - gh + badgeR + 4 * p.scale, badgeR, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = isSel ? '#1E1B4B' : '#FFFFFF';
            ctx.font = `900 ${Math.max(9, Math.round(14 * p.scale))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(letters[l], p.x, p.y - gh + badgeR + 4.5 * p.scale);

            // 仅当门宽足够清晰容纳文字时才在门面上绘制答案（远景看底部大卡片，彻底杜绝重叠乱码！）
            if (gw >= 54) {
              const lbl = String(g.labels[l] || '');
              const fontPx = Math.max(11, Math.min(22, Math.floor((gw - 12) / Math.max(2.2, lbl.length * 0.78))));
              ctx.fillStyle = '#FFFFFF';
              ctx.font = `900 ${fontPx}px "Microsoft YaHei", sans-serif`;
              ctx.strokeStyle = 'rgba(15,12,30,0.65)';
              ctx.lineWidth = 3;
              ctx.strokeText(lbl, p.x, p.y - gh * 0.36, gw - 10);
              ctx.fillText(lbl, p.x, p.y - gh * 0.36, gw - 10);
            }
            ctx.restore();
          }
        }
      });

      // 7. 绘制高精细蛋仔大军主角！
      const leaderPos = project(laneVisual, 0.04, jumpY * 0.16);
      const showCount = Math.min(9, squad);
      for (let i = showCount - 1; i >= 1; i--) {
        const row = Math.ceil(i / 2);
        const side = i % 2 === 0 ? 1 : -1;
        window.GameSprites.drawHeroEggy(ctx,
          leaderPos.x + side * (22 + row * 12),
          leaderPos.y + row * 10,
          0.7,
          { bodyColor: '#FFD6E0', bellyColor: '#FFF0F5', phase: elapsed * 8 + i, isLeader: false }
        );
      }
      window.GameSprites.drawHeroEggy(ctx, leaderPos.x, leaderPos.y, 1.05, {
        bodyColor: bodyItem.color,
        bellyColor: bodyItem.belly,
        hatId: state.avatar.hat,
        backId: jetpackTimer > 0 ? 'back_jetpack' : state.avatar.back,
        phase: elapsed * 9,
        turbo: turboTimer > 0 || jetpackTimer > 0,
        hoverboard: hoverboard > 0,
        isLeader: true
      });

      // 8. 粒子、飘字与无敌速度线
      particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life * 1.4);
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });
      ctx.globalAlpha = 1;

      popups.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life * 1.4);
        ctx.font = '900 19px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#1E1B4B';
        ctx.lineWidth = 4;
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      if (turboTimer > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.38)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const sx = i < 4 ? 14 + i * 16 : W - 14 - (i - 4) * 16;
          const sy = (elapsed * 960 + i * 120) % H;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 60); ctx.stroke();
        }
      }
      if (hurtFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${hurtFlash * 0.36})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }

    // 绑定全平台精准控制（滑屏 + 点左中右直达车道 + 底部A/B/C直选 + 键盘 1/2/3/方向键/回车确认）
    const onKD = e => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(1);
      else if (e.key === '1') setLaneDirect(0);
      else if (e.key === '2') setLaneDirect(1);
      else if (e.key === '3') setLaneDirect(2);
      else if (e.key === 'Enter' && gatePaused) { e.preventDefault(); setLaneDirect(lane, true); }
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        if (gatePaused) setLaneDirect(lane, true);
        else doJump();
      }
    };
    window.addEventListener('keydown', onKD);
    cleanupFns.push(() => window.removeEventListener('keydown', onKD));

    let sx = 0, sy = 0;
    const onPD = e => { sx = e.clientX; sy = e.clientY; };
    const onPU = e => {
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) {
        moveLane(dx > 0 ? 1 : -1);
      } else if (dy < -26) {
        doJump();
      } else if (Math.abs(dx) < 20 && Math.abs(dy) < 20) {
        // 轻点左/中/右任意赛道直接飞到该车道！（彻底解决“点大门切不过去”！）
        const rect = canvas.getBoundingClientRect();
        const rel = (e.clientX - rect.left) / rect.width;
        if (rel < 0.34) setLaneDirect(0);
        else if (rel > 0.66) setLaneDirect(2);
        else setLaneDirect(1);
      }
    };
    canvas.addEventListener('pointerdown', onPD);
    canvas.addEventListener('pointerup', onPU);
    cleanupFns.push(() => {
      canvas.removeEventListener('pointerdown', onPD);
      canvas.removeEventListener('pointerup', onPU);
    });

    container.querySelector('#padLeft').addEventListener('pointerdown', e => { e.stopPropagation(); moveLane(-1); });
    container.querySelector('#padRight').addEventListener('pointerdown', e => { e.stopPropagation(); moveLane(1); });
    container.querySelector('#padJump').addEventListener('pointerdown', e => { e.stopPropagation(); doJump(); });
    container.querySelector('#btnRunExit').addEventListener('click', () => { stop(); onExit(); });
    container.querySelector('#btnRunFs').addEventListener('click', () => window.AppUI.toggleFullscreen());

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
