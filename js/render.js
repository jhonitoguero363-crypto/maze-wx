GameGlobal.canvas = wx.createCanvas();

const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();

canvas.width = windowInfo.screenWidth;
canvas.height = windowInfo.screenHeight;

const statusBarHeight = windowInfo.statusBarHeight || 0;
const safeAreaTop = (windowInfo.safeArea && windowInfo.safeArea.top) || statusBarHeight;
// 顶部安全区 + 额外间距，避免被状态栏/胶囊挡住
export const SAFE_TOP = Math.max(statusBarHeight, safeAreaTop, 20) + 12;

export const SCREEN_WIDTH = windowInfo.screenWidth;
export const SCREEN_HEIGHT = windowInfo.screenHeight;
