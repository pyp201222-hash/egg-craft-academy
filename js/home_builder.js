// 类《我的世界》2D 像素小世界建造器（五大主题背景 + 自由摆砖/拆砖无损回收 + 蛋仔参观）
window.HomeBuilder = (function () {
  let selectedTool = 'wood'; // 方块 ID 或 '__erase__'
  let filterTheme = 'all';
  let eggyVisiting = false;

  function render(container) {
    const state = window.GameStore.getState();
    const worldTheme = window.ThemesDB.THEMES[state.worldTheme] || window.ThemesDB.THEMES.pets;

    const themeButtons = window.ThemesDB.THEME_LIST.map(t => `
      <button class="chip ${state.worldTheme === t.id ? 'active' : ''}" data-world-theme="${t.id}">
        ${t.emoji} ${t.name}
      </button>`).join('');

    const filterButtons = [
      { id: 'all', label: '全部方块' },
      ...window.ThemesDB.THEME_LIST.map(t => ({ id: t.id, label: `${t.emoji}${t.name.slice(0, 2)}` }))
    ].map(f => `
      <button class="chip ${filterTheme === f.id ? 'active' : ''}" data-filter="${f.id}">${f.label}</button>`
    ).join('');

    // 渲染 10x8 世界网格
    let gridHtml = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 10; c++) {
        const bid = state.homeGrid[r][c];
        const block = bid ? window.ThemesDB.getBlock(bid) : null;
        if (block) {
          gridHtml += `
            <div class="world-cell filled" data-r="${r}" data-c="${c}"
              style="background:${block.bg};border-color:${block.border}"
              title="${block.name}（点击可替换或拆回背包）">
              <span>${block.icon}</span>
            </div>`;
        } else {
          gridHtml += `<div class="world-cell" data-r="${r}" data-c="${c}" title="空地：点我放方块"></div>`;
        }
      }
    }

    const filteredBlocks = window.ThemesDB.BLOCKS.filter(b => filterTheme === 'all' || b.theme === filterTheme);
    const paletteHtml = `
      <div class="palette-item ${selectedTool === '__erase__' ? 'selected' : ''}" data-tool="__erase__">
        <span class="pi-ico">⛏️</span>
        <span class="pi-name">拆回背包</span>
      </div>
      ${filteredBlocks.map(b => {
        const qty = state.inventory[b.id] || 0;
        return `
          <div class="palette-item ${selectedTool === b.id ? 'selected' : ''} ${qty <= 0 ? 'empty' : ''}" data-tool="${b.id}">
            <span class="pi-qty">${qty}</span>
            <span class="pi-ico">${b.icon}</span>
            <span class="pi-name">${b.name}</span>
          </div>`;
      }).join('')}`;

    container.innerHTML = `
      <div class="builder-layout">
        <section class="builder-canvas-panel">
          <div class="builder-toolbar">
            <div>
              <strong style="font-size:16px">🧱 我的像素小世界</strong>
              <span style="font-size:12px;color:var(--ink-sub);margin-left:6px">选好方块直接点格子就能搭房子！</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="btn btn-sm btn-primary" id="btnVisitHome">${eggyVisiting ? '👋 蛋仔回屋啦' : '🥚 请蛋仔来参观'}</button>
              <button class="btn btn-sm btn-soft" id="btnGoMine">⛏️ 去挖更多方块</button>
            </div>
          </div>

          <div class="world-theme-pills" style="margin-bottom:10px">
            <span class="subject-label" style="align-self:center">世界背景：</span>
            ${themeButtons}
          </div>

          <div class="world-grid-wrap" style="background:${worldTheme.bgGradient}">
            <div class="world-grid" id="worldGrid">${gridHtml}</div>
            ${eggyVisiting ? `
              <div style="position:absolute;left:16px;bottom:14px;width:82px;height:82px;pointer-events:none;z-index:5">
                ${window.EggyAvatar.renderSVG(state.avatar, { mood: 'excited', animate: true })}
              </div>
              <div style="position:absolute;left:98px;bottom:56px;background:rgba(255,255,255,0.95);padding:6px 12px;border-radius:14px;font-size:12px;font-weight:800;border:2px solid #FF8A5B;z-index:5">
                哇！我的${worldTheme.name}太好看啦！✨
              </div>` : ''}
          </div>
        </section>

        <aside class="palette-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong>🎒 方块与主题家具背包</strong>
            <button class="btn btn-sm btn-soft" id="btnClearHome">🧹 全部收回背包</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            ${filterButtons}
          </div>
          <div class="block-palette" id="blockPalette">${paletteHtml}</div>
          <p style="margin:10px 0 0;font-size:12px;color:var(--ink-sub)">
            💡 小秘密：拆掉方块会 100% 退回背包不会浪费；玩《像素挖矿》和《蛋仔闯关》可以免费赚更多稀有主题家具哦！
          </p>
        </aside>
      </div>`;

    // 绑定世界背景切换
    container.querySelectorAll('[data-world-theme]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.worldTheme;
        window.SoundFX.click();
        window.GameStore.commit(s => { s.worldTheme = tid; });
        window.GameStore.trackThemeLike(tid, 2);
        render(container);
      });
    });

    // 绑定背包主题筛选
    container.querySelectorAll('[data-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.SoundFX.click();
        filterTheme = btn.dataset.filter;
        render(container);
      });
    });

    // 绑定工具/方块选择
    container.querySelectorAll('[data-tool]').forEach(el => {
      el.addEventListener('click', () => {
        window.SoundFX.click();
        selectedTool = el.dataset.tool;
        render(container);
      });
    });

    // 绑定网格放置/拆除
    container.querySelectorAll('.world-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        const r = Number(cell.dataset.r);
        const c = Number(cell.dataset.c);
        const curState = window.GameStore.getState();
        const existing = curState.homeGrid[r][c];

        if (selectedTool === '__erase__') {
          if (!existing) return;
          window.SoundFX.click();
          window.GameStore.commit(s => {
            s.homeGrid[r][c] = null;
            s.inventory[existing] = (s.inventory[existing] || 0) + 1;
          });
          render(container);
          return;
        }

        // 如果点在同一个方块上，当作贴心拆回背包
        if (existing === selectedTool) {
          window.SoundFX.click();
          window.GameStore.commit(s => {
            s.homeGrid[r][c] = null;
            s.inventory[existing] = (s.inventory[existing] || 0) + 1;
          });
          render(container);
          return;
        }

        const qty = curState.inventory[selectedTool] || 0;
        if (qty <= 0) {
          window.AppUI.toast('这个方块用完啦！去《像素挖矿》再挖几个回来吧 ⛏️');
          window.SoundFX.wrong();
          return;
        }

        const blockInfo = window.ThemesDB.getBlock(selectedTool);
        window.SoundFX.place();
        window.GameStore.commit(s => {
          if (existing) {
            s.inventory[existing] = (s.inventory[existing] || 0) + 1;
          }
          s.homeGrid[r][c] = selectedTool;
          s.inventory[selectedTool] = Math.max(0, (s.inventory[selectedTool] || 0) - 1);
        });
        if (blockInfo) window.GameStore.trackThemeLike(blockInfo.theme, 1);
        render(container);
      });
    });

    const btnVisit = container.querySelector('#btnVisitHome');
    if (btnVisit) {
      btnVisit.addEventListener('click', () => {
        eggyVisiting = !eggyVisiting;
        window.SoundFX.hop();
        render(container);
      });
    }

    const btnGoMine = container.querySelector('#btnGoMine');
    if (btnGoMine) {
      btnGoMine.addEventListener('click', () => {
        window.SoundFX.click();
        window.AppUI.launchGame('pixel_mine');
      });
    }

    const btnClear = container.querySelector('#btnClearHome');
    if (btnClear) {
      btnClear.addEventListener('click', () => {
        if (!window.confirm('要把小屋里的方块全部收回背包，重新设计吗？（方块不会丢哦）')) return;
        window.SoundFX.click();
        window.GameStore.commit(s => {
          for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 10; c++) {
              const bid = s.homeGrid[r][c];
              if (bid) {
                s.inventory[bid] = (s.inventory[bid] || 0) + 1;
                s.homeGrid[r][c] = null;
              }
            }
          }
          // 留一行青草地基更好看
          for (let c = 0; c < 10; c++) {
            if ((s.inventory.grass || 0) > 0) {
              s.homeGrid[7][c] = 'grass';
              s.inventory.grass -= 1;
            }
          }
        });
        window.AppUI.toast('方块已全部安全收回背包！');
        render(container);
      });
    }
  }

  return { render };
})();
