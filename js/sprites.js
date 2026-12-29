// 高性能零 shadowBlur 卡通精灵渲染库（用轻量半透明光晕层替代 GPU 高斯模糊，手机稳锁 60FPS！）
window.GameSprites = (function () {
  const shadeCache = Object.create(null);

  function shadeColor(hex, pct) {
    const key = hex + '|' + pct;
    if (shadeCache[key]) return shadeCache[key];
    try {
      let c = hex.replace('#', '');
      if (c.length === 3) c = c.split('').map(ch => ch + ch).join('');
      const num = parseInt(c, 16);
      const r = Math.max(0, Math.min(255, (num >> 16) + pct));
      const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + pct));
      const b = Math.max(0, Math.min(255, (num & 0xff) + pct));
      const res = `rgb(${r},${g},${b})`;
      shadeCache[key] = res;
      return res;
    } catch (e) {
      return hex;
    }
  }

  function rrect(ctx, x, y, w, h, r) {
    if (w <= 0 || h <= 0) return;
    const rad = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // 1. 高精细奔跑/战斗蛋仔主角（零 shadowBlur，用双层高光与柔光圈实现同等质感 + 60FPS）
  function drawHeroEggy(ctx, x, y, scale, opts = {}) {
    const {
      bodyColor = '#FFE599',
      bellyColor = '#FFF8DC',
      hatId = 'hat_cat',
      backId = 'back_wings',
      phase = 0,
      turbo = false,
      hoverboard = false,
      facing = 1,
      invuln = false,
      isLeader = true
    } = opts;

    const r = 24 * scale;
    const legSwing = Math.sin(phase * 2) * 7 * scale;
    const bob = Math.abs(Math.sin(phase * 2)) * 4.5 * scale;

    ctx.save();
    ctx.translate(x, y - bob);
    if (invuln && Math.floor(phase * 6) % 2 === 0) ctx.globalAlpha = 0.55;

    // 地面柔影
    ctx.fillStyle = 'rgba(15, 10, 35, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, r * 1.15 + bob, r * (hoverboard ? 1.3 : 0.95), r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // 炫光悬浮滑板（无 shadowBlur，双层发光晕）
    if (hoverboard) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, r * 1.08, r * 1.58, r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.ellipse(0, r * 1.05, r * 1.32, r * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.ellipse(0, r * 1.05, r * 0.72, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 无敌彩虹光环（轻量双层圆，零 GPU 模糊开销）
    if (turbo && isLeader) {
      const hue = Math.floor((phase * 120) % 360);
      ctx.fillStyle = `hsla(${hue}, 100%, 65%, 0.22)`;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `hsl(${hue}, 100%, 70%)`;
      ctx.lineWidth = 3.2 * scale;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2); ctx.stroke();
    }

    // 背部仙女翅膀 / 喷气背包
    if (isLeader && backId === 'back_wings') {
      const flap = Math.sin(phase * 3) * 0.25;
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(side * r * 0.85, -r * 0.05);
        ctx.rotate(side * (-0.35 + flap));
        ctx.fillStyle = '#E879F9';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.ellipse(side * r * 0.45, 0, r * 0.62, r * 0.33, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      });
    } else if (isLeader && backId === 'back_jetpack') {
      [-1, 1].forEach(side => {
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2 * scale;
        rrect(ctx, side * r * 0.92 - 5 * scale, -r * 0.2, 10 * scale, 22 * scale, 4 * scale);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = (Math.floor(phase * 15) % 2 === 0) ? '#FACC15' : '#FB923C';
        ctx.beginPath();
        ctx.moveTo(side * r * 0.92 - 4 * scale, r * 0.72);
        ctx.lineTo(side * r * 0.92, r * 1.32);
        ctx.lineTo(side * r * 0.92 + 4 * scale, r * 0.72);
        ctx.closePath(); ctx.fill();
      });
    }

    // 动感交替摆腿小脚丫
    ctx.fillStyle = '#FF8A3D';
    ctx.strokeStyle = '#4A2C2A';
    ctx.lineWidth = 2.2 * scale;
    ctx.beginPath(); ctx.ellipse(-r * 0.42, r * 0.95 + legSwing * 0.35, r * 0.28, r * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r * 0.42, r * 0.95 - legSwing * 0.35, r * 0.28, r * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // 立体双色高光蛋仔身体（零每帧 gradient 分配，纯快速圆弧+内高光）
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = '#4A2C2A';
    ctx.lineWidth = Math.max(1.8, 3 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 1.08, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 底部微暗立体弧 + 肚皮 + 顶高光
    ctx.fillStyle = bellyColor;
    ctx.beginPath(); ctx.ellipse(0, r * 0.36, r * 0.56, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.beginPath(); ctx.ellipse(-r * 0.36, -r * 0.46, r * 0.24, r * 0.11, -0.5, 0, Math.PI * 2); ctx.fill();

    // 五官
    const eyeShift = facing * r * 0.08;
    ctx.fillStyle = 'rgba(255, 110, 150, 0.58)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.55 + eyeShift, r * 0.08, r * 0.18, r * 0.11, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.55 + eyeShift, r * 0.08, r * 0.18, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#241836';
    ctx.beginPath();
    ctx.arc(-r * 0.32 + eyeShift, -r * 0.14, r * 0.15, 0, Math.PI * 2);
    ctx.arc(r * 0.32 + eyeShift, -r * 0.14, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.36 + eyeShift, -r * 0.19, r * 0.055, 0, Math.PI * 2);
    ctx.arc(r * 0.28 + eyeShift, -r * 0.19, r * 0.055, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4A2C2A';
    ctx.lineWidth = Math.max(1.5, 2.4 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(eyeShift, r * 0.08, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    if (isLeader) drawHatVector(ctx, hatId, r, scale);
    ctx.restore();
  }

  function drawHatVector(ctx, hatId, r, scale) {
    ctx.save();
    ctx.lineWidth = Math.max(1.5, 2.4 * scale);
    ctx.strokeStyle = '#4A2C2A';
    if (hatId === 'hat_cat') {
      [-1, 1].forEach(s => {
        ctx.fillStyle = '#FF8FA3';
        ctx.beginPath();
        ctx.moveTo(s * r * 0.72, -r * 0.65);
        ctx.lineTo(s * r * 0.86, -r * 1.28);
        ctx.lineTo(s * r * 0.24, -r * 0.96);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
    } else if (hatId === 'hat_crown') {
      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.95); ctx.lineTo(-r * 0.45, -r * 1.48);
      ctx.lineTo(-r * 0.15, -r * 1.18); ctx.lineTo(0, -r * 1.56);
      ctx.lineTo(r * 0.15, -r * 1.18); ctx.lineTo(r * 0.45, -r * 1.48);
      ctx.lineTo(r * 0.55, -r * 0.95); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF4F7B';
      ctx.beginPath(); ctx.arc(0, -r * 1.14, r * 0.1, 0, Math.PI * 2); ctx.fill();
    } else if (hatId === 'hat_dino') {
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath(); ctx.arc(0, -r * 0.78, r * 0.66, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FACC15';
      [-0.3, 0, 0.3].forEach(off => {
        ctx.beginPath();
        ctx.moveTo(off * r - 4 * scale, -r * 1.32); ctx.lineTo(off * r, -r * 1.62); ctx.lineTo(off * r + 4 * scale, -r * 1.32);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
    } else if (hatId === 'hat_astro') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath(); ctx.arc(0, -r * 0.05, r * 1.24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (hatId && hatId !== 'hat_none') {
      const item = window.ThemesDB.getWardrobeItem(hatId);
      if (item && item.icon) {
        ctx.font = `${Math.round(24 * scale)}px sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(item.icon, 0, -r * 1.22);
      }
    }
    ctx.restore();
  }

  // 2. 高速 3D 立体彩绘高铁车厢（零 shadowBlur，立体感十足）
  function drawSubwayTrain(ctx, x, y, w, h, colorMain, colorAccent, scale) {
    if (w <= 4 || h <= 4 || scale <= 0.05) return;
    ctx.save();
    const x0 = x - w / 2;
    const y0 = y - h;

    ctx.fillStyle = 'rgba(10, 8, 28, 0.42)';
    rrect(ctx, x0 - 4 * scale, y - 4 * scale, w + 8 * scale, 9 * scale, 4 * scale);
    ctx.fill();

    // 车顶纵深
    const roofH = h * 0.28;
    ctx.fillStyle = shadeColor(colorMain, 30);
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.08, y0 - roofH); ctx.lineTo(x0 + w * 0.92, y0 - roofH);
    ctx.lineTo(x0 + w, y0 + 2); ctx.lineTo(x0, y0 + 2);
    ctx.closePath(); ctx.fill();

    // 车头正面
    ctx.fillStyle = colorMain;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, 2.5 * scale);
    rrect(ctx, x0, y0, w, h, 9 * scale);
    ctx.fill(); ctx.stroke();

    // 下保险杠深色块 + 彩绘条纹
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x0 + 2, y0 + h * 0.7, w - 4, h * 0.28);
    ctx.fillStyle = colorAccent;
    ctx.fillRect(x0 + 2, y0 + h * 0.54, w - 4, h * 0.14);

    // 驾驶室挡风玻璃 + 反光斜条
    ctx.fillStyle = '#0F172A';
    rrect(ctx, x0 + w * 0.1, y0 + h * 0.12, w * 0.8, h * 0.35, 6 * scale);
    ctx.fill();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.18, y0 + h * 0.14); ctx.lineTo(x0 + w * 0.38, y0 + h * 0.14);
    ctx.lineTo(x0 + w * 0.24, y0 + h * 0.45); ctx.lineTo(x0 + w * 0.12, y0 + h * 0.45);
    ctx.closePath(); ctx.fill();

    // 双车头大灯（半透明柔光圈替代 shadowBlur！）
    const lr = Math.max(3, 6 * scale);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
    ctx.beginPath();
    ctx.arc(x0 + w * 0.22, y0 + h * 0.82, lr * 1.9, 0, Math.PI * 2);
    ctx.arc(x0 + w * 0.78, y0 + h * 0.82, lr * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(x0 + w * 0.22, y0 + h * 0.82, lr, 0, Math.PI * 2);
    ctx.arc(x0 + w * 0.78, y0 + h * 0.82, lr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. 高速双柱警示跳跃栏杆
  function drawJumpBarrier(ctx, x, y, w, h, scale) {
    if (w <= 4 || h <= 4 || scale <= 0.05) return;
    ctx.save();
    const x0 = x - w / 2;
    const y0 = y - h;
    ctx.fillStyle = '#475569';
    ctx.fillRect(x0 + w * 0.08, y0, w * 0.12, h);
    ctx.fillRect(x0 + w * 0.80, y0, w * 0.12, h);
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    rrect(ctx, x0, y0, w, h * 0.52, 6 * scale);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#1E1B4B';
    for (let sx = 0.12; sx < 0.85; sx += 0.24) {
      ctx.fillRect(x0 + w * sx, y0 + 2, w * 0.11, h * 0.46);
    }
    ctx.fillStyle = '#FEF08A';
    ctx.font = `900 ${Math.max(10, Math.round(14 * scale))}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('⬆ 跳', x, y0 - 5 * scale);
    ctx.restore();
  }

  // 4. 高速 60FPS 动画怪兽军团（零 shadowBlur、零 per-frame gradient 分配！）
  function drawMonster(ctx, e, time) {
    const { x, y, r, kind, hitFlash, isBoss } = e;
    const bounce = Math.sin(time * (isBoss ? 5 : 9) + (e.seed || 0)) * (isBoss ? 4 : 2.5);
    const squash = 1 + Math.sin(time * 9 + (e.seed || 0)) * 0.07;

    ctx.save();
    ctx.translate(x, y + bounce);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.9 - bounce, r * 0.88, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isBoss) {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.26 + Math.sin(time * 6) * 4, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = 3;
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.moveTo(s * r * 0.55, -r * 0.65);
        ctx.quadraticCurveTo(s * r * 1.15, -r * 1.1, s * r * 0.85, -r * 1.42);
        ctx.quadraticCurveTo(s * r * 0.72, -r * 0.92, s * r * 0.25, -r * 0.85);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });

      ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#BE123C';
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.2); ctx.lineTo(-r * 0.12, -r * 0.05); ctx.lineTo(-r * 0.42, r * 0.06); ctx.closePath();
      ctx.moveTo(r * 0.45, -r * 0.2); ctx.lineTo(r * 0.12, -r * 0.05); ctx.lineTo(r * 0.42, r * 0.06); ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, r * 0.34); ctx.lineTo(-r * 0.2, r * 0.54); ctx.lineTo(0, r * 0.34);
      ctx.lineTo(r * 0.2, r * 0.54); ctx.lineTo(r * 0.4, r * 0.34);
      ctx.lineTo(r * 0.4, r * 0.26); ctx.lineTo(-r * 0.4, r * 0.26); ctx.closePath(); ctx.fill();
    } else if (kind === 'bat') {
      const wingY = Math.sin(time * 16 + (e.seed || 0)) * 9;
      ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#7C3AED';
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(s * r * 1.5, wingY - 4); ctx.lineTo(s * r * 0.9, r * 0.45);
        ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = hitFlash > 0 ? '#FFF' : '#4C1D95';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(-4.5, -2, 2.8, 0, Math.PI * 2); ctx.arc(4.5, -2, 2.8, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'dino') {
      ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#22C55E';
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 2.2;
      rrect(ctx, -r * 0.92, -r * 0.92, r * 1.84, r * 1.8, r * 0.5);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F97316';
      [-6, 0, 6].forEach(ox => {
        ctx.beginPath();
        ctx.moveTo(ox - 3.5, -r * 0.9); ctx.lineTo(ox, -r * 1.28); ctx.lineTo(ox + 3.5, -r * 0.9);
        ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = '#FFF';
      ctx.beginPath(); ctx.arc(-5.5, -3, 4, 0, Math.PI * 2); ctx.arc(5.5, -3, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath(); ctx.arc(-5, -3, 2, 0, Math.PI * 2); ctx.arc(6, -3, 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : (kind === 'imp' ? '#F43F5E' : '#38BDF8');
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, r * squash, r / squash, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.38, r * 0.24, r * 0.12, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(-5.5, -1.5, 3, 0, Math.PI * 2); ctx.arc(5.5, -1.5, 3, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  return { rrect, drawHeroEggy, drawSubwayTrain, drawJumpBarrier, drawMonster, shadeColor };
})();
