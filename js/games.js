// 四大热门试水小游戏引擎：
// 1. 蛋仔踏板大逃杀 (eggy_rush)
// 2. 像素挖矿大冒险 (pixel_mine)
// 3. 萌宠消消乐 (match_pop)
// 4. 神探逻辑密室 (logic_room)
window.MiniGames = (function () {
  let timers = [];
  let keyHandler = null;

  function cleanup() {
    timers.forEach(id => {
      clearInterval(id);
      clearTimeout(id);
    });
    timers = [];
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
  }

  function addTimeout(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function addInterval(fn, ms) {
    const id = setInterval(fn, ms);
    timers.push(id);
    return id;
  }

  function pickRandomBlockDrop(count = 1) {
    const blocks = window.ThemesDB.BLOCKS;
    const drop = {};
    for (let i = 0; i < count; i++) {
      const b = blocks[Math.floor(Math.random() * blocks.length)];
      drop[b.id] = (drop[b.id] || 0) + 1;
    }
    return drop;
  }

  function formatBlockDropText(dropObj) {
    return Object.keys(dropObj)
      .map(id => {
        const b = window.ThemesDB.getBlock(id);
        return b ? `${b.icon}${b.name}×${dropObj[id]}` : '';
      })
      .filter(Boolean)
      .join('、');
  }

  function renderAudioControls(q) {
    if (!q.speakText) return '';
    return `
      <div class="q-audio-row">
        <button class="btn btn-sm btn-blue" id="btnReplayAudio">🔊 再听一遍 (${q.speakText})</button>
        <button class="btn btn-sm btn-soft" id="btnSlowAudio">🐢 慢速读</button>
      </div>`;
  }

  function bindAudioControls(container, q) {
    const b1 = container.querySelector('#btnReplayAudio');
    const b2 = container.querySelector('#btnSlowAudio');
    if (b1) b1.addEventListener('click', () => window.SoundFX.speak(q.speakText, q.speakLang || 'en-US'));
    if (b2) b2.addEventListener('click', () => window.SoundFX.speak(q.speakText, q.speakLang || 'en-US', 0.65));
  }

  // ==================== 1. 蛋仔踏板大逃杀 ====================
  function startEggyRush(container, subject, onExit) {
    cleanup();
    window.GameStore.startActivity('eggy_rush');

    const totalRounds = 5;
    let round = 1;
    let survived = 0;
    let earnedCoins = 0;
    let selectedIdx = 0;
    let locked = false;
    let currentQ = null;
    let timeLeft = 12;
    let maxTime = window.GameStore.getState().settings.eggyTimerSec || 12;

    function loadRound() {
      cleanup();
      const state = window.GameStore.getState();
      maxTime = state.settings.eggyTimerSec || 12;
      currentQ = window.CurriculumDB.getQuestion(subject, state.analytics.wrongPool);
      selectedIdx = 0;
      locked = false;
      timeLeft = maxTime;
      renderRound();

      if (currentQ.speakText) {
        addTimeout(() => window.SoundFX.speak(currentQ.speakText, currentQ.speakLang || 'en-US'), 260);
      }

      if (maxTime < 90) {
        addInterval(() => {
          if (locked) return;
          timeLeft = Math.max(0, +(timeLeft - 0.1).toFixed(1));
          const bar = container.querySelector('#eggyTimerFill');
          const lbl = container.querySelector('#eggyTimerLbl');
          if (bar) bar.style.width = `${(timeLeft / maxTime) * 100}%`;
          if (lbl) lbl.textContent = `${Math.ceil(timeLeft)}秒`;
          if (timeLeft <= 0) {
            revealAnswer();
          }
        }, 100);
      }

      keyHandler = (e) => {
        if (locked) return;
        if (['1', '2', '3', '4'].includes(e.key)) {
          selectTile(Number(e.key) - 1);
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          selectTile((selectedIdx + 1) % currentQ.options.length);
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          selectTile((selectedIdx + currentQ.options.length - 1) % currentQ.options.length);
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          selectTile((selectedIdx + 2) % currentQ.options.length);
        } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          selectTile((selectedIdx + 2) % currentQ.options.length);
        } else if (e.key === 'Enter') {
          revealAnswer();
        } else if (e.key === ' ' && currentQ.speakText) {
          e.preventDefault();
          window.SoundFX.speak(currentQ.speakText, currentQ.speakLang || 'en-US');
        }
      };
      window.addEventListener('keydown', keyHandler);
    }

    function selectTile(idx) {
      if (locked || idx < 0 || idx >= currentQ.options.length) return;
      selectedIdx = idx;
      window.SoundFX.hop();
      renderTilesOnly();
    }

    function renderTilesOnly() {
      const state = window.GameStore.getState();
      const grid = container.querySelector('#eggyTilesGrid');
      if (!grid) return;
      grid.innerHTML = currentQ.options.map((opt, idx) => `
        <button class="eggy-tile c${idx % 4} ${selectedIdx === idx ? 'selected' : ''}" data-idx="${idx}">
          <span class="tile-key-hint">按 ${idx + 1}</span>
          <span>${opt}</span>
          ${selectedIdx === idx ? `<div class="tile-eggy-runner">${window.EggyAvatar.renderSVG(state.avatar, { mood: 'happy' })}</div>` : ''}
        </button>`).join('');
      grid.querySelectorAll('.eggy-tile').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (selectedIdx === i) {
            revealAnswer();
          } else {
            selectTile(i);
          }
        });
      });
    }

    function revealAnswer() {
      if (locked) return;
      locked = true;
      cleanup();
      const isRight = selectedIdx === currentQ.ans;
      window.GameStore.recordAnswer(currentQ, isRight);

      const tiles = container.querySelectorAll('.eggy-tile');
      tiles.forEach((el, idx) => {
        if (idx === currentQ.ans) el.classList.add('correct-glow');
        else el.classList.add('crumble');
      });

      const fb = container.querySelector('#eggyFeedback');
      if (isRight) {
        survived++;
        earnedCoins += 15;
        const drop = pickRandomBlockDrop(1);
        window.GameStore.grantReward({ coins: 15, stars: 1, blocks: drop });
        window.SoundFX.correct();
        if (fb) {
          fb.className = 'feedback-banner ok';
          fb.innerHTML = `🎉 站稳吃鸡踏板啦！+15🪙 +1⭐，还捡到 ${formatBlockDropText(drop)}！`;
        }
      } else {
        window.SoundFX.wrong();
        if (fb) {
          fb.className = 'feedback-banner bad';
          fb.innerHTML = `💨 哎呀踏板塌啦！正确答案是【${currentQ.options[currentQ.ans]}】。💡 ${currentQ.tip || ''}`;
        }
      }

      const ctrl = container.querySelector('#eggyCtrlRow');
      if (ctrl) {
        ctrl.innerHTML = round < totalRounds
          ? `<button class="btn btn-primary" id="btnNextRound">下一轮冲刺 (${round + 1}/${totalRounds}) ➡️</button>`
          : `<button class="btn btn-green" id="btnFinishEggy">🏆 查看本场战绩！</button>`;
        const nextBtn = ctrl.querySelector('#btnNextRound');
        const finBtn = ctrl.querySelector('#btnFinishEggy');
        if (nextBtn) nextBtn.addEventListener('click', () => { round++; loadRound(); });
        if (finBtn) finBtn.addEventListener('click', showSummary);
      }
    }

    function renderRound() {
      container.innerHTML = `
        <div class="game-shell">
          <div class="game-topbar">
            <button class="btn btn-sm btn-soft" id="btnBackLobby">⬅️ 返回游乐场</button>
            <div class="game-meta">
              <span>🏃 第 ${round}/${totalRounds} 轮</span>
              <span>✅ 站稳 ${survived} 次</span>
              <span>⏱️ <strong id="eggyTimerLbl">${maxTime >= 90 ? '不限时' : maxTime + '秒'}</strong></span>
            </div>
          </div>

          <div class="question-box">
            <div class="q-tags">
              <span class="q-tag">${currentQ.tag || '综合闯关'}</span>
              ${currentQ.isReview ? '<span class="q-tag q-tag-review">🌟 错题逆袭双倍加油</span>' : ''}
            </div>
            <div class="q-text">${currentQ.q}</div>
            ${currentQ.visualHtml ? `<div class="q-visual">${currentQ.visualHtml}</div>` : ''}
            ${renderAudioControls(currentQ)}
            ${maxTime < 90 ? `<div class="timer-track"><div id="eggyTimerFill" class="timer-fill" style="width:100%"></div></div>` : ''}
          </div>

          <div class="eggy-arena">
            <div id="eggyTilesGrid" class="eggy-tiles-grid"></div>
            <div id="eggyFeedback"></div>
            <div id="eggyCtrlRow" class="eggy-controls-row">
              <button class="btn btn-primary" id="btnConfirmTile">⚡ 我站好了！马上开奖（再点一次选中踏板也可）</button>
            </div>
          </div>
        </div>`;

      container.querySelector('#btnBackLobby').addEventListener('click', () => {
        cleanup();
        onExit();
      });
      container.querySelector('#btnConfirmTile').addEventListener('click', revealAnswer);
      bindAudioControls(container, currentQ);
      renderTilesOnly();
    }

    function showSummary() {
      cleanup();
      window.SoundFX.win();
      const bonus = survived >= 4 ? 25 : 10;
      const bonusDrop = pickRandomBlockDrop(survived >= 4 ? 2 : 1);
      window.GameStore.grantReward({ coins: bonus, stars: survived >= 4 ? 2 : 1, blocks: bonusDrop });
      const title = survived === totalRounds ? '👑 蛋仔大逃杀完美冠军！' : (survived >= 3 ? '🌟 超勇敢蛋仔小能手！' : '💪 闯关完成，越玩越厉害！');
      const state = window.GameStore.getState();

      container.innerHTML = `
        <div class="card" style="text-align:center;padding:24px">
          <div style="width:120px;height:120px;margin:0 auto">${window.EggyAvatar.renderSVG(state.avatar, { mood: 'excited', animate: true })}</div>
          <h2 style="margin:8px 0">${title}</h2>
          <p style="font-size:15px;color:var(--ink-sub)">本局成功站稳 <strong>${survived} / ${totalRounds}</strong> 块安全踏板</p>
          <div class="feedback-banner ok" style="margin:14px auto;max-width:440px">
            🎁 本场共获得 <strong>${earnedCoins + bonus} 🪙</strong>，并额外掉落：${formatBlockDropText(bonusDrop)}！
          </div>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px">
            <button class="btn btn-primary" id="btnReplayEggy">🔄 再来一局</button>
            <button class="btn btn-green" id="btnToHome">🧱 去小屋摆方块</button>
            <button class="btn btn-soft" id="btnExitEggy">🏠 回游乐场</button>
          </div>
        </div>`;
      container.querySelector('#btnReplayEggy').addEventListener('click', () => startEggyRush(container, subject, onExit));
      container.querySelector('#btnToHome').addEventListener('click', () => window.AppUI.switchTab('home'));
      container.querySelector('#btnExitEggy').addEventListener('click', onExit);
    }

    loadRound();
  }

  // ==================== 2. 像素挖矿大冒险 ====================
  function startPixelMine(container, subject, onExit) {
    cleanup();
    window.GameStore.startActivity('pixel_mine');

    const ORE_POOL = [
      { name: '原木矿', emoji: '🪵', bg: '#7F5539', blockId: 'wood', coins: 10 },
      { name: '青草矿', emoji: '🟩', bg: '#4D9048', blockId: 'grass', coins: 10 },
      { name: '粉晶矿', emoji: '💎', bg: '#C75B9B', blockId: 'pri_wall', coins: 14 },
      { name: '恐龙化石', emoji: '🦴', bg: '#6C757D', blockId: 'dino_stone', coins: 14 },
      { name: '星尘矿', emoji: '🌌', bg: '#3F37C9', blockId: 'spc_tile', coins: 15 },
      { name: '姜饼甜矿', emoji: '🍪', bg: '#BC6C25', blockId: 'cnd_brick', coins: 14 },
      { name: '神秘宝箱', emoji: '🎁', bg: '#D97706', blockId: 'RANDOM_DECOR', coins: 22 }
    ];

    let depth = 1;
    let combo = 0;
    let cells = [];
    let activeCellIdx = null;
    let currentQ = null;
    let answered = false;

    function buildMineLayer() {
      cells = [];
      for (let i = 0; i < 12; i++) {
        const tmpl = i === 5 || i === 11
          ? ORE_POOL[6]
          : ORE_POOL[Math.floor(Math.random() * 6)];
        cells.push(Object.assign({ mined: false }, tmpl));
      }
      activeCellIdx = null;
      currentQ = null;
      answered = false;
      renderMine();
    }

    function openOre(idx) {
      if (cells[idx].mined) return;
      window.SoundFX.click();
      activeCellIdx = idx;
      answered = false;
      const state = window.GameStore.getState();
      currentQ = window.CurriculumDB.getQuestion(subject, state.analytics.wrongPool);
      renderMine();
      if (currentQ.speakText) {
        addTimeout(() => window.SoundFX.speak(currentQ.speakText, currentQ.speakLang || 'en-US'), 220);
      }
    }

    function handleMineAnswer(choiceIdx) {
      if (answered || activeCellIdx === null) return;
      answered = true;
      const isRight = choiceIdx === currentQ.ans;
      window.GameStore.recordAnswer(currentQ, isRight);

      const btns = container.querySelectorAll('.mine-opt');
      btns.forEach((b, i) => {
        if (i === currentQ.ans) b.classList.add('right');
        else if (i === choiceIdx) b.classList.add('wrong');
      });

      const fb = container.querySelector('#mineFeedback');
      if (isRight) {
        combo++;
        const ore = cells[activeCellIdx];
        ore.mined = true;
        const isGolden = combo > 0 && combo % 3 === 0;
        const coinGain = ore.coins * (isGolden ? 2 : 1);
        let dropObj = {};
        if (ore.blockId === 'RANDOM_DECOR') {
          const decors = window.ThemesDB.BLOCKS.filter(b => b.cat === 'decor');
          const d = decors[Math.floor(Math.random() * decors.length)];
          dropObj[d.id] = 1;
        } else {
          dropObj[ore.blockId] = isGolden ? 3 : 2;
        }
        window.GameStore.grantReward({ coins: coinGain, stars: 1, blocks: dropObj });
        window.SoundFX.mine();
        if (fb) {
          fb.className = 'feedback-banner ok';
          fb.innerHTML = `${isGolden ? '⚡ 黄金镐暴击翻倍！' : '⛏️ 哐当挖碎啦！'}获得 +${coinGain}🪙 和 ${formatBlockDropText(dropObj)}！`;
        }
        addTimeout(() => {
          activeCellIdx = null;
          currentQ = null;
          renderMine();
        }, 1200);
      } else {
        combo = 0;
        window.SoundFX.wrong();
        if (fb) {
          fb.className = 'feedback-banner bad';
          fb.innerHTML = `🪨 矿石好硬没敲碎！正确答案是【${currentQ.options[currentQ.ans]}】。💡 ${currentQ.tip || ''}（再点矿石可以换道题重敲！）`;
        }
      }
    }

    function renderMine() {
      const remaining = cells.filter(c => !c.mined).length;
      const gridHtml = cells.map((cell, idx) => `
        <button class="ore-cell ${cell.mined ? 'mined' : ''}" data-ore="${idx}"
          style="${cell.mined ? '' : 'background:' + cell.bg}">
          <span class="ore-emoji">${cell.mined ? '✨' : cell.emoji}</span>
          <span class="ore-name">${cell.mined ? '已挖空' : cell.name}</span>
        </button>`).join('');

      let quizHtml = '';
      if (remaining === 0) {
        quizHtml = `
          <div class="mine-quiz-panel" style="text-align:center">
            <h3>🏆 第 ${depth} 层矿洞全部挖空啦！</h3>
            <p style="color:var(--ink-sub)">背包里装满了盖房子的新方块！</p>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
              <button class="btn btn-green" id="btnNextDepth">⬇️ 进入第 ${depth + 1} 层深矿洞</button>
              <button class="btn btn-primary" id="btnMineToHome">🧱 马上回去盖小屋</button>
            </div>
          </div>`;
      } else if (currentQ !== null && activeCellIdx !== null) {
        const ore = cells[activeCellIdx];
        quizHtml = `
          <div class="mine-quiz-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="q-tag">⛏️ 正在敲击：${ore.emoji} ${ore.name} · ${currentQ.tag}</span>
              ${combo >= 2 ? `<span class="q-tag q-tag-review">🔥 连击 ${combo}！再对1次触发黄金镐暴击</span>` : ''}
            </div>
            <div class="q-text" style="text-align:center;margin-top:8px">${currentQ.q}</div>
            ${currentQ.visualHtml ? `<div class="q-visual">${currentQ.visualHtml}</div>` : ''}
            ${renderAudioControls(currentQ)}
            <div class="options-2x2">
              ${currentQ.options.map((opt, i) => `<button class="opt-btn mine-opt" data-opt="${i}">${opt}</button>`).join('')}
            </div>
            <div id="mineFeedback"></div>
          </div>`;
      } else {
        quizHtml = `
          <div class="mine-quiz-panel" style="text-align:center;color:var(--ink-sub);font-weight:800">
            👆 点上面任意一块发光矿石或宝箱，答对一题就一镐子挖进背包！
          </div>`;
      }

      container.innerHTML = `
        <div class="game-shell">
          <div class="game-topbar">
            <button class="btn btn-sm btn-soft" id="btnBackLobby">⬅️ 返回游乐场</button>
            <div class="game-meta">
              <span>⛏️ 地下第 ${depth} 层</span>
              <span>🔥 连击 ${combo}</span>
              <span>💎 剩余 ${remaining} 块矿</span>
            </div>
          </div>

          <div class="mine-stage">
            <div class="mine-header-strip">
              <span>🪨 像素矿洞寻宝</span>
              <span>每连对 3 题触发 ⚡黄金镐双倍暴击</span>
            </div>
            <div class="mine-grid">${gridHtml}</div>
            ${quizHtml}
          </div>
        </div>`;

      container.querySelector('#btnBackLobby').addEventListener('click', () => {
        cleanup();
        onExit();
      });
      container.querySelectorAll('.ore-cell').forEach(btn => {
        btn.addEventListener('click', () => openOre(Number(btn.dataset.ore)));
      });
      container.querySelectorAll('.mine-opt').forEach(btn => {
        btn.addEventListener('click', () => handleMineAnswer(Number(btn.dataset.opt)));
      });
      if (currentQ) bindAudioControls(container, currentQ);

      const nextD = container.querySelector('#btnNextDepth');
      if (nextD) nextD.addEventListener('click', () => { depth++; window.SoundFX.win(); buildMineLayer(); });
      const toH = container.querySelector('#btnMineToHome');
      if (toH) toH.addEventListener('click', () => window.AppUI.switchTab('home'));
    }

    buildMineLayer();
  }

  // ==================== 3. 萌宠消消乐（零倒计时解压配对） ====================
  function startMatchPop(container, subject, onExit) {
    cleanup();
    window.GameStore.startActivity('match_pop');

    let cards = [];
    let selectedCardIdx = null;
    let matchedCount = 0;
    let moves = 0;
    let lockClick = false;

    function setupBoard() {
      const pairs = window.CurriculumDB.genMatchPairs(subject);
      const list = [];
      pairs.forEach(p => {
        list.push(Object.assign({ pairId: p.pairId, side: 'L', matched: false }, p.left));
        list.push(Object.assign({ pairId: p.pairId, side: 'R', matched: false }, p.right));
      });
      // 洗牌
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      cards = list;
      selectedCardIdx = null;
      matchedCount = 0;
      moves = 0;
      lockClick = false;
      renderBoard();
    }

    function onCardTap(idx) {
      if (lockClick) return;
      const card = cards[idx];
      if (!card || card.matched) return;

      if (card.speak) {
        window.SoundFX.speak(card.speak, card.lang || 'en-US');
      } else {
        window.SoundFX.click();
      }

      if (selectedCardIdx === null) {
        selectedCardIdx = idx;
        renderBoard();
        return;
      }
      if (selectedCardIdx === idx) {
        selectedCardIdx = null;
        renderBoard();
        return;
      }

      moves++;
      const prev = cards[selectedCardIdx];
      if (prev.pairId === card.pairId && prev.side !== card.side) {
        prev.matched = true;
        card.matched = true;
        matchedCount++;
        selectedCardIdx = null;
        window.SoundFX.correct();
        window.GameStore.grantReward({ coins: 8, stars: 0 });
        renderBoard();

        if (matchedCount === cards.length / 2) {
          const drop = pickRandomBlockDrop(2);
          window.GameStore.grantReward({ coins: 20, stars: 2, blocks: drop });
          window.SoundFX.win();
          window.AppUI.toast(`🎉 全部消除！奖励 +20🪙 与 ${formatBlockDropText(drop)}`);
        }
      } else {
        lockClick = true;
        const firstIdx = selectedCardIdx;
        selectedCardIdx = null;
        window.SoundFX.wrong();
        const el1 = container.querySelector(`[data-cidx="${firstIdx}"]`);
        const el2 = container.querySelector(`[data-cidx="${idx}"]`);
        if (el1) el1.classList.add('shake');
        if (el2) el2.classList.add('shake');
        addTimeout(() => {
          lockClick = false;
          renderBoard();
        }, 420);
      }
    }

    function renderBoard() {
      const done = matchedCount === cards.length / 2;
      container.innerHTML = `
        <div class="game-shell">
          <div class="game-topbar">
            <button class="btn btn-sm btn-soft" id="btnBackLobby">⬅️ 返回游乐场</button>
            <div class="game-meta">
              <span>🫧 已消除 ${matchedCount}/${cards.length / 2} 对</span>
              <span>👆 步数 ${moves}</span>
              <span class="q-tag">不限时放松模式</span>
            </div>
          </div>

          <div class="card">
            <div style="text-align:center;margin-bottom:12px;font-weight:800;color:var(--ink-sub)">
              点两张配对的小卡片就能“啵”一声消除！英语卡片点一下就会自动读给你听 🔊
            </div>
            ${done ? `
              <div style="text-align:center;padding:24px 10px">
                <h2 style="margin:0 0 8px">🌈 太棒啦！全部消除通关！</h2>
                <p style="color:var(--ink-sub)">一共用了 ${moves} 步，超厉害的记忆力和眼力！</p>
                <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px">
                  <button class="btn btn-blue" id="btnNewMatch">🔄 再玩一盘新卡片</button>
                  <button class="btn btn-soft" id="btnDoneMatch">🏠 回游乐场</button>
                </div>
              </div>
            ` : `
              <div class="match-grid">
                ${cards.map((c, idx) => `
                  <button class="match-card ${c.matched ? 'matched' : ''} ${selectedCardIdx === idx ? 'selected' : ''}" data-cidx="${idx}">
                    <span class="mc-main">${c.label}</span>
                    ${c.sub ? `<span class="mc-sub">${c.sub}</span>` : ''}
                  </button>`).join('')}
              </div>`}
          </div>
        </div>`;

      container.querySelector('#btnBackLobby').addEventListener('click', () => {
        cleanup();
        onExit();
      });
      container.querySelectorAll('.match-card').forEach(btn => {
        btn.addEventListener('click', () => onCardTap(Number(btn.dataset.cidx)));
      });
      const nBtn = container.querySelector('#btnNewMatch');
      if (nBtn) nBtn.addEventListener('click', setupBoard);
      const dBtn = container.querySelector('#btnDoneMatch');
      if (dBtn) dBtn.addEventListener('click', onExit);
    }

    setupBoard();
  }

  // ==================== 4. 神探逻辑密室（4×4 萌宠数独 + 推理密码锁） ====================
  function startLogicRoom(container, onExit) {
    cleanup();
    window.GameStore.startActivity('logic_room');

    let mode = 'sudoku'; // 'sudoku' | 'riddle'
    let sudoku = null;
    let userGrid = null;
    let activeCell = null;

    let riddleQ = null;
    let riddleAnswered = false;
    let riddleSolved = 0;

    function initSudoku() {
      sudoku = window.CurriculumDB.genMiniSudoku();
      userGrid = sudoku.puzzle.map(row => row.slice());
      // 自动选中第一个空格
      activeCell = null;
      for (let r = 0; r < 4 && !activeCell; r++) {
        for (let c = 0; c < 4 && !activeCell; c++) {
          if (userGrid[r][c] === null) activeCell = { r, c };
        }
      }
      renderRoom();
    }

    function initRiddle() {
      riddleQ = window.CurriculumDB.getQuestion('logic', window.GameStore.getState().analytics.wrongPool);
      riddleAnswered = false;
      renderRoom();
    }

    function checkSudokuSolved() {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (userGrid[r][c] !== sudoku.solution[r][c]) return false;
        }
      }
      return true;
    }

    function pickSudokuEmoji(emoji) {
      if (!activeCell) return;
      const { r, c } = activeCell;
      if (sudoku.puzzle[r][c] !== null) return;
      userGrid[r][c] = emoji;
      window.SoundFX.click();

      // 检查是否全部填完
      let hasEmpty = false;
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          if (!userGrid[i][j]) hasEmpty = true;
        }
      }
      if (!hasEmpty) {
        if (checkSudokuSolved()) {
          const drop = pickRandomBlockDrop(2);
          window.GameStore.grantReward({ coins: 35, stars: 2, blocks: drop });
          window.GameStore.recordAnswer({ subject: 'logic' }, true);
          window.SoundFX.win();
          window.AppUI.toast(`🔓 萌宠数独宝箱打开啦！+35🪙 +${formatBlockDropText(drop)}`);
        } else {
          window.SoundFX.wrong();
          window.AppUI.toast('🔎 还有一点小冲突哦！记得每行、每列和每个2×2小方框里4个图案不能重复！');
        }
      } else {
        // 自动跳到下一个空格
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 4; j++) {
            if (!userGrid[i][j]) {
              activeCell = { r: i, c: j };
              break;
            }
          }
          if (userGrid[activeCell.r][activeCell.c] === null) break;
        }
      }
      renderRoom();
    }

    function giveSudokuHint() {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (userGrid[r][c] !== sudoku.solution[r][c]) {
            userGrid[r][c] = sudoku.solution[r][c];
            activeCell = { r, c };
            window.SoundFX.hop();
            window.AppUI.toast('💡 小侦探帮你填好了一个格子！');
            if (checkSudokuSolved()) {
              const drop = pickRandomBlockDrop(1);
              window.GameStore.grantReward({ coins: 20, stars: 1, blocks: drop });
              window.SoundFX.win();
            }
            renderRoom();
            return;
          }
        }
      }
    }

    function renderRoom() {
      let bodyHtml = '';
      if (mode === 'sudoku') {
        const solved = checkSudokuSolved();
        let cellsHtml = '';
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            const isFixed = sudoku.puzzle[r][c] !== null;
            const isAct = activeCell && activeCell.r === r && activeCell.c === c && !isFixed;
            const val = userGrid[r][c] || '';
            cellsHtml += `
              <button class="sdk-cell ${isFixed ? 'fixed' : 'blank'} ${isAct ? 'active-cell' : ''} ${r === 1 ? 'r1' : ''} ${c === 1 ? 'c1' : ''}"
                data-sr="${r}" data-sc="${c}">${val || '?'}</button>`;
          }
        }
        bodyHtml = `
          <div class="sudoku-wrap">
            <div style="text-align:center">
              <strong>🧩 萌宠 4×4 趣味数独</strong>
              <p style="margin:4px 0 0;font-size:13px;color:var(--ink-sub)">
                规则：每一横排、每一竖排、每个 2×2 小田字格里，4个可爱图案都要<strong>各出现一次不重复</strong>！
              </p>
            </div>
            <div class="sudoku-board">${cellsHtml}</div>
            ${solved ? `
              <div class="feedback-banner ok">🎉 超级神探破案成功！奖励已经飞进背包啦！</div>
              <button class="btn btn-purple" id="btnNextSudoku">🔄 挑战下一关数独</button>
            ` : `
              <div style="font-size:13px;font-weight:800;color:var(--ink-sub)">👇 先点黄色问号格，再点下面图案填入：</div>
              <div class="sdk-picker">
                ${sudoku.icons.map(ico => `<button class="sdk-pick-btn" data-ico="${ico}">${ico}</button>`).join('')}
              </div>
              <button class="btn btn-sm btn-soft" id="btnSdkHint">💡 卡住了？帮我提示一格</button>
            `}
          </div>`;
      } else {
        bodyHtml = `
          <div>
            <div class="q-tags">
              <span class="q-tag">🕵️ ${riddleQ.tag}</span>
              <span class="q-tag q-tag-review">已解开 ${riddleSolved} 把密码锁</span>
            </div>
            <div class="q-text" style="text-align:center">${riddleQ.q}</div>
            <div class="options-2x2">
              ${riddleQ.options.map((opt, i) => `<button class="opt-btn riddle-opt" data-ropt="${i}">${opt}</button>`).join('')}
            </div>
            <div id="riddleFeedback"></div>
            <div id="riddleNextWrap" style="text-align:center;margin-top:12px"></div>
          </div>`;
      }

      container.innerHTML = `
        <div class="game-shell">
          <div class="game-topbar">
            <button class="btn btn-sm btn-soft" id="btnBackLobby">⬅️ 返回游乐场</button>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="chip ${mode === 'sudoku' ? 'active' : ''}" id="tabSudoku">🧩 萌宠数独</button>
              <button class="chip ${mode === 'riddle' ? 'active' : ''}" id="tabRiddle">🕵️ 天平与侦探推理</button>
            </div>
          </div>
          <div class="card">${bodyHtml}</div>
        </div>`;

      container.querySelector('#btnBackLobby').addEventListener('click', () => {
        cleanup();
        onExit();
      });
      container.querySelector('#tabSudoku').addEventListener('click', () => {
        window.SoundFX.click();
        mode = 'sudoku';
        if (!sudoku) initSudoku();
        else renderRoom();
      });
      container.querySelector('#tabRiddle').addEventListener('click', () => {
        window.SoundFX.click();
        mode = 'riddle';
        if (!riddleQ) initRiddle();
        else renderRoom();
      });

      container.querySelectorAll('.sdk-cell.blank').forEach(btn => {
        btn.addEventListener('click', () => {
          activeCell = { r: Number(btn.dataset.sr), c: Number(btn.dataset.sc) };
          window.SoundFX.click();
          renderRoom();
        });
      });
      container.querySelectorAll('.sdk-pick-btn').forEach(btn => {
        btn.addEventListener('click', () => pickSudokuEmoji(btn.dataset.ico));
      });
      const hintBtn = container.querySelector('#btnSdkHint');
      if (hintBtn) hintBtn.addEventListener('click', giveSudokuHint);
      const nextSdk = container.querySelector('#btnNextSudoku');
      if (nextSdk) nextSdk.addEventListener('click', initSudoku);

      container.querySelectorAll('.riddle-opt').forEach(btn => {
        btn.addEventListener('click', () => {
          if (riddleAnswered) return;
          riddleAnswered = true;
          const idx = Number(btn.dataset.ropt);
          const isRight = idx === riddleQ.ans;
          window.GameStore.recordAnswer(riddleQ, isRight);
          container.querySelectorAll('.riddle-opt').forEach((b, i) => {
            if (i === riddleQ.ans) b.classList.add('right');
            else if (i === idx) b.classList.add('wrong');
          });
          const fb = container.querySelector('#riddleFeedback');
          if (isRight) {
            riddleSolved++;
            const drop = pickRandomBlockDrop(1);
            window.GameStore.grantReward({ coins: 20, stars: 1, blocks: drop });
            window.SoundFX.correct();
            fb.className = 'feedback-banner ok';
            fb.innerHTML = `🔓 密码锁咔哒打开！+20🪙 +1⭐，捡到 ${formatBlockDropText(drop)}！💡 ${riddleQ.tip}`;
          } else {
            window.SoundFX.wrong();
            fb.className = 'feedback-banner bad';
            fb.innerHTML = `🤔 差一点点！答案是【${riddleQ.options[riddleQ.ans]}】。💡 ${riddleQ.tip}`;
          }
          const wrap = container.querySelector('#riddleNextWrap');
          wrap.innerHTML = `<button class="btn btn-purple" id="btnNextRiddle">➡️ 解开下一把密码锁</button>`;
          wrap.querySelector('#btnNextRiddle').addEventListener('click', initRiddle);
        });
      });
    }

    initSudoku();
  }

  return {
    cleanup,
    startEggyRush,
    startPixelMine,
    startMatchPop,
    startLogicRoom
  };
})();
