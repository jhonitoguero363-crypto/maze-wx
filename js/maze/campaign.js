/**
 * 无尽闯关：面积扩大 + 地形复杂度上升，每关限时
 * index 从 0 开始
 *
 * 难度双轴：
 * - size：迷宫边长（面积），15 → 41
 * - complexity：地形复杂度 0~1（曲折、远出口、少捷径）
 */
export function getStageConfig(index) {
  const i = Math.max(0, index | 0);

  // 面积：前几关从简单尺寸起步，约每关扩大，上限 41（性能）
  // 15,17,17,19,19,21… → 41，之后保持最大面积靠复杂度加压
  const size = Math.min(41, 15 + 2 * Math.floor((i + 1) / 1.5));

  // 地形复杂度：随关卡持续升高，面积封顶后仍继续变难
  const complexity = Math.min(1, 0.08 + i * 0.055);

  // 限时：按面积给基础时间，再随关卡/复杂度收紧（大迷宫也不至于过松）
  const areaSec = 70 + (size - 15) * 1.6;
  const tighten = i * 1.7 + complexity * 12;
  const timeLimitMs = Math.round(Math.max(48, areaSec - tighten) * 1000);

  const names = [
    '灯火初明',
    '曲径通幽',
    '加深回廊',
    '时间收束',
    '石壁密林',
    '争分夺秒',
    '暗影扩张',
    '高压试炼',
    '终夜将近',
    '无尽灯径'
  ];

  return {
    id: i + 1,
    name: names[i % names.length] + (i >= names.length ? ` · ${i + 1}` : ''),
    size,
    complexity,
    timeLimitMs
  };
}

const PROGRESS_KEY = 'lantern_campaign_progress';
const BOARD_KEY = 'lantern_leaderboard';
const MAX_BOARD = 30;

export function loadCampaignProgress() {
  try {
    const raw = wx.getStorageSync(PROGRESS_KEY);
    if (!raw) return { bestCleared: 0 };
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    // 兼容旧字段 cleared
    const best = Math.max(0, Number(obj.bestCleared ?? obj.cleared) || 0);
    return { bestCleared: best };
  } catch (e) {
    return { bestCleared: 0 };
  }
}

export function saveCampaignProgress(bestCleared) {
  try {
    wx.setStorageSync(PROGRESS_KEY, { bestCleared });
  } catch (e) {
    console.warn('[campaign] save progress fail', e);
  }
}

/** @deprecated 兼容旧调用 */
export function getStage(index) {
  return getStageConfig(index);
}

export function totalStages() {
  return Infinity;
}

/**
 * 排行榜条目：{ stages, timeMs, at }
 * 排序：关数降序 → 同关数时间升序
 */
export function loadLeaderboard() {
  try {
    const raw = wx.getStorageSync(BOARD_KEY);
    if (!raw) return [];
    const list = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(list)) return [];
    return list
      .map((e) => ({
        stages: Math.max(0, Number(e.stages) || 0),
        timeMs: Math.max(0, Number(e.timeMs) || 0),
        at: Number(e.at) || 0
      }))
      .filter((e) => e.stages > 0)
      .sort(compareScore);
  } catch (e) {
    return [];
  }
}

export function compareScore(a, b) {
  if (b.stages !== a.stages) return b.stages - a.stages;
  if (a.timeMs !== b.timeMs) return a.timeMs - b.timeMs;
  return (b.at || 0) - (a.at || 0);
}

/**
 * 提交一局成绩。stages=通关数，timeMs=这些关累计用时
 * @returns {{ list, rank }} rank 从 1 起，未上榜为 0
 */
export function submitScore(stages, timeMs) {
  if (!stages || stages <= 0) {
    return { list: loadLeaderboard(), rank: 0 };
  }
  const entry = {
    stages,
    timeMs: Math.max(0, timeMs | 0),
    at: Date.now()
  };
  let list = loadLeaderboard();
  list.push(entry);
  list.sort(compareScore);
  list = list.slice(0, MAX_BOARD);
  try {
    wx.setStorageSync(BOARD_KEY, list);
  } catch (e) {
    console.warn('[board] save fail', e);
  }
  const rank = list.findIndex(
    (e) => e.stages === entry.stages && e.timeMs === entry.timeMs && e.at === entry.at
  );
  return { list, rank: rank >= 0 ? rank + 1 : 0 };
}
