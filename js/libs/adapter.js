/**
 * WeChat mini-game polyfills for Three.js
 */
const g = typeof GameGlobal !== 'undefined' ? GameGlobal : globalThis;

if (!g.window) g.window = g;
if (!g.self) g.self = g;
if (!g.globalThis) g.globalThis = g;

if (!g.performance) {
  g.performance = {
    now() {
      return Date.now();
    }
  };
}

if (!g.URL) {
  g.URL = {
    createObjectURL() {
      return '';
    },
    revokeObjectURL() {}
  };
}

if (!g.Image) {
  g.Image = function Image() {
    return wx.createImage();
  };
}

if (!g.HTMLCanvasElement) {
  g.HTMLCanvasElement = function HTMLCanvasElement() {};
}

if (!g.HTMLImageElement) {
  g.HTMLImageElement = function HTMLImageElement() {};
}

if (!g.document) {
  g.document = {
    createElement(tag) {
      if (tag === 'canvas') return wx.createCanvas();
      if (tag === 'img' || tag === 'image') return wx.createImage();
      return { style: {} };
    },
    createElementNS(_ns, tag) {
      return this.createElement(tag);
    },
    getElementById() {
      return null;
    },
    body: {
      appendChild() {},
      removeChild() {}
    }
  };
}

export default g;
