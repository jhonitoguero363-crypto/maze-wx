/**
 * 迷宫皮肤 / 人物目录 + 积分解锁
 */

const PREF_KEY = 'maze_appearance';
const POINTS_KEY = 'maze_points';
const UNLOCK_KEY = 'maze_unlocks';

export const THEMES = [
  {
    id: 'night',
    name: '夜灯',
    desc: '深蓝雾夜',
    cost: 0,
    swatch: ['#07111f', '#355f88', '#f0a020'],
    bg: 0x07111f,
    fogNear: 10,
    fogFar: 28,
    ambient: 0x8aa4c2,
    ambientIntensity: 0.58,
    hemiSky: 0xb4c8e0,
    hemiGround: 0x0b1524,
    hemiIntensity: 0.8,
    moon: 0xc5d4e8,
    moonIntensity: 0.8,
    floor: 0x243f5c,
    wall: 0x355f88,
    wallTop: 0x4a7aad,
    exit: 0x3ecf9a,
    exitEmissive: 0x1fa86e,
    exitLight: 0x3ecf9a
  },
  {
    id: 'ember',
    name: '余烬',
    desc: '熔岩暖调',
    cost: 40,
    swatch: ['#1a0c0a', '#8b3a2a', '#ff7a3c'],
    bg: 0x1a0c0a,
    fogNear: 8,
    fogFar: 24,
    ambient: 0xc48a6a,
    ambientIntensity: 0.5,
    hemiSky: 0xffc4a0,
    hemiGround: 0x2a1008,
    hemiIntensity: 0.75,
    moon: 0xffa070,
    moonIntensity: 0.9,
    floor: 0x3a2218,
    wall: 0x6e3428,
    wallTop: 0xa85838,
    exit: 0xff9a4a,
    exitEmissive: 0xd45a18,
    exitLight: 0xff7a3c
  },
  {
    id: 'frost',
    name: '霜晶',
    desc: '冰蓝雪径',
    cost: 70,
    swatch: ['#0a1624', '#6ab0d8', '#e8f6ff'],
    bg: 0x0a1624,
    fogNear: 9,
    fogFar: 26,
    ambient: 0xa8c8e0,
    ambientIntensity: 0.62,
    hemiSky: 0xd8eef8,
    hemiGround: 0x0c1a28,
    hemiIntensity: 0.85,
    moon: 0xd0e8f8,
    moonIntensity: 0.95,
    floor: 0x1e3a52,
    wall: 0x4a88b0,
    wallTop: 0x8ec8e8,
    exit: 0x7ef0e0,
    exitEmissive: 0x2ab8a8,
    exitLight: 0x7ef0e0
  },
  {
    id: 'verdant',
    name: '翠林',
    desc: '苔藓秘径',
    cost: 100,
    swatch: ['#0a1810', '#2f6b45', '#9adf6a'],
    bg: 0x0a1810,
    fogNear: 9,
    fogFar: 25,
    ambient: 0x8ab898,
    ambientIntensity: 0.55,
    hemiSky: 0xc8e0b8,
    hemiGround: 0x0c2014,
    hemiIntensity: 0.78,
    moon: 0xb8d8a0,
    moonIntensity: 0.75,
    floor: 0x1e3a28,
    wall: 0x2f6b45,
    wallTop: 0x4a9a62,
    exit: 0xb8f060,
    exitEmissive: 0x5aaa28,
    exitLight: 0x9adf6a
  },
  {
    id: 'neon',
    name: '霓虹',
    desc: '赛博紫雾',
    cost: 140,
    swatch: ['#0c0618', '#6a3a9a', '#ff4fd8'],
    bg: 0x0c0618,
    fogNear: 8,
    fogFar: 22,
    ambient: 0xa080c8,
    ambientIntensity: 0.48,
    hemiSky: 0xd8b0ff,
    hemiGround: 0x180828,
    hemiIntensity: 0.7,
    moon: 0xc080ff,
    moonIntensity: 0.85,
    floor: 0x1a1230,
    wall: 0x4a2a78,
    wallTop: 0x8a50c8,
    exit: 0xff4fd8,
    exitEmissive: 0xb02090,
    exitLight: 0xff4fd8
  },
  {
    id: 'sand',
    name: '沙海',
    desc: '金黄荒漠',
    cost: 180,
    swatch: ['#2a1c0c', '#c49a45', '#ffe2a0'],
    bg: 0x2a1c0c,
    fogNear: 9,
    fogFar: 26,
    ambient: 0xd8b888,
    ambientIntensity: 0.55,
    hemiSky: 0xffe8c0,
    hemiGround: 0x2a1808,
    hemiIntensity: 0.8,
    moon: 0xffd090,
    moonIntensity: 0.85,
    floor: 0x4a3420,
    wall: 0x8a6838,
    wallTop: 0xc49a45,
    exit: 0xffe2a0,
    exitEmissive: 0xc49a45,
    exitLight: 0xffd070
  },
  {
    id: 'rose',
    name: '绯雾',
    desc: '玫瑰暮色',
    cost: 220,
    swatch: ['#1a0c14', '#a84868', '#ff90b8'],
    bg: 0x1a0c14,
    fogNear: 8,
    fogFar: 24,
    ambient: 0xc890a8,
    ambientIntensity: 0.5,
    hemiSky: 0xffc0d8,
    hemiGround: 0x201018,
    hemiIntensity: 0.72,
    moon: 0xffa0c0,
    moonIntensity: 0.8,
    floor: 0x3a2030,
    wall: 0x7a3858,
    wallTop: 0xc06088,
    exit: 0xff90b8,
    exitEmissive: 0xd04070,
    exitLight: 0xff80b0
  },
  {
    id: 'abyss',
    name: '深渊',
    desc: '墨黑幽海',
    cost: 260,
    swatch: ['#050810', '#1e3a5c', '#40c8ff'],
    bg: 0x050810,
    fogNear: 7,
    fogFar: 20,
    ambient: 0x6080a0,
    ambientIntensity: 0.42,
    hemiSky: 0x80b0d0,
    hemiGround: 0x040810,
    hemiIntensity: 0.65,
    moon: 0x60a0d0,
    moonIntensity: 0.7,
    floor: 0x101828,
    wall: 0x1e3a5c,
    wallTop: 0x2a5888,
    exit: 0x40c8ff,
    exitEmissive: 0x2080c0,
    exitLight: 0x40c8ff
  },
  {
    id: 'sakura',
    name: '樱庭',
    desc: '淡粉春径',
    cost: 300,
    swatch: ['#1c1418', '#e8a0b8', '#fff0f4'],
    bg: 0x1c1418,
    fogNear: 9,
    fogFar: 25,
    ambient: 0xe0b8c8,
    ambientIntensity: 0.58,
    hemiSky: 0xffe0ea,
    hemiGround: 0x201418,
    hemiIntensity: 0.78,
    moon: 0xffd0e0,
    moonIntensity: 0.82,
    floor: 0x3a2830,
    wall: 0x8a6070,
    wallTop: 0xd898b0,
    exit: 0xffb0c8,
    exitEmissive: 0xe07098,
    exitLight: 0xffb0c8
  },
  {
    id: 'gold',
    name: '圣殿',
    desc: '鎏金回廊',
    cost: 360,
    swatch: ['#1a1408', '#8a7020', '#ffd060'],
    bg: 0x1a1408,
    fogNear: 9,
    fogFar: 24,
    ambient: 0xd0b060,
    ambientIntensity: 0.52,
    hemiSky: 0xffe8a0,
    hemiGround: 0x201808,
    hemiIntensity: 0.75,
    moon: 0xffd070,
    moonIntensity: 0.9,
    floor: 0x3a3018,
    wall: 0x6a5828,
    wallTop: 0xb09040,
    exit: 0xffd060,
    exitEmissive: 0xc09020,
    exitLight: 0xffd060
  }
];

export const CHARACTERS = [
  {
    id: 'lantern',
    name: '灯芯熊',
    desc: '经典提灯',
    cost: 0,
    preview: ['#2a4a6e', '#f2f2f0', '#f0a020']
  },
  {
    id: 'fox',
    name: '赤狐',
    desc: '敏捷火尾',
    cost: 40,
    preview: ['#c45a28', '#f8e0c8', '#ff9040']
  },
  {
    id: 'knight',
    name: '铁卫',
    desc: '板甲行者',
    cost: 70,
    preview: ['#6a7380', '#c0c8d4', '#3ecf9a']
  },
  {
    id: 'mage',
    name: '星巫',
    desc: '紫袍法杖',
    cost: 100,
    preview: ['#5a2a8a', '#e8d0ff', '#c080ff']
  },
  {
    id: 'slime',
    name: '璃果',
    desc: '软萌果冻',
    cost: 140,
    preview: ['#3ecf9a', '#9ef0c8', '#ffe2a0']
  },
  {
    id: 'ninja',
    name: '影忍',
    desc: '暗夜潜行',
    cost: 180,
    preview: ['#1a1a28', '#4a4a60', '#ff6060']
  },
  {
    id: 'bot',
    name: '灯芯机',
    desc: '金属旅人',
    cost: 220,
    preview: ['#5a6a78', '#c0d0e0', '#40e0ff']
  },
  {
    id: 'owl',
    name: '夜枭',
    desc: '智慧守望',
    cost: 260,
    preview: ['#4a3828', '#e8d0a0', '#f0a020']
  },
  {
    id: 'ghost',
    name: '幽灯',
    desc: '半透明灵',
    cost: 300,
    preview: ['#c8d8ff', '#e8f0ff', '#80a0ff']
  },
  {
    id: 'dragon',
    name: '幼龙',
    desc: '鳞光小息',
    cost: 360,
    preview: ['#2a6040', '#6ad090', '#ffd060']
  }
];

const FREE_POINTS = { easy: 12, normal: 22, hard: 40 };

export function getTheme(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

export function getCharacter(id) {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}

export function loadPoints() {
  try {
    const n = Number(wx.getStorageSync(POINTS_KEY));
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch (e) {
    return 0;
  }
}

export function savePoints(points) {
  const n = Math.max(0, Math.floor(Number(points) || 0));
  try {
    wx.setStorageSync(POINTS_KEY, n);
  } catch (e) {
    /* ignore */
  }
  return n;
}

export function addPoints(delta) {
  const next = savePoints(loadPoints() + Math.max(0, Math.floor(delta || 0)));
  return next;
}

export function spendPoints(cost) {
  const c = Math.max(0, Math.floor(cost || 0));
  const cur = loadPoints();
  if (cur < c) return false;
  savePoints(cur - c);
  return true;
}

function defaultUnlocks() {
  return {
    themes: THEMES.filter((t) => !t.cost).map((t) => t.id),
    characters: CHARACTERS.filter((c) => !c.cost).map((c) => c.id)
  };
}

export function loadUnlocks() {
  const base = defaultUnlocks();
  try {
    const raw = wx.getStorageSync(UNLOCK_KEY);
    if (!raw || typeof raw !== 'object') return base;
    const themes = Array.isArray(raw.themes) ? raw.themes : [];
    const characters = Array.isArray(raw.characters) ? raw.characters : [];
    return {
      themes: Array.from(new Set([...base.themes, ...themes])),
      characters: Array.from(new Set([...base.characters, ...characters]))
    };
  } catch (e) {
    return base;
  }
}

export function saveUnlocks(unlocks) {
  try {
    wx.setStorageSync(UNLOCK_KEY, {
      themes: unlocks.themes || [],
      characters: unlocks.characters || []
    });
  } catch (e) {
    /* ignore */
  }
}

export function isThemeUnlocked(id, unlocks = loadUnlocks()) {
  const theme = getTheme(id);
  return !theme.cost || unlocks.themes.indexOf(theme.id) >= 0;
}

export function isCharacterUnlocked(id, unlocks = loadUnlocks()) {
  const ch = getCharacter(id);
  return !ch.cost || unlocks.characters.indexOf(ch.id) >= 0;
}

/** 解锁皮肤；已解锁返回 true；积分不足返回 false */
export function unlockTheme(id) {
  const theme = getTheme(id);
  const unlocks = loadUnlocks();
  if (isThemeUnlocked(theme.id, unlocks)) return { ok: true, already: true, points: loadPoints() };
  if (!spendPoints(theme.cost)) return { ok: false, need: theme.cost, points: loadPoints() };
  unlocks.themes.push(theme.id);
  saveUnlocks(unlocks);
  return { ok: true, already: false, points: loadPoints() };
}

export function unlockCharacter(id) {
  const ch = getCharacter(id);
  const unlocks = loadUnlocks();
  if (isCharacterUnlocked(ch.id, unlocks)) return { ok: true, already: true, points: loadPoints() };
  if (!spendPoints(ch.cost)) return { ok: false, need: ch.cost, points: loadPoints() };
  unlocks.characters.push(ch.id);
  saveUnlocks(unlocks);
  return { ok: true, already: false, points: loadPoints() };
}

export function loadAppearance() {
  const unlocks = loadUnlocks();
  try {
    const raw = wx.getStorageSync(PREF_KEY);
    if (raw && typeof raw === 'object') {
      let themeId = getTheme(raw.themeId).id;
      let characterId = getCharacter(raw.characterId).id;
      if (!isThemeUnlocked(themeId, unlocks)) themeId = 'night';
      if (!isCharacterUnlocked(characterId, unlocks)) characterId = 'lantern';
      return { themeId, characterId };
    }
  } catch (e) {
    /* ignore */
  }
  return { themeId: 'night', characterId: 'lantern' };
}

export function saveAppearance(themeId, characterId) {
  const data = {
    themeId: getTheme(themeId).id,
    characterId: getCharacter(characterId).id
  };
  try {
    wx.setStorageSync(PREF_KEY, data);
  } catch (e) {
    /* ignore */
  }
  return data;
}

/** 通关得分：普通模式按难度；闯关按关卡与剩余时间 */
export function calcClearPoints(state) {
  if (!state) return 0;
  if (state.mode === 'campaign') {
    const base = 28 + state.stageIndex * 7;
    const timeBonus = Math.floor((state.remainingMs || 0) / 2500);
    return Math.max(10, base + timeBonus);
  }
  return FREE_POINTS[state.difficulty] || FREE_POINTS.easy;
}
