// 存档、多端实时同步（局域网自动同步 + GitHub 私有 Gist 云同步 + 离线接力码）+ 三模式统计与3D世界保存
window.GameStore = (function () {
  const LOCAL_KEY = 'eggcraft_academy_save_v2';
  const SYNC_CFG_KEY = 'eggcraft_sync_cfg_v1';

  function createDefaultState() {
    return {
      version: 2,
      updatedAt: Date.now(),
      profile: {
        name: '小甜心蛋仔',
        grade: '人教版二年级上册'
      },
      coins: 150,
      stars: 0,
      worldTheme: 'pets',
      avatar: {
        body: 'body_cream',
        hat: 'hat_cat',
        back: 'back_wings',
        pet: 'pet_kitty'
      },
      ownedWardrobe: [...window.ThemesDB.getStarterWardrobeIds(), 'back_wings'],
      inventory: window.ThemesDB.getStarterInventory(),
      // 三大刺激模式最高记录与已解锁关卡
      highScores: {
        runner_3d: 0,
        survivor_io: 0,
        voxel_3d: 0
      },
      unlockedStages: {
        runner_3d: 1,
        survivor_io: 1,
        voxel_3d: 1
      },
      // 3D 方块世界 5 座岛屿各自独立的自定义建造存档（双端自动同步！）
      voxels3d: {},
      voxels3dByStage: {},
      settings: {
        muted: false,
        bgmMuted: false,
        speechRate: 0.85,
        runnerSpeed: 'normal', // 'chill' | 'normal' | 'turbo'
        eyeCareMinutes: 20
      },
      analytics: {
        games: {
          runner_3d: { name: '🏃 极速冲门跑酷', plays: 0, seconds: 0 },
          survivor_io: { name: '⚔️ 魔法割草大乱斗', plays: 0, seconds: 0 },
          voxel_3d: { name: '🧱 3D方块大冒险', plays: 0, seconds: 0 },
          gacha_dress: { name: '🎁 盲盒与换装', plays: 0, seconds: 0 }
        },
        themeScore: {
          pets: 1,
          princess: 0,
          dino: 0,
          space: 0,
          candy: 0
        },
        subjects: {
          math: { right: 0, wrong: 0 },
          chinese: { right: 0, wrong: 0 },
          english: { right: 0, wrong: 0 },
          logic: { right: 0, wrong: 0 }
        },
        wrongPool: []
      }
    };
  }

  let state = null;
  let syncConfig = loadSyncConfig();
  let syncStatus = { mode: 'local', text: '本机存档已就绪', ok: true, lastSync: null };
  let listeners = [];
  let syncTimer = null;
  let activeActivity = null;
  let activeStartMs = 0;

  function loadSyncConfig() {
    try {
      const raw = localStorage.getItem(SYNC_CFG_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { mode: 'auto', githubToken: '', githubGistId: '', customApiUrl: '' };
  }

  function saveSyncConfig(nextCfg) {
    syncConfig = Object.assign({}, syncConfig, nextCfg);
    try { localStorage.setItem(SYNC_CFG_KEY, JSON.stringify(syncConfig)); } catch (e) {}
    notify();
  }

  function ensureStructure(loaded) {
    const def = createDefaultState();
    if (!loaded || typeof loaded !== 'object') return def;
    const merged = Object.assign({}, def, loaded);
    merged.profile = Object.assign({}, def.profile, loaded.profile);
    merged.avatar = Object.assign({}, def.avatar, loaded.avatar);
    merged.settings = Object.assign({}, def.settings, loaded.settings);
    merged.highScores = Object.assign({}, def.highScores, loaded.highScores || {});
    merged.unlockedStages = Object.assign({}, def.unlockedStages, loaded.unlockedStages || {});
    merged.inventory = Object.assign({}, def.inventory, loaded.inventory);
    merged.voxels3d = Object.assign({}, loaded.voxels3d || {});
    merged.voxels3dByStage = Object.assign({}, loaded.voxels3dByStage || {});
    // 兼容迁移：把早期第 1 关的 voxels3d 无缝保留到第 1 岛存档里
    if (Object.keys(merged.voxels3d).length > 0 && !merged.voxels3dByStage['1']) {
      merged.voxels3dByStage['1'] = Object.assign({}, merged.voxels3d);
    }
    merged.ownedWardrobe = Array.from(new Set([...def.ownedWardrobe, ...(loaded.ownedWardrobe || [])]));
    merged.analytics = Object.assign({}, def.analytics, loaded.analytics || {});
    merged.analytics.games = Object.assign({}, def.analytics.games, (loaded.analytics && loaded.analytics.games) || {});
    // 确保保留核心三大模式键
    ['runner_3d', 'survivor_io', 'voxel_3d', 'gacha_dress'].forEach(k => {
      if (!merged.analytics.games[k]) merged.analytics.games[k] = def.analytics.games[k];
    });
    merged.analytics.themeScore = Object.assign({}, def.analytics.themeScore, (loaded.analytics && loaded.analytics.themeScore) || {});
    merged.analytics.subjects = Object.assign({}, def.analytics.subjects, (loaded.analytics && loaded.analytics.subjects) || {});
    if (!Array.isArray(merged.analytics.wrongPool)) merged.analytics.wrongPool = [];
    // 自动清洗早期版本残留的“缺少小闹钟图”坏错题
    merged.analytics.wrongPool = merged.analytics.wrongPool.filter(w =>
      !(w && typeof w.q === 'string' && w.q.includes('闹钟') && !w.visualHtml)
    );
    return merged;
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) return ensureStructure(JSON.parse(raw));
    } catch (e) {}
    return createDefaultState();
  }

  function persistLocal() {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function notify() {
    listeners.forEach(fn => { try { fn(state, syncStatus); } catch (e) {} });
  }

  function scheduleRemotePush() {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { pushRemote().catch(() => {}); }, 800);
  }

  function setSyncStatus(mode, text, ok = true) {
    syncStatus = { mode, text, ok, lastSync: Date.now() };
    notify();
  }

  function isHttpHosted() {
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  async function pullRemote() {
    if (syncConfig.mode === 'github' && syncConfig.githubToken && syncConfig.githubGistId) {
      try {
        const res = await fetch(`https://api.github.com/gists/${syncConfig.githubGistId}`, {
          headers: { Authorization: `token ${syncConfig.githubToken}`, Accept: 'application/vnd.github+json' }
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const gist = await res.json();
        const file = gist.files && gist.files['eggcraft_save.json'];
        if (file && file.content) {
          const remote = ensureStructure(JSON.parse(file.content));
          if ((remote.updatedAt || 0) > (state.updatedAt || 0)) {
            state = remote;
            persistLocal();
          }
        }
        setSyncStatus('github', 'GitHub 云端已同步', true);
        return true;
      } catch (err) {
        setSyncStatus('github', 'GitHub 连接波动（已存本机）', false);
        return false;
      }
    }

    const endpoint = (syncConfig.mode === 'custom' && syncConfig.customApiUrl)
      ? syncConfig.customApiUrl.replace(/\/$/, '') + '/api/save'
      : (isHttpHosted() && syncConfig.mode !== 'local' ? '/api/save' : '');

    if (!endpoint) {
      setSyncStatus('local', '离线单机模式', true);
      return false;
    }

    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (!res.ok) throw new Error('No API');
      const json = await res.json();
      if (json && json.ok) {
        if (json.data && (json.data.updatedAt || 0) > (state.updatedAt || 0)) {
          state = ensureStructure(json.data);
          persistLocal();
        } else if (!json.data) {
          await pushRemote();
        }
        setSyncStatus(syncConfig.mode === 'custom' ? 'custom' : 'lan',
          syncConfig.mode === 'custom' ? '云服务器已同步' : '双端已实时同步', true);
        return true;
      }
    } catch (err) {
      setSyncStatus('local', '单机模式', true);
    }
    return false;
  }

  async function pushRemote(force = false) {
    if (syncConfig.mode === 'github' && syncConfig.githubToken) {
      try {
        const headers = {
          Authorization: `token ${syncConfig.githubToken}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json'
        };
        const payload = {
          description: 'EggCraft Academy Save Data',
          public: false,
          files: { 'eggcraft_save.json': { content: JSON.stringify(state, null, 2) } }
        };
        const url = syncConfig.githubGistId
          ? `https://api.github.com/gists/${syncConfig.githubGistId}`
          : 'https://api.github.com/gists';
        const method = syncConfig.githubGistId ? 'PATCH' : 'POST';
        const res = await fetch(url, { method, headers, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (data.id && data.id !== syncConfig.githubGistId) saveSyncConfig({ githubGistId: data.id });
        setSyncStatus('github', 'GitHub 云端已保存', true);
        return true;
      } catch (err) {
        setSyncStatus('github', 'GitHub 保存失败（已存本机）', false);
        return false;
      }
    }

    const endpoint = (syncConfig.mode === 'custom' && syncConfig.customApiUrl)
      ? syncConfig.customApiUrl.replace(/\/$/, '') + '/api/save'
      : (isHttpHosted() && syncConfig.mode !== 'local' ? '/api/save' : '');

    if (!endpoint) return false;
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: state, force })
      });
      if (!res.ok) throw new Error('POST failed');
      const json = await res.json();
      if (json && json.newerOnServer && json.data) {
        state = ensureStructure(json.data);
        persistLocal();
      }
      setSyncStatus(syncConfig.mode === 'custom' ? 'custom' : 'lan',
        syncConfig.mode === 'custom' ? '云服务器已同步' : '双端已实时同步', true);
      return true;
    } catch (err) {
      return false;
    }
  }

  function commit(mutateFn) {
    if (typeof mutateFn === 'function') mutateFn(state);
    state.updatedAt = Date.now();
    persistLocal();
    notify();
    scheduleRemotePush();
  }

  function exportRelayCode() {
    const bytes = new TextEncoder().encode(JSON.stringify(state));
    let bin = '';
    bytes.forEach(b => (bin += String.fromCharCode(b)));
    return 'EGGCRAFT2:' + btoa(bin);
  }

  function importRelayCode(code) {
    const trimmed = String(code || '').trim();
    if (!trimmed.startsWith('EGGCRAFT2:') && !trimmed.startsWith('EGGCRAFT1:')) {
      throw new Error('接力码格式不对，请完整复制接力码内容');
    }
    const b64 = trimmed.slice(trimmed.indexOf(':') + 1);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = ensureStructure(JSON.parse(new TextDecoder().decode(bytes)));
    parsed.updatedAt = Date.now();
    state = parsed;
    persistLocal();
    notify();
    pushRemote(true).catch(() => {});
    return state;
  }

  function flushActivityTime() {
    if (!activeActivity || !activeStartMs) return;
    const elapsed = Math.round((Date.now() - activeStartMs) / 1000);
    activeStartMs = Date.now();
    if (elapsed >= 2 && elapsed < 3600) {
      commit(s => {
        if (s.analytics.games[activeActivity]) s.analytics.games[activeActivity].seconds += elapsed;
      });
    }
  }

  state = loadLocal();

  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      pullRemote();
      activeStartMs = Date.now();
    } else {
      flushActivityTime();
    }
  });
  window.addEventListener('focus', () => { pullRemote(); });

  return {
    getState() { return state; },
    getSyncConfig() { return syncConfig; },
    getSyncStatus() { return syncStatus; },
    saveSyncConfig,
    subscribe(fn) {
      listeners.push(fn);
      return () => { listeners = listeners.filter(x => x !== fn); };
    },
    commit,
    pullRemote,
    pushRemote,
    exportRelayCode,
    importRelayCode,
    resetAll() {
      state = createDefaultState();
      persistLocal();
      notify();
      pushRemote(true).catch(() => {});
    },
    startActivity(gameId) {
      flushActivityTime();
      activeActivity = gameId;
      activeStartMs = Date.now();
      if (gameId && state.analytics.games[gameId]) {
        commit(s => { s.analytics.games[gameId].plays += 1; });
      }
    },
    stopActivity() {
      flushActivityTime();
      activeActivity = null;
      activeStartMs = 0;
    },
    updateHighScore(modeId, score) {
      if (score > (state.highScores[modeId] || 0)) {
        commit(s => { s.highScores[modeId] = Math.floor(score); });
        return true;
      }
      return false;
    },
    unlockNextStage(modeId, nextStage, maxStage = 10) {
      const clamped = Math.min(maxStage, Math.max(1, nextStage));
      if (clamped > (state.unlockedStages[modeId] || 1)) {
        commit(s => { s.unlockedStages[modeId] = clamped; });
        return true;
      }
      return false;
    },
    trackThemeLike(themeId, points = 1) {
      if (!themeId || !state.analytics.themeScore.hasOwnProperty(themeId)) return;
      commit(s => { s.analytics.themeScore[themeId] = (s.analytics.themeScore[themeId] || 0) + points; });
    },
    recordAnswer(question, isRight) {
      const sub = question && question.subject;
      commit(s => {
        if (sub && s.analytics.subjects[sub]) {
          if (isRight) s.analytics.subjects[sub].right += 1;
          else s.analytics.subjects[sub].wrong += 1;
        }
        if (!isRight && question && question.q) {
          const exists = s.analytics.wrongPool.find(w => w.q === question.q);
          if (!exists) {
            s.analytics.wrongPool.unshift({
              subject: sub || 'math',
              tag: question.tag || '',
              q: question.q,
              visualHtml: question.visualHtml || '',
              options: question.options,
              ans: question.ans,
              tip: question.tip || '',
              speakText: question.speakText || '',
              speakLang: question.speakLang || '',
              time: Date.now()
            });
            if (s.analytics.wrongPool.length > 25) s.analytics.wrongPool.pop();
          }
        } else if (isRight && question && question.isReview) {
          s.analytics.wrongPool = s.analytics.wrongPool.filter(w => w.q !== question.q);
        }
      });
    },
    grantReward({ coins = 0, stars = 0, blocks = {} }) {
      commit(s => {
        s.coins += coins;
        s.stars += stars;
        Object.keys(blocks).forEach(bid => {
          s.inventory[bid] = (s.inventory[bid] || 0) + blocks[bid];
        });
      });
    }
  };
})();
