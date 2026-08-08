import { LEVEL_LABEL } from '../maze/state';
import { SAFE_TOP } from '../render';

/**
 * 局内 HUD
 */
export default class Hud {
  constructor(screenW, screenH) {
    this.screenW = screenW;
    this.screenH = screenH;
    this.topPad = SAFE_TOP;
    this.hitAreas = {
      levels: [],
      restart: null,
      dpad: [],
      minimap: null,
      again: null,
      next: null,
      menu: null,
      mute: null,
      settings: null,
      settingsClose: null,
      settingsPanel: null
    };
    this.showMinimap = false;
    /** 看广告解锁后为 true；未解锁时不可打开地图 */
    this.mapUnlocked = false;
    this.showHint = true;
    this.status = '';
    this.muted = false;
    this.settingsOpen = false;
  }

  setMuted(muted) {
    this.muted = !!muted;
  }

  openSettings() {
    this.settingsOpen = true;
  }

  closeSettings() {
    this.settingsOpen = false;
  }

  resize(w, h) {
    this.screenW = w;
    this.screenH = h;
  }

  formatHint(isCampaign) {
    return isCampaign
      ? '关卡越高 · 面积与地形越难'
      : '滑动或点方向键 · 找到出口';
  }

  draw(ctx, canvasW, canvasH, dpr, state) {
    const w = this.screenW;
    const h = this.screenH;
    const top = this.topPad;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    this.hitAreas.levels = [];
    this.hitAreas.dpad = [];
    this.hitAreas.restart = null;
    this.hitAreas.minimap = null;
    this.hitAreas.again = null;
    this.hitAreas.next = null;
    this.hitAreas.menu = null;
    this.hitAreas.mute = null;
    this.hitAreas.settings = null;
    this.hitAreas.settingsClose = null;
    this.hitAreas.settingsPanel = null;

    const isCampaign = state.mode === 'campaign';
    if (state.won || state.lost) this.settingsOpen = false;

    // Brand
    ctx.fillStyle = '#f0a020';
    ctx.font = '600 10px sans-serif';
    ctx.fillText('LANTERN PATH', 14, top + 14);
    ctx.fillStyle = '#d7e2f0';
    ctx.font = '700 18px sans-serif';
    ctx.fillText('灯芯迷宫', 14, top + 36);

    // Stats
    const timeUrgent = isCampaign && state.remainingMs <= 15000;
    const timeLabel = isCampaign ? '剩余' : '用时';
    const timeValue = isCampaign
      ? state.formatTime(state.remainingMs)
      : state.formatTime(state.elapsedMs);
    const thirdLabel = isCampaign
      ? `第${state.stageIndex + 1}关`
      : (LEVEL_LABEL[state.difficulty] || state.difficulty);
    const stats = [
      { label: '步数', value: String(state.steps) },
      { label: timeLabel, value: timeValue, urgent: timeUrgent },
      { label: isCampaign ? '关卡' : '难度', value: thirdLabel }
    ];
    const statW = Math.min(72, (w - 28) / 3 - 6);
    const statsY = top + 48;
    stats.forEach((s, i) => {
      const x = 14 + i * (statW + 8);
      const y = statsY;
      this.roundRect(ctx, x, y, statW, 40, 8);
      ctx.fillStyle = s.urgent ? 'rgba(120, 32, 32, 0.75)' : 'rgba(14, 28, 48, 0.72)';
      ctx.fill();
      ctx.strokeStyle = s.urgent ? 'rgba(255, 100, 100, 0.45)' : 'rgba(232, 168, 74, 0.18)';
      ctx.stroke();
      ctx.fillStyle = s.urgent ? '#ffb4b4' : '#8fa3bb';
      ctx.font = '10px sans-serif';
      ctx.fillText(s.label, x + 8, y + 14);
      ctx.fillStyle = s.urgent ? '#ff6b6b' : '#f4f7fb';
      ctx.font = '600 14px monospace';
      ctx.fillText(s.value, x + 8, y + 32);
    });

    // 右上角仅保留设置入口
    const chipY = top + 6;
    const settingsW = 52;
    const settingsX = w - 14 - settingsW;
    this.roundRect(ctx, settingsX, chipY, settingsW, 30, 8);
    ctx.fillStyle = this.settingsOpen ? 'rgba(240, 160, 32, 0.25)' : 'rgba(7, 17, 31, 0.7)';
    ctx.fill();
    ctx.strokeStyle = this.settingsOpen ? 'rgba(240, 160, 32, 0.55)' : 'rgba(255,255,255,0.14)';
    ctx.stroke();
    ctx.fillStyle = this.settingsOpen ? '#ffe2a8' : '#d7e2f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('设置', settingsX + settingsW / 2, chipY + 20);
    this.hitAreas.settings = { x: settingsX, y: chipY, w: settingsW, h: 30 };
    ctx.textAlign = 'left';

    if (isCampaign && state.stageName) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#8fa3bb';
      ctx.font = '11px sans-serif';
      ctx.fillText(state.stageName, settingsX - 10, chipY + 20);
      ctx.textAlign = 'left';
    }

    // Hint
    if (this.status) {
      ctx.font = '12px sans-serif';
      const text = this.status;
      const tw = ctx.measureText(text).width + 28;
      const hx = (w - tw) / 2;
      const hy = top + 100;
      this.roundRect(ctx, hx, hy, tw, 28, 14);
      ctx.fillStyle = 'rgba(7, 17, 31, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 168, 74, 0.35)';
      ctx.stroke();
      ctx.fillStyle = '#ffe2a8';
      ctx.textAlign = 'center';
      ctx.fillText(text, w / 2, hy + 18);
      ctx.textAlign = 'left';
    } else if (this.showHint && !state.won && !state.lost) {
      const text = this.formatHint(isCampaign);
      ctx.font = '12px sans-serif';
      const tw = ctx.measureText(text).width + 28;
      const hx = (w - tw) / 2;
      const hy = top + 100;
      this.roundRect(ctx, hx, hy, tw, 28, 14);
      ctx.fillStyle = 'rgba(7, 17, 31, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 168, 74, 0.28)';
      ctx.stroke();
      ctx.fillStyle = '#ffe2a8';
      ctx.textAlign = 'center';
      ctx.fillText(text, w / 2, hy + 18);
      ctx.textAlign = 'left';
    }

    // D-pad：居中靠下，半透明
    const pad = 46;
    const gap = 8;
    const dpadW = pad * 3 + gap * 2;
    const dpadH = pad * 2 + gap;
    const baseX = (w - dpadW) / 2;
    const baseY = h - 28 - dpadH;
    const dirs = [
      { dx: 0, dy: -1, label: '↑', x: baseX + pad + gap, y: baseY },
      { dx: -1, dy: 0, label: '←', x: baseX, y: baseY + pad + gap },
      { dx: 0, dy: 1, label: '↓', x: baseX + pad + gap, y: baseY + pad + gap },
      { dx: 1, dy: 0, label: '→', x: baseX + (pad + gap) * 2, y: baseY + pad + gap }
    ];
    dirs.forEach((d) => {
      this.roundRect(ctx, d.x, d.y, pad, pad, 14);
      ctx.fillStyle = 'rgba(7, 17, 31, 0.38)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, d.x + pad / 2, d.y + pad / 2 + 7);
      this.hitAreas.dpad.push({
        dx: d.dx,
        dy: d.dy,
        x: d.x,
        y: d.y,
        w: pad,
        h: pad
      });
    });
    ctx.textAlign = 'left';

    // Minimap：默认锁定；放在方向键上方右侧，避免重叠
    const mw = this.mapUnlocked ? 72 : 88;
    const mh = 32;
    const mx = w - 16 - mw;
    const my = h - 28 - dpadH - 12 - mh;
    this.roundRect(ctx, mx, my, mw, mh, 16);
    ctx.fillStyle = this.mapUnlocked
      ? 'rgba(7, 17, 31, 0.82)'
      : 'rgba(20, 20, 28, 0.78)';
    ctx.fill();
    ctx.strokeStyle = this.mapUnlocked
      ? 'rgba(232, 168, 74, 0.35)'
      : 'rgba(255,255,255,0.12)';
    ctx.stroke();
    ctx.fillStyle = this.mapUnlocked ? '#ffe2a8' : '#8fa3bb';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    let mapLabel = '地图·锁定';
    if (this.mapUnlocked) {
      mapLabel = this.showMinimap ? '隐藏地图' : '显示地图';
    }
    ctx.fillText(mapLabel, mx + mw / 2, my + 21);
    this.hitAreas.minimap = { x: mx, y: my, w: mw, h: mh };
    ctx.textAlign = 'left';

    if (this.mapUnlocked && this.showMinimap && state.maze) {
      const mapSize = Math.min(140, w * 0.36);
      const mapX = w - 16 - mapSize;
      const mapY = my - 10 - mapSize;
      this.roundRect(ctx, mapX - 6, mapY - 22, mapSize + 12, mapSize + 30, 12);
      ctx.fillStyle = 'rgba(7, 17, 31, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 168, 74, 0.28)';
      ctx.stroke();
      ctx.fillStyle = '#ffe2a8';
      ctx.font = '10px monospace';
      ctx.fillText('MAP', mapX, mapY - 8);
      this.drawMinimap(ctx, mapX, mapY, mapSize, state);
    }

    if (this.settingsOpen && !state.won && !state.lost) {
      this.drawSettings(ctx, w, h, state);
    }

    if (state.won) {
      this.drawWin(ctx, w, h, state);
    } else if (state.lost) {
      this.drawLose(ctx, w, h, state);
    }
  }

  drawSettings(ctx, w, h, state) {
    const isCampaign = state.mode === 'campaign';

    // 遮罩：点击关闭
    ctx.fillStyle = 'rgba(5, 10, 18, 0.62)';
    ctx.fillRect(0, 0, w, h);
    this.hitAreas.settingsClose = { x: 0, y: 0, w, h, type: 'settingsClose' };

    const showLevels = !isCampaign;
    const panelW = Math.min(300, w - 36);
    const rowH = 44;
    const gap = 10;
    const pad = 18;
    const titleH = 36;
    const levelBlock = showLevels ? 28 + rowH + 8 : 0;
    const actions = 3; // mute / restart / menu
    const panelH = pad + titleH + levelBlock + actions * (rowH + gap) - gap + pad;
    const px = (w - panelW) / 2;
    const py = Math.max(this.topPad + 56, (h - panelH) / 2);

    this.roundRect(ctx, px, py, panelW, panelH, 16);
    ctx.fillStyle = '#13263f';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 168, 74, 0.35)';
    ctx.stroke();
    this.hitAreas.settingsPanel = { x: px, y: py, w: panelW, h: panelH };

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f0a020';
    ctx.font = '600 11px sans-serif';
    ctx.fillText('SETTINGS', w / 2, py + 22);
    ctx.fillStyle = '#f4f7fb';
    ctx.font = '700 18px sans-serif';
    ctx.fillText('设置', w / 2, py + 44);

    let y = py + pad + titleH;

    if (showLevels) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8fa3bb';
      ctx.font = '12px sans-serif';
      ctx.fillText('难度', px + pad, y + 4);
      y += 14;

      const levels = [
        { id: 'easy', label: '简单' },
        { id: 'normal', label: '普通' },
        { id: 'hard', label: '困难' }
      ];
      const innerGap = 8;
      const radioW = (panelW - pad * 2 - innerGap * 2) / 3;
      levels.forEach((lv, i) => {
        const rx = px + pad + i * (radioW + innerGap);
        const selected = state.difficulty === lv.id;
        this.roundRect(ctx, rx, y, radioW, rowH, 12);
        if (selected) {
          ctx.fillStyle = 'rgba(240, 160, 32, 0.28)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(240, 160, 32, 0.9)';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // 单选圆点
        const cx = rx + 16;
        const cy = y + rowH / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.strokeStyle = selected ? '#f0a020' : 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (selected) {
          ctx.beginPath();
          ctx.arc(cx, cy, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#f0a020';
          ctx.fill();
        }

        ctx.fillStyle = selected ? '#ffe2a8' : '#d7e2f0';
        ctx.font = selected ? '700 14px sans-serif' : '13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(lv.label, rx + 30, y + rowH / 2 + 5);

        this.hitAreas.levels.push({
          level: lv.id,
          x: rx,
          y,
          w: radioW,
          h: rowH
        });
      });
      ctx.lineWidth = 1;
      y += rowH + 16;
    }

    const btnW = panelW - pad * 2;
    const bx = px + pad;

    // 音效
    this.roundRect(ctx, bx, y, btnW, rowH, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8fa3bb';
    ctx.font = '12px sans-serif';
    ctx.fillText('音效', bx + 14, y + 18);
    ctx.fillStyle = this.muted ? '#8fa3bb' : '#ffe2a8';
    ctx.font = '700 15px sans-serif';
    ctx.fillText(this.muted ? '已静音' : '开启中', bx + 14, y + 36);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#d7e2f0';
    ctx.font = '13px sans-serif';
    ctx.fillText(this.muted ? '点击开启' : '点击静音', bx + btnW - 14, y + 28);
    this.hitAreas.mute = { x: bx, y, w: btnW, h: rowH };
    y += rowH + gap;

    // 重生
    this.roundRect(ctx, bx, y, btnW, rowH, 12);
    ctx.fillStyle = 'rgba(240, 160, 32, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 160, 32, 0.45)';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe2a8';
    ctx.font = '700 15px sans-serif';
    ctx.fillText('重生本关', w / 2, y + 28);
    this.hitAreas.restart = { x: bx, y, w: btnW, h: rowH };
    y += rowH + gap;

    // 返回菜单
    this.roundRect(ctx, bx, y, btnW, rowH, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.stroke();
    ctx.fillStyle = '#d7e2f0';
    ctx.font = '700 15px sans-serif';
    ctx.fillText('返回主菜单', w / 2, y + 28);
    this.hitAreas.menu = { x: bx, y, w: btnW, h: rowH };

    ctx.textAlign = 'left';
    // 设置打开时屏蔽方向键点击
    this.hitAreas.dpad = [];
  }

  drawLose(ctx, w, h, state) {
    ctx.fillStyle = 'rgba(5, 10, 18, 0.55)';
    ctx.fillRect(0, 0, w, h);

    const padX = 20;
    const padTop = 24;
    const padBot = 20;
    const bw = 120;
    const bh = 36;
    const lineGap = 22;

    // 文案先算宽，再定卡片尺寸
    const title = '时间到了';
    const line1 = `止于第 ${state.stageIndex + 1} 关`;
    const line2 = `通关 ${state.runCleared} 关 · 总用时 ${state.formatTime(state.runTimeMs)}`;

    const cw = Math.min(300, w - 40);
    const maxTextW = cw - padX * 2;
    const contentH = 18 + 28 + lineGap + lineGap + 16 + bh + 12 + bh;
    const ch = padTop + contentH + padBot;
    const cx = (w - cw) / 2;
    const cy = (h - ch) / 2;

    this.roundRect(ctx, cx, cy, cw, ch, 14);
    ctx.fillStyle = '#2a1520';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 100, 100, 0.4)';
    ctx.stroke();

    let ty = cy + padTop;
    ctx.textAlign = 'center';

    ctx.fillStyle = '#ff6b6b';
    ctx.font = '10px monospace';
    ctx.fillText('TIME UP', w / 2, ty + 10);
    ty += 28;

    ctx.fillStyle = '#d7e2f0';
    ctx.font = '700 20px sans-serif';
    ctx.fillText(title, w / 2, ty);
    ty += lineGap + 4;

    ctx.fillStyle = '#8fa3bb';
    ctx.font = '13px sans-serif';
    this.fillFittedText(ctx, line1, w / 2, ty, maxTextW);
    ty += lineGap;
    this.fillFittedText(ctx, line2, w / 2, ty, maxTextW);
    ty += 16;

    const bx = (w - bw) / 2;
    this.roundRect(ctx, bx, ty, bw, bh, 10);
    ctx.fillStyle = '#f0a020';
    ctx.fill();
    ctx.fillStyle = '#1a1205';
    ctx.font = '700 14px sans-serif';
    ctx.fillText('再来一局', w / 2, ty + 24);
    this.hitAreas.again = { x: bx, y: ty, w: bw, h: bh };

    ty += bh + 12;
    this.roundRect(ctx, bx, ty, bw, bh, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();
    ctx.fillStyle = '#d7e2f0';
    ctx.font = '14px sans-serif';
    ctx.fillText('返回菜单', w / 2, ty + 24);
    this.hitAreas.menu = { x: bx, y: ty, w: bw, h: bh };
    ctx.textAlign = 'left';
  }

  drawWin(ctx, w, h, state) {
    const isCampaign = state.mode === 'campaign';

    ctx.fillStyle = 'rgba(5, 10, 18, 0.55)';
    ctx.fillRect(0, 0, w, h);

    const padX = 20;
    const padTop = 24;
    const padBot = 20;
    const bw = 120;
    const bh = 36;
    const lineGap = 22;

    const title = isCampaign ? `第 ${state.stageIndex + 1} 关完成` : '你走出了迷宫';
    const detail = isCampaign
      ? `剩余 ${state.formatTime(state.remainingMs)} · 本局已过 ${state.runCleared} 关`
      : `用时 ${state.formatTime(state.elapsedMs)} · ${state.steps} 步`;
    const pointsLine =
      state.lastEarnedPoints > 0 ? `+${state.lastEarnedPoints} 积分` : '';

    const cw = Math.min(300, w - 40);
    const maxTextW = cw - padX * 2;
    const buttonsH = bh + 12 + bh;
    const contentH = 18 + 28 + lineGap + (pointsLine ? lineGap : 0) + 16 + buttonsH;
    const ch = padTop + contentH + padBot;
    const cx = (w - cw) / 2;
    const cy = (h - ch) / 2;

    this.roundRect(ctx, cx, cy, cw, ch, 14);
    ctx.fillStyle = '#13263f';
    ctx.fill();
    ctx.strokeStyle = 'rgba(62, 207, 154, 0.35)';
    ctx.stroke();

    let ty = cy + padTop;
    ctx.textAlign = 'center';

    ctx.fillStyle = '#f0a020';
    ctx.font = '10px monospace';
    ctx.fillText('ESCAPED', w / 2, ty + 10);
    ty += 28;

    ctx.fillStyle = '#d7e2f0';
    ctx.font = '700 20px sans-serif';
    this.fillFittedText(ctx, title, w / 2, ty, maxTextW);
    ty += lineGap + 4;

    ctx.fillStyle = '#8fa3bb';
    ctx.font = '13px sans-serif';
    this.fillFittedText(ctx, detail, w / 2, ty, maxTextW);
    ty += lineGap;

    if (pointsLine) {
      ctx.fillStyle = '#ffe2a8';
      ctx.font = '700 15px sans-serif';
      ctx.fillText(pointsLine, w / 2, ty);
      ty += 16;
    } else {
      ty += 4;
    }

    const bx = (w - bw) / 2;

    if (isCampaign) {
      this.roundRect(ctx, bx, ty, bw, bh, 10);
      ctx.fillStyle = '#f0a020';
      ctx.fill();
      ctx.fillStyle = '#1a1205';
      ctx.font = '700 14px sans-serif';
      ctx.fillText('下一关', w / 2, ty + 24);
      this.hitAreas.next = { x: bx, y: ty, w: bw, h: bh };
      ty += bh + 12;

      this.roundRect(ctx, bx, ty, bw, bh, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.stroke();
      ctx.fillStyle = '#d7e2f0';
      ctx.font = '14px sans-serif';
      ctx.fillText('结束并结算', w / 2, ty + 24);
      this.hitAreas.again = { x: bx, y: ty, w: bw, h: bh, asMenu: true };
    } else {
      this.roundRect(ctx, bx, ty, bw, bh, 10);
      ctx.fillStyle = '#f0a020';
      ctx.fill();
      ctx.fillStyle = '#1a1205';
      ctx.font = '700 14px sans-serif';
      ctx.fillText('再来一局', w / 2, ty + 24);
      this.hitAreas.again = { x: bx, y: ty, w: bw, h: bh };

      ty += bh + 12;
      this.roundRect(ctx, bx, ty, bw, bh, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.stroke();
      ctx.fillStyle = '#d7e2f0';
      ctx.font = '14px sans-serif';
      ctx.fillText('返回菜单', w / 2, ty + 24);
      this.hitAreas.menu = { x: bx, y: ty, w: bw, h: bh };
    }
    ctx.textAlign = 'left';
  }

  /** 超长文案按卡片宽度缩小字号，避免溢出 */
  fillFittedText(ctx, text, x, y, maxWidth) {
    const base = ctx.font;
    const match = /(\d+)px/.exec(base);
    if (!match) {
      ctx.fillText(text, x, y);
      return;
    }
    let size = parseInt(match[1], 10);
    while (size > 10 && ctx.measureText(text).width > maxWidth) {
      size -= 1;
      ctx.font = base.replace(/(\d+)px/, `${size}px`);
    }
    ctx.fillText(text, x, y);
    ctx.font = base;
  }

  drawMinimap(ctx, x, y, size, state) {
    const maze = state.maze;
    const cell = size / maze.width;
    for (let gy = 0; gy < maze.height; gy++) {
      for (let gx = 0; gx < maze.width; gx++) {
        const px = x + gx * cell;
        const py = y + gy * cell;
        if (maze.grid[gy][gx] === 1) {
          ctx.fillStyle = '#142a43';
        } else if (state.trail.has(`${gx},${gy}`)) {
          ctx.fillStyle = 'rgba(232, 168, 74, 0.35)';
        } else {
          ctx.fillStyle = '#243f5c';
        }
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      }
    }
    ctx.fillStyle = '#3ecf9a';
    ctx.beginPath();
    ctx.arc(
      x + maze.exit.x * cell + cell / 2,
      y + maze.exit.y * cell + cell / 2,
      Math.max(2, cell * 0.35),
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.fillStyle = '#f0a020';
    ctx.beginPath();
    ctx.arc(
      x + state.player.x * cell + cell / 2,
      y + state.player.y * cell + cell / 2,
      Math.max(2, cell * 0.38),
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  hitTest(px, py) {
    const inside = (box) =>
      box && px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h;

    // 通关 / 失败弹层按钮（menu 不能只在设置里判定）
    if (inside(this.hitAreas.next)) return { type: 'next' };
    if (inside(this.hitAreas.again)) {
      return this.hitAreas.again.asMenu
        ? { type: 'menu' }
        : { type: 'again' };
    }
    if (inside(this.hitAreas.menu)) return { type: 'menu' };

    // 结算中不再响应方向键与地图，避免点穿弹层
    const overlayOpen = !!(this.hitAreas.next || this.hitAreas.again || this.hitAreas.menu);

    // 设置按钮始终可点（用于开关）
    if (!overlayOpen && inside(this.hitAreas.settings)) {
      return { type: this.settingsOpen ? 'settingsClose' : 'settings' };
    }

    if (this.settingsOpen) {
      for (let i = 0; i < this.hitAreas.levels.length; i++) {
        const lv = this.hitAreas.levels[i];
        if (inside(lv)) return { type: 'level', level: lv.level };
      }
      if (inside(this.hitAreas.mute)) return { type: 'mute' };
      if (inside(this.hitAreas.restart)) return { type: 'restart' };
      if (inside(this.hitAreas.settingsPanel)) return { type: 'settingsPanel' };
      if (inside(this.hitAreas.settingsClose)) return { type: 'settingsClose' };
      return { type: 'settingsClose' };
    }

    if (overlayOpen) return null;

    if (inside(this.hitAreas.minimap)) return { type: 'minimap' };

    for (let i = 0; i < this.hitAreas.dpad.length; i++) {
      const d = this.hitAreas.dpad[i];
      if (inside(d)) return { type: 'dpad', dx: d.dx, dy: d.dy };
    }
    return null;
  }
}
