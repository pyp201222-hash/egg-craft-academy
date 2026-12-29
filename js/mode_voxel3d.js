// 模式三：《3D 像素方块大冒险》（5大立体主题闯关岛屿 + 32×32高清立体纹理 + 3D碎块爆裂 + 旋转水晶宝石 + 喷气背包）
window.ModeVoxel3D = (function () {
  let rafId = null;
  let cleanupFns = [];

  const STAGES = [
    { id: 1, name: '樱花浮空花园', sky: 0x6EC6FF, fog: 0xBEE6FF, ground: 'grass', treeLeaf: 'sakura', tower: 'princess', goalGems: 4 },
    { id: 2, name: '糖果彩虹天梯', sky: 0xFFB5D8, fog: 0xFFE0EE, ground: 'candy', treeLeaf: 'sakura', tower: 'candy', goalGems: 5 },
    { id: 3, name: '水晶公主双塔', sky: 0x9B72F2, fog: 0xDEC8FF, ground: 'princess', treeLeaf: 'sakura', tower: 'princess', goalGems: 5 },
    { id: 4, name: '火山恐龙遗迹', sky: 0xFF9F5A, fog: 0xFFD2A6, ground: 'dino', treeLeaf: 'leaf', tower: 'dino', goalGems: 6 },
    { id: 5, name: '银河星际空间站', sky: 0x111538, fog: 0x1E2257, ground: 'space', treeLeaf: 'glow', tower: 'space', goalGems: 6 }
  ];

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    cleanupFns.forEach(fn => { try { fn(); } catch (e) {} });
    cleanupFns = [];
  }

  function makeTex32(drawFn) {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const g = c.getContext('2d');
    drawFn(g);
    // 细微高光立体棱边
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 30, 30);
    g.strokeStyle = 'rgba(0,0,0,0.18)';
    g.strokeRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  function createMaterials() {
    const grassTop = makeTex32(g => {
      g.fillStyle = '#53C447'; g.fillRect(0, 0, 32, 32);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = i % 2 ? '#7AE56B' : '#3EA336';
        g.fillRect((i * 11) % 30, (i * 7) % 30, 3, 3);
      }
    });
    const grassSide = makeTex32(g => {
      g.fillStyle = '#8B5A3C'; g.fillRect(0, 0, 32, 32);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = i % 2 ? '#A06D4A' : '#6E442B';
        g.fillRect((i * 13) % 30, 8 + (i * 5) % 22, 3, 3);
      }
      g.fillStyle = '#53C447'; g.fillRect(0, 0, 32, 9);
      g.fillStyle = '#3EA336';
      for (let x = 0; x < 32; x += 6) g.fillRect(x, 8, 3, 4);
    });
    const dirtBot = makeTex32(g => {
      g.fillStyle = '#7C4D31'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#996444';
      for (let i = 0; i < 36; i++) g.fillRect((i * 7) % 29, (i * 11) % 29, 3, 3);
    });

    const specs = {
      grass: {
        name: '草方块', icon: '🟩', theme: 'pets',
        mat: [
          new THREE.MeshLambertMaterial({ map: grassSide }),
          new THREE.MeshLambertMaterial({ map: grassSide }),
          new THREE.MeshLambertMaterial({ map: grassTop }),
          new THREE.MeshLambertMaterial({ map: dirtBot }),
          new THREE.MeshLambertMaterial({ map: grassSide }),
          new THREE.MeshLambertMaterial({ map: grassSide })
        ]
      },
      wood: {
        name: '原木砖', icon: '🪵', theme: 'pets',
        mat: new THREE.MeshLambertMaterial({
          map: makeTex32(g => {
            g.fillStyle = '#C48B56'; g.fillRect(0, 0, 32, 32);
            g.fillStyle = '#9A6638';
            [7, 15, 23, 31].forEach(y => g.fillRect(0, y, 32, 2));
            g.fillStyle = '#DFA770';
            g.fillRect(3, 2, 10, 2); g.fillRect(16, 10, 11, 2); g.fillRect(5, 18, 12, 2);
          })
        })
      },
      princess: {
        name: '粉晶砖', icon: '🏰', theme: 'princess',
        mat: new THREE.MeshLambertMaterial({
          map: makeTex32(g => {
            g.fillStyle = '#F9A8D4'; g.fillRect(0, 0, 32, 32);
            g.fillStyle = '#FCE7F3'; g.fillRect(0, 0, 32, 3); g.fillRect(0, 16, 32, 3);
            g.fillStyle = '#EC4899'; g.fillRect(15, 3, 2, 13); g.fillRect(30, 19, 2, 13);
            g.fillStyle = '#FFF'; g.fillRect(4, 6, 4, 4); g.fillRect(20, 22, 4, 4);
          })
        })
      },
      candy: {
        name: '糖果砖', icon: '🧁', theme: 'candy',
        mat: new THREE.MeshLambertMaterial({
          map: makeTex32(g => {
            g.fillStyle = '#FDBA74'; g.fillRect(0, 0, 32, 32);
            g.fillStyle = '#FFF1F2'; g.fillRect(0, 0, 32, 11);
            for (let x = 2; x < 30; x += 6) g.fillRect(x, 10, 4, 4);
            g.fillStyle = '#FB7185'; g.fillRect(4, 3, 4, 3); g.fillRect(20, 4, 4, 3);
            g.fillStyle = '#38BDF8'; g.fillRect(12, 5, 4, 3); g.fillStyle = '#FACC15'; g.fillRect(26, 2, 3, 3);
          })
        })
      },
      dino: {
        name: '火山岩', icon: '🪨', theme: 'dino',
        mat: new THREE.MeshLambertMaterial({
          map: makeTex32(g => {
            g.fillStyle = '#6B635E'; g.fillRect(0, 0, 32, 32);
            g.fillStyle = '#4B4440'; g.fillRect(3, 4, 10, 8); g.fillRect(18, 16, 11, 10);
            g.fillStyle = '#F97316'; g.fillRect(8, 20, 5, 4); g.fillRect(22, 6, 4, 4);
            g.fillStyle = '#FDE047'; g.fillRect(9, 21, 2, 2);
          })
        })
      },
      space: {
        name: '银河砖', icon: '🌌', theme: 'space',
        mat: new THREE.MeshLambertMaterial({
          map: makeTex32(g => {
            g.fillStyle = '#242068'; g.fillRect(0, 0, 32, 32);
            g.fillStyle = '#4F46E5'; g.fillRect(2, 2, 28, 3); g.fillRect(2, 27, 28, 3);
            g.fillStyle = '#FDE047'; g.fillRect(7, 9, 3, 3); g.fillRect(22, 19, 3, 3);
            g.fillStyle = '#38BDF8'; g.fillRect(17, 10, 2, 2); g.fillRect(10, 21, 2, 2);
          })
        })
      },
      sakura: {
        name: '樱花簇', icon: '🌸', theme: 'princess',
        mat: new THREE.MeshLambertMaterial({
          map: makeTex32(g => {
            g.fillStyle = '#F472B6'; g.fillRect(0, 0, 32, 32);
            for (let i = 0; i < 42; i++) {
              g.fillStyle = i % 3 === 0 ? '#FFF1F2' : (i % 3 === 1 ? '#FBCFE8' : '#EC4899');
              g.fillRect((i * 11) % 28, (i * 7) % 28, 4, 4);
            }
          })
        })
      },
      leaf: {
        name: '翡翠叶', icon: '🌿', theme: 'pets',
        mat: new THREE.MeshLambertMaterial({
          map: makeTex32(g => {
            g.fillStyle = '#22C55E'; g.fillRect(0, 0, 32, 32);
            for (let i = 0; i < 40; i++) {
              g.fillStyle = i % 2 ? '#86EFAC' : '#15803D';
              g.fillRect((i * 9) % 28, (i * 13) % 28, 4, 4);
            }
          })
        })
      },
      glow: {
        name: '星光灯', icon: '💡', theme: 'space',
        mat: new THREE.MeshLambertMaterial({
          emissive: new THREE.Color(0x664400),
          map: makeTex32(g => {
            g.fillStyle = '#F59E0B'; g.fillRect(0, 0, 32, 32);
            g.fillStyle = '#FEF08A'; g.fillRect(4, 4, 24, 24);
            g.fillStyle = '#FFFFFF'; g.fillRect(9, 9, 14, 14);
          })
        })
      },
      lucky: {
        name: '幸运块', icon: '❓', theme: 'princess',
        mat: new THREE.MeshLambertMaterial({
          emissive: new THREE.Color(0x775500),
          map: makeTex32(g => {
            g.fillStyle = '#D97706'; g.fillRect(0, 0, 32, 32);
            g.fillStyle = '#FDE047'; g.fillRect(3, 3, 26, 26);
            g.fillStyle = '#78350F';
            g.fillRect(10, 6, 12, 4); g.fillRect(18, 10, 4, 6); g.fillRect(14, 15, 4, 5); g.fillRect(14, 23, 4, 4);
          })
        })
      }
    };
    return specs;
  }

  // 构建带可爱大眼睛和果冻外壳的 3D 史莱姆模型！
  function makeCute3DSlime(hexColor) {
    const grp = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.82, 0.88),
      new THREE.MeshLambertMaterial({ color: hexColor, transparent: true, opacity: 0.88 })
    );
    grp.add(outer);
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.50, 0.54),
      new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: new THREE.Color(hexColor).multiplyScalar(0.25) })
    );
    grp.add(core);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b4b });
    const eyeGeo = new THREE.BoxGeometry(0.14, 0.16, 0.08);
    const eL = new THREE.Mesh(eyeGeo, eyeMat); eL.position.set(-0.2, 0.08, 0.45);
    const eR = new THREE.Mesh(eyeGeo, eyeMat); eR.position.set(0.2, 0.08, 0.45);
    grp.add(eL, eR);
    return grp;
  }

  function start(container, subject, onExit, stageNum = 1) {
    stop();
    window.SoundFX.unlock();
    window.SoundFX.playBgm('voxel');
    window.GameStore.startActivity('voxel_3d');

    const stageCfg = STAGES[Math.max(0, Math.min(STAGES.length - 1, stageNum - 1))];
    const specs = createMaterials();
    const BUILDABLE = ['grass', 'wood', 'princess', 'candy', 'dino', 'space', 'sakura', 'glow'];
    let selectedBlock = stageCfg.tower || 'princess';
    let jetpackTime = 0;
    let speedBoostTime = 0;  // 3D 疾风晶石加速
    let superJumpTime = 0;   // 3D 超级弹簧跳（直接跃上城堡顶！）
    let doubleCoinTime = 0;  // 3D 双倍幸运星
    let collectedGems = 0;
    let paused = false;
    let stageDone = false;

    container.innerHTML = `
      <div class="action-stage" id="voxelStage">
        <div id="voxelViewport" style="width:100%;height:100%;position:relative"></div>
        <div class="voxel-crosshair"></div>

        <div class="action-hud-top">
          <div class="hud-cluster">
            <button class="btn btn-sm btn-dark" id="btnVoxExit">⬅️ 选关</button>
            <div class="hud-chip">🌍 第${stageCfg.id}关·${stageCfg.name}</div>
            <div class="hud-chip hud-chip-gold">💎 <span id="voxGems">0</span>/${stageCfg.goalGems}</div>
            <div class="hud-chip" id="voxSaveBadge" style="border-color:#4ADE80;color:#86EFAC">💾 已自动保存</div>
            <div class="hud-chip" id="voxJetChip">✨ 找发光3D晶石得道具</div>
          </div>
          <div class="hud-cluster">
            <button class="btn btn-sm btn-dark" id="btnVoxResetPos">🧭 复位</button>
            <button class="btn btn-sm btn-dark" id="btnVoxResetIsland" title="恢复本岛初始地形">🧹 重置本岛</button>
            <button class="btn btn-sm btn-dark" id="btnVoxFs" title="切换全屏">⛶</button>
          </div>
        </div>

        <div style="position:absolute;top:calc(52px + var(--safe-top));left:50%;transform:translateX(-50%);z-index:12;background:rgba(15,12,30,0.72);color:#FFF;padding:4px 12px;border-radius:999px;font-size:11.5px;font-weight:800;pointer-events:none;white-space:nowrap">
          💎 收集光柱下的旋转水晶宝石通关 ｜ 敲金色❓解锁飞行背包 ｜ 踩扁 3D 史莱姆爆金币！
        </div>

        <div class="voxel-dpad">
          <div></div><button class="dpad-btn" data-dir="fwd">⬆️</button><div></div>
          <button class="dpad-btn" data-dir="left">⬅️</button><button class="dpad-btn" data-dir="back">⬇️</button><button class="dpad-btn" data-dir="right">➡️</button>
          <div></div><div></div><div></div>
        </div>

        <div class="voxel-actions-right">
          <button class="touch-act-btn big-jump" id="btnVoxJump">⬆️<span class="t-lbl">跳/飞</span></button>
          <button class="touch-act-btn" id="btnVoxBreak" style="background:rgba(239,68,68,0.85)">⛏️<span class="t-lbl">敲碎</span></button>
          <button class="touch-act-btn" id="btnVoxPlace" style="background:rgba(34,197,94,0.85)">🧱<span class="t-lbl">放砖</span></button>
        </div>

        <div class="voxel-hotbar">
          ${BUILDABLE.map((id, idx) => `
            <button class="v-slot ${id === selectedBlock ? 'active' : ''}" data-blk="${id}" title="按键 ${idx + 1}">
              <span>${specs[id].icon}</span><span class="v-slot-name">${specs[id].name}</span>
            </button>`).join('')}
        </div>

        <div id="voxelOverlay" class="action-overlay hidden"></div>
      </div>`;

    const stageEl = container.querySelector('#voxelStage');
    const viewport = container.querySelector('#voxelViewport');
    const overlayEl = container.querySelector('#voxelOverlay');

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(stageCfg.sky);
    scene.fog = new THREE.Fog(stageCfg.fog, 16, 46);

    const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 90);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    viewport.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x5c6f7e, 1.0));
    const sun = new THREE.DirectionalLight(0xfff6dd, 0.9);
    sun.position.set(14, 28, 12);
    scene.add(sun);

    // 浮云与星辰
    const clouds = [];
    const cloudGeo = new THREE.BoxGeometry(3.6, 0.75, 2.2);
    const cloudMat = new THREE.MeshBasicMaterial({ color: stageCfg.id === 5 ? 0xfde047 : 0xffffff, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 10; i++) {
      const cl = new THREE.Mesh(cloudGeo, cloudMat);
      cl.position.set((Math.random() - 0.5) * 34, 12 + Math.random() * 5, (Math.random() - 0.5) * 34);
      scene.add(cl);
      clouds.push(cl);
    }

    // 清澈蓝色装饰池塘
    const waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 4),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(-5, 0.42, 4);
    scene.add(waterMesh);

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const shardGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const shardMatCache = new Map();
    const voxelMap = new Map();
    const meshes = [];
    const shards = []; // 敲方块爆裂的 3D 碎块粒子！
    const keyOf = (x, y, z) => `${x},${y},${z}`;

    function spawnShards(x, y, z, hexColor = 0xfde047) {
      let mat = shardMatCache.get(hexColor);
      if (!mat) {
        mat = new THREE.MeshLambertMaterial({ color: hexColor });
        shardMatCache.set(hexColor, mat);
      }
      for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(shardGeo, mat);
        m.position.set(x + (Math.random() - 0.5) * 0.5, y + (Math.random() - 0.5) * 0.5, z + (Math.random() - 0.5) * 0.5);
        scene.add(m);
        shards.push({ mesh: m, vx: (Math.random() - 0.5) * 5, vy: 2.5 + Math.random() * 4, vz: (Math.random() - 0.5) * 5, life: 0.7 });
      }
    }

    const stageKey = String(stageCfg.id);
    let saveFlashTimer = null;

    function flashSaveBadge() {
      const el = container.querySelector('#voxSaveBadge');
      if (!el) return;
      el.textContent = '💾 刚刚已保存 ✓';
      el.style.background = 'rgba(22, 163, 74, 0.88)';
      if (saveFlashTimer) clearTimeout(saveFlashTimer);
      saveFlashTimer = setTimeout(() => {
        el.textContent = '💾 已自动保存';
        el.style.background = '';
      }, 1100);
    }
    cleanupFns.push(() => { if (saveFlashTimer) clearTimeout(saveFlashTimer); });

    function setVoxel(x, y, z, type, saveDelta = false) {
      const k = keyOf(x, y, z);
      const old = voxelMap.get(k);
      if (old) {
        scene.remove(old.mesh);
        const i = meshes.indexOf(old.mesh);
        if (i >= 0) meshes.splice(i, 1);
        voxelMap.delete(k);
      }
      if (type && specs[type]) {
        const mesh = new THREE.Mesh(boxGeo, specs[type].mat);
        mesh.position.set(x, y, z);
        mesh.userData = { x, y, z, type };
        scene.add(mesh);
        voxelMap.set(k, { type, mesh });
        meshes.push(mesh);
      }
      if (saveDelta) {
        window.GameStore.commit(s => {
          if (!s.voxels3dByStage) s.voxels3dByStage = {};
          if (!s.voxels3dByStage[stageKey]) s.voxels3dByStage[stageKey] = {};
          s.voxels3dByStage[stageKey][k] = type || null;
          if (stageKey === '1') s.voxels3d[k] = type || null;
        });
        flashSaveBadge();
      }
    }

    // 性能优化核心：用 1 块 19×19 平铺像素纹理的大地基替代 361 个独立小方块（WebGL Draw Call 暴降 80%，手机稳锁 60FPS！）
    const groundSrcMat = Array.isArray(specs[stageCfg.ground].mat) ? specs[stageCfg.ground].mat[2] : specs[stageCfg.ground].mat;
    const groundTex = groundSrcMat.map.clone();
    groundTex.wrapS = THREE.RepeatWrapping;
    groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(19, 19);
    groundTex.needsUpdate = true;
    const groundGeo = new THREE.BoxGeometry(19, 1, 19);
    const groundMat = new THREE.MeshLambertMaterial({ map: groundTex });
    const groundSlab = new THREE.Mesh(groundGeo, groundMat);
    groundSlab.position.set(0, 0, 0);
    groundSlab.userData = { isGround: true, y: 0 };
    scene.add(groundSlab);
    meshes.push(groundSlab);

    // 边缘点缀起伏丘陵方块
    for (let x = -9; x <= 9; x += 2) {
      setVoxel(x, 1, -9, stageCfg.ground, false);
      setVoxel(x, 1, 9, stageCfg.ground, false);
    }
    for (let z = -7; z <= 7; z += 2) {
      setVoxel(-9, 1, z, stageCfg.ground, false);
      setVoxel(9, 1, z, stageCfg.ground, false);
    }
    // 主题树木
    [[-7, -6], [7, -6], [7, 6]].forEach(([tx, tz]) => {
      for (let y = 1; y <= 3; y++) setVoxel(tx, y, tz, 'wood', false);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) setVoxel(tx + dx, 4, tz + dz, stageCfg.treeLeaf, false);
      }
      setVoxel(tx, 5, tz, stageCfg.treeLeaf, false);
    });
    // 精美主题凉亭/城堡塔
    for (let y = 1; y <= 4; y++) {
      setVoxel(4, y, 3, stageCfg.tower, false);
      setVoxel(7, y, 3, stageCfg.tower, false);
      setVoxel(4, y, 6, stageCfg.tower, false);
      setVoxel(7, y, 6, stageCfg.tower, false);
    }
    for (let x = 4; x <= 7; x++) {
      for (let z = 3; z <= 6; z++) setVoxel(x, 5, z, stageCfg.treeLeaf, false);
    }
    setVoxel(5, 1, 4, 'glow', false);

    // 浮空 3D 阶梯跑酷路线
    const stairs = [
      [0, 1, -2], [-1, 2, -4], [-2, 3, -6], [0, 4, -7],
      [2, 5, -7], [4, 6, -5], [4, 7, -2], [2, 7, 0]
    ];
    stairs.forEach(([sx, sy, sz], i) => setVoxel(sx, sy, sz, i % 2 === 0 ? stageCfg.tower : 'glow', false));

    // 黄金 "?" 幸运方块
    [[0, 2, -1], [-2, 4, -6], [4, 8, -2], [5, 2, 5]].forEach(([lx, ly, lz]) => setVoxel(lx, ly, lz, 'lucky', false));

    // 加载当前岛屿（第 1~5 关全部独立支持！）之前保存的 3D 自由建造方块
    const stAll = window.GameStore.getState();
    const saved = (stAll.voxels3dByStage && stAll.voxels3dByStage[stageKey]) || (stageKey === '1' ? stAll.voxels3d : null) || {};
    Object.keys(saved).forEach(k => {
      const p = k.split(',').map(Number);
      if (p.length === 3) setVoxel(p[0], p[1], p[2], saved[k], false);
    });

    // 旋转发光 3D 水晶宝石 + 冲天引导光柱（目标感极强！）
    const gemSpots = [
      [0, 2.2, -2], [-2, 4.2, -6], [4, 7.2, -5], [5.5, 2.2, 4.5], [-6, 2.2, -4], [2, 8.2, 0]
    ].slice(0, stageCfg.goalGems);

    const gemGeo = new THREE.OctahedronGeometry(0.42, 0);
    const beamGeo = new THREE.CylinderGeometry(0.08, 0.22, 10, 8, 1, true);
    const gems3D = gemSpots.map(([gx, gy, gz], idx) => {
      const col = [0x38bdf8, 0xf472b6, 0xfacc15, 0x4ade80, 0xa855f7, 0xfb7185][idx % 6];
      const mesh = new THREE.Mesh(gemGeo, new THREE.MeshLambertMaterial({ color: col, emissive: new THREE.Color(col).multiplyScalar(0.55) }));
      mesh.position.set(gx, gy, gz);
      scene.add(mesh);
      const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
      beam.position.set(gx, gy + 5, gz);
      scene.add(beam);
      return { mesh, beam, baseY: gy, collected: false, col };
    });

    // 4 颗 3D 关卡特殊道具晶石（加速风火轮 / 超级弹簧跳 / 火箭飞行宝珠 / 双倍幸运星，捡完 18 秒后自动刷新！）
    const orbGeo = new THREE.DodecahedronGeometry(0.45, 0);
    const orbSpecs = [
      { kind: 'speed', pos: [-3, 1.5, 0], col: 0x22d3ee, msg: '⚡ 拾取【3D 疾风晶石】！15 秒风火轮极速奔跑！' },
      { kind: 'superjump', pos: [2, 1.5, 2], col: 0x4ade80, msg: '🦘 拾取【超级弹簧晶石】！15 秒一跳 4 格直上屋顶！' },
      { kind: 'jetpack', pos: [-4, 1.5, -5], col: 0xf97316, msg: '🚀 拾取【火箭飞行宝珠】！18 秒自由飞天！' },
      { kind: 'star2x', pos: [6, 1.5, -2], col: 0xfacc15, msg: '⭐ 拾取【双倍幸运星】！18 秒踩怪与宝石金币 ×2！' }
    ];
    const powerOrbs = orbSpecs.map(sp => {
      const m = new THREE.Mesh(orbGeo, new THREE.MeshLambertMaterial({ color: sp.col, emissive: new THREE.Color(sp.col).multiplyScalar(0.65) }));
      m.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
      scene.add(m);
      return Object.assign({ mesh: m, baseY: sp.pos[1], respawn: 0 }, sp);
    });

    // 4 只可爱立体 3D 弹跳史莱姆
    const slimes = [0xff5d8f, 0x38bdf8, 0xa855f7, 0x4ade80].map((col, idx) => {
      const grp = makeCute3DSlime(col);
      grp.position.set(idx % 2 === 0 ? -4 + idx : 5 - idx, 1.0, idx < 2 ? -2 : 4);
      scene.add(grp);
      return { mesh: grp, vx: (Math.random() - 0.5) * 2.6, vz: (Math.random() - 0.5) * 2.6, phase: idx * 1.3, cd: 0 };
    });

    const player = { x: 0, y: 2.6, z: 4.0, vy: 0, yaw: 0, pitch: -0.08, onGround: false };

    function resize() {
      const rect = stageEl.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(400, Math.floor(rect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
    }
    resize();
    window.addEventListener('resize', resize);
    cleanupFns.push(() => window.removeEventListener('resize', resize));

    function hasSolidAt(wx, wy, wz) {
      const rx = Math.round(wx), ry = Math.round(wy), rz = Math.round(wz);
      if (ry === 0 && rx >= -9 && rx <= 9 && rz >= -9 && rz <= 9) return true;
      return voxelMap.has(keyOf(rx, ry, rz));
    }

    function showStageClear() {
      stageDone = true;
      paused = true;
      window.SoundFX.win();
      const coins = 45 + stageCfg.id * 12;
      window.GameStore.grantReward({ coins, stars: 3 });
      window.GameStore.updateHighScore('voxel_3d', stageCfg.id * 200);
      let unlocked = false;
      if (stageCfg.id < STAGES.length) {
        unlocked = window.GameStore.unlockNextStage('voxel_3d', stageCfg.id + 1, STAGES.length);
      }

      overlayEl.classList.remove('hidden');
      overlayEl.innerHTML = `
        <div class="overlay-panel">
          <div style="font-size:56px">👑</div>
          <h2 style="margin:6px 0">第 ${stageCfg.id} 关【${stageCfg.name}】3D 寻宝通关！</h2>
          ${unlocked ? `<div class="q-tag q-tag-review" style="display:inline-block;margin-bottom:8px">🔓 已解锁第 ${stageCfg.id + 1} 关【${STAGES[stageCfg.id].name}】！</div>` : ''}
          <p style="color:var(--ink-sub)">已集齐全部 ${stageCfg.goalGems} 颗 3D 魔法水晶宝石，赢得 <strong>+${coins} 🪙</strong>！</p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px">
            ${stageCfg.id < STAGES.length ? `<button class="btn btn-green" id="btnNextVox">🚀 飞往第 ${stageCfg.id + 1} 关！</button>` : ''}
            <button class="btn btn-blue" id="btnKeepBuild">🧱 留在本岛继续自由建造</button>
            <button class="btn btn-soft" id="btnVoxBack">🗺️ 返回关卡地图</button>
          </div>
        </div>`;

      const nb = overlayEl.querySelector('#btnNextVox');
      if (nb) nb.addEventListener('click', () => start(container, subject, onExit, stageCfg.id + 1));
      overlayEl.querySelector('#btnKeepBuild').addEventListener('click', () => {
        overlayEl.classList.add('hidden');
        paused = false;
        jetpackTime = 60;
        window.AppUI.toast('🚀 赠送 60 秒自由飞行建造时间！');
      });
      overlayEl.querySelector('#btnVoxBack').addEventListener('click', () => { stop(); onExit(); });
    }

    function openLuckyQuiz(bx, by, bz) {
      paused = true;
      if (drag && dragId !== null) {
        try { dom.releasePointerCapture(dragId); } catch (e) {}
      }
      drag = false;
      dragId = null;
      dpad.fwd = dpad.back = dpad.left = dpad.right = dpad.jump = false;

      window.SoundFX.gacha();
      const curState = window.GameStore.getState();
      const q = window.CurriculumDB.getQuestion(subject, curState.analytics.wrongPool);
      let selectedIdx = null;
      let submitted = false;

      overlayEl.classList.remove('hidden');
      overlayEl.innerHTML = `
        <div class="overlay-panel">
          <div class="q-tag q-tag-review" style="display:inline-block">❓ 3D 黄金幸运方块挑战！</div>
          <div style="font-size:clamp(18px,3.6vw,24px);font-weight:900;margin:10px 0 6px">${q.q}</div>
          ${q.visualHtml ? `<div style="display:flex;justify-content:center;margin:6px 0">${q.visualHtml}</div>` : ''}
          ${q.speakText ? `<div style="margin:6px 0"><button type="button" class="btn btn-sm btn-blue" id="btnVoxSpeak">🔊 听英语 (${q.speakText})</button></div>` : ''}
          <div class="options-2x2">
            ${q.options.map((opt, idx) => `<button type="button" class="opt-btn vox-opt" data-idx="${idx}">${opt}</button>`).join('')}
          </div>
          <div id="voxQuizFb"></div>
          <div id="voxQuizActions" style="margin-top:12px">
            <button type="button" class="btn btn-green" id="btnVoxConfirm" style="width:100%;opacity:0.55" disabled>
              👆 请先点选上面一个答案
            </button>
          </div>
        </div>`;

      if (q.speakText) {
        const sp = overlayEl.querySelector('#btnVoxSpeak');
        if (sp) sp.addEventListener('click', e => { e.stopPropagation(); window.SoundFX.speak(q.speakText, 'en-US'); });
        window.SoundFX.speak(q.speakText, 'en-US');
      }

      const confirmBtn = overlayEl.querySelector('#btnVoxConfirm');

      function submitAnswer() {
        if (submitted || selectedIdx === null) return;
        submitted = true;
        const idx = selectedIdx;
        const isRight = idx === q.ans;
        try { window.GameStore.recordAnswer(q, isRight); } catch (e) {}
        overlayEl.querySelectorAll('.vox-opt').forEach((b, i) => {
          b.classList.remove('selected-opt');
          if (i === q.ans) b.classList.add('right');
          else if (i === idx) b.classList.add('wrong');
        });
        const fb = overlayEl.querySelector('#voxQuizFb');
        const actWrap = overlayEl.querySelector('#voxQuizActions');
        if (isRight) {
          jetpackTime = 22;
          window.GameStore.grantReward({ coins: 30, stars: 2 });
          try { window.SoundFX.turbo(); } catch (e) {}
          spawnShards(bx, by, bz, 0xfde047);
          setVoxel(bx, by, bz, null, false);
          fb.className = 'feedback-banner ok';
          fb.innerHTML = '🚀 回答正确！+30🪙 并解锁【22秒火箭喷气背包】，按住跳跃键飞上天空拿宝石！';
        } else {
          try { window.SoundFX.wrong(); } catch (e) {}
          fb.className = 'feedback-banner bad';
          fb.innerHTML = `💡 正确答案是【${q.options[q.ans]}】(${q.tip || ''})，再敲一次试试吧！`;
        }
        let closed = false;
        const goBack = () => {
          if (closed) return;
          closed = true;
          overlayEl.classList.add('hidden');
          paused = false;
        };
        actWrap.innerHTML = `<button type="button" class="btn btn-primary" id="btnVoxResume" style="width:100%">🚀 马上回到 3D 世界！</button>`;
        actWrap.querySelector('#btnVoxResume').addEventListener('click', e => { e.stopPropagation(); goBack(); });
        const tid = setTimeout(goBack, isRight ? 1300 : 2100);
        cleanupFns.push(() => clearTimeout(tid));
      }

      overlayEl.querySelectorAll('.vox-opt').forEach(btn => {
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
          overlayEl.querySelectorAll('.vox-opt').forEach((b, i) => b.classList.toggle('selected-opt', i === idx));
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

    const raycaster = new THREE.Raycaster();
    function raycastCenter() {
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = 7.0;
      const hits = raycaster.intersectObjects(meshes, false);
      return hits.length ? hits[0] : null;
    }

    function breakTarget() {
      if (paused) return;
      const hit = raycastCenter();
      if (!hit) { window.AppUI.toast('👀 把屏幕中间十字准星对准方块再点敲碎！', 1300); return; }
      const ud = hit.object.userData;
      if (ud.isGround || ud.y <= 0) { window.AppUI.toast('🌱 最底层岛基不能挖穿哦！', 1200); return; }
      if (ud.type === 'lucky') { openLuckyQuiz(ud.x, ud.y, ud.z); return; }
      window.SoundFX.mine();
      spawnShards(ud.x, ud.y, ud.z, 0xf472b6);
      setVoxel(ud.x, ud.y, ud.z, null, true);
    }

    function placeTarget() {
      if (paused) return;
      const hit = raycastCenter();
      if (!hit || !hit.face) { window.AppUI.toast('👀 把十字准星对准方块或地面再放砖！', 1300); return; }
      const ud = hit.object.userData;
      let nx, ny, nz;
      if (ud.isGround) {
        nx = Math.round(hit.point.x);
        ny = 1;
        nz = Math.round(hit.point.z);
      } else {
        nx = ud.x + Math.round(hit.face.normal.x);
        ny = ud.y + Math.round(hit.face.normal.y);
        nz = ud.z + Math.round(hit.face.normal.z);
      }
      if (Math.abs(nx - player.x) < 0.75 && Math.abs(nz - player.z) < 0.75 && Math.abs(ny - (player.y - 0.6)) < 1.1) return;
      if (ny > 14 || Math.abs(nx) > 10 || Math.abs(nz) > 10) return;
      window.SoundFX.place();
      setVoxel(nx, ny, nz, selectedBlock, true);
      if (specs[selectedBlock]) window.GameStore.trackThemeLike(specs[selectedBlock].theme, 1);
    }

    const keys = {};
    const dpad = { fwd: false, back: false, left: false, right: false, jump: false };
    const onKD = e => {
      keys[e.code] = true;
      if (e.code === 'KeyQ') breakTarget();
      if (e.code === 'KeyE') placeTarget();
      if (e.code.startsWith('Digit')) {
        const n = Number(e.code.replace('Digit', '')) - 1;
        if (n >= 0 && n < BUILDABLE.length) selectSlot(BUILDABLE[n]);
      }
    };
    const onKU = e => { keys[e.code] = false; };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);
    cleanupFns.push(() => { window.removeEventListener('keydown', onKD); window.removeEventListener('keyup', onKU); });

    let drag = false, dragId = null, lx = 0, ly = 0;
    const dom = renderer.domElement;
    const onPD = e => { if (paused) return; drag = true; dragId = e.pointerId; lx = e.clientX; ly = e.clientY; dom.setPointerCapture(e.pointerId); };
    const onPM = e => {
      if (!drag || e.pointerId !== dragId) return;
      player.yaw -= (e.clientX - lx) * 0.0055;
      player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch - (e.clientY - ly) * 0.005));
      lx = e.clientX; ly = e.clientY;
    };
    const onPU = e => { if (e.pointerId === dragId) drag = false; };
    const onCtx = e => { e.preventDefault(); placeTarget(); };
    dom.addEventListener('pointerdown', onPD);
    dom.addEventListener('pointermove', onPM);
    dom.addEventListener('pointerup', onPU);
    dom.addEventListener('pointercancel', onPU);
    dom.addEventListener('contextmenu', onCtx);
    cleanupFns.push(() => {
      dom.removeEventListener('pointerdown', onPD);
      dom.removeEventListener('pointermove', onPM);
      dom.removeEventListener('pointerup', onPU);
      dom.removeEventListener('pointercancel', onPU);
      dom.removeEventListener('contextmenu', onCtx);
      renderer.dispose(); boxGeo.dispose(); groundGeo.dispose(); groundMat.dispose(); groundTex.dispose(); shardGeo.dispose(); gemGeo.dispose(); beamGeo.dispose(); cloudGeo.dispose(); orbGeo.dispose();
      shardMatCache.forEach(m => m.dispose()); shardMatCache.clear();
    });

    container.querySelectorAll('.dpad-btn').forEach(btn => {
      const dir = btn.dataset.dir;
      const dn = e => { e.preventDefault(); dpad[dir] = true; btn.classList.add('pressed'); };
      const up = e => { e.preventDefault(); dpad[dir] = false; btn.classList.remove('pressed'); };
      btn.addEventListener('pointerdown', dn); btn.addEventListener('pointerup', up); btn.addEventListener('pointerleave', up); btn.addEventListener('pointercancel', up);
    });
    const jBtn = container.querySelector('#btnVoxJump');
    jBtn.addEventListener('pointerdown', e => { e.preventDefault(); dpad.jump = true; });
    jBtn.addEventListener('pointerup', () => { dpad.jump = false; });
    jBtn.addEventListener('pointercancel', () => { dpad.jump = false; });

    container.querySelector('#btnVoxBreak').addEventListener('click', breakTarget);
    container.querySelector('#btnVoxPlace').addEventListener('click', placeTarget);
    container.querySelector('#btnVoxExit').addEventListener('click', () => { stop(); onExit(); });
    container.querySelector('#btnVoxFs').addEventListener('click', () => window.AppUI.toggleFullscreen());
    container.querySelector('#btnVoxResetPos').addEventListener('click', () => { player.x = 0; player.y = 3; player.z = 4; player.vy = 0; window.SoundFX.hop(); });
    container.querySelector('#btnVoxResetIsland').addEventListener('click', () => {
      if (!window.confirm(`确定清空【第${stageCfg.id}关·${stageCfg.name}】里自己搭建的方块，恢复初始岛屿吗？`)) return;
      window.GameStore.commit(s => {
        if (s.voxels3dByStage) delete s.voxels3dByStage[stageKey];
        if (stageKey === '1') s.voxels3d = {};
      });
      window.SoundFX.click();
      window.AppUI.toast('🧹 已恢复本岛初始地形！');
      start(container, subject, onExit, stageCfg.id);
    });

    function selectSlot(id) {
      selectedBlock = id;
      window.SoundFX.click();
      container.querySelectorAll('.v-slot').forEach(el => el.classList.toggle('active', el.dataset.blk === id));
    }
    container.querySelectorAll('.v-slot').forEach(el => el.addEventListener('click', () => selectSlot(el.dataset.blk)));

    let elapsed = 0, lastTs = performance.now();
    function update(dt) {
      if (paused) return;
      elapsed += dt;
      if (jetpackTime > 0) jetpackTime = Math.max(0, jetpackTime - dt);
      if (speedBoostTime > 0) speedBoostTime = Math.max(0, speedBoostTime - dt);
      if (superJumpTime > 0) superJumpTime = Math.max(0, superJumpTime - dt);
      if (doubleCoinTime > 0) doubleCoinTime = Math.max(0, doubleCoinTime - dt);

      let fwd = 0, right = 0;
      if (keys['KeyW'] || keys['ArrowUp'] || dpad.fwd) fwd += 1;
      if (keys['KeyS'] || keys['ArrowDown'] || dpad.back) fwd -= 1;
      if (keys['KeyD'] || keys['ArrowRight'] || dpad.right) right += 1;
      if (keys['KeyA'] || keys['ArrowLeft'] || dpad.left) right -= 1;

      const moveSpd = speedBoostTime > 0 ? 9.4 : 5.6;
      const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
      let dx = (-sinY * fwd + cosY * right), dz = (-cosY * fwd - sinY * right);
      const len = Math.hypot(dx, dz);
      if (len > 0.01) { dx = (dx / len) * moveSpd * dt; dz = (dz / len) * moveSpd * dt; }

      const nx = Math.max(-9.2, Math.min(9.2, player.x + dx));
      if (!hasSolidAt(nx, player.y - 0.5, player.z) && !hasSolidAt(nx, player.y - 1.2, player.z)) player.x = nx;
      const nz = Math.max(-9.2, Math.min(9.2, player.z + dz));
      if (!hasSolidAt(player.x, player.y - 0.5, nz) && !hasSolidAt(player.x, player.y - 1.2, nz)) player.z = nz;

      const wantJump = keys['Space'] || dpad.jump;
      if (wantJump && jetpackTime > 0) { player.vy = 6.2; player.onGround = false; }
      else if (wantJump && player.onGround) { player.vy = superJumpTime > 0 ? 11.4 : 7.6; player.onGround = false; window.SoundFX.jump(); }

      player.vy -= 20 * dt;
      const ny = player.y + player.vy * dt;
      if (player.vy < 0 && hasSolidAt(player.x, ny - 1.55, player.z)) {
        player.y = Math.round(ny - 1.55) + 2.05;
        player.vy = 0; player.onGround = true;
      } else if (ny < -4) {
        player.x = 0; player.y = 3.5; player.z = 4.0; player.vy = 0;
      } else {
        player.y = ny; player.onGround = false;
      }

      camera.position.set(player.x, player.y, player.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;

      clouds.forEach(c => { c.position.x += dt * 0.45; if (c.position.x > 19) c.position.x = -19; });

      // 旋转 3D 魔法宝石收集判定
      gems3D.forEach(g => {
        if (g.collected) return;
        g.mesh.rotation.y += dt * 2.4;
        g.mesh.position.y = g.baseY + Math.sin(elapsed * 3.5) * 0.25;
        const dist = Math.hypot(g.mesh.position.x - player.x, g.mesh.position.z - player.z);
        if (dist < 1.2 && Math.abs(g.mesh.position.y - (player.y - 0.6)) < 1.6) {
          g.collected = true;
          scene.remove(g.mesh);
          scene.remove(g.beam);
          collectedGems++;
          spawnShards(g.mesh.position.x, g.mesh.position.y, g.mesh.position.z, g.col);
          const gain = doubleCoinTime > 0 ? 30 : 15;
          window.GameStore.grantReward({ coins: gain });
          window.SoundFX.gacha();
          window.AppUI.toast(`💎 集齐第 ${collectedGems}/${stageCfg.goalGems} 颗水晶宝石！+${gain}🪙`, 1500);
          if (!stageDone && collectedGems >= stageCfg.goalGems) showStageClear();
        }
      });

      // 3D 特殊道具晶石旋转与拾取
      powerOrbs.forEach(orb => {
        if (orb.respawn > 0) {
          orb.respawn -= dt;
          if (orb.respawn <= 0) orb.mesh.visible = true;
          return;
        }
        orb.mesh.rotation.x += dt * 1.8;
        orb.mesh.rotation.y += dt * 2.5;
        orb.mesh.position.y = orb.baseY + Math.sin(elapsed * 4 + orb.pos[0]) * 0.25;
        const d = Math.hypot(orb.mesh.position.x - player.x, orb.mesh.position.z - player.z);
        if (d < 1.25 && Math.abs(orb.mesh.position.y - (player.y - 0.6)) < 1.6) {
          orb.respawn = 18;
          orb.mesh.visible = false;
          spawnShards(orb.mesh.position.x, orb.mesh.position.y, orb.mesh.position.z, orb.col);
          window.SoundFX.turbo();
          if (orb.kind === 'speed') speedBoostTime = 15;
          else if (orb.kind === 'superjump') superJumpTime = 15;
          else if (orb.kind === 'jetpack') jetpackTime = 18;
          else if (orb.kind === 'star2x') doubleCoinTime = 18;
          window.AppUI.toast(orb.msg, 2200);
        }
      });

      // 3D 碎块爆裂物理
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.vy -= 14 * dt;
        s.mesh.rotation.x += dt * 8;
        s.mesh.rotation.y += dt * 6;
        s.life -= dt;
        if (s.life <= 0) { scene.remove(s.mesh); shards.splice(i, 1); }
      }

      // 3D 弹跳可爱史莱姆
      slimes.forEach(sl => {
        sl.phase += dt * 5;
        if (sl.cd > 0) sl.cd -= dt;
        const m = sl.mesh;
        m.position.x += sl.vx * dt; m.position.z += sl.vz * dt;
        if (Math.abs(m.position.x) > 8) sl.vx *= -1;
        if (Math.abs(m.position.z) > 8) sl.vz *= -1;
        m.position.y = 0.9 + Math.abs(Math.sin(sl.phase)) * 0.95;
        m.rotation.y = Math.atan2(sl.vx, sl.vz);

        const dH = Math.hypot(m.position.x - player.x, m.position.z - player.z);
        if (dH < 1.1 && sl.cd <= 0) {
          if (player.vy < -0.5 && player.y > m.position.y + 0.5) {
            player.vy = 8.0; sl.cd = 2.0;
            spawnShards(m.position.x, m.position.y, m.position.z, 0x4ade80);
            m.position.set((Math.random() - 0.5) * 14, 1.0, (Math.random() - 0.5) * 14);
            window.GameStore.grantReward({ coins: 12 });
            window.SoundFX.smash();
            window.AppUI.toast('💥 漂亮踩扁 3D 史莱姆！+12🪙', 1400);
          } else if (Math.abs(player.y - 1.5 - m.position.y) < 0.95) {
            sl.cd = 1.2; player.vy = 4.6;
            window.SoundFX.hop();
          }
        }
      });

      const gm = container.querySelector('#voxGems');
      if (gm) gm.textContent = collectedGems;
      const jt = container.querySelector('#voxJetChip');
      if (jt) {
        const bs = [];
        if (jetpackTime > 0) bs.push(`🚀 飞天 ${Math.ceil(jetpackTime)}s`);
        if (speedBoostTime > 0) bs.push(`⚡ 疾风 ${Math.ceil(speedBoostTime)}s`);
        if (superJumpTime > 0) bs.push(`🦘 弹簧跳 ${Math.ceil(superJumpTime)}s`);
        if (doubleCoinTime > 0) bs.push(`⭐×2 ${Math.ceil(doubleCoinTime)}s`);
        jt.textContent = bs.length ? bs.join(' · ') : '✨ 找发光3D晶石得道具';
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

  return { STAGES, start, stop };
})();
