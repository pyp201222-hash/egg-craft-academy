// 高精细程序化矢量/卡通动画精灵绘制库（告别简陋 emoji，打造地铁跑酷与爽游级质感！）
window.GameSprites = (function () {
  // 带高光与立体阴影的圆角矩形辅助
  function rrect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // 1. 高精细奔跑/战斗蛋仔主角（动态摆腿、翅膀/喷气尾焰、炫光滑板、高光渐变、头饰）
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
    const bob = Math.abs(Math.sin(phase * 2)) * 5 * scale;

    ctx.save();
    ctx.translate(x, y - bob);
    if (invuln && Math.floor(phase * 6) % 2 === 0) ctx.globalAlpha = 0.55;

    // 地面柔影
    ctx.fillStyle = 'rgba(15, 10, 35, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, r * 1.15 + bob, r * (hoverboard ? 1.3 : 0.95), r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // 炫光悬浮滑板（地铁跑酷招牌！）
    if (hoverboard) {
      const hbGrad = ctx.createLinearGradient(-r * 1.4, 0, r * 1.4, 0);
      hbGrad.addColorStop(0, '#38BDF8');
      hbGrad.addColorStop(0.5, '#F472B6');
      hbGrad.addColorStop(1, '#FACC15');
      ctx.save();
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 16 * scale;
      ctx.fillStyle = hbGrad;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5 * scale;
      ctx.beginPath();
      ctx.ellipse(0, r * 1.05, r * 1.35, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 彩虹无敌光环 + 速度能量罩
    if (turbo && isLeader) {
      ctx.save();
      const hue = (phase * 120) % 360;
      const aura = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.75);
      aura.addColorStop(0, `hsla(${hue}, 100%, 65%, 0.45)`);
      aura.addColorStop(1, `hsla(${(hue + 80) % 360}, 100%, 65%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `hsl(${hue}, 100%, 70%)`;
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 背部仙女翅膀 / 喷气背包
    if (isLeader && backId === 'back_wings') {
      const flap = Math.sin(phase * 3) * 0.25;
      [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(side * r * 0.85, -r * 0.05);
        ctx.rotate(side * (-0.35 + flap));
        const wg = ctx.createLinearGradient(0, -r * 0.5, side * r, r * 0.5);
        wg.addColorStop(0, '#F5D0FE');
        wg.addColorStop(1, '#A855F7');
        ctx.fillStyle = wg;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.ellipse(side * r * 0.45, 0, r * 0.62, r * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    } else if (isLeader && backId === 'back_jetpack') {
      [-1, 1].forEach(side => {
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2 * scale;
        rrect(ctx, side * r * 0.92 - 5 * scale, -r * 0.2, 10 * scale, 22 * scale, 4 * scale);
        ctx.fill();
        ctx.stroke();
        // 喷火尾焰
        ctx.fillStyle = (Math.floor(phase * 15) % 2 === 0) ? '#FACC15' : '#FB923C';
        ctx.beginPath();
        ctx.moveTo(side * r * 0.92 - 4 * scale, r * 0.72);
        ctx.lineTo(side * r * 0.92, r * 1.25 + (Math.random() * 6 * scale));
        ctx.lineTo(side * r * 0.92 + 4 * scale, r * 0.72);
        ctx.closePath();
        ctx.fill();
      });
    }

    // 动感小脚丫（交替迈步！）
    ctx.fillStyle = '#FF8A3D';
    ctx.strokeStyle = '#4A2C2A';
    ctx.lineWidth = 2.2 * scale;
    ctx.beginPath();
    ctx.ellipse(-r * 0.42, r * 0.95 + legSwing * 0.35, r * 0.28, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r * 0.42, r * 0.95 - legSwing * 0.35, r * 0.28, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 立体高光蛋仔身体
    const bodyGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.38, r * 0.12, 0, 0, r * 1.2);
    bodyGrad.addColorStop(0, '#FFFFFF');
    bodyGrad.addColorStop(0.28, bodyColor);
    bodyGrad.addColorStop(1, shadeColor(bodyColor, -22));
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#4A2C2A';
    ctx.lineWidth = Math.max(1.8, 3 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 软萌肚皮 + 镜面高光斑
    ctx.fillStyle = bellyColor;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.36, r * 0.56, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(-r * 0.38, -r * 0.45, r * 0.22, r * 0.11, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 精致五官（带眼睛高光与腮红）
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

    // 开心小嘴
    ctx.strokeStyle = '#4A2C2A';
    ctx.lineWidth = Math.max(1.5, 2.4 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(eyeShift, r * 0.08, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 精致矢量头饰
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
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
    } else if (hatId === 'hat_crown') {
      ctx.fillStyle = '#FFD447';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.95);
      ctx.lineTo(-r * 0.45, -r * 1.48);
      ctx.lineTo(-r * 0.15, -r * 1.18);
      ctx.lineTo(0, -r * 1.56);
      ctx.lineTo(r * 0.15, -r * 1.18);
      ctx.lineTo(r * 0.45, -r * 1.48);
      ctx.lineTo(r * 0.55, -r * 0.95);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF4F7B';
      ctx.beginPath(); ctx.arc(0, -r * 1.14, r * 0.1, 0, Math.PI * 2); ctx.fill();
    } else if (hatId === 'hat_dino') {
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.arc(0, -r * 0.78, r * 0.66, Math.PI, 0);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FACC15';
      [-0.3, 0, 0.3].forEach(off => {
        ctx.beginPath();
        ctx.moveTo(off * r - 4 * scale, -r * 1.32);
        ctx.lineTo(off * r, -r * 1.62);
        ctx.lineTo(off * r + 4 * scale, -r * 1.32);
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
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.icon, 0, -r * 1.22);
      }
    }
    ctx.restore();
  }

  // 2. 地铁跑酷级 3D 立体彩绘高铁车厢（带车顶、挡风玻璃、双车头大灯、金属保险杠与阴影）
  function drawSubwayTrain(ctx, x, y, w, h, colorMain, colorAccent, scale) {
    ctx.save();
    const x0 = x - w / 2;
    const y0 = y - h;

    // 底部轨道阴影
    ctx.fillStyle = 'rgba(10, 8, 28, 0.45)';
    rrect(ctx, x0 - 4 * scale, y - 4 * scale, w + 8 * scale, 10 * scale, 5 * scale);
    ctx.fill();

    // 车顶3D立体延伸（向上收敛，呈现纵深车厢长度！）
    const roofH = h * 0.28;
    const roofGrad = ctx.createLinearGradient(0, y0 - roofH, 0, y0);
    roofGrad.addColorStop(0, shadeColor(colorMain, 35));
    roofGrad.addColorStop(1, colorMain);
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.08, y0 - roofH);
    ctx.lineTo(x0 + w * 0.92, y0 - roofH);
    ctx.lineTo(x0 + w, y0 + 2);
    ctx.lineTo(x0, y0 + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1, 2 * scale);
    ctx.stroke();

    // 车头正面
    const frontGrad = ctx.createLinearGradient(x0, y0, x0, y);
    frontGrad.addColorStop(0, colorMain);
    frontGrad.addColorStop(0.65, shadeColor(colorMain, -16));
    frontGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = frontGrad;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, 2.8 * scale);
    rrect(ctx, x0, y0, w, h, 10 * scale);
    ctx.fill();
    ctx.stroke();

    // 动感彩绘色带
    ctx.fillStyle = colorAccent;
    ctx.fillRect(x0 + 2, y0 + h * 0.56, w - 4, h * 0.14);

    // 蓝紫反光全景驾驶室挡风玻璃
    const winGrad = ctx.createLinearGradient(x0, y0 + h * 0.12, x0 + w, y0 + h * 0.48);
    winGrad.addColorStop(0, '#0F172A');
    winGrad.addColorStop(0.45, '#38BDF8');
    winGrad.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = winGrad;
    rrect(ctx, x0 + w * 0.1, y0 + h * 0.12, w * 0.8, h * 0.36, 7 * scale);
    ctx.fill();
    // 玻璃斜高光
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(x0 + w * 0.2, y0 + h * 0.14);
    ctx.lineTo(x0 + w * 0.36, y0 + h * 0.14);
    ctx.lineTo(x0 + w * 0.24, y0 + h * 0.46);
    ctx.lineTo(x0 + w * 0.12, y0 + h * 0.46);
    ctx.closePath();
    ctx.fill();

    // 双发亮霓虹车头大灯
    ctx.save();
    ctx.shadowColor = '#FEF08A';
    ctx.shadowBlur = 12 * scale;
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(x0 + w * 0.22, y0 + h * 0.78, Math.max(3, 6.5 * scale), 0, Math.PI * 2);
    ctx.arc(x0 + w * 0.78, y0 + h * 0.78, Math.max(3, 6.5 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // 3. 地铁跑酷级可跳跃双柱警示栏杆
  function drawJumpBarrier(ctx, x, y, w, h, scale) {
    ctx.save();
    const x0 = x - w / 2;
    const y0 = y - h;
    // 两侧立柱
    ctx.fillStyle = '#475569';
    ctx.fillRect(x0 + w * 0.08, y0, w * 0.12, h);
    ctx.fillRect(x0 + w * 0.80, y0, w * 0.12, h);
    // 黄黑/红白斜条纹横杆
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, 2.5 * scale);
    rrect(ctx, x0, y0, w, h * 0.52, 6 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#1E1B4B';
    for (let sx = -w; sx < w * 1.5; sx += w * 0.24) {
      ctx.beginPath();
      ctx.moveTo(x0 + sx, y0);
      ctx.lineTo(x0 + sx + w * 0.11, y0);
      ctx.lineTo(x0 + sx + w * 0.02, y0 + h * 0.55);
      ctx.lineTo(x0 + sx - w * 0.09, y0 + h * 0.55);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 炫光上跳箭头提示
    ctx.fillStyle = '#FEF08A';
    ctx.font = `900 ${Math.max(10, Math.round(14 * scale))}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('⬆ 跳', x, y0 - 5 * scale);
    ctx.restore();
  }

  // 4. 割草爽游精细动画怪兽军团（果冻史莱姆 / 小恶魔 / 装甲恐龙 / 暗影蝙蝠 / 巨型机甲魔王 Boss！）
  function drawMonster(ctx, e, time) {
    const { x, y, r, kind, hitFlash, isBoss } = e;
    const bounce = Math.sin(time * (isBoss ? 5 : 9) + (e.seed || 0)) * (isBoss ? 4 : 3);
    const squash = 1 + Math.sin(time * 9 + (e.seed || 0)) * 0.08;

    ctx.save();
    ctx.translate(x, y + bounce);

    // 阴影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.9 - bounce, r * 0.92, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hitFlash > 0) {
      ctx.shadowColor = '#FFFFFF';
      ctx.shadowBlur = 16;
    }

    if (isBoss) {
      // 巨型暗黑机甲魔王 Boss（红光护盾 + 双弯角 + 发光激光眼 + 皇冠）
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.28 + Math.sin(time * 6) * 4, 0, Math.PI * 2);
      ctx.stroke();

      // 恶魔弯角
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = 3;
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.moveTo(s * r * 0.55, -r * 0.65);
        ctx.quadraticCurveTo(s * r * 1.15, -r * 1.1, s * r * 0.85, -r * 1.42);
        ctx.quadraticCurveTo(s * r * 0.72, -r * 0.92, s * r * 0.25, -r * 0.85);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      });

      const bg = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r * 1.15);
      bg.addColorStop(0, hitFlash > 0 ? '#FFFFFF' : '#FB7185');
      bg.addColorStop(0.55, hitFlash > 0 ? '#FFE4E6' : '#BE123C');
      bg.addColorStop(1, '#4C0519');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 发光邪恶激光眼 + 锯齿牙
      ctx.fillStyle = '#FEF08A';
      ctx.shadowColor = '#FACC15';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.2); ctx.lineTo(-r * 0.12, -r * 0.05); ctx.lineTo(-r * 0.42, r * 0.06); ctx.closePath();
      ctx.moveTo(r * 0.45, -r * 0.2); ctx.lineTo(r * 0.12, -r * 0.05); ctx.lineTo(r * 0.42, r * 0.06); ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, r * 0.36);
      ctx.lineTo(-r * 0.24, r * 0.56);
      ctx.lineTo(-r * 0.08, r * 0.36);
      ctx.lineTo(r * 0.08, r * 0.56);
      ctx.lineTo(r * 0.24, r * 0.36);
      ctx.lineTo(r * 0.42, r * 0.56);
      ctx.lineTo(r * 0.42, r * 0.28);
      ctx.lineTo(-r * 0.42, r * 0.28);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'bat') {
      // 紫翼暗影蝙蝠（动态扇动双翅）
      const wingY = Math.sin(time * 18 + (e.seed || 0)) * 10;
      ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#7C3AED';
      ctx.strokeStyle = '#DDD6FE';
      ctx.lineWidth = 2;
      [-1, 1].forEach(s => {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * r * 1.1, -r * 0.8 + wingY, s * r * 1.6, wingY);
        ctx.quadraticCurveTo(s * r * 0.9, r * 0.5, 0, r * 0.35);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = hitFlash > 0 ? '#FFF' : '#4C1D95';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(-4.5, -2, 3, 0, Math.PI * 2); ctx.arc(4.5, -2, 3, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'dino') {
      // 装甲小暴龙怪
      const dg = ctx.createRadialGradient(-4, -5, 2, 0, 0, r * 1.1);
      dg.addColorStop(0, hitFlash > 0 ? '#FFF' : '#86EFAC');
      dg.addColorStop(1, hitFlash > 0 ? '#DCFCE7' : '#15803D');
      ctx.fillStyle = dg;
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 2.5;
      rrect(ctx, -r * 0.95, -r * 0.95, r * 1.9, r * 1.85, r * 0.55);
      ctx.fill(); ctx.stroke();
      // 橘色头顶背刺
      ctx.fillStyle = '#F97316';
      [-6, 0, 6].forEach(ox => {
        ctx.beginPath();
        ctx.moveTo(ox - 4, -r * 0.92); ctx.lineTo(ox, -r * 1.32); ctx.lineTo(ox + 4, -r * 0.92);
        ctx.closePath(); ctx.fill();
      });
      ctx.fillStyle = '#FFF';
      ctx.beginPath(); ctx.arc(-6, -3, 4.5, 0, Math.PI * 2); ctx.arc(6, -3, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath(); ctx.arc(-5.5, -3, 2.2, 0, Math.PI * 2); ctx.arc(6.5, -3, 2.2, 0, Math.PI * 2); ctx.fill();
    } else {
      // 晶莹Q弹果冻史莱姆 / 霓虹小恶魔（两种色系）
      const col1 = kind === 'imp' ? '#FB7185' : '#38BDF8';
      const col2 = kind === 'imp' ? '#BE123C' : '#0284C7';
      const sg = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 2, 0, 0, r * 1.15);
      sg.addColorStop(0, '#FFFFFF');
      sg.addColorStop(0.25, hitFlash > 0 ? '#FFFFFF' : col1);
      sg.addColorStop(1, hitFlash > 0 ? '#FFE4E6' : col2);
      ctx.fillStyle = sg;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * squash, r / squash, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // 愤怒小眉毛+可爱眼睛
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(-5.5, -1.5, 3.2, 0, Math.PI * 2); ctx.arc(5.5, -1.5, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(-6.5, -2.8, 1.2, 0, Math.PI * 2); ctx.arc(4.5, -2.8, 1.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // 颜色明暗调节工具
  function shadeColor(hex, pct) {
    try {
      let c = hex.replace('#', '');
      if (c.length === 3) c = c.split('').map(ch => ch + ch).join('');
      const num = parseInt(c, 16);
      const r = Math.max(0, Math.min(255, (num >> 16) + pct));
      const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + pct));
      const b = Math.max(0, Math.min(255, (num & 0xff) + pct));
      return `rgb(${r},${g},${b})`;
    } catch (e) {
      return hex;
    }
  }

  return {
    rrect,
    drawHeroEggy,
    drawSubwayTrain,
    drawJumpBarrier,
    drawMonster,
    shadeColor
  };
})();
