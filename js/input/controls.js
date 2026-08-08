/**
 * Touch swipe + long-press d-pad for maze movement.
 */
export default class Controls {
  constructor({ onMove, onAction, hitTest }) {
    this.onMove = onMove;
    this.onAction = onAction;
    this.hitTest = hitTest;

    this.touchStart = null;
    this.holdTimer = null;
    this.holdRepeat = null;
    this.pendingAction = null;
    this.ignoreSwipe = false;

    this._onStart = this.onTouchStart.bind(this);
    this._onMove = this.onTouchMove.bind(this);
    this._onEnd = this.onTouchEnd.bind(this);

    wx.onTouchStart(this._onStart);
    wx.onTouchMove(this._onMove);
    wx.onTouchEnd(this._onEnd);
    wx.onTouchCancel(this._onEnd);
  }

  stopHold() {
    if (this.holdTimer) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
    if (this.holdRepeat) {
      clearInterval(this.holdRepeat);
      this.holdRepeat = null;
    }
  }

  startHold(dx, dy) {
    this.stopHold();
    this.onMove(dx, dy);
    this.holdTimer = setTimeout(() => {
      this.holdRepeat = setInterval(() => this.onMove(dx, dy), 130);
    }, 260);
  }

  onTouchStart(e) {
    const t = e.touches[0];
    if (!t) return;

    // 微信小游戏优先用相对画布的 x/y，clientX 在部分基础库上可能异常
    const x = t.x != null ? t.x : t.clientX;
    const y = t.y != null ? t.y : t.clientY;
    const hit = this.hitTest(x, y);
    if (hit) {
      this.ignoreSwipe = true;
      this.touchStart = null;
      if (hit.type === 'dpad') {
        this.pendingAction = null;
        this.startHold(hit.dx, hit.dy);
      } else {
        // 菜单/按钮在按下时立即响应，避免 touchend 丢失导致点了没反应
        this.pendingAction = null;
        this.onAction(hit);
      }
      return;
    }

    this.ignoreSwipe = false;
    this.pendingAction = null;
    this.touchStart = { x, y };
  }

  onTouchMove(e) {
    if (!this.touchStart || this.ignoreSwipe) return;
    // reserved for future continuous swipe chaining
    void e;
  }

  onTouchEnd(e) {
    this.stopHold();

    if (this.pendingAction) {
      const action = this.pendingAction;
      this.pendingAction = null;
      this.onAction(action);
      return;
    }

    if (this.ignoreSwipe) {
      this.ignoreSwipe = false;
      return;
    }

    const start = this.touchStart;
    this.touchStart = null;
    if (!start) return;

    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;

    const tx = t.x != null ? t.x : t.clientX;
    const ty = t.y != null ? t.y : t.clientY;
    const dx = tx - start.x;
    const dy = ty - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 28) return;

    if (absX > absY) this.onMove(dx > 0 ? 1 : -1, 0);
    else this.onMove(0, dy > 0 ? 1 : -1);
  }

  destroy() {
    this.stopHold();
    wx.offTouchStart(this._onStart);
    wx.offTouchMove(this._onMove);
    wx.offTouchEnd(this._onEnd);
    wx.offTouchCancel(this._onEnd);
  }
}
