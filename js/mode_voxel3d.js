// 模式三 v11 旗舰版：《3D 开放方块大世界》
// - 61×61 超大开放世界（面积扩大 11 倍！五大生态地标：喷泉广场/樱花神山/水晶双塔城堡/跨湖彩虹桥/金字塔高台/高空云端浮岛）
// - THREE.InstancedMesh 批量渲染引擎：几千块立体像素砖仅 ~12 次 Draw Call，手机/折叠屏/电脑稳锁 60FPS
// - 第三人称 3D 换装蛋仔跟随视角 / 第一人称精装视角一键切换 + 3D 方块瞄准高亮框
// - 丝滑 360° 模拟虚拟摇杆 + 自动跨 1 格矮台阶 + 土狼时间跳跃预输入 + 电脑鼠标锁定转向支持
// - 🍄 超级蘑菇蹦床块（玩家也能自己摆蹦床搭跑酷！）+ 🌀 云端传送阵 + 🪄 一键魔法蓝图盖城堡 + 🌅 晴空/晚霞/星空切换 + 🧭 实时雷达小地图
window.ModeVoxel3D = (function () {
  let rafId = null;
  let cleanupFns = [];

  const HALF_WORLD = 30; // -30..+30 => 61×61 = 3721 格超大世界！

  const STAGES = [
    { id: 1, name: '樱花浮空大世界', sky: 0x6EC6FF, fog: 0xBEE6FF, ground: 'grass', treeLeaf: 'sakura', tower: 'princess', goalGems: 6 },
    { id: 2, name: '糖果彩虹王国', sky: 0xFFAAD4, fog: 0xFFE0EE, ground: 'candy', treeLeaf: 'sakura', tower: 'candy', goalGems: 7 },
    { id: 3, name: '水晶公主圣城', sky: 0x8E6BF5, fog: 0xDEC8FF, ground: 'princess', treeLeaf: 'sakura', tower: 'princess', goalGems: 7 },
    { id: 4, name: '侏罗纪火山群岛', sky: 0xFF944D, fog: 0xFFD2A6, ground: 'dino', treeLeaf: 'leaf', tower: 'dino', goalGems: 8 },
    { id: 5, name: '银河星际母舰岛', sky: 0x0D1333, fog: 0x1B2255, ground: 'space', treeLeaf: 'glow', tower: 'space', goalGems: 8 }
  ];

  const WEATHERS = [
    { id: 'day', label: '☀️ 晴空', sky: null, fog: null, hemi: 1.0, sun: 0.9 },
    { id: 'sunset', label: '🌇 晚霞', sky: 0xFF7E6B, fog: 0xFFC2A8, hemi: 0.88, sun: 0.95 },
    { id: 'night', label: '🌙 星空', sky: 0x090D24, fog: 0x131A3D, hemi: 0.52, sun: 0.35 }
  ];

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (document.pointerLockElement && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (e) {}
    }
    cleanupFns.forEach(fn => { try { fn(); } catch (e) {} });
    cleanupFns = [];
  }

  function makeTex32(drawFn) {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const g = c.getContext('2d');
    drawFn(g);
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

    return {
      grass: {
        name: '草方块', icon: '🟩', theme: 'pets', mapCol: '#4ADE80',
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
        name: '原木砖', icon: '🪵', theme: 'pets', mapCol: '#B45309',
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
        name: '粉晶砖', icon: '🏰', theme: 'princess', mapCol: '#F472B6',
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
        name: '糖果砖', icon: '🧁', theme: 'candy', mapCol: '#FB923C',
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
        name: '火山岩', icon: '🪨', theme: 'dino', mapCol: '#78716C',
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
        name: '银河砖', icon: '🌌', theme: 'space', mapCol: '#6366F1',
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
        name: '樱花簇', icon: '🌸', theme: 'princess', mapCol: '#F9A8D4',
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
        name: '翡翠叶', icon: '🌿', theme: 'pets', mapCol: '#22C55E',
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
        name: '星光灯', icon: '💡', theme: 'space', mapCol: '#FDE047',
        mat: new THREE.MeshLambertMaterial({
          emissive: new THREE.Color(0x886611),
          map: makeTex32(g => {
            g.fillStyle = '#F59E0B'; g.fillRect(0, 0, 32, 32);
            g.fillStyle = '#FEF08A'; g.fillRect(4, 4, 24, 24);
            g.fillStyle = '#FFFFFF'; g.fillRect(9, 9, 14, 14);
          })
        })
      },
      glass: {
        name: '水晶窗', icon: '🪟', theme: 'princess', mapCol: '#7DD3FC',
        mat: new THREE.MeshLambertMaterial({
          transparent: true, opacity: 0.62,
          map: makeTex32(g => {
            g.fillStyle = '#BAE6FD'; g.fillRect(0, 0, 32, 32);
            g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.strokeRect(2, 2, 28, 28);
            g.beginPath(); g.moveTo(7, 22); g.lineTo(20, 9); g.stroke();
          })
        })
      },
      bounce: {
        name: '蹦床块', icon: '🍄', theme: 'candy', mapCol: '#FF4F7B',
        mat: new THREE.MeshLambertMaterial({
          emissive: new THREE.Color(0x551128),
          map: makeTex32(g => {
            g.fillStyle = '#FF3E6C'; g.fillRect(0, 0, 32, 32);
            g.fillStyle = '#FFFFFF';
            [[7, 7], [21, 7], [14, 15], [7, 22], [21, 22]].forEach(([px, py]) => g.fillRect(px, py, 5, 5));
            g.strokeStyle = '#FDE047'; g.lineWidth = 3; g.strokeRect(2, 2, 28, 28);
          })
        })
      },
      lucky: {
        name: '幸运块', icon: '❓', theme: 'princess', mapCol: '#FACC15',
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
  }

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

  // 构建真 3D 换装蛋仔角色模型（支持皇冠/猫耳/恐龙帽 + 扇动翅膀/喷火背包 + 摆腿行走！）
  function make3DEggyHero(avatarState) {
    const bodyItem = window.ThemesDB.getWardrobeItem(avatarState.body) || window.ThemesDB.WARDROBE[0];
    const grp = new THREE.Group();

    const bodyCol = new THREE.Color(bodyItem.color || '#FFE599');
    const bellyCol = new THREE.Color(bodyItem.belly || '#FFF8DC');

    const bodyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 18, 16),
      new THREE.MeshLambertMaterial({ color: bodyCol })
    );
    bodyMesh.scale.set(1, 1.08, 0.96);
    bodyMesh.position.y = 0.58;
    grp.add(bodyMesh);

    const bellyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 12),
      new THREE.MeshLambertMaterial({ color: bellyCol })
    );
    bellyMesh.position.set(0, 0.48, -0.22);
    grp.add(bellyMesh);

    // 眼睛与腮红（朝向 -Z 前方）
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x241836 });
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff85a1 });
    [-0.15, 0.15].forEach(ox => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(ox, 0.66, -0.42);
      grp.add(eye);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), cheekMat);
      cheek.position.set(ox * 1.65, 0.56, -0.38);
      grp.add(cheek);
    });

    // 双脚（走路摆动）
    const footMat = new THREE.MeshLambertMaterial({ color: 0xff8a3d });
    const footGeo = new THREE.BoxGeometry(0.2, 0.14, 0.28);
    const footL = new THREE.Mesh(footGeo, footMat); footL.position.set(-0.18, 0.08, 0);
    const footR = new THREE.Mesh(footGeo, footMat); footR.position.set(0.18, 0.08, 0);
    grp.add(footL, footR);

    // 头饰
    const hatId = avatarState.hat;
    if (hatId === 'hat_crown') {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.2, 0.22, 6),
        new THREE.MeshLambertMaterial({ color: 0xffd447, emissive: new THREE.Color(0x553300) })
      );
      crown.position.set(0, 1.14, 0);
      grp.add(crown);
    } else if (hatId === 'hat_cat' || hatId === 'hat_bunny') {
      const earMat = new THREE.MeshLambertMaterial({ color: hatId === 'hat_bunny' ? 0xffffff : 0xff8fa3 });
      const earH = hatId === 'hat_bunny' ? 0.38 : 0.24;
      [-0.22, 0.22].forEach(ox => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, earH, 6), earMat);
        ear.position.set(ox, 1.08 + earH * 0.3, 0);
        grp.add(ear);
      });
    } else if (hatId === 'hat_dino') {
      const spikeMat = new THREE.MeshLambertMaterial({ color: 0x4ade80 });
      [0, 0.18, 0.34].forEach((oz, i) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 5), spikeMat);
        sp.position.set(0, 1.12 - i * 0.12, oz);
        grp.add(sp);
      });
    } else if (hatId === 'hat_astro') {
      const glass = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 16, 14),
        new THREE.MeshLambertMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.32 })
      );
      glass.position.y = 0.62;
      grp.add(glass);
    }

    // 翅膀与喷气尾焰
    const wingMat = new THREE.MeshLambertMaterial({ color: 0xf5d0fe, emissive: new THREE.Color(0x4a1d66) });
    const wingGeo = new THREE.BoxGeometry(0.42, 0.26, 0.06);
    const wingL = new THREE.Mesh(wingGeo, wingMat); wingL.position.set(-0.44, 0.65, 0.36);
    const wingR = new THREE.Mesh(wingGeo, wingMat); wingR.position.set(0.44, 0.65, 0.36);
    grp.add(wingL, wingR);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 7), flameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(0, 0.32, 0.42);
    flame.visible = false;
    grp.add(flame);

    // 随身跟班 3D 小萌宠浮球
    const petOrb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.2, 0),
      new THREE.MeshLambertMaterial({ color: 0xff9eb5, emissive: new THREE.Color(0x441122) })
    );
    petOrb.position.set(0.75, 0.95, 0.2);
    grp.add(petOrb);

    grp.userData = { footL, footR, wingL, wingR, flame, petOrb, bodyMesh };
    return grp;
  }

  // 一键魔法蓝图生成器（瞬间在玩家前方盖出梦幻立体建筑！）
  const BLUEPRINTS = {
    castle: {
      name: '🏰 公主小城堡',
      build(ox, oy, oz, setFn) {
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
            const corner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
            if (edge) {
              for (let h = 0; h < 3; h++) {
                // 正门留空
                if (dz === 2 && dx === 0 && h < 2) continue;
                const isWin = h === 1 && (dx === 0 || dz === 0);
                setFn(ox + dx, oy + h, oz + dz, isWin ? 'glass' : 'princess');
              }
            }
            setFn(ox + dx, oy + 3, oz + dz, 'candy');
            if (corner) {
              setFn(ox + dx, oy + 4, oz + dz, 'princess');
              setFn(ox + dx, oy + 5, oz + dz, 'glow');
            }
          }
        }
        setFn(ox, oy, oz, 'glow');
      }
    },
    treehouse: {
      name: '🌸 樱花空中树屋',
      build(ox, oy, oz, setFn) {
        for (let h = 0; h < 4; h++) setFn(ox, oy + h, oz, 'wood');
        setFn(ox, oy, oz + 2, 'bounce'); // 树下自带蘑菇蹦床一键飞上树屋！
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            setFn(ox + dx, oy + 4, oz + dz, 'wood');
            if (Math.abs(dx) === 2 || Math.abs(dz) === 2) {
              setFn(ox + dx, oy + 5, oz + dz, 'sakura');
              setFn(ox + dx, oy + 6, oz + dz, 'sakura');
            }
          }
        }
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) setFn(ox + dx, oy + 7, oz + dz, 'sakura');
        }
        setFn(ox + 1, oy + 5, oz, 'glow');
      }
    },
    bridge: {
      name: '🌈 彩虹飞天拱桥',
      build(ox, oy, oz, setFn) {
        const cols = ['princess', 'candy', 'glow', 'grass', 'space'];
        for (let i = 0; i < 9; i++) {
          const h = Math.round(Math.sin((i / 8) * Math.PI) * 3);
          const b = cols[i % cols.length];
          setFn(ox - 1, oy + h, oz - i, b);
          setFn(ox, oy + h, oz - i, b);
          setFn(ox + 1, oy + h, oz - i, b);
        }
      }
    },
    trampoline_tower: {
      name: '🍄 蹦床摩天跳台',
      build(ox, oy, oz, setFn) {
        setFn(ox, oy, oz, 'bounce');
        setFn(ox, oy + 4, oz - 2, 'bounce');
        setFn(ox + 2, oy + 8, oz - 2, 'bounce');
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) setFn(ox + 2 + dx, oy + 12, oz - 4 + dz, 'space');
        }
        setFn(ox + 2, oy + 13, oz - 4, 'glow');
      }
    }
  };

  function start(container, subject, onExit, stageNum = 1) {
    stop();
    window.SoundFX.unlock();
    window.SoundFX.playBgm('voxel');
    window.GameStore.startActivity('voxel_3d');

    const stageCfg = STAGES[Math.max(0, Math.min(STAGES.length - 1, stageNum - 1))];
    const state = window.GameStore.getState();
    const specs = createMaterials();
    const ALL_TYPES = Object.keys(specs);
    const BUILDABLE = ['grass', 'wood', 'princess', 'candy', 'sakura', 'glass', 'glow', 'bounce', 'dino', 'space'];

    let selectedBlock = stageCfg.tower || 'princess';
    let camMode = (state.settings && state.settings.voxelCamMode) || 'third';
    let weatherIdx = stageCfg.id === 5 ? 2 : 0;
    let jetpackTime = 0;
    let speedBoostTime = 0;
    let superJumpTime = 0;
    let doubleCoinTime = 0;
    let collectedGems = 0;
    let paused = false;
    let stageDone = false;

    container.innerHTML = `
      <div class="action-stage" id="voxelStage">
        <div id="voxelViewport" style="width:100%;height:100%;position:relative"></div>
        <div class="voxel-crosshair"></div>

        <!-- 顶部多功能状态栏 -->
        <div class="action-hud-top">
          <div class="hud-cluster">
            <button class="btn btn-sm btn-dark" id="btnVoxExit">⬅️ 选关</button>
            <div class="hud-chip">🌍 第${stageCfg.id}岛·${stageCfg.name}</div>
            <div class="hud-chip hud-chip-gold">💎 <span id="voxGems">0</span>/${stageCfg.goalGems}</div>
            <div class="hud-chip" id="voxSaveBadge" style="border-color:#4ADE80;color:#86EFAC">💾 实时存档</div>
            <div class="hud-chip" id="voxJetChip" style="display:none"></div>
          </div>
          <div class="hud-cluster">
            <button class="btn btn-sm btn-gold" id="btnVoxBlueprint">🪄 魔法造房</button>
            <button class="btn btn-sm btn-dark" id="btnVoxCam">${camMode === 'third' ? '📷 第三人称' : '👁️ 第一人称'}</button>
            <button class="btn btn-sm btn-dark" id="btnVoxWeather">${WEATHERS[weatherIdx].label}</button>
            <button class="btn btn-sm btn-dark" id="btnVoxResetPos" title="回中心广场">🧭</button>
            <button class="btn btn-sm btn-dark" id="btnVoxResetIsland" title="重置本岛建筑">🧹</button>
            <button class="btn btn-sm btn-dark" id="btnVoxFs" title="全屏">⛶</button>
          </div>
        </div>

        <!-- 右上角实时大地图雷达 -->
        <canvas id="voxMinimap" width="108" height="108" style="position:absolute;right:12px;top:calc(54px + var(--safe-top));z-index:15;border-radius:16px;border:2px solid rgba(255,255,255,0.65);background:rgba(12,16,34,0.72);pointer-events:none"></canvas>

        <!-- 魔法蓝图一键建造浮层 -->
        <div id="voxBpMenu" class="hidden" style="position:absolute;top:calc(52px + var(--safe-top));left:50%;transform:translateX(-50%);z-index:24;background:rgba(20,16,38,0.92);border:2px solid #FACC15;border-radius:18px;padding:10px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:92%">
          ${Object.keys(BLUEPRINTS).map(k => `<button type="button" class="btn btn-sm btn-gold" data-bp="${k}">${BLUEPRINTS[k].name}</button>`).join('')}
          <button type="button" class="btn btn-sm btn-dark" id="btnCloseBp">✕</button>
        </div>

        <!-- 左下角丝滑 360° 模拟虚拟摇杆 -->
        <div id="voxJoyZone" style="position:absolute;left:18px;bottom:calc(74px + var(--safe-bottom));z-index:18;width:124px;height:124px;border-radius:50%;background:rgba(18,16,36,0.46);border:2.5px solid rgba(255,255,255,0.45);touch-action:none;display:flex;align-items:center;justify-content:center">
          <div id="voxJoyKnob" style="width:50px;height:50px;border-radius:50%;background:linear-gradient(135deg,rgba(255,142,83,0.92),rgba(255,79,123,0.92));border:2.5px solid #FFF;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.35)"></div>
        </div>

        <!-- 右下角人体工学动作键 -->
        <div class="voxel-actions-right">
          <button class="touch-act-btn big-jump" id="btnVoxJump">⬆️<span class="t-lbl">跳/飞</span></button>
          <div style="display:flex;gap:8px">
            <button class="touch-act-btn" id="btnVoxBreak" style="background:rgba(239,68,68,0.86)">⛏️<span class="t-lbl">敲碎</span></button>
            <button class="touch-act-btn" id="btnVoxPlace" style="background:rgba(34,197,94,0.86)">🧱<span class="t-lbl">放砖</span></button>
          </div>
        </div>

        <!-- 底部 10 格全主题方块栏（含🍄蹦床块与🪟水晶窗！） -->
        <div class="voxel-hotbar">
          ${BUILDABLE.map((id, idx) => `
            <button class="v-slot ${id === selectedBlock ? 'active' : ''}" data-blk="${id}" title="按键 ${(idx + 1) % 10}">
              <span>${specs[id].icon}</span><span class="v-slot-name">${specs[id].name}</span>
            </button>`).join('')}
        </div>

        <div id="voxelOverlay" class="action-overlay hidden"></div>
      </div>`;

    const stageEl = container.querySelector('#voxelStage');
    const viewport = container.querySelector('#voxelViewport');
    const overlayEl = container.querySelector('#voxelOverlay');
    const minimapCanvas = container.querySelector('#voxMinimap');
    const mmCtx = minimapCanvas.getContext('2d');
    const bpMenu = container.querySelector('#voxBpMenu');

    // Three.js 场景与天气灯光
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(stageCfg.sky);
    scene.fog = new THREE.Fog(stageCfg.fog, 28, 78);

    const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 130);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    viewport.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x5c6f7e, 1.0);
    scene.add(hemiLight);
    const sunLight = new THREE.DirectionalLight(0xfff6dd, 0.9);
    sunLight.position.set(24, 42, 18);
    scene.add(sunLight);

    function applyWeather(idx) {
      weatherIdx = idx % WEATHERS.length;
      const w = WEATHERS[weatherIdx];
      scene.background = new THREE.Color(w.sky !== null ? w.sky : stageCfg.sky);
      scene.fog.color = new THREE.Color(w.fog !== null ? w.fog : stageCfg.fog);
      hemiLight.intensity = w.hemi;
      sunLight.intensity = w.sun;
      const wb = container.querySelector('#btnVoxWeather');
      if (wb) wb.textContent = w.label;
    }
    applyWeather(weatherIdx);

    // 高空云层
    const clouds = [];
    const cloudGeo = new THREE.BoxGeometry(5.2, 0.9, 3.2);
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
    for (let i = 0; i < 16; i++) {
      const cl = new THREE.Mesh(cloudGeo, cloudMat);
      cl.position.set((Math.random() - 0.5) * 76, 17 + Math.random() * 6, (Math.random() - 0.5) * 76);
      scene.add(cl);
      clouds.push(cl);
    }

    // 61×61 巨型大地基单网格
    const WORLD_SIZE = HALF_WORLD * 2 + 1;
    const groundSrcMat = Array.isArray(specs[stageCfg.ground].mat) ? specs[stageCfg.ground].mat[2] : specs[stageCfg.ground].mat;
    const groundTex = groundSrcMat.map.clone();
    groundTex.wrapS = THREE.RepeatWrapping;
    groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(WORLD_SIZE, WORLD_SIZE);
    groundTex.needsUpdate = true;
    const groundGeo = new THREE.BoxGeometry(WORLD_SIZE, 1, WORLD_SIZE);
    const groundMat = new THREE.MeshLambertMaterial({ map: groundTex });
    const groundSlab = new THREE.Mesh(groundGeo, groundMat);
    groundSlab.position.set(0, 0, 0);
    groundSlab.userData = { isGround: true, y: 0 };
    scene.add(groundSlab);

    // 碧蓝大湖泊水面（西南生态区）
    const lakeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 13),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
    );
    lakeMesh.rotation.x = -Math.PI / 2;
    lakeMesh.position.set(-16, 0.54, 15);
    scene.add(lakeMesh);

    // 中央传送阵光环（踩上去直飞高空云端浮岛！）
    const portalPos = { x: 0, y: 1.0, z: -5 };
    const portalRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 0.25, 16),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.8 })
    );
    portalRing.position.set(portalPos.x, 0.65, portalPos.z);
    scene.add(portalRing);

    // 3D 方块瞄准高亮线框（指哪亮哪，敲砖放砖零误判！）
    const selBox = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03)),
      new THREE.LineBasicMaterial({ color: 0xffffff })
    );
    selBox.visible = false;
    scene.add(selBox);

    // ==================== InstancedMesh 高性能体素批次引擎 ====================
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const shardGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const shardMatCache = new Map();
    const shards = [];

    const voxelMap = new Map(); // "x,y,z" -> type
    const MAX_PER_TYPE = 3600;
    const instMeshes = {};
    const instCoords = {};
    const dirtyTypes = new Set();
    const dummyMat = new THREE.Matrix4();

    ALL_TYPES.forEach(t => {
      const im = new THREE.InstancedMesh(boxGeo, specs[t].mat, MAX_PER_TYPE);
      im.count = 0;
      im.visible = false;
      im.frustumCulled = false;
      im.userData = { blockType: t };
      scene.add(im);
      instMeshes[t] = im;
      instCoords[t] = [];
    });

    const keyOf = (x, y, z) => `${x},${y},${z}`;
    const stageKey = String(stageCfg.id);
    let saveFlashTimer = null;

    function flashSaveBadge() {
      const el = container.querySelector('#voxSaveBadge');
      if (!el) return;
      el.textContent = '💾 已自动保存 ✓';
      el.style.background = 'rgba(22, 163, 74, 0.88)';
      if (saveFlashTimer) clearTimeout(saveFlashTimer);
      saveFlashTimer = setTimeout(() => {
        el.textContent = '💾 实时存档';
        el.style.background = '';
      }, 1100);
    }
    cleanupFns.push(() => { if (saveFlashTimer) clearTimeout(saveFlashTimer); });

    function flushInstancedBatches() {
      if (dirtyTypes.size === 0) return;
      dirtyTypes.forEach(t => {
        instCoords[t] = [];
      });
      voxelMap.forEach((type, k) => {
        if (!dirtyTypes.has(type)) return;
        const idx1 = k.indexOf(',');
        const idx2 = k.lastIndexOf(',');
        instCoords[type].push({
          x: Number(k.slice(0, idx1)),
          y: Number(k.slice(idx1 + 1, idx2)),
          z: Number(k.slice(idx2 + 1))
        });
      });
      dirtyTypes.forEach(t => {
        const list = instCoords[t];
        const im = instMeshes[t];
        const cnt = Math.min(MAX_PER_TYPE, list.length);
        for (let i = 0; i < cnt; i++) {
          const c = list[i];
          dummyMat.setPosition(c.x, c.y, c.z);
          im.setMatrixAt(i, dummyMat);
        }
        im.count = cnt;
        im.visible = cnt > 0;
        im.instanceMatrix.needsUpdate = true;
        if (cnt > 0 && im.computeBoundingSphere) im.computeBoundingSphere();
      });
      dirtyTypes.clear();
    }

    function setVoxel(x, y, z, type, saveDelta = false, immediateFlush = true) {
      if (Math.abs(x) > HALF_WORLD || Math.abs(z) > HALF_WORLD || y < 1 || y > 24) return;
      const k = keyOf(x, y, z);
      const oldType = voxelMap.get(k);
      if (oldType === type) return;
      if (oldType) {
        voxelMap.delete(k);
        dirtyTypes.add(oldType);
      }
      if (type && specs[type]) {
        voxelMap.set(k, type);
        dirtyTypes.add(type);
      }
      if (immediateFlush) flushInstancedBatches();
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

    function putInit(x, y, z, type) {
      setVoxel(x, y, z, type, false, false);
    }

    function buildTree(tx, ty, tz, leafType) {
      for (let h = 0; h < 4; h++) putInit(tx, ty + h, tz, 'wood');
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          putInit(tx + dx, ty + 4, tz + dz, leafType);
          if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) putInit(tx + dx, ty + 5, tz + dz, leafType);
        }
      }
      putInit(tx, ty + 6, tz, leafType);
    }

    // ==================== 构建 61×61 五大奇观大世界地形 ====================
    // 1. 外围连绵远山边界
    for (let i = -HALF_WORLD; i <= HALF_WORLD; i++) {
      const h1 = 1 + (Math.abs(i * 3) % 3);
      for (let y = 1; y <= h1; y++) {
        putInit(i, y, -HALF_WORLD, stageCfg.ground);
        putInit(i, y, HALF_WORLD, stageCfg.ground);
        putInit(-HALF_WORLD, y, i, stageCfg.ground);
        putInit(HALF_WORLD, y, i, stageCfg.ground);
      }
    }

    // 2. 西北生态区：粉樱神山 (-17, -17) + 蘑菇蹦床天梯
    for (let dx = -7; dx <= 7; dx++) {
      for (let dz = -7; dz <= 7; dz++) {
        const dist = Math.hypot(dx, dz);
        const h = Math.max(0, Math.floor(5.2 - dist * 0.72));
        for (let y = 1; y <= h; y++) putInit(-17 + dx, y, -17 + dz, stageCfg.ground);
      }
    }
    buildTree(-17, 6, -17, 'sakura');
    putInit(-12, 1, -12, 'bounce');
    putInit(-14, 4, -14, 'bounce');

    // 3. 东北生态区：双塔水晶大城堡 (+16, -15)
    for (let dx = -5; dx <= 5; dx++) {
      for (let dz = -5; dz <= 5; dz++) {
        const outer = Math.abs(dx) === 5 || Math.abs(dz) === 5;
        const towerCorner = Math.abs(dx) >= 4 && Math.abs(dz) >= 4;
        if (outer) {
          for (let y = 1; y <= 4; y++) {
            if (dz === 5 && Math.abs(dx) <= 1 && y <= 2) continue; // 城堡大门
            const isWin = y === 2 && (dx % 2 === 0 || dz % 2 === 0);
            putInit(16 + dx, y, -15 + dz, isWin ? 'glass' : stageCfg.tower);
          }
          if ((dx + dz) % 2 === 0) putInit(16 + dx, 5, -15 + dz, stageCfg.tower);
        }
        if (towerCorner) {
          for (let y = 5; y <= 7; y++) putInit(16 + dx, y, -15 + dz, stageCfg.tower);
          putInit(16 + dx, 8, -15 + dz, 'glow');
        }
      }
    }
    putInit(16, 1, -15, 'bounce'); // 城堡中心蹦床直飞城楼顶！

    // 4. 西南生态区：碧蓝湖泊 + 彩虹跨湖拱桥 (-16, +15) + 荷叶跳台
    for (let i = -7; i <= 7; i++) {
      const archY = 1 + Math.round(Math.cos((i / 7) * (Math.PI / 2)) * 3);
      putInit(-16 + i, archY, 15, 'candy');
      putInit(-16 + i, archY, 16, 'princess');
    }
    [[-19, 11], [-13, 19], [-20, 18]].forEach(([lx, lz]) => putInit(lx, 1, lz, 'leaf'));
    putInit(-16, 4, 15, 'glow');

    // 5. 东南生态区：远古阶梯金字塔神殿 (+16, +16)
    for (let lv = 0; lv < 6; lv++) {
      const r = 6 - lv;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r || Math.abs(dz) === r || lv === 5) {
            putInit(16 + dx, lv + 1, 16 + dz, lv % 2 === 0 ? 'candy' : stageCfg.tower);
          }
        }
      }
    }
    putInit(16, 7, 16, 'glow');
    putInit(9, 1, 16, 'bounce');

    // 6. 中央高空云端浮岛群 (y = 12..15，踩广场传送阵或蹦床可达！)
    const skyIslands = [
      { cx: 0, cy: 12, cz: -14, r: 3, mat: 'space' },
      { cx: 7, cy: 14, cz: -16, r: 2, mat: 'princess' },
      { cx: -7, cy: 14, cz: -16, r: 2, mat: 'candy' }
    ];
    skyIslands.forEach(isl => {
      for (let dx = -isl.r; dx <= isl.r; dx++) {
        for (let dz = -isl.r; dz <= isl.r; dz++) {
          if (Math.hypot(dx, dz) <= isl.r + 0.4) putInit(isl.cx + dx, isl.cy, isl.cz + dz, isl.mat);
        }
      }
      putInit(isl.cx, isl.cy + 1, isl.cz, 'glow');
    });
    putInit(3, 13, -15, 'bounce');
    putInit(-3, 13, -15, 'bounce');

    // 7. 散落各地的生态森林树木与道路路灯、黄金幸运块❓
    [[-8, -6], [8, -5], [-9, 6], [9, 6], [-24, -4], [24, 2], [2, -24], [-4, 24], [-24, 24], [25, -24]].forEach(([tx, tz], idx) => {
      buildTree(tx, 1, tz, idx % 2 === 0 ? stageCfg.treeLeaf : 'leaf');
    });

    const luckySpots = [
      [3, 2, -3], [-17, 7, -15], [16, 2, -12], [-16, 5, 15],
      [16, 8, 16], [0, 14, -14], [-22, 2, 8], [22, 2, -4]
    ];
    luckySpots.forEach(([lx, ly, lz]) => putInit(lx, ly, lz, 'lucky'));

    // 加载玩家在此岛屿永久保存的自定义 3D 建筑！
    const stAll = window.GameStore.getState();
    const saved = (stAll.voxels3dByStage && stAll.voxels3dByStage[stageKey]) || (stageKey === '1' ? stAll.voxels3d : null) || {};
    Object.keys(saved).forEach(k => {
      const p = k.split(',').map(Number);
      if (p.length === 3) setVoxel(p[0], p[1], p[2], saved[k], false, false);
    });
    flushInstancedBatches();

    // 旋转发光 3D 水晶宝石 + 冲天光柱（分布在五大奇观，引导探索全图！）
    const allGemSpots = [
      [0, 2.2, -9],        // 广场前方迎宾宝石
      [-17, 7.5, -17],     // 粉樱神山之巅
      [16, 6.5, -15],      // 水晶双塔城堡上空
      [-16, 5.5, 15.5],    // 跨湖彩虹拱桥顶
      [16, 8.5, 16],       // 远古金字塔顶峰
      [0, 14.2, -14],      // 中央高空云端浮岛
      [7, 16.0, -16],      // 东云端星岛
      [-7, 16.0, -16]      // 西云端糖果岛
    ].slice(0, stageCfg.goalGems);

    const gemGeo = new THREE.OctahedronGeometry(0.48, 0);
    const beamGeo = new THREE.CylinderGeometry(0.12, 0.3, 18, 8, 1, true);
    const gems3D = allGemSpots.map(([gx, gy, gz], idx) => {
      const col = [0x38bdf8, 0xf472b6, 0xfacc15, 0x4ade80, 0xa855f7, 0xfb7185, 0x22d3ee, 0xfb923c][idx % 8];
      const mesh = new THREE.Mesh(gemGeo, new THREE.MeshLambertMaterial({ color: col, emissive: new THREE.Color(col).multiplyScalar(0.6) }));
      mesh.position.set(gx, gy, gz);
      scene.add(mesh);
      const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
      beam.position.set(gx, gy + 8, gz);
      scene.add(beam);
      return { mesh, beam, baseY: gy, collected: false, col };
    });

    // 6 颗大地图特殊能力宝珠
    const orbGeo = new THREE.DodecahedronGeometry(0.48, 0);
    const orbSpecs = [
      { kind: 'speed', pos: [-6, 1.5, 2], col: 0x22d3ee, msg: '⚡ 拾取【3D 疾风晶石】！18 秒风火轮极速狂奔！' },
      { kind: 'superjump', pos: [6, 1.5, 2], col: 0x4ade80, msg: '🦘 拾取【超级弹簧晶石】！18 秒一跳 5 格直飞城墙！' },
      { kind: 'jetpack', pos: [0, 1.5, 8], col: 0xf97316, msg: '🚀 拾取【火箭飞行宝珠】！22 秒按住跳自由飞天！' },
      { kind: 'star2x', pos: [12, 1.5, 4], col: 0xfacc15, msg: '⭐ 拾取【双倍幸运星】！20 秒宝石与踩怪金币 ×2！' },
      { kind: 'jetpack', pos: [-12, 1.5, -6], col: 0xf97316, msg: '🚀 拾取【火箭飞行宝珠】！22 秒自由翱翔！' },
      { kind: 'speed', pos: [4, 1.5, 16], col: 0x22d3ee, msg: '⚡ 拾取【3D 疾风晶石】！极速冲刺！' }
    ];
    const powerOrbs = orbSpecs.map(sp => {
      const m = new THREE.Mesh(orbGeo, new THREE.MeshLambertMaterial({ color: sp.col, emissive: new THREE.Color(sp.col).multiplyScalar(0.65) }));
      m.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
      scene.add(m);
      return Object.assign({ mesh: m, baseY: sp.pos[1], respawn: 0 }, sp);
    });

    // 10 只巡逻在各大生态区的 3D 弹跳果冻史莱姆
    const slimeSpots = [[-6, -6], [7, -6], [-8, 8], [8, 9], [-20, -6], [20, -6], [-20, 20], [21, 10], [0, -20], [-2, 18]];
    const slimes = slimeSpots.map(([sx, sz], idx) => {
      const col = [0xff5d8f, 0x38bdf8, 0xa855f7, 0x4ade80, 0xfb923c][idx % 5];
      const grp = makeCute3DSlime(col);
      grp.position.set(sx, 1.0, sz);
      scene.add(grp);
      return { mesh: grp, vx: (Math.random() - 0.5) * 3.2, vz: (Math.random() - 0.5) * 3.2, phase: idx * 1.1, cd: 0 };
    });

    // 3D 换装蛋仔主角模型
    const heroMesh = make3DEggyHero(state.avatar);
    scene.add(heroMesh);

    const player = {
      x: 0, y: 2.6, z: 4.5, // y 为头顶相机基准高度（脚底 = y - 1.55）
      vy: 0, yaw: 0, pitch: -0.18,
      onGround: false,
      coyoteTimer: 0,
      jumpBuffer: 0,
      portalCd: 0,
      walkPhase: 0
    };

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
        shards.push({ mesh: m, vx: (Math.random() - 0.5) * 5, vy: 2.5 + Math.random() * 4, vz: (Math.random() - 0.5) * 5, life: 0.68 });
      }
    }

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

    function getBlockAt(wx, wy, wz) {
      const rx = Math.round(wx), ry = Math.round(wy), rz = Math.round(wz);
      if (ry === 0 && Math.abs(rx) <= HALF_WORLD && Math.abs(rz) <= HALF_WORLD) return stageCfg.ground;
      return voxelMap.get(keyOf(rx, ry, rz)) || null;
    }
    function hasSolidAt(wx, wy, wz) {
      return Boolean(getBlockAt(wx, wy, wz));
    }

    // ==================== 射线检测（同时兼容第一/第三人称与 InstancedMesh！） ====================
    const raycaster = new THREE.Raycaster();
    const screenCenter = new THREE.Vector2(0, 0);
    function getRaycastTargets() {
      const list = [groundSlab];
      ALL_TYPES.forEach(t => {
        if (instMeshes[t].visible && instMeshes[t].count > 0) list.push(instMeshes[t]);
      });
      return list;
    }

    function raycastAim() {
      raycaster.setFromCamera(screenCenter, camera);
      raycaster.far = camMode === 'third' ? 12.0 : 7.5;
      const hits = raycaster.intersectObjects(getRaycastTargets(), false);
      if (!hits.length) return null;
      const hit = hits[0];
      if (hit.object === groundSlab) {
        return {
          isGround: true,
          x: Math.max(-HALF_WORLD, Math.min(HALF_WORLD, Math.round(hit.point.x))),
          y: 0,
          z: Math.max(-HALF_WORLD, Math.min(HALF_WORLD, Math.round(hit.point.z))),
          type: stageCfg.ground,
          face: hit.face,
          point: hit.point
        };
      }
      const bType = hit.object.userData && hit.object.userData.blockType;
      if (bType && hit.instanceId !== undefined) {
        const coord = instCoords[bType][hit.instanceId];
        if (coord) {
          return { isGround: false, x: coord.x, y: coord.y, z: coord.z, type: bType, face: hit.face, point: hit.point };
        }
      }
      return null;
    }

    function breakTarget() {
      if (paused) return;
      const hit = raycastAim();
      if (!hit) { window.AppUI.toast('👀 把屏幕中心准星对准发光白框方块再敲哦！', 1300); return; }
      if (hit.isGround || hit.y <= 0) { window.AppUI.toast('🌱 大地基石不能挖穿哦！可以在上面往上盖！', 1300); return; }
      if (hit.type === 'lucky') { openLuckyQuiz(hit.x, hit.y, hit.z); return; }
      window.SoundFX.mine();
      spawnShards(hit.x, hit.y, hit.z, 0xf472b6);
      setVoxel(hit.x, hit.y, hit.z, null, true, true);
    }

    function placeTarget() {
      if (paused) return;
      const hit = raycastAim();
      if (!hit || !hit.face) { window.AppUI.toast('👀 把准星对准地面或方块表面再放砖！', 1300); return; }
      let nx, ny, nz;
      if (hit.isGround) {
        nx = hit.x; ny = 1; nz = hit.z;
      } else {
        nx = hit.x + Math.round(hit.face.normal.x);
        ny = hit.y + Math.round(hit.face.normal.y);
        nz = hit.z + Math.round(hit.face.normal.z);
      }
      if (Math.abs(nx - player.x) < 0.72 && Math.abs(nz - player.z) < 0.72 && Math.abs(ny - (player.y - 0.8)) < 1.15) return;
      if (ny < 1 || ny > 24 || Math.abs(nx) > HALF_WORLD || Math.abs(nz) > HALF_WORLD) return;
      window.SoundFX.place();
      setVoxel(nx, ny, nz, selectedBlock, true, true);
      if (specs[selectedBlock]) window.GameStore.trackThemeLike(specs[selectedBlock].theme, 1);
    }

    function buildBlueprintInFront(bpKey) {
      const bp = BLUEPRINTS[bpKey];
      if (!bp) return;
      const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
      const ox = Math.max(-HALF_WORLD + 4, Math.min(HALF_WORLD - 4, Math.round(player.x - sinY * 5)));
      const oz = Math.max(-HALF_WORLD + 4, Math.min(HALF_WORLD - 4, Math.round(player.z - cosY * 5)));
      const oy = Math.max(1, Math.round(player.y - 1.55));
      bp.build(ox, oy, oz, (bx, by, bz, bType) => {
        setVoxel(bx, by, bz, bType, true, false);
      });
      flushInstancedBatches();
      spawnShards(ox, oy + 2, oz, 0xfde047);
      window.SoundFX.win();
      bpMenu.classList.add('hidden');
      window.AppUI.toast(`✨ 魔法召唤【${bp.name}】建成并已自动存档！`, 2200);
    }

    // ==================== 关卡通关与幸运块问答弹窗 ====================
    function releaseInputs() {
      if (document.pointerLockElement && document.exitPointerLock) {
        try { document.exitPointerLock(); } catch (e) {}
      }
      if (lookDrag && lookId !== null) {
        try { dom.releasePointerCapture(lookId); } catch (e) {}
      }
      lookDrag = false; lookId = null;
      joy.active = false; joy.dx = 0; joy.dy = 0;
      if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
      jumpHeld = false;
    }

    function showStageClear() {
      stageDone = true;
      paused = true;
      releaseInputs();
      window.SoundFX.win();
      const coins = 55 + stageCfg.id * 15;
      window.GameStore.grantReward({ coins, stars: 3 });
      window.GameStore.updateHighScore('voxel_3d', stageCfg.id * 250);
      let unlocked = false;
      if (stageCfg.id < STAGES.length) {
        unlocked = window.GameStore.unlockNextStage('voxel_3d', stageCfg.id + 1, STAGES.length);
      }

      overlayEl.classList.remove('hidden');
      overlayEl.innerHTML = `
        <div class="overlay-panel">
          <div style="font-size:56px">👑</div>
          <h2 style="margin:6px 0">第 ${stageCfg.id} 岛【${stageCfg.name}】大冒险通关！</h2>
          ${unlocked ? `<div class="q-tag q-tag-review" style="display:inline-block;margin-bottom:8px">🔓 已解锁第 ${stageCfg.id + 1} 岛【${STAGES[stageCfg.id].name}】！</div>` : ''}
          <p style="color:var(--ink-sub)">集齐全部 ${stageCfg.goalGems} 颗奇观水晶宝石，赢得 <strong>+${coins} 🪙</strong>！</p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px">
            ${stageCfg.id < STAGES.length ? `<button class="btn btn-green" id="btnNextVox">🚀 飞往第 ${stageCfg.id + 1} 岛！</button>` : ''}
            <button class="btn btn-blue" id="btnKeepBuild">🏰 留在大世界自由飞天盖城堡</button>
            <button class="btn btn-soft" id="btnVoxBack">🗺️ 返回选岛地图</button>
          </div>
        </div>`;

      const nb = overlayEl.querySelector('#btnNextVox');
      if (nb) nb.addEventListener('click', () => start(container, subject, onExit, stageCfg.id + 1));
      overlayEl.querySelector('#btnKeepBuild').addEventListener('click', () => {
        overlayEl.classList.add('hidden');
        paused = false;
        jetpackTime = 120;
        window.AppUI.toast('🚀 赠送 120 秒无限飞行创造时间！');
      });
      overlayEl.querySelector('#btnVoxBack').addEventListener('click', () => { stop(); onExit(); });
    }

    function openLuckyQuiz(bx, by, bz) {
      paused = true;
      releaseInputs();
      window.SoundFX.gacha();
      const curState = window.GameStore.getState();
      const q = window.CurriculumDB.getQuestion(subject, curState.analytics.wrongPool);
      let selectedIdx = null;
      let submitted = false;

      overlayEl.classList.remove('hidden');
      overlayEl.innerHTML = `
        <div class="overlay-panel">
          <div class="q-tag q-tag-review" style="display:inline-block">❓ 3D 黄金幸运方块 · ${q.tag || '奇趣问答'}</div>
          <div style="font-size:clamp(17px,3.5vw,23px);font-weight:900;margin:10px 0 6px">${q.q}</div>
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
          jetpackTime = Math.max(jetpackTime, 25);
          window.GameStore.grantReward({ coins: 35, stars: 2 });
          try { window.SoundFX.turbo(); } catch (e) {}
          spawnShards(bx, by, bz, 0xfde047);
          setVoxel(bx, by, bz, null, false, true);
          fb.className = 'feedback-banner ok';
          fb.innerHTML = `🚀 答对啦！+35🪙 并激活【25秒火箭喷气背包】！${q.tip ? '<br>💡 ' + q.tip : ''}`;
        } else {
          try { window.SoundFX.wrong(); } catch (e) {}
          fb.className = 'feedback-banner bad';
          fb.innerHTML = `💡 正确答案是【${q.options[q.ans]}】(${q.tip || ''})，再敲一次还能挑战！`;
        }
        let closed = false;
        const goBack = () => {
          if (closed) return;
          closed = true;
          overlayEl.classList.add('hidden');
          paused = false;
        };
        actWrap.innerHTML = `<button type="button" class="btn btn-primary" id="btnVoxResume" style="width:100%">🚀 继续探索 3D 大世界！</button>`;
        actWrap.querySelector('#btnVoxResume').addEventListener('click', e => { e.stopPropagation(); goBack(); });
        const tid = setTimeout(goBack, isRight ? 1600 : 2400);
        cleanupFns.push(() => clearTimeout(tid));
      }

      overlayEl.querySelectorAll('.vox-opt').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          if (submitted) return;
          const idx = Number(btn.dataset.idx);
          if (selectedIdx === idx) { submitAnswer(); return; }
          selectedIdx = idx;
          window.SoundFX.click();
          overlayEl.querySelectorAll('.vox-opt').forEach((b, i) => b.classList.toggle('selected-opt', i === idx));
          confirmBtn.disabled = false;
          confirmBtn.style.opacity = '1';
          confirmBtn.textContent = `✅ 确认选【${q.options[idx]}】！`;
        });
      });
      confirmBtn.addEventListener('click', e => { e.stopPropagation(); submitAnswer(); });
    }

    // ==================== 丝滑操控绑定（360°模拟摇杆 + 鼠标PointerLock/触屏拖拽转视角 + 键盘） ====================
    const keys = {};
    let jumpHeld = false;

    const onKD = e => {
      keys[e.code] = true;
      if (e.code === 'Space') player.jumpBuffer = 0.18;
      if (e.code === 'KeyQ') breakTarget();
      if (e.code === 'KeyE') placeTarget();
      if (e.code === 'KeyV') toggleCameraMode();
      if (e.code.startsWith('Digit')) {
        const raw = Number(e.code.replace('Digit', ''));
        const idx = raw === 0 ? 9 : raw - 1;
        if (idx >= 0 && idx < BUILDABLE.length) selectSlot(BUILDABLE[idx]);
      }
    };
    const onKU = e => { keys[e.code] = false; };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);
    cleanupFns.push(() => { window.removeEventListener('keydown', onKD); window.removeEventListener('keyup', onKU); });

    // 左下角 360° 模拟摇杆
    const joyZone = container.querySelector('#voxJoyZone');
    const joyKnob = container.querySelector('#voxJoyKnob');
    const joy = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0 }; // dx, dy in [-1, 1]

    const updateJoy = (clientX, clientY) => {
      const maxR = 42;
      let rx = clientX - joy.cx;
      let ry = clientY - joy.cy;
      const d = Math.hypot(rx, ry);
      if (d > maxR) { rx = (rx / d) * maxR; ry = (ry / d) * maxR; }
      joy.dx = rx / maxR;
      joy.dy = ry / maxR;
      joyKnob.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`;
    };
    joyZone.addEventListener('pointerdown', e => {
      if (paused) return;
      e.preventDefault(); e.stopPropagation();
      const rect = joyZone.getBoundingClientRect();
      joy.active = true; joy.id = e.pointerId;
      joy.cx = rect.left + rect.width / 2;
      joy.cy = rect.top + rect.height / 2;
      joyZone.setPointerCapture(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });
    joyZone.addEventListener('pointermove', e => {
      if (!joy.active || e.pointerId !== joy.id) return;
      updateJoy(e.clientX, e.clientY);
    });
    const endJoy = e => {
      if (e.pointerId === joy.id) {
        joy.active = false; joy.dx = 0; joy.dy = 0;
        joyKnob.style.transform = 'translate(0px, 0px)';
      }
    };
    joyZone.addEventListener('pointerup', endJoy);
    joyZone.addEventListener('pointercancel', endJoy);

    // 3D 画面转视角（支持触屏拖动 + 电脑鼠标拖动 / PointerLock）
    let lookDrag = false, lookId = null, lx = 0, ly = 0;
    const dom = renderer.domElement;
    const onPD = e => {
      if (paused) return;
      // 电脑鼠标左键点在已锁定视角时直接敲砖，右键放砖（真我的世界手感！）
      if (document.pointerLockElement === dom) {
        if (e.button === 0) breakTarget();
        else if (e.button === 2) placeTarget();
        return;
      }
      lookDrag = true; lookId = e.pointerId; lx = e.clientX; ly = e.clientY;
      dom.setPointerCapture(e.pointerId);
    };
    const onPM = e => {
      if (paused) return;
      if (document.pointerLockElement === dom) {
        player.yaw -= (e.movementX || 0) * 0.0032;
        player.pitch = Math.max(-1.15, Math.min(1.05, player.pitch - (e.movementY || 0) * 0.003));
        return;
      }
      if (!lookDrag || e.pointerId !== lookId) return;
      player.yaw -= (e.clientX - lx) * 0.0052;
      player.pitch = Math.max(-1.15, Math.min(1.05, player.pitch - (e.clientY - ly) * 0.0048));
      lx = e.clientX; ly = e.clientY;
    };
    const onPU = e => {
      if (e.pointerId === lookId) {
        const moved = Math.hypot(e.clientX - lx, e.clientY - ly);
        lookDrag = false;
        // 电脑鼠标纯双击画面可进入丝滑鼠标直瞄模式（ESC退出）
        if (e.pointerType === 'mouse' && moved < 4 && dom.requestPointerLock && window.innerWidth >= 1024) {
          // 保持轻点不锁死，双击才锁，对小孩最友好
        }
      }
    };
    dom.addEventListener('dblclick', () => {
      if (!paused && window.innerWidth >= 1024 && dom.requestPointerLock) {
        try { dom.requestPointerLock(); window.AppUI.toast('🖱️ 已进入鼠标自由视角（左键敲砖 / 右键放砖 / 按 ESC 退出）', 2200); } catch (e) {}
      }
    });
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
      renderer.dispose(); boxGeo.dispose(); groundGeo.dispose(); groundMat.dispose(); groundTex.dispose();
      shardGeo.dispose(); gemGeo.dispose(); beamGeo.dispose(); cloudGeo.dispose(); orbGeo.dispose();
      shardMatCache.forEach(m => m.dispose()); shardMatCache.clear();
    });

    // 右手按钮与顶部工具栏
    const jBtn = container.querySelector('#btnVoxJump');
    jBtn.addEventListener('pointerdown', e => { e.preventDefault(); jumpHeld = true; player.jumpBuffer = 0.18; });
    jBtn.addEventListener('pointerup', () => { jumpHeld = false; });
    jBtn.addEventListener('pointercancel', () => { jumpHeld = false; });

    container.querySelector('#btnVoxBreak').addEventListener('click', breakTarget);
    container.querySelector('#btnVoxPlace').addEventListener('click', placeTarget);
    container.querySelector('#btnVoxExit').addEventListener('click', () => { stop(); onExit(); });
    container.querySelector('#btnVoxFs').addEventListener('click', () => window.AppUI.toggleFullscreen());
    container.querySelector('#btnVoxWeather').addEventListener('click', () => { window.SoundFX.click(); applyWeather(weatherIdx + 1); });

    function toggleCameraMode() {
      camMode = camMode === 'third' ? 'first' : 'third';
      window.SoundFX.click();
      window.GameStore.commit(s => { s.settings.voxelCamMode = camMode; });
      const cb = container.querySelector('#btnVoxCam');
      if (cb) cb.textContent = camMode === 'third' ? '📷 第三人称' : '👁️ 第一人称';
      window.AppUI.toast(camMode === 'third' ? '📷 第三人称：可看到你的 3D 换装小蛋仔！' : '👁️ 第一人称：适合室内精细装修！', 1600);
    }
    container.querySelector('#btnVoxCam').addEventListener('click', toggleCameraMode);

    container.querySelector('#btnVoxBlueprint').addEventListener('click', () => {
      window.SoundFX.click();
      bpMenu.classList.toggle('hidden');
    });
    container.querySelector('#btnCloseBp').addEventListener('click', () => bpMenu.classList.add('hidden'));
    bpMenu.querySelectorAll('[data-bp]').forEach(btn => {
      btn.addEventListener('click', () => buildBlueprintInFront(btn.dataset.bp));
    });

    container.querySelector('#btnVoxResetPos').addEventListener('click', () => {
      player.x = 0; player.y = 3.2; player.z = 4.5; player.vy = 0;
      window.SoundFX.hop();
      window.AppUI.toast('🧭 已回到中央出生广场！', 1300);
    });
    container.querySelector('#btnVoxResetIsland').addEventListener('click', () => {
      if (!window.confirm(`确定清空【第${stageCfg.id}岛·${stageCfg.name}】里自己搭建的方块，恢复初始大世界奇观吗？`)) return;
      window.GameStore.commit(s => {
        if (s.voxels3dByStage) delete s.voxels3dByStage[stageKey];
        if (stageKey === '1') s.voxels3d = {};
      });
      window.SoundFX.click();
      window.AppUI.toast('🧹 已恢复本岛初始奇观地形！');
      start(container, subject, onExit, stageCfg.id);
    });

    function selectSlot(id) {
      selectedBlock = id;
      window.SoundFX.click();
      container.querySelectorAll('.v-slot').forEach(el => el.classList.toggle('active', el.dataset.blk === id));
    }
    container.querySelectorAll('.v-slot').forEach(el => el.addEventListener('click', () => selectSlot(el.dataset.blk)));

    // ==================== 实时雷达小地图绘制 ====================
    function drawMinimap() {
      const S = 108;
      const half = S / 2;
      const scale = (S - 10) / (HALF_WORLD * 2);
      const toMap = (wx, wz) => [half + wx * scale, half + wz * scale];

      mmCtx.clearRect(0, 0, S, S);
      mmCtx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      mmCtx.fillRect(0, 0, S, S);

      // 湖泊与五大奇观色块标记
      const [lx, lz] = toMap(-16, 15);
      mmCtx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      mmCtx.fillRect(lx - 11, lz - 9, 22, 18);

      const landmarks = [
        { x: -17, z: -17, c: '#F472B6' }, // 樱花山
        { x: 16, z: -15, c: '#E879F9' },  // 水晶城堡
        { x: 16, z: 16, c: '#FB923C' },   // 金字塔
        { x: 0, z: -14, c: '#818CF8' }    // 云端浮岛
      ];
      landmarks.forEach(lm => {
        const [mx, mz] = toMap(lm.x, lm.z);
        mmCtx.fillStyle = lm.c;
        mmCtx.globalAlpha = 0.35;
        mmCtx.beginPath(); mmCtx.arc(mx, mz, 9, 0, Math.PI * 2); mmCtx.fill();
        mmCtx.globalAlpha = 1;
      });

      // 传送阵
      const [px0, pz0] = toMap(portalPos.x, portalPos.z);
      mmCtx.strokeStyle = '#22D3EE'; mmCtx.lineWidth = 2;
      mmCtx.beginPath(); mmCtx.arc(px0, pz0, 3.5, 0, Math.PI * 2); mmCtx.stroke();

      // 史莱姆红点
      mmCtx.fillStyle = '#FB7185';
      slimes.forEach(sl => {
        const [sx, sz] = toMap(sl.mesh.position.x, sl.mesh.position.z);
        mmCtx.fillRect(sx - 1.5, sz - 1.5, 3, 3);
      });

      // 未收集的水晶宝石闪烁钻石点！
      gems3D.forEach(g => {
        if (g.collected) return;
        const [gx, gz] = toMap(g.mesh.position.x, g.mesh.position.z);
        mmCtx.fillStyle = '#FDE047';
        mmCtx.beginPath(); mmCtx.arc(gx, gz, 3.6, 0, Math.PI * 2); mmCtx.fill();
      });

      // 玩家自身箭头与视角扇区
      const [ux, uz] = toMap(player.x, player.z);
      mmCtx.save();
      mmCtx.translate(ux, uz);
      mmCtx.rotate(-player.yaw);
      mmCtx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      mmCtx.beginPath();
      mmCtx.moveTo(0, 0); mmCtx.lineTo(-9, -18); mmCtx.lineTo(9, -18); mmCtx.closePath(); mmCtx.fill();
      mmCtx.fillStyle = '#4ADE80';
      mmCtx.beginPath(); mmCtx.arc(0, 0, 4, 0, Math.PI * 2); mmCtx.fill();
      mmCtx.strokeStyle = '#FFFFFF'; mmCtx.lineWidth = 1.5; mmCtx.stroke();
      mmCtx.restore();
    }

    // ==================== 60FPS 主更新循环 ====================
    let elapsed = 0, lastTs = performance.now();
    function update(dt) {
      if (paused) return;
      elapsed += dt;
      if (jetpackTime > 0) jetpackTime = Math.max(0, jetpackTime - dt);
      if (speedBoostTime > 0) speedBoostTime = Math.max(0, speedBoostTime - dt);
      if (superJumpTime > 0) superJumpTime = Math.max(0, superJumpTime - dt);
      if (doubleCoinTime > 0) doubleCoinTime = Math.max(0, doubleCoinTime - dt);
      if (player.coyoteTimer > 0) player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
      if (player.jumpBuffer > 0) player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
      if (player.portalCd > 0) player.portalCd = Math.max(0, player.portalCd - dt);

      // 融合键盘与 360° 模拟摇杆输入
      let fwd = 0, right = 0;
      if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
      if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) right += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) right -= 1;
      if (joy.active) {
        fwd = -joy.dy;
        right = joy.dx;
      }

      const inputMag = Math.min(1, Math.hypot(fwd, right));
      const moveSpd = (speedBoostTime > 0 ? 10.6 : 6.5) * (inputMag > 0.05 ? inputMag : 0);
      const sinY = Math.sin(player.yaw), cosY = Math.cos(player.yaw);
      let dx = 0, dz = 0;
      if (inputMag > 0.05) {
        const nf = fwd / inputMag, nr = right / inputMag;
        dx = (-sinY * nf + cosY * nr) * moveSpd * dt;
        dz = (-cosY * nf - sinY * nr) * moveSpd * dt;
        player.walkPhase += dt * moveSpd * 1.9;
      }

      // 顺滑碰撞 + 1 格矮台阶自动跨步（彻底告别卡脚！）
      const lim = HALF_WORLD - 0.6;
      const footBlockY = player.y - 1.25;
      const headBlockY = player.y - 0.35;

      const tryMoveAxis = (nx, nz) => {
        if (!hasSolidAt(nx, footBlockY, nz) && !hasSolidAt(nx, headBlockY, nz)) {
          player.x = nx; player.z = nz;
          return;
        }
        // 自动跨 1 格矮台阶：脚前有 1 格砖，但再往上 1~2 格都是空的且人在地面附近
        if (player.onGround && !hasSolidAt(nx, footBlockY + 1, nz) && !hasSolidAt(nx, headBlockY + 1, nz)) {
          player.x = nx; player.z = nz;
          player.y += 1.02;
        }
      };
      tryMoveAxis(Math.max(-lim, Math.min(lim, player.x + dx)), player.z);
      tryMoveAxis(player.x, Math.max(-lim, Math.min(lim, player.z + dz)));

      // 跳跃 + 土狼时间 + 跳跃预输入 + 火箭飞行
      const wantFly = keys['Space'] || jumpHeld;
      if (wantFly && jetpackTime > 0) {
        player.vy = 6.8;
        player.onGround = false;
      } else if (player.jumpBuffer > 0 && (player.onGround || player.coyoteTimer > 0)) {
        player.vy = superJumpTime > 0 ? 12.2 : 8.2;
        player.onGround = false;
        player.coyoteTimer = 0;
        player.jumpBuffer = 0;
        window.SoundFX.jump();
      }

      player.vy -= 21 * dt;
      const ny = player.y + player.vy * dt;
      const belowBlock = getBlockAt(player.x, ny - 1.56, player.z);
      if (player.vy < 0 && belowBlock) {
        const landedY = Math.round(ny - 1.56) + 2.06;
        player.y = landedY;
        if (belowBlock === 'bounce') {
          // 踩到蘑菇蹦床块：超级弹射冲天！！
          player.vy = 15.6;
          player.onGround = false;
          window.SoundFX.turbo();
          spawnShards(player.x, landedY - 1.5, player.z, 0xff3e6c);
        } else {
          player.vy = 0;
          player.onGround = true;
          player.coyoteTimer = 0.18;
        }
      } else if (ny < -4) {
        player.x = 0; player.y = 3.5; player.z = 4.5; player.vy = 0;
      } else {
        // 顶头碰撞保护
        if (player.vy > 0 && hasSolidAt(player.x, ny - 0.15, player.z)) {
          player.vy = -0.5;
        } else {
          player.y = ny;
        }
        player.onGround = false;
      }

      // 踩广场传送阵 -> 直飞中央高空云端岛！
      portalRing.rotation.y += dt * 2.5;
      if (player.portalCd <= 0 && Math.hypot(player.x - portalPos.x, player.z - portalPos.z) < 1.15 && Math.abs(player.y - 2.06) < 0.9) {
        player.portalCd = 3.0;
        player.x = 0; player.y = 15.2; player.z = -14; player.vy = 3.0;
        window.SoundFX.turbo();
        window.AppUI.toast('🌀 传送阵启动！直达高空云端浮岛！', 1800);
      }

      // 更新 3D 换装蛋仔姿态与动画
      const footY = player.y - 1.56;
      heroMesh.visible = camMode === 'third';
      heroMesh.position.set(player.x, footY, player.z);
      heroMesh.rotation.y = player.yaw;
      const hd = heroMesh.userData;
      const swing = inputMag > 0.05 ? Math.sin(player.walkPhase) * 0.45 : 0;
      hd.footL.position.z = swing * 0.35;
      hd.footR.position.z = -swing * 0.35;
      hd.wingL.rotation.y = Math.sin(elapsed * 8) * 0.35;
      hd.wingR.rotation.y = -Math.sin(elapsed * 8) * 0.35;
      hd.flame.visible = jetpackTime > 0 && wantFly;
      hd.petOrb.position.y = 0.95 + Math.sin(elapsed * 4) * 0.14;
      hd.petOrb.rotation.y += dt * 2;

      // 第一 / 第三人称相机跟随（带防穿墙弹性拉近）
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;
      if (camMode === 'first') {
        camera.position.set(player.x, player.y, player.z);
      } else {
        const backDist = 3.9;
        const lookDirX = -Math.sin(player.yaw) * Math.cos(player.pitch);
        const lookDirY = Math.sin(player.pitch);
        const lookDirZ = -Math.cos(player.yaw) * Math.cos(player.pitch);
        let actualDist = backDist;
        for (let d = 1.0; d <= backDist; d += 0.65) {
          const tx = player.x - lookDirX * d;
          const ty = (player.y - 0.25) - lookDirY * d;
          const tz = player.z - lookDirZ * d;
          if (ty < 0.85 || hasSolidAt(tx, ty, tz)) {
            actualDist = Math.max(0.9, d - 0.55);
            break;
          }
        }
        camera.position.set(
          player.x - lookDirX * actualDist,
          Math.max(0.9, (player.y - 0.15) - lookDirY * actualDist),
          player.z - lookDirZ * actualDist
        );
      }

      // 更新 3D 方块瞄准白框
      const aim = raycastAim();
      if (aim && !aim.isGround) {
        selBox.visible = true;
        selBox.position.set(aim.x, aim.y, aim.z);
      } else if (aim && aim.isGround) {
        selBox.visible = true;
        selBox.position.set(aim.x, 0, aim.z);
      } else {
        selBox.visible = false;
      }

      clouds.forEach(c => { c.position.x += dt * 0.55; if (c.position.x > 40) c.position.x = -40; });

      // 水晶宝石收集
      gems3D.forEach(g => {
        if (g.collected) return;
        g.mesh.rotation.y += dt * 2.4;
        g.mesh.position.y = g.baseY + Math.sin(elapsed * 3.5) * 0.25;
        const dist = Math.hypot(g.mesh.position.x - player.x, g.mesh.position.z - player.z);
        if (dist < 1.35 && Math.abs(g.mesh.position.y - (player.y - 0.7)) < 1.7) {
          g.collected = true;
          scene.remove(g.mesh);
          scene.remove(g.beam);
          collectedGems++;
          spawnShards(g.mesh.position.x, g.mesh.position.y, g.mesh.position.z, g.col);
          const gain = doubleCoinTime > 0 ? 36 : 18;
          window.GameStore.grantReward({ coins: gain });
          window.SoundFX.gacha();
          window.AppUI.toast(`💎 收集奇观宝石 ${collectedGems}/${stageCfg.goalGems}！+${gain}🪙`, 1500);
          if (!stageDone && collectedGems >= stageCfg.goalGems) showStageClear();
        }
      });

      // 特殊道具宝珠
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
        if (d < 1.35 && Math.abs(orb.mesh.position.y - (player.y - 0.7)) < 1.7) {
          orb.respawn = 16;
          orb.mesh.visible = false;
          spawnShards(orb.mesh.position.x, orb.mesh.position.y, orb.mesh.position.z, orb.col);
          window.SoundFX.turbo();
          if (orb.kind === 'speed') speedBoostTime = 18;
          else if (orb.kind === 'superjump') superJumpTime = 18;
          else if (orb.kind === 'jetpack') jetpackTime = Math.max(jetpackTime, 22);
          else if (orb.kind === 'star2x') doubleCoinTime = 20;
          window.AppUI.toast(orb.msg, 2200);
        }
      });

      // 3D 碎块粒子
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

      // 10 只巡逻史莱姆
      slimes.forEach(sl => {
        sl.phase += dt * 5;
        if (sl.cd > 0) sl.cd -= dt;
        const m = sl.mesh;
        m.position.x += sl.vx * dt; m.position.z += sl.vz * dt;
        if (Math.abs(m.position.x) > HALF_WORLD - 3) sl.vx *= -1;
        if (Math.abs(m.position.z) > HALF_WORLD - 3) sl.vz *= -1;
        m.position.y = 0.9 + Math.abs(Math.sin(sl.phase)) * 0.95;
        m.rotation.y = Math.atan2(sl.vx, sl.vz);

        const dH = Math.hypot(m.position.x - player.x, m.position.z - player.z);
        if (dH < 1.15 && sl.cd <= 0) {
          if (player.vy < -0.4 && player.y > m.position.y + 0.5) {
            player.vy = 9.2; sl.cd = 1.8;
            spawnShards(m.position.x, m.position.y, m.position.z, 0x4ade80);
            m.position.set((Math.random() - 0.5) * 44, 1.0, (Math.random() - 0.5) * 44);
            const gain = doubleCoinTime > 0 ? 24 : 12;
            window.GameStore.grantReward({ coins: gain });
            window.SoundFX.smash();
            window.AppUI.toast(`💥 踩扁 3D 史莱姆！+${gain}🪙`, 1300);
          } else if (Math.abs(player.y - 1.5 - m.position.y) < 0.95) {
            sl.cd = 1.2; player.vy = 5.0;
            window.SoundFX.hop();
          }
        }
      });

      const gm = container.querySelector('#voxGems');
      if (gm) gm.textContent = collectedGems;
      const jt = container.querySelector('#voxJetChip');
      if (jt) {
        const bs = [];
        if (jetpackTime > 0) bs.push(`🚀飞天 ${Math.ceil(jetpackTime)}s`);
        if (speedBoostTime > 0) bs.push(`⚡疾风 ${Math.ceil(speedBoostTime)}s`);
        if (superJumpTime > 0) bs.push(`🦘弹簧 ${Math.ceil(superJumpTime)}s`);
        if (doubleCoinTime > 0) bs.push(`⭐×2 ${Math.ceil(doubleCoinTime)}s`);
        jt.style.display = bs.length ? 'inline-flex' : 'none';
        jt.textContent = bs.join(' · ');
      }

      drawMinimap();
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
