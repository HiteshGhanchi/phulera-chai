import { mix, mul, type RGB } from './bake';

/** A small picture made of square dots: animals and things. */
export class Grid {
  px: Uint8ClampedArray;
  constructor(public w: number, public h: number) { this.px = new Uint8ClampedArray(w * h * 4); }
  dot(x: number, y: number, c: RGB) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const o = (y * this.w + x) * 4;
    this.px[o] = c[0]; this.px[o + 1] = c[1]; this.px[o + 2] = c[2]; this.px[o + 3] = 255;
  }
  on(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.px[(y * this.w + x) * 4 + 3] > 0; }
  rect(x: number, y: number, w: number, h: number, c: RGB) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c); }
  /** Block with light from the left and shade on the right. */
  block(x: number, y: number, w: number, h: number, c: RGB, round = 0) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const cut = Math.max(0, round - j, 0), cutB = Math.max(0, round - (h - 1 - j), 0), k = Math.max(cut, cutB);
      if (i < k || i >= w - k) continue;
      const u = (i + 0.5) / w;
      this.dot(x + i, y + j, u < 0.24 ? mix(c, [255, 255, 255], 0.17) : u > 0.72 ? mul(c, 0.76) : c);
    }
  }
  oval(cx: number, cy: number, rx: number, ry: number, c: RGB, when: (x: number, y: number) => boolean = () => true, shade = true) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
      if (u * u + v * v > 1 || !when(x, y)) continue;
      const l = u * 0.75 + v * 0.55;
      this.dot(x, y, !shade ? c : l < -0.5 ? mix(c, [255, 255, 255], 0.15) : l > 0.45 ? mul(c, 0.78) : c);
    }
  }
  outline(c: RGB) {
    const edge: [number, number][] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (!this.on(x, y) && (this.on(x - 1, y) || this.on(x + 1, y) || this.on(x, y - 1) || this.on(x, y + 1))) edge.push([x, y]);
    edge.forEach(([x, y]) => this.dot(x, y, c));
  }
}
