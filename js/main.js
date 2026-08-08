import { SCREEN_WIDTH, SCREEN_HEIGHT } from './render';
import MazeState from './maze/state';
import MazeWorld from './scene/mazeWorld';
import Hud from './ui/hud';
import MainMenu from './ui/menu';
import Controls from './input/controls';
import Sfx from './audio/sfx';
import {
  loadAppearance,
  saveAppearance,
  loadPoints,
  addPoints,
  calcClearPoints,
  loadUnlocks,
  unlockTheme,
  unlockCharacter,
  isThemeUnlocked,
  isCharacterUnlocked,
  getTheme,
  getCharacter
} from './skins/catalog';
import {
  loadCampaignProgress,
  saveCampaignProgress,
  getStageConfig,
  loadLeaderboard,
  submitScore
} from './maze/campaign';

/**
 * 灯芯迷宫 — 无尽限时闯关 + 排行榜 + 普通模式
 */
export default class Main {
  constructor() {
    this.screen = 'menu';
    this.state = new MazeState();
    this.hud = new Hud(SCREEN_WIDTH, SCREEN_HEIGHT);
    this.menu = new MainMenu(SCREEN_WIDTH, SCREEN_HEIGHT);
    this.world = new MazeWorld(canvas, SCREEN_WIDTH, SCREEN_HEIGHT);
    this.sfx = new Sfx();
    this.aniId = 0;
    this.ready = false;
    this.bestCleared = loadCampaignProgress().bestCleared;
    this.scoreSubmitted = false;
    this.points = loadPoints();

    const appearance = loadAppearance();
    this.themeId = appearance.themeId;
    this.characterId = appearance.characterId;
    this.world.applyAppearance(this.themeId, this.characterId);
    this.menu.setAppearance(this.themeId, this.characterId);
    this.menu.setPoints(this.points);
    this.menu.setUnlocks(loadUnlocks());

    this.menu.setProgress(this.bestCleared);
    this.menu.setBoard(loadLeaderboard());
    this.menu.setMuted(this.sfx.muted);
    this.hud.setMuted(this.sfx.muted);

    this.controls = new Controls({
      onMove: (dx, dy) => this.handleMove(dx, dy),
      onAction: (action) => this.handleAction(action),
      hitTest: (x, y) => this.hitTest(x, y)
    });

    this.aniId = requestAnimationFrame(this.loop.bind(this));
  }

  hitTest(x, y) {
    if (this.screen === 'menu') return this.menu.hitTest(x, y);
    return this.hud.hitTest(x, y);
  }

  /** 结算本局闯关成绩并写入排行榜 */
  settleRun() {
    if (this.state.mode !== 'campaign' || this.scoreSubmitted) return;
    this.scoreSubmitted = true;
    const stages = this.state.runCleared;
    const timeMs = this.state.runTimeMs;
    if (stages > this.bestCleared) {
      this.bestCleared = stages;
      saveCampaignProgress(stages);
      this.menu.setProgress(stages);
    }
    const { list, rank } = submitScore(stages, timeMs);
    this.menu.setBoard(list, rank);
  }

  goMenu(settle = true) {
    if (settle && this.state.mode === 'campaign') {
      this.settleRun();
    }
    this.screen = 'menu';
    this.ready = false;
    this.hud.closeSettings();
    this.menu.showHome();
    this.menu.setProgress(this.bestCleared);
    this.menu.setPoints(this.points);
    this.menu.setUnlocks(loadUnlocks());
    this.menu.setBoard(loadLeaderboard(), this.menu.lastRank);
  }

  startFree(difficulty = 'easy') {
    this.sfx.unlock();
    this.screen = 'playing';
    this.scoreSubmitted = false;
    this.state.newFreeGame(difficulty);
    this.hud.showHint = true;
    this.hud.status = '';
    this.hud.showMinimap = false;
    this.hud.closeSettings();
    this.world.buildMaze(this.state.maze, this.state.player);
    this.ready = true;
    this.sfx.playStart();
  }

  /** 无尽闯关：始终从第 1 关开跑，便于排行榜公平 */
  startCampaign(stageIndex = 0) {
    this.sfx.unlock();
    const idx = Math.max(0, stageIndex | 0);
    const stage = getStageConfig(idx);
    this.screen = 'playing';
    if (idx === 0) this.scoreSubmitted = false;
    this.state.newCampaignGame(idx);
    this.hud.showHint = true;
    const limitSec = Math.round(stage.timeLimitMs / 1000);
    this.hud.status = `第 ${idx + 1} 关 · 限时 ${limitSec} 秒`;
    this.hud.showMinimap = false;
    this.hud.closeSettings();
    this.world.buildMaze(this.state.maze, this.state.player);
    this.ready = true;
    this.sfx.playStart();
    setTimeout(() => {
      if (this.screen === 'playing' && this.hud.status) {
        this.hud.status = '';
        this.hud.showHint = true;
      }
    }, 1800);
  }

  restartCurrent() {
    if (this.state.mode === 'campaign') {
      this.settleRun();
      this.startCampaign(0);
    } else {
      this.startFree(this.state.difficulty);
    }
  }

  onStageCleared() {
    this.state.registerStageClear();
    if (this.state.runCleared > this.bestCleared) {
      this.bestCleared = this.state.runCleared;
      saveCampaignProgress(this.bestCleared);
      this.menu.setProgress(this.bestCleared);
    }
  }

  awardClearPoints() {
    if (!this.state.won || this.state.pointsAwarded) return;
    this.state.pointsAwarded = true;
    const earned = calcClearPoints(this.state);
    this.state.lastEarnedPoints = earned;
    this.points = addPoints(earned);
    this.menu.setPoints(this.points);
  }

  handleMove(dx, dy) {
    if (this.screen !== 'playing' || !this.ready || this.state.isOver) return;
    if (this.hud.settingsOpen) return;
    this.sfx.unlock();
    // 即使撞墙也转向输入方向
    this.world.facePlayer(dx, dy);
    if (this.state.tryMove(dx, dy)) {
      this.hud.showHint = false;
      this.hud.status = '';
      this.world.setPlayerTarget(this.state.maze, this.state.player);
      if (this.state.won) {
        this.sfx.playWin();
        this.awardClearPoints();
        if (this.state.mode === 'campaign') this.onStageCleared();
      } else {
        this.sfx.playMove();
      }
    } else {
      this.sfx.playBump();
    }
  }

  /**
   * 地图：未解锁时占位提示；解锁后切换显隐。
   * 后续在此接入 wx.createRewardedVideoAd 成功回调 → unlockMinimap()
   */
  handleMinimapTap() {
    if (!this.hud.mapUnlocked) {
      this.hud.status = '看广告可解锁地图（即将开放）';
      setTimeout(() => {
        if (this.hud.status === '看广告可解锁地图（即将开放）') {
          this.hud.status = '';
        }
      }, 1600);
      return;
    }
    this.hud.showMinimap = !this.hud.showMinimap;
  }

  /** 广告观看成功后调用 */
  unlockMinimap() {
    this.hud.mapUnlocked = true;
    this.hud.showMinimap = true;
    this.hud.status = '地图已解锁';
    setTimeout(() => {
      if (this.hud.status === '地图已解锁') this.hud.status = '';
    }, 1200);
  }

  handleMuteToggle() {
    this.sfx.unlock();
    const muted = this.sfx.toggleMute();
    this.menu.setMuted(muted);
    this.hud.setMuted(muted);
    if (!muted) this.sfx.playClick();
  }

  requestTheme(themeId) {
    if (!isThemeUnlocked(themeId)) {
      const theme = getTheme(themeId);
      if (this.points < theme.cost) {
        this.menu.skinsTip = `积分不足，需要 ${theme.cost}`;
        return;
      }
      this.menu.askUnlock('theme', themeId);
      return;
    }
    this.applyTheme(themeId);
  }

  requestCharacter(characterId) {
    if (!isCharacterUnlocked(characterId)) {
      const ch = getCharacter(characterId);
      if (this.points < ch.cost) {
        this.menu.skinsTip = `积分不足，需要 ${ch.cost}`;
        return;
      }
      this.menu.askUnlock('character', characterId);
      return;
    }
    this.applyCharacter(characterId);
  }

  confirmUnlock() {
    const conf = this.menu.unlockConfirm;
    if (!conf) return;
    this.menu.clearUnlockConfirm();
    if (conf.kind === 'theme') this.unlockAndApplyTheme(conf.id);
    else this.unlockAndApplyCharacter(conf.id);
  }

  unlockAndApplyTheme(themeId) {
    const res = unlockTheme(themeId);
    this.points = res.points;
    this.menu.setPoints(this.points);
    this.menu.setUnlocks(loadUnlocks());
    if (!res.ok) {
      this.menu.skinsTip = `积分不足，需要 ${res.need}`;
      return;
    }
    this.menu.skinsTip = res.already ? '' : '解锁成功';
    this.applyTheme(themeId);
  }

  unlockAndApplyCharacter(characterId) {
    const res = unlockCharacter(characterId);
    this.points = res.points;
    this.menu.setPoints(this.points);
    this.menu.setUnlocks(loadUnlocks());
    if (!res.ok) {
      this.menu.skinsTip = `积分不足，需要 ${res.need}`;
      return;
    }
    this.menu.skinsTip = res.already ? '' : '解锁成功';
    this.applyCharacter(characterId);
  }

  applyTheme(themeId) {
    this.themeId = themeId;
    saveAppearance(this.themeId, this.characterId);
    this.world.applyAppearance(this.themeId, this.characterId);
    this.menu.setAppearance(this.themeId, this.characterId);
  }

  applyCharacter(characterId) {
    this.characterId = characterId;
    saveAppearance(this.themeId, this.characterId);
    this.world.applyAppearance(this.themeId, this.characterId);
    this.menu.setAppearance(this.themeId, this.characterId);
  }

  handleAction(action) {
    if (!action) return;
    this.sfx.unlock();

    if (action.type === 'mute') {
      this.handleMuteToggle();
      return;
    }

    if (action.type === 'settings') {
      this.sfx.playClick();
      this.hud.openSettings();
      return;
    }

    if (action.type === 'settingsClose') {
      this.sfx.playClick();
      this.hud.closeSettings();
      return;
    }

    if (action.type === 'settingsPanel') {
      return;
    }

    if (this.screen === 'menu') {
      if (action.type === 'unlockPanel') return;
      this.sfx.playClick();
      if (action.type === 'campaign') {
        this.startCampaign(0);
      } else if (action.type === 'free') {
        this.startFree('easy');
      } else if (action.type === 'board') {
        this.menu.setBoard(loadLeaderboard());
        this.menu.showBoard();
      } else if (action.type === 'skins') {
        this.menu.setPoints(this.points);
        this.menu.setUnlocks(loadUnlocks());
        this.menu.showSkins();
      } else if (action.type === 'skinsTab') {
        this.menu.clearUnlockConfirm();
        this.menu.skinsTab = action.tab === 'character' ? 'character' : 'theme';
        this.menu.skinsTip = '';
        this.menu.setUnlocks(loadUnlocks());
        this.menu.setPoints(this.points);
      } else if (action.type === 'theme') {
        this.requestTheme(action.id);
      } else if (action.type === 'character') {
        this.requestCharacter(action.id);
      } else if (action.type === 'unlockOk') {
        this.confirmUnlock();
      } else if (action.type === 'unlockCancel') {
        this.menu.clearUnlockConfirm();
      } else if (action.type === 'back') {
        this.menu.showHome();
      }
      return;
    }

    if (action.type !== 'dpad') this.sfx.playClick();

    switch (action.type) {
      case 'level':
        this.hud.closeSettings();
        this.startFree(action.level);
        break;
      case 'restart':
        this.hud.closeSettings();
        if (this.state.mode === 'campaign') {
          this.startCampaign(this.state.stageIndex);
        } else {
          this.startFree(this.state.difficulty);
        }
        break;
      case 'again':
        this.restartCurrent();
        break;
      case 'next':
        this.startCampaign(this.state.stageIndex + 1);
        break;
      case 'menu':
        this.hud.closeSettings();
        this.goMenu(true);
        break;
      case 'minimap':
        this.handleMinimapTap();
        break;
      default:
        break;
    }
  }

  loop() {
    const now = Date.now();

    if (this.screen === 'playing') {
      const beforeLost = this.state.lost;
      this.state.tick(now);
      if (!beforeLost && this.state.lost && this.state.mode === 'campaign') {
        this.sfx.playLose();
        this.settleRun();
      }
      this.world.update(now, this.state.won);
    }

    this.world.render((ctx, cw, ch, dpr) => {
      if (this.screen === 'menu') {
        this.menu.draw(ctx, dpr);
      } else {
        this.hud.draw(ctx, cw, ch, dpr, this.state);
      }
    });

    this.aniId = requestAnimationFrame(this.loop.bind(this));
  }
}
