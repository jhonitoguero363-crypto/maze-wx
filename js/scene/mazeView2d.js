/**
 * Canvas 2D 斜俯视迷宫（不依赖 Three.js / GLB，微信兼容性最好）
 */
export default class MazeView2D {
  constructor(screenCanvas, width, height, dpr) {
    this.canvas = screenCanvas;
    this.ctx = screenCanvas.getContext('2d');
    this.width = width;
    this.height = height;
    this.dpr = dpr;

    this.maze = null;
    this.displayX = 0;
    this.displayY = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.facing = { dx: 0, dy: -1 };
    this.bob = 0;

    // 斜俯视格子尺寸
    this.tileW = 36;
    this.tileH = 22;
    this.wallH = 18;
  }

  buildMaze(maze, playerPos) {
    this.maze = maze;
    this.displayX = playerPos.x;
    this.displayY = playerPos.y;
    this.targetX = playerPos.x;
    this.targetY = playerPos.y;
    this.facing = { dx: 0, dy: -1 };
  }

  setPlayerTarget(maze, playerPos) {
    const dx = playerPos.x - Math.round(this.targetX);
    const dy = playerPos.y - Math.round(this.targetY);
    if (dx || dy) this.facing = { dx, dy };
    this.targetX = playerPos.x;
    this.targetY = playerPos.y;
  }

  update(timeMs, won) {
    this.displayX += (this.targetX - this.displayX) * 0.22;
    this.displayY += (this.targetY - this.displayY) * 0.22;
    const moving
      = Math.abs(this.targetX - this.displayX) + Math.abs(this.targetY - this.displayY) > 0.02;
    if (moving) this.bob += 0.28;
    else this.bob *= 0.85;
    this._timeMs = timeMs;
    this._won = won;
  }

  /** 格子 → 屏幕（相对玩家） */
  cellToScreen(gx, gy, originX, originY) {
    const x = gx - originX;
    const y = gy - originY;
    return {
      x: (x - y) * (this.tileW / 2),
      y: (x + y) * (this.tileH / 2)
    };
  }

  render(drawHud) {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const w = this.width;
    const h = this.height;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#07111f';
    ctx.fillRect(0, 0, w, h);

    // 氛围光晕
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.42, w * 0.55);
    glow.addColorStop(0, 'rgba(240,160,32,0.10)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    if (this.maze) {
      this.drawMaze(ctx, w, h);
    } else {
      ctx.fillStyle = '#8fa3bb';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('正在生成迷宫…', w / 2, h / 2);
      ctx.textAlign = 'left';
    }

    if (typeof drawHud === 'function') {
      drawHud(ctx, this.canvas.width, this.canvas.height, dpr);
    }
  }

  drawMaze(ctx, w, h) {
    const maze = this.maze;
    const ox = this.displayX;
    const oy = this.displayY;
    const cx = w / 2;
    const cy = h * 0.46;

    // 可见范围
    const range = 8;
    const minX = Math.max(0, Math.floor(ox) - range);
    const maxX = Math.min(maze.width - 1, Math.ceil(ox) + range);
    const minY = Math.max(0, Math.floor(oy) - range);
    const maxY = Math.min(maze.height - 1, Math.ceil(oy) + range);

    const cells = [];
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        cells.push({ gx, gy, depth: gx + gy });
      }
    }
    cells.sort((a, b) => a.depth - b.depth);

    for (let i = 0; i < cells.length; i++) {
      const { gx, gy } = cells[i];
      const p = this.cellToScreen(gx, gy, ox, oy);
      const sx = cx + p.x;
      const sy = cy + p.y;
      const isWall = maze.grid[gy][gx] === 1;
      const onTrail = !isWall; // trail drawn separately via state in hud minimap; here path tint

      if (isWall) {
        this.drawWall(ctx, sx, sy);
      } else {
        this.drawFloor(ctx, sx, sy, gx === maze.exit.x && gy === maze.exit.y);
      }
    }

    // 出口光柱（再画一次保证在上层感）
    const exit = maze.exit;
    if (
      exit.x >= minX && exit.x <= maxX && exit.y >= minY && exit.y <= maxY
    ) {
      const p = this.cellToScreen(exit.x, exit.y, ox, oy);
      this.drawExit(ctx, cx + p.x, cy + p.y, this._timeMs || 0);
    }

    // 玩家
    const bobY = Math.abs(Math.sin(this.bob)) * 3;
    this.drawPlayer(ctx, cx, cy - bobY, this._won);
  }

  drawFloor(ctx, x, y, isExit) {
    const hw = this.tileW / 2;
    const hh = this.tileH / 2;
    ctx.beginPath();
    ctx.moveTo(x, y - hh);
    ctx.lineTo(x + hw, y);
    ctx.lineTo(x, y + hh);
    ctx.lineTo(x - hw, y);
    ctx.closePath();
    ctx.fillStyle = isExit ? '#1a4a3a' : '#243f5c';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.stroke();
  }

  drawWall(ctx, x, y) {
    const hw = this.tileW / 2;
    const hh = this.tileH / 2;
    const zh = this.wallH;

    // 左侧面
    ctx.beginPath();
    ctx.moveTo(x - hw, y);
    ctx.lineTo(x, y + hh);
    ctx.lineTo(x, y + hh - zh);
    ctx.lineTo(x - hw, y - zh);
    ctx.closePath();
    ctx.fillStyle = '#1e3a58';
    ctx.fill();

    // 右侧面
    ctx.beginPath();
    ctx.moveTo(x + hw, y);
    ctx.lineTo(x, y + hh);
    ctx.lineTo(x, y + hh - zh);
    ctx.lineTo(x + hw, y - zh);
    ctx.closePath();
    ctx.fillStyle = '#2a4d72';
    ctx.fill();

    // 顶面
    ctx.beginPath();
    ctx.moveTo(x, y - hh - zh);
    ctx.lineTo(x + hw, y - zh);
    ctx.lineTo(x, y + hh - zh);
    ctx.lineTo(x - hw, y - zh);
    ctx.closePath();
    ctx.fillStyle = '#3a6794';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.stroke();
  }

  drawExit(ctx, x, y, timeMs) {
    const pulse = 0.55 + Math.sin(timeMs * 0.005) * 0.15;
    const r = 14 + Math.sin(timeMs * 0.004) * 2;
    const g = ctx.createRadialGradient(x, y - 8, 0, x, y - 8, r * 2.2);
    g.addColorStop(0, `rgba(62,207,154,${pulse})`);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - 8, r * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3ecf9a';
    ctx.beginPath();
    ctx.arc(x, y - 10, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlayer(ctx, x, y, won) {
    const color = won ? '#3ecf9a' : '#f0a020';

    // 脚下光圈
    const aura = ctx.createRadialGradient(x, y + 6, 0, x, y + 6, 28);
    aura.addColorStop(0, won ? 'rgba(62,207,154,0.45)' : 'rgba(240,160,32,0.45)');
    aura.addColorStop(1, 'transparent');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y + 6, 28, 0, Math.PI * 2);
    ctx.fill();

    // 身体（熊猫简笔）
    ctx.fillStyle = '#f2f2f0';
    ctx.beginPath();
    ctx.arc(x, y - 10, 12, 0, Math.PI * 2);
    ctx.fill();

    // 耳朵
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x - 9, y - 20, 5, 0, Math.PI * 2);
    ctx.arc(x + 9, y - 20, 5, 0, Math.PI * 2);
    ctx.fill();

    // 眼斑
    ctx.beginPath();
    ctx.arc(x - 4, y - 11, 3.5, 0, Math.PI * 2);
    ctx.arc(x + 4, y - 11, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // 灯笼
    const lx = x + 14;
    const ly = y - 6;
    ctx.strokeStyle = '#c49a45';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 8);
    ctx.lineTo(lx, ly - 8);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(lx - 5, ly - 6, 10, 12);
    ctx.fillStyle = '#ffe2a0';
    ctx.beginPath();
    ctx.arc(lx, ly, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}
