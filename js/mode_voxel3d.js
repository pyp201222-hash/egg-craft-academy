// 模式三：《3D 像素方块大冒险》（真 Three.js WebGL 立体我的世界）
// 3D 浮空跑酷跳台 + 3D 巡逻弹跳史莱姆 + 发光“?”幸运方块解锁喷气背包 + 真3D立体建造（双端自动同步！）
window.ModeVoxel3D = (function () {
  let rafId = null;
  let cleanupFns = [];

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    cleanupFns.forEach(fn => { try { fn(); } catch (e) {} });
    cleanupFns = [];
  }

  // 程序化生成 16×16 清晰像素风方块贴图（零外部图片依赖）
  function makePixelTexture(drawFn) {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const g = c.getContext('2d');
    drawFn(g);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  function createBlockMaterials() {
    const specs = {
      grass: {
        name: '草方块', icon: '🟩', theme: 'pets',
        tex: makePixelTexture(g => {
          g.fillStyle = '#5DBE48'; g.fillRect(0, 0, 16, 16);
          g.fillStyle = '#7CE063';
          for (let i = 0; i < 24; i++) g.fillRect((i * 7) % 16, (i * 5) % 16, 2, 2);
          g.fillStyle = '#489C35';
          for (let i = 0; i < 16; i++) g.fillRect((i * 11) % 16, (i * 3) % 16, 1, 2);
        })
      },
      wood: {
        name: '原木砖', icon: '🪵', theme: 'pets',
        tex: makePixelTexture(g => {
          g.fillStyle = '#BA8350'; g.fillRect(0, 0, 16, 16);
          g.fillStyle = '#9C6838';
          g.fillRect(0, 3, 16, 1); g.fillRect(0, 8, 16, 1); g.fillRect(0, 13, 16, 1);
          g.fillStyle = '#D6A16C';
          g.fillRect(2, 1, 5, 1); g.fillRect(9, 5, 6, 1); g.fillRect(3, 10, 7, 1);
        })
      },
      princess: {
        name: '粉晶砖', icon: '🏰', theme: 'princess',
        tex: makePixelTexture(g => {
          g.fillStyle = '#F9A8D4'; g.fillRect(0, 0, 16, 16);
          g.fillStyle = '#FCE7F3'; g.fillRect(0, 0, 16, 2); g.fillRect(0, 8, 16, 2);
          g.fillStyle = '#EC4899'; g.fillRect(7, 2, 2, 6); g.fillRect(15, 10, 1, 6); g.fillRect(0, 10, 1, 6);
        })
      },
      dino: {
        name: '火山岩', icon: '🪨', theme: 'dino',
        tex: makePixelTexture(g => {
          g.fillStyle = '#78716C'; g.fillRect(0, 0, 16, 16);
          g.fillStyle = '#57534E'; g.fillRect(2, 2, 5, 5); g.fillRect(9, 8, 6, 5);
          g.fillStyle = '#F97316'; g.fillRect(4, 9, 2, 2); g.fillRect(11, 3, 2, 2);
        })
      },
      space: {
        name: '银河砖', icon: '🌌', theme: 'space',
        tex: makePixelTexture(g => {
          g.fillStyle = '#312E81'; g.fillRect(0, 0, 16, 16);
          g.fillStyle = '#4F46E5'; g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1);
          g.fillStyle = '#FDE047'; g.fillRect(3, 4, 2, 2); g.fillRect(11, 10, 2, 2);
          g.fillStyle = '#7DD3FC'; g.fillRect(10, 3, 1, 1); g.fillRect(5, 12, 1, 1);
        })
      },
      candy: {
        name: '糖果砖', icon: '🧁', theme: 'candy',
        tex: makePixelTexture(g => {
          g.fillStyle = '#FDBA74'; g.fillRect(0, 0, 16, 16);
          g.fillStyle = '#FFF1F2'; g.fillRect(0, 0, 16, 5);
          g.fillStyle = '#FB7185'; g.fillRect(2, 2, 2, 2); g.fillRect(8, 1, 2, 2); g.fillRect(12, 3, 2, 2);
          g.fillStyle = '#38BDF8'; g.fillRect(5, 3, 2, 1);
        })
      },
      glow: {
        name: '星光灯', icon: '💡', theme: 'space',
        tex: makePixelTexture(g => {
          g.fillStyle = '#FDE047'; g.fillRect(0, 0, 16, 16);
          g.fillStyle = '#FEF9C3'; g.fillRect(3, 3, 10, 10);
          g.fillStyle = '#F59E0B'; g.strokeRect(0.5, 0.5, 15, 15);
        })
      },
      leaf: {
        name: '绿树叶', icon: '🌿', theme: 'pets',
        tex: makePixelTexture(g => {
          g.fillStyle = '#22C55E'; g.fillRect(0, 0, 16, 16);
          g.fillStyle = '#15803D'; g.fillRect(2, 2, 4, 4); g.fillRect(10, 9, 4, 4);
          g.fillStyle = '#86EFAC'; g.fillRect(9, 2, 3, 3); g.fillRect(3, 10, 3, 3);
        })
      },
      lucky: {
        name: '幸运块', icon: '❓', theme: 'princess',
        tex: makePixelTexture(g => {
          g.fillStyle = '#F59E0B'; g.fillRect(0, 0, 16, 16);
          g.fillStyle = '#FDE047'; g.fillRect(1, 1, 14, 14);
          g.fillStyle = '#92400E';
          g.fillRect(5, 3, 6, 2); g.fillRect(9, 5, 2, 3); g.fillRect(7, 7, 2, 3); g.fillRect(7, 11, 2, 2);
        })
      }
    };

    const mats = {};
    Object.keys(specs).forEach(k => {
      mats[k] = new THREE.MeshLambertMaterial({
        map: specs[k].tex,
        emissive: k === 'glow' || k === 'lucky' ? new THREE.Color(0x443300) : new THREE.Color(0x000000)
      });
    });
    return { specs, mats };
  }

  function start(container, subject, onExit) {
    stop();
    window.GameStore.startActivity('voxel_3d');

    if (typeof window.THREE === 'undefined') {
      container.innerHTML = `<div class="card"><h3>⚠️ 3D 引擎未加载</h3><button class="btn btn-primary" id="btnVErr">返回大厅</button></div>`;
      container.querySelector('#btnVErr').addEventListener('click', onExit);
      return;
    }

    const BUILDABLE = ['grass', 'wood', 'princess', 'dino', 'space', 'candy', 'glow', 'leaf'];
    const { specs, mats } = createBlockMaterials();
    let selectedBlock = 'princess';
    let jetpackTime = 0;
    let chestsOpened = 0;
    let paused = false;

    container.innerHTML = `
      <div class="action-stage" id="voxelStage">
        <div id="voxelViewport" style="width:100%;height:100%;position:relative"></div>
        <div class="voxel-crosshair"></div>

        <div class="action-hud-top">
          <div class="hud-cluster">
            <button class="btn btn-sm btn-dark" id="btnVoxExit">⬅️ 大厅</button>
            <div class="hud-chip hud-chip-gold">❓ 幸运块 <span id="voxChests">0</span></div>
            <div class="hud-chip" id="voxJetChip">🚀 喷气背包：敲❓解锁</div>
          </div>
          <div class="hud-cluster">
            <button class="btn btn-sm btn-dark" id="btnVoxResetPos">🧭 回出生点</button>
            <button class="btn btn-sm btn-dark" id="btnVoxFs" title="切换全屏">⛶</button>
          </div>
        </div>

        <div style="position:absolute;top:52px;left:50%;transform:translateX(-50%);z-index:12;background:rgba(18,16,36,0.68);color:#FFF;padding:4px 12px;border-radius:999px;font-size:11.5px;font-weight:800;pointer-events:none;white-space:nowrap">
          👀 拖动画面转视角 ｜ 准星对准金色❓敲开赢喷气背包 ｜ 踩扁弹跳史莱姆赚金币！
        </div>

        <!-- 手机/折叠屏左拇指方向盘 -->
        <div class="voxel-dpad" id="voxelDpad">
          <div></div>
          <button class="dpad-btn" data-dir="fwd">⬆️</button>
          <div></div>
          <button class="dpad-btn" data-dir="left">⬅️</button>
          <button class="dpad-btn" data-dir="back">⬇️</button>
          <button class="dpad-btn" data-dir="right">➡️</button>
          <div></div><div></div><div></div>
        </div>

        <!-- 手机/折叠屏右拇指动作键 -->
        <div class="voxel-actions-right">
          <button class="touch-act-btn big-jump" id="btnVoxJump">⬆️<span class="t-lbl">跳/飞</span></button>
          <button class="touch-act-btn" id="btnVoxBreak" style="background:rgba(239,68,68,0.82)">⛏️<span class="t-lbl">敲碎</span></button>
          <button class="touch-act-btn" id="btnVoxPlace" style="background:rgba(34,197,94,0.82)">🧱<span class="t-lbl">放砖</span></button>
        </div>

        <!-- 五大主题 3D 快捷建造栏 -->
        <div class="voxel-hotbar" id="voxelHotbar">
          ${BUILDABLE.map((id, idx) => `
            <button class="v-slot ${id === selectedBlock ? 'active' : ''}" data-blk="${id}" title="按键 ${idx + 1}: ${specs[id].name}">
              <span>${specs[id].icon}</span>
              <span class="v-slot-name">${specs[id].name}</span>
            </button>`).join('')}
        </div>

        <div id="voxelOverlay" class="action-overlay hidden"></div>
      </div>`;

    const stageEl = container.querySelector('#voxelStage');
    const viewport = container.querySelector('#voxelViewport');
    const overlayEl = container.querySelector('#voxelOverlay');

    // 初始化 Three.js 场景
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEFA);
    scene.fog = new THREE.Fog(0xB8E4FF, 16, 42);

    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    viewport.appendChild(renderer.domElement);

    // 灯光 + 漂浮云朵太阳
    const hemi = new THREE.HemisphereLight(0xffffff, 0x6b8e5a, 0.92);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff5d6, 0.85);
    sun.position.set(14, 24, 12);
    scene.add(sun);

    const cloudGeo = new THREE.BoxGeometry(3.2, 0.7, 2.0);
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
    const clouds = [];
    for (let i = 0; i < 8; i++) {
      const cl = new THREE.Mesh(cloudGeo, cloudMat);
      cl.position.set((Math.random() - 0.5) * 32, 12 + Math.random() * 4, (Math.random() - 0.5) * 32);
      scene.add(cl);
      clouds.push(cl);
    }

    // 3D 方块地图存储
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const voxelMap = new Map(); // "x,y,z" -> { type, mesh }
    const meshes = [];
    const keyOf = (x, y, z) => `${x},${y},${z}`;

    function setVoxel(x, y, z, type, saveDelta = false) {
      const k = keyOf(x, y, z);
      const old = voxelMap.get(k);
      if (old) {
        scene.remove(old.mesh);
        const idx = meshes.indexOf(old.mesh);
        if (idx >= 0) meshes.splice(idx, 1);
        voxelMap.delete(k);
      }
      if (type && mats[type]) {
        const mesh = new THREE.Mesh(boxGeo, mats[type]);
        mesh.position.set(x, y, z);
        mesh.userData = { x, y, z, type };
        scene.add(mesh);
        voxelMap.set(k, { type, mesh });
        meshes.push(mesh);
      }
      if (saveDelta) {
        window.GameStore.commit(s => {
          s.voxels3d[k] = type || null;
        });
      }
    }

    // 生成丰富有趣的 3D 岛屿 + 浮空跑酷阶梯 + 幸运方块 + 糖果/公主小亭子
    for (let x = -9; x <= 9; x++) {
      for (let z = -9; z <= 9; z++) {
        setVoxel(x, 0, z, 'grass', false);
        // 边缘稍微起伏的小山坡
        if ((Math.abs(x) >= 7 || Math.abs(z) >= 7) && (x + z) % 3 === 0) {
          setVoxel(x, 1, z, 'grass', false);
        }
      }
    }
    // 像素大树
    [[-6, -5], [6, -6], [-7, 5]].forEach(([tx, tz]) => {
      setVoxel(tx, 1, tz, 'wood', false);
      setVoxel(tx, 2, tz, 'wood', false);
      setVoxel(tx, 3, tz, 'wood', false);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          setVoxel(tx + dx, 4, tz + dz, 'leaf', false);
        }
      }
      setVoxel(tx, 5, tz, 'leaf', false);
    });
    // 梦幻公主糖果小亭子
    for (let y = 1; y <= 3; y++) {
      setVoxel(4, y, 4, 'princess', false);
      setVoxel(7, y, 4, 'princess', false);
      setVoxel(4, y, 7, 'princess', false);
      setVoxel(7, y, 7, 'princess', false);
    }
    for (let x = 4; x <= 7; x++) {
      for (let z = 4; z <= 7; z++) {
        setVoxel(x, 4, z, 'candy', false);
      }
    }
    setVoxel(5, 1, 5, 'glow', false);

    // 浮空 3D 跑酷阶梯 + 多个发光金色“?”幸运宝箱块！
    const parkourPath = [
      [0, 1, -3, 'space'], [-1, 2, -4, 'space'], [-2, 3, -5, 'princess'],
      [-2, 4, -7, 'candy'], [0, 5, -7, 'space'], [2, 5, -7, 'princess'],
      [3, 6, -5, 'candy'], [3, 7, -3, 'glow']
    ];
    parkourPath.forEach(([px, py, pz, pt]) => setVoxel(px, py, pz, pt, false));

    const luckySpots = [
      [0, 2, -2], [-2, 5, -7], [3, 8, -3], [5, 2, 6], [-5, 2, 2]
    ];
    luckySpots.forEach(([lx, ly, lz]) => setVoxel(lx, ly, lz, 'lucky', false));

    // 叠加玩家之前在电脑/手机上建造的 3D 同步方块！
    const savedVoxels = window.GameStore.getState().voxels3d || {};
    Object.keys(savedVoxels).forEach(k => {
      const parts = k.split(',').map(Number);
      if (parts.length === 3) setVoxel(parts[0], parts[1], parts[2], savedVoxels[k], false);
    });

    // 4 只可爱的 3D 弹跳史莱姆小怪（可跳跃踩扁爆金币！）
    const slimeGeo = new THREE.BoxGeometry(0.75, 0.75, 0.75);
    const slimeColors = [0xff5d8f, 0x38bdf8, 0xa855f7, 0x4ade80];
    const slimes = slimeColors.map((col, idx) => {
      const mat = new THREE.MeshLambertMaterial({ color: col });
      const mesh = new THREE.Mesh(slimeGeo, mat);
      const sx = idx % 2 === 0 ? -4 + idx : 5 - idx;
      const sz = idx < 2 ? -2 : 4;
      mesh.position.set(sx, 1.0, sz);
      scene.add(mesh);
      return { mesh, vx: (Math.random() - 0.5) * 2.5, vz: (Math.random() - 0.5) * 2.5, hopPhase: idx * 1.4, cooldown: 0 };
    });

    // 玩家第一人称物理状态
    const player = {
      x: 0, y: 2.6, z: 3.5,
      vx: 0, vy: 0, vz: 0,
      yaw: 0, pitch: -0.1,
      onGround: false
    };

    function resize() {
      const rect = stageEl.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(360, Math.floor(rect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
    }
    resize();
    window.addEventListener('resize', resize);
    cleanupFns.push(() => window.removeEventListener('resize', resize));

    // 简单稳健的方块碰撞检测
    function hasSolidAt(wx, wy, wz) {
      return voxelMap.has(keyOf(Math.round(wx), Math.round(wy), Math.round(wz)));
    }

    function openLuckyBlockQuiz(bx, by, bz) {
      paused = true;
      window.SoundFX.gacha();
      const curState = window.GameStore.getState();
      const q = window.CurriculumDB.getQuestion(subject, curState.analytics.wrongPool);
      let answered = false;

      overlayEl.classList.remove('hidden');
      overlayEl.innerHTML = `
        <div class="overlay-panel">
          <div class="q-tag q-tag-review" style="display:inline-block">❓ 敲开了 3D 魔法幸运方块！</div>
          <div style="font-size:clamp(18px,3.6vw,24px);font-weight:900;margin:10px 0 6px">${q.q}</div>
          ${q.visualHtml ? `<div style="display:flex;justify-content:center;margin:6px 0">${q.visualHtml}</div>` : ''}
          ${q.speakText ? `<div style="margin:6px 0"><button class="btn btn-sm btn-blue" id="btnVoxSpeak">🔊 再听一遍 (${q.speakText})</button></div>` : ''}
          <div class="options-2x2">
            ${q.options.map((opt, idx) => `<button class="opt-btn vox-opt" data-idx="${idx}">${opt}</button>`).join('')}
          </div>
          <div id="voxQuizFb"></div>
        </div>`;

      if (q.speakText) {
        const sp = overlayEl.querySelector('#btnVoxSpeak');
        if (sp) sp.addEventListener('click', () => window.SoundFX.speak(q.speakText, q.speakLang || 'en-US'));
        window.SoundFX.speak(q.speakText, q.speakLang || 'en-US');
      }

      overlayEl.querySelectorAll('.vox-opt').forEach(btn => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const idx = Number(btn.dataset.idx);
          const isRight = idx === q.ans;
          window.GameStore.recordAnswer(q, isRight);

          overlayEl.querySelectorAll('.vox-opt').forEach((b, i) => {
            if (i === q.ans) b.classList.add('right');
            else if (i === idx) b.classList.add('wrong');
          });

          const fb = overlayEl.querySelector('#voxQuizFb');
          if (isRight) {
            chestsOpened++;
            jetpackTime = 18;
            window.GameStore.grantReward({ coins: 30, stars: 2 });
            window.GameStore.updateHighScore('voxel_3d', chestsOpened * 50);
            window.SoundFX.turbo();
            setVoxel(bx, by, bz, null, false);
            // 20秒后在空中另一处刷新新的幸运块，无限寻宝！
            setTimeout(() => {
              const nx = Math.floor((Math.random() - 0.5) * 14);
              const nz = Math.floor((Math.random() - 0.5) * 14);
              setVoxel(nx, 2, nz, 'lucky', false);
            }, 8000);
            fb.className = 'feedback-banner ok';
            fb.innerHTML = '🚀 太神啦！获得 +30🪙 和【18秒火箭喷气背包】，现在按住跳跃可以飞上天空搭城堡！';
            setTimeout(() => { overlayEl.classList.add('hidden'); paused = false; }, 1100);
          } else {
            window.SoundFX.wrong();
            fb.className = 'feedback-banner bad';
            fb.innerHTML = `💡 正确答案是【${q.options[q.ans]}】(${q.tip || ''})，幸运块还留着等你再来敲！`;
            setTimeout(() => { overlayEl.classList.add('hidden'); paused = false; }, 1500);
          }
        });
      });
    }

    const raycaster = new THREE.Raycaster();
    function raycastCenter() {
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = 6.5;
      const hits = raycaster.intersectObjects(meshes, false);
      return hits.length ? hits[0] : null;
    }

    function breakTargetBlock() {
      if (paused) return;
      const hit = raycastCenter();
      if (!hit) {
        window.AppUI.toast('👀 把画面中间十字准星对准方块再敲哦！', 1400);
        return;
      }
      const { x, y, z, type } = hit.object.userData;
      if (type === 'lucky') {
        openLuckyBlockQuiz(x, y, z);
        return;
      }
      if (y <= 0) {
        window.AppUI.toast('🌱 最底层大地不能挖穿哦！', 1300);
        return;
      }
      window.SoundFX.mine();
      setVoxel(x, y, z, null, true);
    }

    function placeTargetBlock() {
      if (paused) return;
      const hit = raycastCenter();
      if (!hit || !hit.face) {
        window.AppUI.toast('👀 把准星对准地面或其他方块再放砖哦！', 1400);
        return;
      }
      const { x, y, z } = hit.object.userData;
      const nx = x + Math.round(hit.face.normal.x);
      const ny = y + Math.round(hit.face.normal.y);
      const nz = z + Math.round(hit.face.normal.z);
      // 防止把自己卡进方块里
      if (Math.abs(nx - player.x) < 0.75 && Math.abs(nz - player.z) < 0.75 && Math.abs(ny - (player.y - 0.6)) < 1.1) {
        return;
      }
      if (ny > 14 || Math.abs(nx) > 10 || Math.abs(nz) > 10) return;
      window.SoundFX.place();
      setVoxel(nx, ny, nz, selectedBlock, true);
      const spec = specs[selectedBlock];
      if (spec) window.GameStore.trackThemeLike(spec.theme, 1);
    }

    // 输入状态（键盘 + 手机方向盘 + 划屏转视角）
    const keys = {};
    const dpadState = { fwd: false, back: false, left: false, right: false, jump: false };

    const onKD = e => {
      keys[e.code] = true;
      if (e.code === 'KeyQ') breakTargetBlock();
      if (e.code === 'KeyE') placeTargetBlock();
      if (e.code.startsWith('Digit')) {
        const n = Number(e.code.replace('Digit', '')) - 1;
        if (n >= 0 && n < BUILDABLE.length) selectHotbar(BUILDABLE[n]);
      }
    };
    const onKU = e => { keys[e.code] = false; };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);
    cleanupFns.push(() => {
      window.removeEventListener('keydown', onKD);
      window.removeEventListener('keyup', onKU);
    });

    // 拖动画面自由转动 3D 视角（手机/折叠屏/电脑鼠标全部零门槛丝滑兼容）
    let dragLook = false, dragId = null, lastX = 0, lastY = 0;
    const dom = renderer.domElement;
    const onPD = e => {
      if (paused) return;
      dragLook = true;
      dragId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      dom.setPointerCapture(e.pointerId);
    };
    const onPM = e => {
      if (!dragLook || e.pointerId !== dragId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      player.yaw -= dx * 0.0055;
      player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch - dy * 0.005));
    };
    const onPU = e => {
      if (e.pointerId === dragId) dragLook = false;
    };
    const onCtxMenu = e => { e.preventDefault(); placeTargetBlock(); };
    dom.addEventListener('pointerdown', onPD);
    dom.addEventListener('pointermove', onPM);
    dom.addEventListener('pointerup', onPU);
    dom.addEventListener('pointercancel', onPU);
    dom.addEventListener('contextmenu', onCtxMenu);
    cleanupFns.push(() => {
      dom.removeEventListener('pointerdown', onPD);
      dom.removeEventListener('pointermove', onPM);
      dom.removeEventListener('pointerup', onPU);
      dom.removeEventListener('pointercancel', onPU);
      dom.removeEventListener('contextmenu', onCtxMenu);
      renderer.dispose();
      boxGeo.dispose();
      cloudGeo.dispose();
      slimeGeo.dispose();
    });

    // 绑定手机 D-Pad 与动作按钮
    container.querySelectorAll('.dpad-btn').forEach(btn => {
      const dir = btn.dataset.dir;
      const down = e => { e.preventDefault(); dpadState[dir] = true; btn.classList.add('pressed'); };
      const up = e => { e.preventDefault(); dpadState[dir] = false; btn.classList.remove('pressed'); };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointerleave', up);
      btn.addEventListener('pointercancel', up);
    });

    const jumpBtn = container.querySelector('#btnVoxJump');
    jumpBtn.addEventListener('pointerdown', e => { e.preventDefault(); dpadState.jump = true; });
    jumpBtn.addEventListener('pointerup', () => { dpadState.jump = false; });
    jumpBtn.addEventListener('pointercancel', () => { dpadState.jump = false; });

    container.querySelector('#btnVoxBreak').addEventListener('click', breakTargetBlock);
    container.querySelector('#btnVoxPlace').addEventListener('click', placeTargetBlock);
    container.querySelector('#btnVoxExit').addEventListener('click', () => { stop(); onExit(); });
    container.querySelector('#btnVoxFs').addEventListener('click', () => window.AppUI.toggleFullscreen());
    container.querySelector('#btnVoxResetPos').addEventListener('click', () => {
      player.x = 0; player.y = 3; player.z = 3.5; player.vy = 0;
      window.SoundFX.hop();
    });

    function selectHotbar(id) {
      selectedBlock = id;
      window.SoundFX.click();
      container.querySelectorAll('.v-slot').forEach(el => {
        el.classList.toggle('active', el.dataset.blk === id);
      });
    }
    container.querySelectorAll('.v-slot').forEach(el => {
      el.addEventListener('click', () => selectHotbar(el.dataset.blk));
    });

    let elapsed = 0;
    let lastTs = performance.now();

    function update(dt) {
      if (paused) return;
      elapsed += dt;

      if (jetpackTime > 0) jetpackTime = Math.max(0, jetpackTime - dt);

      // 移动方向向量
      let fwd = 0, right = 0;
      if (keys['KeyW'] || keys['ArrowUp'] || dpadState.fwd) fwd += 1;
      if (keys['KeyS'] || keys['ArrowDown'] || dpadState.back) fwd -= 1;
      if (keys['KeyD'] || keys['ArrowRight'] || dpadState.right) right += 1;
      if (keys['KeyA'] || keys['ArrowLeft'] || dpadState.left) right -= 1;

      const moveSpeed = 5.2;
      const sinY = Math.sin(player.yaw);
      const cosY = Math.cos(player.yaw);
      let dx = (-sinY * fwd + cosY * right);
      let dz = (-cosY * fwd - sinY * right);
      const len = Math.hypot(dx, dz);
      if (len > 0.01) {
        dx = (dx / len) * moveSpeed * dt;
        dz = (dz / len) * moveSpeed * dt;
      }

      // 分轴简单碰撞检测
      const nx = Math.max(-9.2, Math.min(9.2, player.x + dx));
      if (!hasSolidAt(nx, player.y - 0.5, player.z) && !hasSolidAt(nx, player.y - 1.2, player.z)) {
        player.x = nx;
      }
      const nz = Math.max(-9.2, Math.min(9.2, player.z + dz));
      if (!hasSolidAt(player.x, player.y - 0.5, nz) && !hasSolidAt(player.x, player.y - 1.2, nz)) {
        player.z = nz;
      }

      // 跳跃 & 喷气背包飞行
      const wantJump = keys['Space'] || dpadState.jump;
      if (wantJump && jetpackTime > 0) {
        player.vy = 5.5;
        player.onGround = false;
      } else if (wantJump && player.onGround) {
        player.vy = 7.4;
        player.onGround = false;
        window.SoundFX.jump();
      }

      player.vy -= 20 * dt;
      const nextY = player.y + player.vy * dt;
      // 脚底高度在 player.y - 1.5
      if (player.vy < 0 && hasSolidAt(player.x, nextY - 1.55, player.z)) {
        player.y = Math.round(nextY - 1.55) + 2.05;
        player.vy = 0;
        player.onGround = true;
      } else if (nextY < -4) {
        // 掉出岛屿温柔送回出生点
        player.x = 0; player.y = 3.5; player.z = 3.5; player.vy = 0;
      } else {
        player.y = nextY;
        player.onGround = false;
      }

      // 相机跟随
      camera.position.set(player.x, player.y, player.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;

      // 云朵飘动 + 幸运块旋转微动
      clouds.forEach(c => {
        c.position.x += dt * 0.45;
        if (c.position.x > 18) c.position.x = -18;
      });

      // 3D 弹跳史莱姆巡逻 & 踩扁爆金币！
      slimes.forEach(sl => {
        sl.hopPhase += dt * 5;
        if (sl.cooldown > 0) sl.cooldown -= dt;
        const m = sl.mesh;
        m.position.x += sl.vx * dt;
        m.position.z += sl.vz * dt;
        if (Math.abs(m.position.x) > 8) sl.vx *= -1;
        if (Math.abs(m.position.z) > 8) sl.vz *= -1;
        m.position.y = 0.88 + Math.abs(Math.sin(sl.hopPhase)) * 0.9;
        m.rotation.y += dt * 1.4;

        const dHoriz = Math.hypot(m.position.x - player.x, m.position.z - player.z);
        if (dHoriz < 1.05 && sl.cooldown <= 0) {
          if (player.vy < -0.5 && player.y > m.position.y + 0.5) {
            // 空中踩扁史莱姆！
            player.vy = 7.8;
            sl.cooldown = 2.0;
            m.position.set((Math.random() - 0.5) * 14, 1.0, (Math.random() - 0.5) * 14);
            window.GameStore.grantReward({ coins: 10 });
            window.SoundFX.smash();
            window.AppUI.toast('💥 空中踩扁 3D 史莱姆！+10🪙', 1400);
          } else if (Math.abs(player.y - 1.5 - m.position.y) < 0.9) {
            // 轻推弹开，超有互动感
            sl.cooldown = 1.2;
            player.vy = 4.5;
            window.SoundFX.hop();
            window.AppUI.toast('👾 哎呀撞到弹跳史莱姆！跳起来踩扁它！', 1400);
          }
        }
      });

      const chEl = container.querySelector('#voxChests');
      if (chEl) chEl.textContent = chestsOpened;
      const jetEl = container.querySelector('#voxJetChip');
      if (jetEl) {
        jetEl.textContent = jetpackTime > 0 ? `🚀 喷气飞行中 ${Math.ceil(jetpackTime)}s` : '🚀 敲❓解锁喷气背包';
      }
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      update(dt);
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  return { start, stop };
})();
