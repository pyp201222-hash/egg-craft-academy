// 主控台：三大刺激动作模式融合大厅 / 五大主题盲盒换装 / 英语磨耳朵 / 手机扫码同步 / 家长洞察看板
window.AppUI = (function () {
  let currentTab = 'hub'; // 'hub' | 'gacha' | 'english_cards'
  let currentSubject = 'mix';
  let activeMode = null;  // null | 'runner_3d' | 'survivor_io' | 'voxel_3d'
  let wardrobeSlot = 'hat';
  let enCatFilter = '全部';
  let eyeCareTimer = null;
  let deferredInstallPrompt = null;

  const $ = id => document.getElementById(id);

  function isStandaloneApp() {
    return window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
  }

  async function toggleFullscreen(silent = false) {
    const docEl = document.documentElement;
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    try {
      if (isFs) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        if (docEl.requestFullscreen) await docEl.requestFullscreen({ navigationUI: 'hide' });
        else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
        else if (!silent) {
          toast('📱 苹果手机请点 Safari 底部分享 →「添加到主屏幕」，即可变身真全屏 App！', 3800);
        }
      }
    } catch (e) {
      if (!silent) {
        toast('📱 请点浏览器菜单 →「添加到主屏幕」，打开后就是无地址栏全屏 App！', 3600);
      }
    }
  }

  function toast(msg, ms = 2400) {
    const box = $('toastBox');
    if (!box) return;
    const item = document.createElement('div');
    item.className = 'toast-item';
    item.textContent = msg;
    box.appendChild(item);
    setTimeout(() => item.remove(), ms);
  }

  function openModal(title, html, onMount) {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = html;
    $('modalBackdrop').classList.remove('hidden');
    if (typeof onMount === 'function') onMount($('modalBody'));
  }

  function closeModal() {
    $('modalBackdrop').classList.add('hidden');
  }

  function stopAllModes() {
    if (window.ModeRunner) window.ModeRunner.stop();
    if (window.ModeSurvivor) window.ModeSurvivor.stop();
    if (window.ModeVoxel3D) window.ModeVoxel3D.stop();
    $('appShell').classList.remove('immersive-mode');
    window.SoundFX.playBgm('lobby');
  }

  function syncHud() {
    const state = window.GameStore.getState();
    const sync = window.GameStore.getSyncStatus();

    $('hudCoins').textContent = state.coins;
    $('hudStars').textContent = state.stars;
    $('sideEggyName').textContent = state.profile.name || '小甜心蛋仔';

    const dot = $('syncDot');
    dot.className = 'sync-dot ' + (sync.ok ? 'ok' : 'warn');
    $('syncLabel').textContent = sync.text;

    $('btnSound').textContent = state.settings.muted ? '🔇' : '🔊';
    if ($('btnBgm')) $('btnBgm').textContent = state.settings.bgmMuted ? '🔕' : '🎵';
    window.SoundFX.setMuted(state.settings.muted);
    window.SoundFX.setBgmMuted(Boolean(state.settings.bgmMuted));
    window.SoundFX.setSpeechRate(state.settings.speechRate || 0.85);

    $('miniAvatarSlot').innerHTML = window.EggyAvatar.renderSVG(state.avatar, { mood: 'happy' });
    $('sideAvatarSlot').innerHTML = window.EggyAvatar.renderSVG(state.avatar, { mood: 'happy', animate: true });
  }

  function updateNavHighlight() {
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === currentTab);
    });
  }

  function switchTab(tab) {
    stopAllModes();
    activeMode = null;
    currentTab = tab;
    updateNavHighlight();
    if (tab === 'gacha') window.GameStore.startActivity('gacha_dress');
    else window.GameStore.stopActivity();
    renderStage();
  }

  function launchMode(modeId, stageNum = null) {
    window.SoundFX.unlock();
    if (stageNum === null) {
      openStageMap(modeId);
      return;
    }
    closeModal();
    stopAllModes();
    activeMode = modeId;
    currentTab = 'hub';
    updateNavHighlight();
    $('appShell').classList.add('immersive-mode');
    if (!isStandaloneApp() && !document.fullscreenElement && window.innerWidth <= 1024) {
      toggleFullscreen(true);
    }
    const root = $('stageRoot');
    const onExit = () => {
      stopAllModes();
      activeMode = null;
      window.GameStore.stopActivity();
      renderStage();
      openStageMap(modeId);
    };
    if (modeId === 'runner_3d') window.ModeRunner.start(root, currentSubject, onExit, stageNum);
    else if (modeId === 'survivor_io') window.ModeSurvivor.start(root, currentSubject, onExit, stageNum);
    else if (modeId === 'voxel_3d') window.ModeVoxel3D.start(root, currentSubject, onExit, stageNum);
  }

  function openStageMap(modeId) {
    const state = window.GameStore.getState();
    const unlocked = (state.unlockedStages && state.unlockedStages[modeId]) || 1;
    const meta = {
      runner_3d: { title: '🏃‍♀️ 地铁蛋仔 · 10 大主题关卡地图', list: window.ModeRunner.STAGES, desc: '冲过终点拱门自动解锁下一关！' },
      survivor_io: { title: '⚔️ 弹壳蛋仔 · 10 大魔王割草关卡', list: window.ModeSurvivor.STAGES, desc: '击败每关关底巨型 Boss 解锁下一战场！' },
      voxel_3d: { title: '🧱 3D 方块世界 · 5 大立体岛屿关卡', list: window.ModeVoxel3D.STAGES, desc: '收集天空光柱下的旋转水晶宝石解锁新岛屿！' }
    }[modeId];
    if (!meta) return;

    openModal(meta.title, `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-size:13px;color:var(--ink-sub)">${meta.desc}（已解锁 <strong>${unlocked}/${meta.list.length}</strong> 关）</span>
        <button class="btn btn-sm btn-primary" id="btnQuickHighest">⚡ 立刻挑战第 ${unlocked} 关</button>
      </div>
      <div class="stage-map-grid">
        ${meta.list.map(st => {
          const isUnlocked = st.id <= unlocked;
          const isCur = st.id === unlocked;
          return `
            <button class="stage-tile ${isUnlocked ? '' : 'locked'} ${isCur ? 'current' : ''}" data-st="${st.id}">
              <span style="font-size:22px">${isUnlocked ? (st.id < unlocked ? '⭐' : '🔥') : '🔒'}</span>
              <strong style="font-size:14px">第 ${st.id} 关</strong>
              <span style="font-size:11.5px;color:var(--ink-sub);font-weight:800">${st.name}</span>
            </button>`;
        }).join('')}
      </div>
    `, body => {
      body.querySelector('#btnQuickHighest').addEventListener('click', () => {
        window.SoundFX.turbo();
        launchMode(modeId, unlocked);
      });
      body.querySelectorAll('.stage-tile').forEach(btn => {
        btn.addEventListener('click', () => {
          const n = Number(btn.dataset.st);
          if (n > unlocked) {
            window.SoundFX.wrong();
            toast(`🔒 先通关第 ${unlocked} 关就会自动解锁哦！（家长也可在右上角⚙️里一键全解锁）`);
            return;
          }
          window.SoundFX.turbo();
          launchMode(modeId, n);
        });
      });
    });
  }

  function renderStage() {
    if (activeMode) return;
    const root = $('stageRoot');
    if (currentTab === 'hub') renderHub(root);
    else if (currentTab === 'gacha') renderGachaWardrobe(root);
    else if (currentTab === 'english_cards') renderEnglishCards(root);
  }

  // ==================== 1. 三大刺激模式融合大厅 ====================
  function renderHub(root) {
    const state = window.GameStore.getState();
    const subjects = [
      { id: 'mix', label: '🌈 全科混搭' },
      { id: 'math', label: '🔢 数学(人教二上)' },
      { id: 'english', label: '🔤 零基础英语(听音)' },
      { id: 'chinese', label: '📖 语文(人教二上)' },
      { id: 'logic', label: '🧩 逻辑思维' }
    ];
    const hs = state.highScores || {};
    const curTheme = window.ThemesDB.THEMES[state.worldTheme] || window.ThemesDB.THEMES.pets;

    root.innerHTML = `
      <div class="hub-banner">
        <div>
          <h2>🔥 欢迎来到蛋仔方块大冒险！(v10)</h2>
          <p>三大 60 帧高能动作模式任意切换！赚金币抽五大主题盲盒，穿戴皮肤直接进跑酷和割草战场，电脑、普通手机和折叠屏进度实时同步！</p>
        </div>
        <div class="hero-avatar" id="heroEggyTap" style="cursor:pointer" title="点我打招呼">
          ${window.EggyAvatar.renderSVG(state.avatar, { mood: 'excited', animate: true })}
        </div>
      </div>

      <div class="subject-bar">
        <span class="subject-label">📚 战场题库：</span>
        ${subjects.map(s => `<button class="chip ${currentSubject === s.id ? 'active' : ''}" data-sub="${s.id}">${s.label}</button>`).join('')}
      </div>

      <div class="subject-bar">
        <span class="subject-label">🎨 战场主题风：</span>
        ${window.ThemesDB.THEME_LIST.map(t => `
          <button class="chip ${state.worldTheme === t.id ? 'active' : ''}" data-wtheme="${t.id}">${t.emoji} ${t.name}</button>
        `).join('')}
      </div>

      <div class="modes-grid">
        <article class="mode-portal mp-runner" data-mode="runner_3d">
          <div>
            <div class="mp-top">
              <span class="mp-tag">模式一 · 10 大地铁主题关卡</span>
              <span class="mp-icon">🚄</span>
            </div>
            <h3 class="mp-title">地铁蛋仔极速冲门</h3>
            <p class="mp-desc">3D 彩绘高铁车厢、金属铁轨、炫光悬浮滑板与磁铁！直接点下方 A/B/C 大卡片或滑屏撞破能量门，冲过终点拱门解锁 10 大主题站！</p>
            <div class="mp-highlights">
              <span class="mp-pill">🚄 立体高铁</span>
              <span class="mp-pill">🛹 悬浮滑板</span>
              <span class="mp-pill">🗺️ 10 大关卡</span>
            </div>
          </div>
          <div class="mp-cta">
            <span>🔓 已到第 ${(state.unlockedStages && state.unlockedStages.runner_3d) || 1}/10 关</span>
            <span>选关开跑 ➡️</span>
          </div>
        </article>

        <article class="mode-portal mp-survivor" data-mode="survivor_io">
          <div>
            <div class="mp-top">
              <span class="mp-tag">模式二 · 10 大魔王割草关卡</span>
              <span class="mp-icon">⚔️</span>
            </div>
            <h3 class="mp-title">弹壳蛋仔割草大乱斗</h3>
            <p class="mp-desc">广告级满屏爽快割草！摇杆走位躲避动画怪潮，捡全屏吸铁石和核弹清屏，升级秒答触发金色核爆进化，击碎 10 大关底魔王！</p>
            <div class="mp-highlights">
              <span class="mp-pill">🧲 全屏吸星</span>
              <span class="mp-pill">💣 核弹清屏</span>
              <span class="mp-pill">👹 10 大 Boss</span>
            </div>
          </div>
          <div class="mp-cta">
            <span>🔓 已到第 ${(state.unlockedStages && state.unlockedStages.survivor_io) || 1}/10 关</span>
            <span>选关割草 ➡️</span>
          </div>
        </article>

        <article class="mode-portal mp-voxel" data-mode="voxel_3d">
          <div>
            <div class="mp-top">
              <span class="mp-tag">模式三 · 5 大真 3D 立体岛屿</span>
              <span class="mp-icon">🧱</span>
            </div>
            <h3 class="mp-title">3D 像素方块大冒险</h3>
            <p class="mp-desc">高清 32px 立体像素世界！樱花树、湖水与冲天光柱，收集旋转 3D 水晶宝石、敲金色❓赢喷气背包、踩扁 3D 史莱姆，还能建 3D 城堡双端同步！</p>
            <div class="mp-highlights">
              <span class="mp-pill">🌸 高清 3D</span>
              <span class="mp-pill">💎 光柱寻宝</span>
              <span class="mp-pill">🚀 5 大岛屿</span>
            </div>
          </div>
          <div class="mp-cta">
            <span>🔓 已到第 ${(state.unlockedStages && state.unlockedStages.voxel_3d) || 1}/5 关</span>
            <span>选岛探险 ➡️</span>
          </div>
        </article>
      </div>`;

    root.querySelectorAll('[data-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.SoundFX.click();
        currentSubject = btn.dataset.sub;
        renderHub(root);
      });
    });

    root.querySelectorAll('[data-wtheme]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.wtheme;
        window.SoundFX.click();
        window.GameStore.commit(s => { s.worldTheme = tid; });
        window.GameStore.trackThemeLike(tid, 2);
        renderHub(root);
      });
    });

    root.querySelectorAll('[data-mode]').forEach(card => {
      card.addEventListener('click', () => {
        window.SoundFX.turbo();
        launchMode(card.dataset.mode);
      });
    });

    const tapEggy = root.querySelector('#heroEggyTap');
    if (tapEggy) {
      tapEggy.addEventListener('click', () => {
        window.SoundFX.hop();
        window.SoundFX.speak('Let us go! Ready, set, go!', 'en-US');
        toast('🥚 蛋仔斗志满满：“Ready, set, go!”');
      });
    }
  }

  // ==================== 2. 五大主题盲盒与蛋仔换装间 ====================
  function renderGachaWardrobe(root) {
    const state = window.GameStore.getState();
    const ownedSet = new Set(state.ownedWardrobe);
    const lockedItems = window.ThemesDB.WARDROBE.filter(w => !ownedSet.has(w.id));

    const slots = [
      { id: 'hat', label: '👑 头饰帽子' },
      { id: 'body', label: '🎨 蛋壳肤色' },
      { id: 'back', label: '🦋 翅膀道具' },
      { id: 'pet', label: '🐾 随身跟班' }
    ];
    const slotItems = window.ThemesDB.WARDROBE.filter(w => w.slot === wardrobeSlot);

    root.innerHTML = `
      <div class="gacha-layout">
        <section class="avatar-showcase">
          <div class="showcase-stage">${window.EggyAvatar.renderSVG(state.avatar, { mood: 'excited', animate: true })}</div>
          <h3 style="margin:0">${state.profile.name}</h3>
          <p style="margin:4px 0 0;font-size:12px;color:var(--ink-sub)">
            已解锁 <strong>${ownedSet.size}/${window.ThemesDB.WARDROBE.length}</strong> 件（穿好直接带进跑酷和割草模式！）
          </p>
          <div class="gacha-machine">
            <div style="font-size:30px">🎰</div>
            <strong>五大主题惊喜盲盒机</strong>
            <p style="margin:4px 0 10px;font-size:12px;color:var(--ink-sub)">
              ${lockedItems.length > 0 ? '30 🪙 拧一次，保底不重复，抽到立刻穿戴！' : '🎉 哇！五大主题全套皮肤都集齐啦！'}
            </p>
            <button class="btn btn-primary" id="btnPullGacha" style="width:100%">🎁 30 🪙 拧一次盲盒！</button>
          </div>
        </section>

        <section class="card">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${slots.map(s => `<button class="chip ${wardrobeSlot === s.id ? 'active' : ''}" data-slot="${s.id}">${s.label}</button>`).join('')}
          </div>
          <div class="wardrobe-grid">
            ${slotItems.map(item => {
              const owned = ownedSet.has(item.id);
              const equipped = state.avatar[item.slot] === item.id;
              const th = window.ThemesDB.THEMES[item.theme];
              const preview = item.slot === 'body'
                ? `<span style="display:inline-block;width:30px;height:30px;border-radius:50%;background:${item.color};border:3px solid #5C3A21"></span>`
                : `<span style="font-size:28px">${item.icon}</span>`;
              return `
                <button class="wardrobe-item ${equipped ? 'equipped' : ''} ${owned ? '' : 'locked'}" data-wid="${item.id}">
                  <span class="wi-rarity ${item.rarity}">${item.rarity}</span>
                  ${preview}
                  <strong style="font-size:12px">${item.name}</strong>
                  <span style="font-size:10px;color:var(--ink-sub)">${owned ? (equipped ? '✅ 穿戴中' : th.emoji + th.name.slice(0, 2)) : '🔒 盲盒解锁'}</span>
                </button>`;
            }).join('')}
          </div>
        </section>
      </div>`;

    root.querySelectorAll('[data-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.SoundFX.click();
        wardrobeSlot = btn.dataset.slot;
        renderGachaWardrobe(root);
      });
    });

    root.querySelectorAll('[data-wid]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = window.ThemesDB.getWardrobeItem(btn.dataset.wid);
        if (!item) return;
        if (!ownedSet.has(item.id)) {
          window.SoundFX.wrong();
          toast('🔒 快去跑酷/割草赚金币拧盲盒解锁吧！');
          return;
        }
        window.SoundFX.hop();
        window.GameStore.commit(s => { s.avatar[item.slot] = item.id; });
        window.GameStore.trackThemeLike(item.theme, 2);
        renderGachaWardrobe(root);
      });
    });

    root.querySelector('#btnPullGacha').addEventListener('click', () => {
      const cur = window.GameStore.getState();
      if (cur.coins < 30) {
        window.SoundFX.wrong();
        toast('🪙 金币还不够 30 枚，去跑酷或割草玩 1 分钟就赚够啦！');
        return;
      }
      window.SoundFX.gacha();
      const remain = window.ThemesDB.WARDROBE.filter(w => !cur.ownedWardrobe.includes(w.id));
      if (remain.length > 0) {
        const prize = remain[Math.floor(Math.random() * remain.length)];
        const th = window.ThemesDB.THEMES[prize.theme];
        window.GameStore.commit(s => {
          s.coins -= 30;
          s.ownedWardrobe.push(prize.id);
          s.avatar[prize.slot] = prize.id;
        });
        window.GameStore.trackThemeLike(prize.theme, 2);
        openModal('🎉 盲盒开启大惊喜！', `
          <div style="text-align:center;padding:10px">
            <div style="font-size:62px">${prize.slot === 'body' ? '🥚' : prize.icon}</div>
            <h2 style="margin:8px 0">${prize.name}</h2>
            <p><span class="q-tag">${th.emoji} ${th.name}</span> <span class="q-tag q-tag-review">${prize.rarity}</span></p>
            <p style="color:var(--ink-sub)">已自动穿戴！马上进跑酷和割草战场秀一下！</p>
            <button class="btn btn-primary" id="btnClosePrize">✨ 太棒啦！</button>
          </div>`, body => {
          body.querySelector('#btnClosePrize').addEventListener('click', closeModal);
        });
      } else {
        window.GameStore.commit(s => { s.coins -= 30; s.stars += 3; });
        toast('🎁 全皮肤已集齐！奖励 +3 能量星星！');
      }
      renderGachaWardrobe(root);
    });
  }

  // ==================== 3. 零基础英语磨耳朵点读墙 ====================
  function renderEnglishCards(root) {
    const words = window.CurriculumDB.ENGLISH_WORDS;
    const cats = ['全部', ...Array.from(new Set(words.map(w => w.cat)))];
    const list = enCatFilter === '全部' ? words : words.filter(w => w.cat === enCatFilter);

    root.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <strong style="font-size:17px">🔊 零基础英语点读墙（点图听发音，再去冲门跑酷实战！）</strong>
            <p style="margin:4px 0 0;font-size:12.5px;color:var(--ink-sub)">听熟之后切到“零基础英语”跑酷，边狂奔边听声音撞大门，记忆超深刻！</p>
          </div>
          <button class="btn btn-sm btn-primary" id="btnRunEnNow">🏃 去玩英语极速冲门跑酷</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
          ${cats.map(c => `<button class="chip ${enCatFilter === c ? 'active' : ''}" data-encat="${c}">${c}</button>`).join('')}
        </div>
      </div>

      <div class="en-cards-grid">
        ${list.map(w => `
          <button class="en-card" data-word="${w.word}">
            <div class="en-emoji">${w.emoji}</div>
            <div class="en-word">${w.word}</div>
            <div class="en-cn">${w.cn}</div>
          </button>`).join('')}
      </div>`;

    root.querySelectorAll('[data-encat]').forEach(btn => {
      btn.addEventListener('click', () => { window.SoundFX.click(); enCatFilter = btn.dataset.encat; renderEnglishCards(root); });
    });
    root.querySelectorAll('.en-card').forEach(card => {
      card.addEventListener('click', () => {
        card.classList.add('speaking');
        window.SoundFX.speak(card.dataset.word, 'en-US');
        setTimeout(() => card.classList.remove('speaking'), 650);
      });
    });
    root.querySelector('#btnRunEnNow').addEventListener('click', () => {
      currentSubject = 'english';
      launchMode('runner_3d');
    });
  }

  // ==================== 4. 手机扫码与双端同步弹窗 ====================
  async function openPhoneSyncModal() {
    let info = null;
    try {
      const res = await fetch('/api/info', { cache: 'no-store' });
      if (res.ok) info = await res.json();
    } catch (e) {}

    const currentUrl = (info && info.primaryUrl) ? info.primaryUrl : window.location.href;
    const isLocalFile = window.location.protocol === 'file:';
    const relayCode = window.GameStore.exportRelayCode();

    openModal('📱 手机（普通屏/折叠屏）扫码双端同步', `
      <div class="qr-box">
        ${isLocalFile ? `
          <p style="color:#B45309;font-weight:800;margin:0">请先双击文件夹里的 <code>启动游戏.bat</code> 再扫码！</p>
        ` : `
          <strong>家里同一 Wi-Fi 扫一扫直接开玩（实时自动同步）</strong>
          <canvas id="lanQrCanvas" width="180" height="180" style="border-radius:12px;border:4px solid #FFF;box-shadow:0 4px 12px rgba(0,0,0,0.1)"></canvas>
          <div style="font-size:13px;word-break:break-all;background:#FFF;padding:6px 10px;border-radius:10px;border:1px solid #FFE0C7">
            <strong>${currentUrl}</strong>
          </div>
          <div style="font-size:12px;color:#166534;background:#DCFCE7;padding:6px 10px;border-radius:10px">
            ✅ 跑酷纪录、盲盒皮肤、3D城堡和错题本全部自动互通！手机浏览器点“添加到主屏幕”可全屏畅玩。
          </div>
        `}
      </div>
      <div style="margin-top:14px;border-top:2px dashed #FFE2C8;padding-top:12px">
        <strong>离线接力同步码（断网兜底）</strong>
        <div style="display:flex;gap:8px;margin:8px 0">
          <button class="btn btn-sm btn-blue" id="btnCopyRelay">📋 复制本机接力码</button>
          <button class="btn btn-sm btn-soft" id="btnManualPull">🔄 刷新云端/局域网存档</button>
        </div>
        <div class="form-field"><textarea id="relayInput" rows="2" placeholder="粘贴另一台设备的接力码点下方导入..."></textarea></div>
        <button class="btn btn-sm btn-green" id="btnImportRelay">📥 导入接力码</button>
      </div>`, body => {
      const canvas = body.querySelector('#lanQrCanvas');
      if (canvas && !isLocalFile) window.MiniQR.drawToCanvas(canvas, currentUrl, 180);
      body.querySelector('#btnCopyRelay').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(relayCode); toast('✅ 接力码已复制！'); }
        catch (e) { body.querySelector('#relayInput').value = relayCode; toast('已填入输入框，长按复制即可'); }
      });
      body.querySelector('#btnManualPull').addEventListener('click', async () => {
        const ok = await window.GameStore.pullRemote();
        toast(ok ? '✅ 已同步最新存档！' : 'ℹ️ 当前暂无更新');
        renderStage();
      });
      body.querySelector('#btnImportRelay').addEventListener('click', () => {
        try { window.GameStore.importRelayCode(body.querySelector('#relayInput').value); toast('🎉 导入成功！'); closeModal(); renderStage(); }
        catch (err) { toast('❌ ' + err.message); }
      });
    });
  }

  // ==================== 5. 家长洞察看板（三模式热度对比 + 云同步 + 难度/护眼） ====================
  function openParentGate() {
    const a = 12 + Math.floor(Math.random() * 8);
    const b = 6 + Math.floor(Math.random() * 4);
    const ans = a * b;
    openModal('⚙️ 家长专区（口算解锁）', `
      <div style="text-align:center;font-size:26px;font-weight:900;margin:10px 0;color:#C2410C">${a} × ${b} = ?</div>
      <div class="form-field"><input type="number" id="parentGateInput" placeholder="输入结果解锁家长看板" inputmode="numeric" /></div>
      <button class="btn btn-primary" id="btnUnlockParent" style="width:100%">🔓 进入家长看板</button>
    `, body => {
      const inp = body.querySelector('#parentGateInput');
      const go = () => {
        if (Number(inp.value) === ans) openParentDashboard('insights');
        else { window.SoundFX.wrong(); toast('答案不对哦～'); }
      };
      body.querySelector('#btnUnlockParent').addEventListener('click', go);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      setTimeout(() => inp.focus(), 100);
    });
  }

  function openParentDashboard(activeSubTab = 'insights') {
    const state = window.GameStore.getState();
    const syncCfg = window.GameStore.getSyncConfig();

    const gameList = Object.values(state.analytics.games).sort((a, b) => (b.seconds + b.plays * 30) - (a.seconds + a.plays * 30));
    const maxGameW = Math.max(1, ...gameList.map(g => g.seconds + g.plays * 30));

    const themeList = window.ThemesDB.THEME_LIST
      .map(t => ({ ...t, score: state.analytics.themeScore[t.id] || 0 }))
      .sort((a, b) => b.score - a.score);
    const maxTheme = Math.max(1, ...themeList.map(t => t.score));

    const subLabels = { math: '🔢 数学(人教二上)', english: '🔤 英语启蒙', chinese: '📖 语文(人教二上)', logic: '🧩 逻辑思维' };
    const subRows = Object.keys(subLabels).map(k => {
      const s = state.analytics.subjects[k] || { right: 0, wrong: 0 };
      const tot = s.right + s.wrong;
      const pct = tot ? Math.round((s.right / tot) * 100) : 0;
      return `
        <div class="stat-bar-row">
          <div class="stat-bar-head"><span>${subLabels[k]}</span><span>${tot ? `正确率 ${pct}%（对${s.right}/错${s.wrong}）` : '暂未作答'}</span></div>
          <div class="stat-bar-bg"><div class="stat-bar-fg" style="width:${pct}%"></div></div>
        </div>`;
    }).join('');

    const wrongRows = state.analytics.wrongPool.length
      ? state.analytics.wrongPool.slice(0, 10).map(w => `
          <div style="background:#FFF8F0;border:1px solid #FFE0C7;border-radius:12px;padding:8px 10px;margin-bottom:7px;font-size:12.5px">
            <div><span class="q-tag">${w.tag || w.subject}</span> <strong>${w.q}</strong></div>
            <div style="color:#166534;margin-top:2px">✅ 正解：${w.options[w.ans]} ${w.tip ? '｜ ' + w.tip : ''}</div>
          </div>`).join('')
      : '<p style="color:var(--ink-sub)">错题本目前为空！答错的题会在后续冲门/升级时悄悄穿插复习，答对后自动移出。</p>';

    const insightsHtml = `
      <div style="background:#FFF7EC;border-radius:14px;padding:11px;margin-bottom:12px">
        <strong>🎯 三大模式试水风向标（帮您决定下册重点）</strong>
        <p style="margin:4px 0 0;font-size:12.5px;color:var(--ink-sub)">
          当前最爱模式：<strong>${gameList[0].plays > 0 ? gameList[0].name : '等待试玩'}</strong> ｜
          最爱主题：<strong>${themeList[0].emoji} ${themeList[0].name}</strong>
        </p>
      </div>
      <h4 style="margin:8px 0">1. 三大模式游玩热度</h4>
      ${gameList.map(g => {
        const w = g.seconds + g.plays * 30;
        return `
          <div class="stat-bar-row">
            <div class="stat-bar-head"><span>${g.name}</span><span>玩过 ${g.plays} 次 · ${(g.seconds / 60).toFixed(1)} 分钟</span></div>
            <div class="stat-bar-bg"><div class="stat-bar-fg" style="width:${Math.round((w / maxGameW) * 100)}%"></div></div>
          </div>`;
      }).join('')}
      <h4 style="margin:12px 0 8px">2. 五大主题喜爱度</h4>
      ${themeList.map(t => `
        <div class="stat-bar-row">
          <div class="stat-bar-head"><span>${t.emoji} ${t.name}</span><span>喜爱指数 ${t.score}</span></div>
          <div class="stat-bar-bg"><div class="stat-bar-fg" style="width:${Math.round((t.score / maxTheme) * 100)}%;background:${t.color}"></div></div>
        </div>`).join('')}
      <h4 style="margin:12px 0 8px">3. 学科正确率</h4>
      ${subRows}
      <h4 style="margin:12px 0 8px">4. 自动错题本（${state.analytics.wrongPool.length} 题）</h4>
      ${wrongRows}`;

    const cloudHtml = `
      <div class="form-field">
        <label>同步方式</label>
        <select id="cfgSyncMode">
          <option value="auto" ${syncCfg.mode === 'auto' ? 'selected' : ''}>🏠 家里局域网/同源服务器自动同步（推荐）</option>
          <option value="github" ${syncCfg.mode === 'github' ? 'selected' : ''}>🐙 GitHub 私有 Gist 免费云同步（出门5G可用）</option>
          <option value="custom" ${syncCfg.mode === 'custom' ? 'selected' : ''}>☁️ 阿里云/自建服务器地址</option>
          <option value="local" ${syncCfg.mode === 'local' ? 'selected' : ''}>📴 仅本机离线</option>
        </select>
      </div>
      <div class="form-field"><label>GitHub Token (仅需勾选 gist 权限)</label><input type="password" id="cfgGhToken" value="${syncCfg.githubToken || ''}" placeholder="ghp_xxx" /></div>
      <div class="form-field"><label>GitHub Gist ID（首次留空自动建，手机填同一ID）</label><input type="text" id="cfgGhGist" value="${syncCfg.githubGistId || ''}" placeholder="自动生成" /></div>
      <div class="form-field"><label>阿里云服务器网址（如有 ECS 跑 node server.js）</label><input type="url" id="cfgCustomUrl" value="${syncCfg.customApiUrl || ''}" placeholder="http://你的IP:8765" /></div>
      <button class="btn btn-primary" id="btnSaveCloud" style="width:100%">💾 保存并立即测试同步</button>`;

    const settingsHtml = `
      <div class="form-field"><label>孩子昵称</label><input type="text" id="setChildName" value="${state.profile.name || ''}" maxlength="12" /></div>
      <div class="form-field">
        <label>模式一：跑酷冲门速度</label>
        <select id="setRunSpeed">
          <option value="chill" ${state.settings.runnerSpeed === 'chill' ? 'selected' : ''}>🐢 轻松上手（看题更从容）</option>
          <option value="normal" ${(state.settings.runnerSpeed || 'normal') === 'normal' ? 'selected' : ''}>🏃 标准刺激（推荐）</option>
          <option value="turbo" ${state.settings.runnerSpeed === 'turbo' ? 'selected' : ''}>⚡ 极速狂飙（大神挑战）</option>
        </select>
      </div>
      <div class="form-field">
        <label>英语朗读语速</label>
        <select id="setSpeechRate">
          <option value="0.7" ${state.settings.speechRate <= 0.72 ? 'selected' : ''}>0.7x 慢速清晰</option>
          <option value="0.85" ${state.settings.speechRate > 0.72 && state.settings.speechRate < 0.95 ? 'selected' : ''}>0.85x 舒适自然</option>
          <option value="1.0" ${state.settings.speechRate >= 0.95 ? 'selected' : ''}>1.0x 常速</option>
        </select>
      </div>
      <div class="form-field">
        <label>护眼休息提醒</label>
        <select id="setEyeCare">
          <option value="15" ${state.settings.eyeCareMinutes === 15 ? 'selected' : ''}>每 15 分钟提醒</option>
          <option value="20" ${state.settings.eyeCareMinutes === 20 ? 'selected' : ''}>每 20 分钟提醒（推荐）</option>
          <option value="30" ${state.settings.eyeCareMinutes === 30 ? 'selected' : ''}>每 30 分钟提醒</option>
          <option value="0" ${state.settings.eyeCareMinutes === 0 ? 'selected' : ''}>关闭提醒</option>
        </select>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn btn-green" id="btnSaveSettings">✅ 保存设置</button>
        <button class="btn btn-blue" id="btnUnlockAllStages">🔓 一键解锁全 25 关体验</button>
        <button class="btn btn-soft" id="btnGiftCoins">🎁 奖励 60 金币</button>
        <button class="btn btn-soft" id="btnResetAll" style="color:#DC2626">🗑️ 重置全部存档</button>
      </div>`;

    openModal('👨‍👩‍👧 家长洞察与同步中心', `
      <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px">
        <button class="chip ${activeSubTab === 'insights' ? 'active' : ''}" data-ptab="insights">📊 三模式热度与学情</button>
        <button class="chip ${activeSubTab === 'cloud' ? 'active' : ''}" data-ptab="cloud">☁️ 云端同步</button>
        <button class="chip ${activeSubTab === 'settings' ? 'active' : ''}" data-ptab="settings">🛡️ 速度与护眼</button>
      </div>
      ${activeSubTab === 'insights' ? insightsHtml : (activeSubTab === 'cloud' ? cloudHtml : settingsHtml)}
    `, body => {
      body.querySelectorAll('[data-ptab]').forEach(btn => {
        btn.addEventListener('click', () => openParentDashboard(btn.dataset.ptab));
      });
      const saveCloudBtn = body.querySelector('#btnSaveCloud');
      if (saveCloudBtn) {
        saveCloudBtn.addEventListener('click', async () => {
          window.GameStore.saveSyncConfig({
            mode: body.querySelector('#cfgSyncMode').value,
            githubToken: body.querySelector('#cfgGhToken').value.trim(),
            githubGistId: body.querySelector('#cfgGhGist').value.trim(),
            customApiUrl: body.querySelector('#cfgCustomUrl').value.trim()
          });
          toast('⏳ 正在连接测试...');
          const ok = await window.GameStore.pushRemote(false);
          toast(ok ? '🎉 云端同步成功！' : '⚠️ 连接失败，请检查 Token/网址或网络');
          if (ok) openParentDashboard('cloud');
        });
      }
      const saveSetBtn = body.querySelector('#btnSaveSettings');
      if (saveSetBtn) {
        saveSetBtn.addEventListener('click', () => {
          window.GameStore.commit(s => {
            s.profile.name = body.querySelector('#setChildName').value.trim() || '小甜心蛋仔';
            s.settings.runnerSpeed = body.querySelector('#setRunSpeed').value;
            s.settings.speechRate = Number(body.querySelector('#setSpeechRate').value);
            s.settings.eyeCareMinutes = Number(body.querySelector('#setEyeCare').value);
          });
          setupEyeCareTimer();
          toast('✅ 设置已保存并同步！');
          closeModal();
          renderStage();
        });
      }
      const unlockBtn = body.querySelector('#btnUnlockAllStages');
      if (unlockBtn) unlockBtn.addEventListener('click', () => {
        window.GameStore.commit(s => {
          s.unlockedStages = { runner_3d: 10, survivor_io: 10, voxel_3d: 5 };
        });
        window.SoundFX.win();
        toast('🔓 已解锁全部 25 个关卡！任意地图随时畅玩！');
        renderStage();
      });
      const giftBtn = body.querySelector('#btnGiftCoins');
      if (giftBtn) giftBtn.addEventListener('click', () => { window.GameStore.grantReward({ coins: 60 }); window.SoundFX.gacha(); toast('🎁 已奖励 60 金币！'); });
      const resetBtn = body.querySelector('#btnResetAll');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (!window.confirm('确定清空全部装扮、3D建筑和学习记录吗？')) return;
          window.GameStore.resetAll();
          toast('已重置存档');
          closeModal();
          renderStage();
        });
      }
    });
  }

  function setupEyeCareTimer() {
    if (eyeCareTimer) clearInterval(eyeCareTimer);
    const mins = window.GameStore.getState().settings.eyeCareMinutes;
    if (!mins || mins <= 0) return;
    eyeCareTimer = setInterval(() => {
      openModal('👀 小眼睛休息一下吧！', `
        <div style="text-align:center;padding:10px">
          <div style="font-size:52px">🌿</div>
          <h3>已经畅玩 ${mins} 分钟啦！</h3>
          <p style="color:var(--ink-sub)">站起来远眺窗外 20 秒、喝口水再回来继续冒险哦！</p>
          <button class="btn btn-green" id="btnEyeDone">✅ 休息好了继续冲！</button>
        </div>`, body => {
        body.querySelector('#btnEyeDone').addEventListener('click', closeModal);
      });
    }, mins * 60 * 1000);
  }

  function init() {
    window.GameStore.subscribe(syncHud);
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => { window.SoundFX.click(); switchTab(btn.dataset.tab); });
    });
    $('miniAvatarSlot').addEventListener('click', () => { window.SoundFX.hop(); switchTab('gacha'); });
    $('btnFullscreen').addEventListener('click', () => {
      window.SoundFX.click();
      toggleFullscreen(false);
    });
    $('btnInstallApp').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch (e) {}
      deferredInstallPrompt = null;
      $('btnInstallApp').classList.add('hidden');
    });
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('btnInstallApp').classList.remove('hidden');
    });
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    if ($('btnBgm')) {
      $('btnBgm').addEventListener('click', () => {
        window.SoundFX.unlock();
        window.GameStore.commit(s => { s.settings.bgmMuted = !s.settings.bgmMuted; });
        toast(window.GameStore.getState().settings.bgmMuted ? '🔕 已关闭背景音乐（保留英语朗读与音效）' : '🎵 已开启热血动感背景音乐！');
      });
    }
    $('btnSound').addEventListener('click', () => {
      window.SoundFX.unlock();
      window.GameStore.commit(s => { s.settings.muted = !s.settings.muted; });
      if (!window.GameStore.getState().settings.muted) window.SoundFX.click();
    });
    $('btnPhoneSync').addEventListener('click', () => { window.SoundFX.click(); openPhoneSyncModal(); });
    $('btnParent').addEventListener('click', () => { window.SoundFX.click(); openParentGate(); });
    $('modalClose').addEventListener('click', closeModal);
    $('modalBackdrop').addEventListener('click', e => { if (e.target === $('modalBackdrop')) closeModal(); });

    syncHud();
    renderStage();
    setupEyeCareTimer();
    window.SoundFX.playBgm('lobby');
    window.GameStore.pullRemote().then(ok => { if (ok) renderStage(); });
  }

  window.addEventListener('DOMContentLoaded', init);
  return { toast, switchTab, launchMode, closeModal, toggleFullscreen };
})();
