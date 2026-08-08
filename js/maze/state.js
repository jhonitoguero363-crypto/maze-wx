import { canWalk, generateMaze } from './generate';
import { getStageConfig } from './campaign';

export const SIZE_MAP = {
  easy: 15,
  normal: 21,
  hard: 31
};

export const LEVEL_LABEL = {
  easy: '简单',
  normal: '普通',
  hard: '困难'
};

/**
 * 迷宫局内状态
 */
export default class MazeState {
  constructor() {
    this.mode = 'free';
    this.difficulty = 'easy';
    this.stageIndex = 0;
    this.stageName = '';
    this.timeLimitMs = 0;
    this.remainingMs = 0;
    this.maze = null;
    this.player = { x: 0, y: 0 };
    this.steps = 0;
    this.elapsedMs = 0;
    this.won = false;
    this.lost = false;
    this.startedAt = null;
    this.trail = new Set();
    // 本局闯关统计（用于排行榜）
    this.runCleared = 0;
    this.runTimeMs = 0;
    this.pointsAwarded = false;
    this.lastEarnedPoints = 0;
  }

  cellKey(p) {
    return `${p.x},${p.y}`;
  }

  get isOver() {
    return this.won || this.lost;
  }

  newFreeGame(difficulty) {
    this.mode = 'free';
    if (difficulty) this.difficulty = difficulty;
    this.stageIndex = 0;
    this.stageName = '';
    this.timeLimitMs = 0;
    this.remainingMs = 0;
    this.runCleared = 0;
    this.runTimeMs = 0;
    this._resetMaze(generateMaze(SIZE_MAP[this.difficulty] || 15), false);
  }

  newCampaignGame(stageIndex) {
    this.mode = 'campaign';
    this.stageIndex = stageIndex;
    const stage = getStageConfig(stageIndex);
    this.stageName = stage.name;
    this.difficulty = 'campaign';
    this.timeLimitMs = stage.timeLimitMs;
    this.remainingMs = stage.timeLimitMs;
    // 新开跑从第 1 关起时重置；中途下一关保留 run 统计
    if (stageIndex === 0) {
      this.runCleared = 0;
      this.runTimeMs = 0;
    }
    this._resetMaze(
      generateMaze(stage.size, { complexity: stage.complexity }),
      true
    );
  }

  /** 通关当前关：累加本局成绩 */
  registerStageClear() {
    if (this.mode !== 'campaign') return;
    this.runCleared += 1;
    this.runTimeMs += this.elapsedMs;
  }

  _resetMaze(data, startTimerNow) {
    this.maze = data;
    this.player = { x: data.start.x, y: data.start.y };
    this.steps = 0;
    this.elapsedMs = 0;
    this.won = false;
    this.lost = false;
    this.startedAt = startTimerNow ? Date.now() : null;
    this.trail = new Set([this.cellKey(data.start)]);
    this.pointsAwarded = false;
    this.lastEarnedPoints = 0;
    if (this.mode === 'campaign') {
      this.remainingMs = this.timeLimitMs;
    }
  }

  newGame(level) {
    this.newFreeGame(level);
  }

  tick(now) {
    if (this.isOver) return;

    if (this.mode === 'campaign' && this.startedAt) {
      this.elapsedMs = now - this.startedAt;
      this.remainingMs = Math.max(0, this.timeLimitMs - this.elapsedMs);
      if (this.remainingMs <= 0) {
        this.lost = true;
        this.remainingMs = 0;
        this.elapsedMs = this.timeLimitMs;
      }
      return;
    }

    if (this.startedAt && !this.won) {
      this.elapsedMs = now - this.startedAt;
    }
  }

  tryMove(dx, dy) {
    if (!this.maze || this.isOver) return false;

    const next = { x: this.player.x + dx, y: this.player.y + dy };
    if (!canWalk(this.maze.grid, next.x, next.y)) return false;

    if (!this.startedAt) this.startedAt = Date.now();

    this.player = next;
    this.steps += 1;
    this.trail.add(this.cellKey(next));

    const exit = this.maze.exit;
    if (next.x === exit.x && next.y === exit.y) {
      this.won = true;
      this.elapsedMs = Date.now() - this.startedAt;
      if (this.mode === 'campaign') {
        this.remainingMs = Math.max(0, this.timeLimitMs - this.elapsedMs);
      }
    }

    return true;
  }

  formatTime(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }
}
