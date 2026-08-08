import { SAFE_TOP } from '../render';
import {
  THEMES,
  CHARACTERS,
  getTheme,
  getCharacter,
  isThemeUnlocked,
  isCharacterUnlocked,
  loadUnlocks
} from '../skins/catalog';

/**
 * 主菜单 + 排行榜 + 外观设置
 */
export default class MainMenu {
  constructor(screenW, screenH) {
    this.screenW = screenW;
    this.screenH = screenH;
    this.topPad = SAFE_TOP;
    this.view = 'home'; // home | board | skins
    this.skinsTab = 'theme'; // theme | character
    this.hitAreas = {
      campaign: null,
      free: null,
      board: null,
      skins: null,
      back: null,
      mute: null,
      tabTheme: null,
      tabChar: null,
      themeCards: [],
      charCards: [],
      unlockOk: null,
      unlockCancel: null,
      unlockPanel: null,
      unlockMask: null
    };
    this.bestCleared = 0;
    this.board = [];
    this.lastRank = 0;
    this.muted = false;
    this.themeId = 'night';
    this.characterId = 'lantern';
    this.points = 0;
    this.unlocks = loadUnlocks();
    this.skinsTip = '';
    /** @type {null | { kind: 'theme'|'character', id: string, name: string, cost: number }} */
    this.unlockConfirm = null;
  }

  setMuted(muted) {
    this.muted = !!muted;
  }

  setPoints(points) {
    this.points = Math.max(0, points | 0);
  }

  setUnlocks(unlocks) {
    this.unlocks = unlocks || loadUnlocks();
  }

  setAppearance(themeId, characterId) {
    this.themeId = getTheme(themeId).id;
    this.characterId = getCharacter(characterId).id;
  }

  setProgress(bestCleared) {
    this.bestCleared = bestCleared;
  }

  setBoard(list, lastRank = 0) {
    this.board = list || [];
    this.lastRank = lastRank || 0;
  }

  showHome() {
    this.view = 'home';
    this.skinsTip = '';
    this.unlockConfirm = null;
  }

  showBoard() {
    this.view = 'board';
    this.unlockConfirm = null;
  }

  showSkins() {
    this.view = 'skins';
    this.skinsTab = 'theme';
    this.skinsTip = '';
    this.unlockConfirm = null;
  }

  askUnlock(kind, id) {
    const item = kind === 'theme' ? getTheme(id) : getCharacter(id);
    if (!item || !item.cost) return false;
    this.unlockConfirm = {
      kind,
      id: item.id,
      name: item.name,
      cost: item.cost
    };
    this.skinsTip = '';
    return true;
  }

  clearUnlockConfirm() {
    this.unlockConfirm = null;
  }

  draw(ctx, dpr) {
    const w = this.screenW;
    const h = this.screenH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    this.hitAreas.campaign = null;
    this.hitAreas.free = null;
    this.hitAreas.board = null;
    this.hitAreas.skins = null;
    this.hitAreas.back = null;
    this.hitAreas.mute = null;
    this.hitAreas.tabTheme = null;
    this.hitAreas.tabChar = null;
    this.hitAreas.themeCards = [];
    this.hitAreas.charCards = [];
    this.hitAreas.unlockOk = null;
    this.hitAreas.unlockCancel = null;
    this.hitAreas.unlockPanel = null;
    this.hitAreas.unlockMask = null;

    this.drawMute(ctx, w);

    if (this.view === 'board') {
      this.drawBoard(ctx, w, h);
      return;
    }
    if (this.view === 'skins') {
      this.drawSkins(ctx, w, h);
      if (this.unlockConfirm) this.drawUnlockConfirm(ctx, w, h);
      return;
    }
    this.drawHome(ctx, w, h);
  }

  drawMute(ctx, w) {
    const top = this.topPad;
    const mw = 48;
    const mh = 30;
    const mx = w - 14 - mw;
    const my = top + 6;
    this.roundRect(ctx, mx, my, mw, mh, 8);
    ctx.fillStyle = 'rgba(7, 17, 31, 0.75)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.stroke();
    ctx.fillStyle = this.muted ? '#8fa3bb' : '#ffe2a8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.muted ? '静音' : '音效', mx + mw / 2, my + 20);
    this.hitAreas.mute = { x: mx, y: my, w: mw, h: mh, type: 'mute' };
    ctx.textAlign = 'left';
  }

  drawHome(ctx, w, h) {
    const top = this.topPad;
    const theme = getTheme(this.themeId);
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.28, 10, w * 0.5, h * 0.28, w * 0.55);
    glow.addColorStop(0, `${theme.swatch[2]}33`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const titleY = top + Math.max(28, h * 0.06);
    ctx.fillStyle = '#f0a020';
    ctx.font = '600 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LANTERN PATH', w / 2, titleY);

    ctx.fillStyle = '#f4f7fb';
    ctx.font = '700 34px sans-serif';
    ctx.fillText('灯芯迷宫', w / 2, titleY + 40);

    ctx.fillStyle = '#8fa3bb';
    ctx.font = '13px sans-serif';
    ctx.fillText('提着灯，从中心走出随机迷宫', w / 2, titleY + 68);

    if (this.bestCleared > 0) {
      ctx.fillStyle = '#ffe2a8';
      ctx.font = '12px sans-serif';
      ctx.fillText(`历史最高：第 ${this.bestCleared} 关`, w / 2, titleY + 90);
    }

    const char = getCharacter(this.characterId);
    ctx.fillStyle = 'rgba(143,163,187,0.85)';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${theme.name} · ${char.name}`, w / 2, titleY + 108);

    ctx.fillStyle = '#ffe2a8';
    ctx.font = '700 13px sans-serif';
    ctx.fillText(`积分 ${this.points}`, w / 2, titleY + 128);

    const btnW = Math.min(260, w - 48);
    const btnH = 44;
    const bx = (w - btnW) / 2;
    let by = Math.max(titleY + 148, h * 0.36);

    this.drawMenuButton(ctx, bx, by, btnW, btnH, {
      fill: 'rgba(240, 160, 32, 0.92)',
      title: '闯关模式',
      titleColor: '#1a1205',
      sub: '无尽关卡 · 限时挑战',
      subColor: 'rgba(26,18,5,0.72)'
    });
    this.hitAreas.campaign = { x: bx, y: by, w: btnW, h: btnH, type: 'campaign' };
    by += btnH + 10;

    this.drawMenuButton(ctx, bx, by, btnW, btnH, {
      fill: 'rgba(14, 28, 48, 0.9)',
      stroke: 'rgba(232, 168, 74, 0.4)',
      title: '普通模式',
      titleColor: '#ffe2a8',
      sub: '自由挑战 · 自选难度',
      subColor: '#8fa3bb'
    });
    this.hitAreas.free = { x: bx, y: by, w: btnW, h: btnH, type: 'free' };
    by += btnH + 10;

    this.drawMenuButton(ctx, bx, by, btnW, btnH, {
      fill: 'rgba(14, 28, 48, 0.9)',
      stroke: 'rgba(62, 207, 154, 0.35)',
      title: '排行榜',
      titleColor: '#9ef0c8',
      sub: '先比关数 · 同关数比用时',
      subColor: '#8fa3bb'
    });
    this.hitAreas.board = { x: bx, y: by, w: btnW, h: btnH, type: 'board' };
    by += btnH + 10;

    this.drawMenuButton(ctx, bx, by, btnW, btnH, {
      fill: 'rgba(14, 28, 48, 0.9)',
      stroke: 'rgba(192, 128, 255, 0.4)',
      title: '皮肤 · 人物',
      titleColor: '#e0c8ff',
      sub: '积分解锁外观与探险者',
      subColor: '#8fa3bb'
    });
    this.hitAreas.skins = { x: bx, y: by, w: btnW, h: btnH, type: 'skins' };

    ctx.fillStyle = 'rgba(143,163,187,0.7)';
    ctx.font = '11px sans-serif';
    ctx.fillText('滑动或方向键移动 · 找到出口', w / 2, h - 28);
    ctx.textAlign = 'left';
  }

  drawMenuButton(ctx, x, y, w, h, opts) {
    this.roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = opts.fill;
    ctx.fill();
    if (opts.stroke) {
      ctx.strokeStyle = opts.stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = opts.titleColor;
    ctx.font = '700 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.title, x + w / 2, y + 20);
    ctx.fillStyle = opts.subColor;
    ctx.font = '11px sans-serif';
    ctx.fillText(opts.sub, x + w / 2, y + 36);
  }

  drawSkins(ctx, w, h) {
    const top = this.topPad;
    const backH = 48;
    const backPad = 20;
    const listBottom = h - backPad - backH - 12;

    ctx.fillStyle = '#f0a020';
    ctx.font = '600 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('APPEARANCE', w / 2, top + 20);

    ctx.fillStyle = '#f4f7fb';
    ctx.font = '700 24px sans-serif';
    ctx.fillText('皮肤 · 人物', w / 2, top + 48);

    ctx.fillStyle = '#ffe2a8';
    ctx.font = '700 14px sans-serif';
    ctx.fillText(`积分 ${this.points}`, w / 2, top + 70);

    // tabs（加大高度 + 扩大点击热区，避免点到下方卡片）
    const tabW = Math.min(148, (w - 36) / 2);
    const tabH = 42;
    const tabY = top + 80;
    const tabGap = 10;
    const tab1x = (w - tabW * 2 - tabGap) / 2;
    const tab2x = tab1x + tabW + tabGap;
    const tabHitPadY = 10;

    const drawTab = (x, label, active, accent) => {
      this.roundRect(ctx, x, tabY, tabW, tabH, 12);
      ctx.fillStyle = active ? accent.fill : 'rgba(14,28,48,0.92)';
      ctx.fill();
      ctx.strokeStyle = active ? accent.stroke : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = active ? 2 : 1;
      ctx.stroke();
      ctx.fillStyle = active ? accent.text : '#8fa3bb';
      ctx.font = '700 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + tabW / 2, tabY + 27);
    };

    drawTab(tab1x, '迷宫皮肤', this.skinsTab === 'theme', {
      fill: 'rgba(240,160,32,0.28)',
      stroke: 'rgba(240,160,32,0.95)',
      text: '#ffe2a8'
    });
    drawTab(tab2x, '探险者', this.skinsTab === 'character', {
      fill: 'rgba(192,128,255,0.28)',
      stroke: 'rgba(192,128,255,0.95)',
      text: '#e0c8ff'
    });
    this.hitAreas.tabTheme = {
      x: tab1x,
      y: tabY - tabHitPadY,
      w: tabW,
      h: tabH + tabHitPadY * 2,
      type: 'skinsTab',
      tab: 'theme'
    };
    this.hitAreas.tabChar = {
      x: tab2x,
      y: tabY - tabHitPadY,
      w: tabW,
      h: tabH + tabHitPadY * 2,
      type: 'skinsTab',
      tab: 'character'
    };

    ctx.lineWidth = 1;
    ctx.fillStyle = '#8fa3bb';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    const tip = this.skinsTip || '点选切换 · 锁定外观花费积分解锁';
    ctx.fillText(tip, w / 2, tabY + tabH + 18);

    const list = this.skinsTab === 'theme' ? THEMES : CHARACTERS;
    const listTop = tabY + tabH + 28;
    const cols = 2;
    const gap = 8;
    const left = 16;
    const cw = (w - left * 2 - gap) / cols;
    // 10 项按 2 列自适应行高，避免溢出挡住「返回」
    const rowsNeeded = Math.ceil(list.length / cols);
    const availH = Math.max(160, listBottom - listTop);
    const fitCh = (availH - gap * (rowsNeeded - 1)) / rowsNeeded;
    const cardH = Math.min(76, Math.max(42, fitCh));
    const maxShow = list.length;

    for (let i = 0; i < maxShow; i++) {
      const item = list[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = left + col * (cw + gap);
      const y = listTop + row * (cardH + gap);
      const unlocked =
        this.skinsTab === 'theme'
          ? isThemeUnlocked(item.id, this.unlocks)
          : isCharacterUnlocked(item.id, this.unlocks);
      const selected =
        this.skinsTab === 'theme' ? item.id === this.themeId : item.id === this.characterId;
      const colors = item.swatch || item.preview || ['#355f88', '#8fa3bb', '#f0a020'];

      this.drawSkinCard(ctx, x, y, cw, cardH, {
        title: item.name,
        desc: unlocked ? item.desc : `需 ${item.cost} 积分`,
        colors,
        selected,
        locked: !unlocked
      });

      const card = {
        id: item.id,
        x,
        y,
        w: cw,
        h: cardH,
        type: this.skinsTab === 'theme' ? 'theme' : 'character'
      };
      if (this.skinsTab === 'theme') this.hitAreas.themeCards.push(card);
      else this.hitAreas.charCards.push(card);
    }

    const bw = Math.min(220, w - 48);
    const bx = (w - bw) / 2;
    const by = h - backPad - backH;
    this.roundRect(ctx, bx, by, bw, backH, 12);
    ctx.fillStyle = 'rgba(14, 28, 48, 0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 168, 74, 0.4)';
    ctx.stroke();
    ctx.fillStyle = '#ffe2a8';
    ctx.font = '700 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('返回', w / 2, by + 30);
    this.hitAreas.back = { x: bx, y: by, w: bw, h: backH, type: 'back' };
    ctx.textAlign = 'left';
  }

  drawUnlockConfirm(ctx, w, h) {
    const conf = this.unlockConfirm;
    if (!conf) return;

    ctx.fillStyle = 'rgba(5, 10, 18, 0.72)';
    ctx.fillRect(0, 0, w, h);
    this.hitAreas.unlockMask = { x: 0, y: 0, w, h, type: 'unlockCancel' };

    const pw = Math.min(300, w - 40);
    const ph = 196;
    const px = (w - pw) / 2;
    const py = (h - ph) / 2;

    this.roundRect(ctx, px, py, pw, ph, 14);
    ctx.fillStyle = '#13263f';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240, 160, 32, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    this.hitAreas.unlockPanel = { x: px, y: py, w: pw, h: ph, type: 'unlockPanel' };

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f0a020';
    ctx.font = '600 11px sans-serif';
    ctx.fillText('UNLOCK', w / 2, py + 28);

    ctx.fillStyle = '#f4f7fb';
    ctx.font = '700 18px sans-serif';
    ctx.fillText(`解锁「${conf.name}」？`, w / 2, py + 58);

    ctx.fillStyle = '#8fa3bb';
    ctx.font = '13px sans-serif';
    const kindLabel = conf.kind === 'theme' ? '迷宫皮肤' : '探险者';
    ctx.fillText(`将花费 ${conf.cost} 积分解锁${kindLabel}`, w / 2, py + 86);

    ctx.fillStyle = '#ffe2a8';
    ctx.font = '700 13px sans-serif';
    ctx.fillText(`当前积分 ${this.points}`, w / 2, py + 110);

    const btnW = (pw - 48) / 2;
    const btnH = 42;
    const btnY = py + ph - 28 - btnH;
    const cancelX = px + 16;
    const okX = px + 16 + btnW + 16;

    this.roundRect(ctx, cancelX, btnY, btnW, btnH, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#d7e2f0';
    ctx.font = '700 14px sans-serif';
    ctx.fillText('取消', cancelX + btnW / 2, btnY + 27);
    this.hitAreas.unlockCancel = {
      x: cancelX,
      y: btnY,
      w: btnW,
      h: btnH,
      type: 'unlockCancel'
    };

    this.roundRect(ctx, okX, btnY, btnW, btnH, 10);
    ctx.fillStyle = '#f0a020';
    ctx.fill();
    ctx.fillStyle = '#1a1205';
    ctx.font = '700 14px sans-serif';
    ctx.fillText('确认解锁', okX + btnW / 2, btnY + 27);
    this.hitAreas.unlockOk = {
      x: okX,
      y: btnY,
      w: btnW,
      h: btnH,
      type: 'unlockOk'
    };

    ctx.textAlign = 'left';
    ctx.lineWidth = 1;
  }

  drawSkinCard(ctx, x, y, w, h, opts) {
    this.roundRect(ctx, x, y, w, h, 10);
    if (opts.locked) {
      ctx.fillStyle = 'rgba(12, 18, 28, 0.95)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (opts.selected) {
      ctx.fillStyle = 'rgba(240, 160, 32, 0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 160, 32, 0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(14, 28, 48, 0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const pad = 10;
    const colors = opts.colors || [];
    const sw = Math.min(12, Math.max(8, h * 0.18));
    const gap = 3;
    let sx = x + pad;
    const sy = y + pad;
    for (let i = 0; i < colors.length; i++) {
      this.roundRect(ctx, sx, sy, sw, sw, 3);
      ctx.fillStyle = opts.locked ? '#3a4454' : colors[i];
      ctx.fill();
      sx += sw + gap;
    }

    const titleSize = h < 64 ? 13 : 15;
    const descSize = h < 64 ? 10 : 12;
    const titleY = y + pad + sw + (h < 64 ? 14 : 18);
    const descY = titleY + (h < 64 ? 14 : 16);

    const textX = x + pad;
    ctx.textAlign = 'left';
    ctx.fillStyle = opts.locked ? '#8fa3bb' : opts.selected ? '#ffe2a8' : '#f4f7fb';
    ctx.font = `700 ${titleSize}px sans-serif`;
    ctx.fillText(opts.title, textX, titleY);

    ctx.fillStyle = opts.locked ? '#f0a020' : '#8fa3bb';
    ctx.font = `${descSize}px sans-serif`;
    // 窄卡避免长文案溢出
    const desc = String(opts.desc || '');
    const maxDescW = w - pad * 2;
    if (ctx.measureText(desc).width > maxDescW) {
      let cut = desc;
      while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxDescW) cut = cut.slice(0, -1);
      ctx.fillText(`${cut}…`, textX, descY);
    } else {
      ctx.fillText(desc, textX, descY);
    }

    ctx.textAlign = 'right';
    if (opts.selected && !opts.locked) {
      ctx.fillStyle = '#f0a020';
      ctx.font = '700 11px sans-serif';
      ctx.fillText('已选', x + w - pad, y + pad + sw * 0.75);
    } else if (opts.locked) {
      ctx.fillStyle = '#6a7a90';
      ctx.font = '11px sans-serif';
      ctx.fillText('锁定', x + w - pad, y + pad + sw * 0.75);
    }
    ctx.textAlign = 'left';
    ctx.lineWidth = 1;
  }

  drawBoard(ctx, w, h) {
    const top = this.topPad;
    ctx.fillStyle = '#f0a020';
    ctx.font = '600 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEADERBOARD', w / 2, top + 24);

    ctx.fillStyle = '#f4f7fb';
    ctx.font = '700 26px sans-serif';
    ctx.fillText('排行榜', w / 2, top + 56);

    ctx.fillStyle = '#8fa3bb';
    ctx.font = '12px sans-serif';
    ctx.fillText('关数优先 · 相同关数时间越短越靠前', w / 2, top + 80);

    if (this.lastRank > 0) {
      ctx.fillStyle = '#3ecf9a';
      ctx.font = '12px sans-serif';
      ctx.fillText(`本局上榜：第 ${this.lastRank} 名`, w / 2, top + 102);
    }

    const listTop = top + 120;
    const rowH = 34;
    const maxShow = Math.min(10, Math.floor((h - listTop - 70) / rowH));

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    this.roundRect(ctx, 20, listTop - 8, w - 40, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#8fa3bb';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('名次', 36, listTop + 12);
    ctx.fillText('关数', 100, listTop + 12);
    ctx.fillText('总用时', 180, listTop + 12);

    if (!this.board.length) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8fa3bb';
      ctx.font = '14px sans-serif';
      ctx.fillText('暂无记录，去闯关吧', w / 2, listTop + 80);
    } else {
      for (let i = 0; i < Math.min(maxShow, this.board.length); i++) {
        const e = this.board[i];
        const y = listTop + 28 + i * rowH;
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.fillRect(20, y - 8, w - 40, rowH);
        }
        const rankColor = i === 0 ? '#f0a020' : i === 1 ? '#c0c8d4' : i === 2 ? '#c49a45' : '#d7e2f0';
        ctx.fillStyle = rankColor;
        ctx.font = i < 3 ? '700 14px sans-serif' : '13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${i + 1}`, 40, y + 12);
        ctx.fillStyle = '#f4f7fb';
        ctx.fillText(`${e.stages}`, 108, y + 12);
        ctx.fillStyle = '#9eb6d4';
        ctx.fillText(this.formatTime(e.timeMs), 180, y + 12);
      }
    }

    const bw = Math.min(200, w - 48);
    const bh = 44;
    const bx = (w - bw) / 2;
    const by = h - 28 - bh;
    this.roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fillStyle = 'rgba(14, 28, 48, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 168, 74, 0.35)';
    ctx.stroke();
    ctx.fillStyle = '#ffe2a8';
    ctx.font = '700 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('返回', w / 2, by + 28);
    this.hitAreas.back = { x: bx, y: by, w: bw, h: bh, type: 'back' };
    ctx.textAlign = 'left';
  }

  formatTime(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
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

    if (this.view === 'board') {
      if (inside(this.hitAreas.back)) return { type: 'back' };
      if (inside(this.hitAreas.mute)) return { type: 'mute' };
      return null;
    }

    if (this.view === 'skins') {
      if (this.unlockConfirm) {
        if (inside(this.hitAreas.unlockOk)) return { type: 'unlockOk' };
        if (inside(this.hitAreas.unlockCancel)) return { type: 'unlockCancel' };
        if (inside(this.hitAreas.unlockPanel)) return { type: 'unlockPanel' };
        if (inside(this.hitAreas.unlockMask)) return { type: 'unlockCancel' };
        return { type: 'unlockPanel' };
      }
      // 标签优先：手指点标签下沿时容易落到第一行卡片上
      if (inside(this.hitAreas.tabTheme)) return { type: 'skinsTab', tab: 'theme' };
      if (inside(this.hitAreas.tabChar)) return { type: 'skinsTab', tab: 'character' };
      if (inside(this.hitAreas.back)) return { type: 'back' };
      if (inside(this.hitAreas.mute)) return { type: 'mute' };
      for (let i = 0; i < this.hitAreas.themeCards.length; i++) {
        const c = this.hitAreas.themeCards[i];
        if (inside(c)) return { type: 'theme', id: c.id };
      }
      for (let i = 0; i < this.hitAreas.charCards.length; i++) {
        const c = this.hitAreas.charCards[i];
        if (inside(c)) return { type: 'character', id: c.id };
      }
      return null;
    }

    if (inside(this.hitAreas.mute)) return { type: 'mute' };
    if (inside(this.hitAreas.campaign)) return { type: 'campaign' };
    if (inside(this.hitAreas.free)) return { type: 'free' };
    if (inside(this.hitAreas.board)) return { type: 'board' };
    if (inside(this.hitAreas.skins)) return { type: 'skins' };
    return null;
  }
}
