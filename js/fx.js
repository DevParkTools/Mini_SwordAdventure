'use strict';
const DPFx = (() => {
  const key = 'dp_fx:' + location.pathname;
  let on = true;
  try { on = localStorage.getItem(key) !== '0'; } catch (e) {}
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const hash = (x, y, z) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) | 0;
    n = Math.imul(n ^ n >>> 13, 1274126177);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  };
  const noise = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let u = x - xi, v = y - yi, w = z - zi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const a = hash(xi, yi, zi) * (1 - u) + hash(xi + 1, yi, zi) * u;
    const b = hash(xi, yi + 1, zi) * (1 - u) + hash(xi + 1, yi + 1, zi) * u;
    const c = hash(xi, yi, zi + 1) * (1 - u) + hash(xi + 1, yi, zi + 1) * u;
    const d = hash(xi, yi + 1, zi + 1) * (1 - u) + hash(xi + 1, yi + 1, zi + 1) * u;
    return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w;
  };
  const fbm = (x, y, z, n) => {
    let s = 0, a = .5;
    for (let i = 0; i < n; i++) { s += noise(x, y, z) * a; x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; }
    return s;
  };

  const skies = new Map();
  function sky(sunX, sunY, elev, gain) {
    const id = sunX.toFixed(2) + '_' + sunY.toFixed(2) + '_' + elev + '_' + gain;
    let c = skies.get(id);
    if (c) return c;
    const w = 96, h = 96;
    c = mk(w, h);
    const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    const bR = [.05, .135, .36], bM = .022, px = [0, 0, 0];
    const sunM = 1 / (Math.max(0, elev) + .09), sun = [0, 0, 0];
    for (let k = 0; k < 3; k++) sun[k] = Math.exp(-(bR[k] * (k === 1 ? .8 : .62) + bM) * sunM);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const up = Math.max(0, 1 - y / h * 1.02), m = 1 / (up * .95 + .07);
      const dx = x / w - sunX, dy = (y / h - sunY) * .8, r = Math.sqrt(dx * dx + dy * dy);
      const mu = Math.cos(Math.min(3, r * 1.9)), pR = .75 * (1 + mu * mu), q = 1.5776 - 1.52 * mu, pM = .42 / Math.pow(q, 1.5);
      const i = (y * w + x) * 4, j = (hash(x, y, 7) - .5) * 1.6;
      for (let k = 0; k < 3; k++) {
        const b = bR[k] + bM, ext = Math.exp(-b * m);
        const l = sun[k] * (bR[k] * pR + bM * pM) / b * (1 - ext) * gain;
        px[k] = Math.pow(1 - Math.exp(-l * 3.4), .62) * 255;
      }
      const lum = px[0] * .3 + px[1] * .55 + px[2] * .15;
      for (let k = 0; k < 3; k++) d[i + k] = lum + (px[k] - lum) * 1.35 + j;
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    if (skies.size > 12) skies.clear();
    skies.set(id, c);
    return c;
  }

  const clouds = new Map();
  function cloud(i, light, dark) {
    const id = i + light + dark;
    let c = clouds.get(id);
    if (c) return c;
    const w = 128, h = 60;
    c = mk(w, h);
    const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    const L = hex(light), D = hex(dark), s = i * 17.3 + 3;
    const den = (x, y, z) => {
      const e = 1 - x * x * 1.05 - (y > .25 ? (y - .25) * (y - .25) * 9 : (y - .25) * (y - .25) * .95) - z * z;
      return e <= -.35 ? 0 : clamp((e * .75 + fbm(x * 2.6 + s, y * 2 + s, z * 2 + s, 3) * 1.5 - .92) * 2.6);
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = (x / w * 2 - 1) * 1.08, py = (y / h * 2 - 1) * 1.05;
      let tr = 1, lit = 0;
      for (let k = 0; k < 8 && tr > .03; k++) {
        const pz = -.9 + k * .24, r = den(px, py, pz);
        if (r <= .01) continue;
        const sh = den(px - .1, py - .2, pz - .06) + den(px - .22, py - .44, pz - .12);
        const a = 1 - Math.exp(-r * 1.15);
        lit += tr * a * (Math.exp(-sh * 1.05) * .86 + .14);
        tr *= 1 - a;
      }
      const a = 1 - tr, q = a > 0 ? clamp(lit / a * 1.25) : 0, o = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) d[o + k] = D[k] + (L[k] - D[k]) * q;
      d[o + 3] = clamp((a - .04) * 1.1) * 255;
    }
    g.putImageData(im, 0, 0);
    clouds.set(id, c);
    return c;
  }
  const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

  function terrain(seed, near, far, snow) {
    const w = 320, h = 110, c = mk(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    const A = hex(near), B = hex(far), S = hex(snow), top = new Int16Array(w).fill(h);
    const H = (x, z) => { x *= .7; z *= .8; const r = 1 - Math.abs(fbm(x * .4 + seed, z * .4, seed, 2) * 2 - .95); return r * r * r * 1.1; };
    for (let k = 0; k < 30; k++) {
      const z = 1.4 + k * .11 + k * k * .002, f = k / 30;
      for (let x = 0; x < w; x++) {
        const wx = (x / w - .5) * z * 3.1, e = H(wx, z), sy = Math.max(0, h * (.4 + (.6 - e * (.25 + f * .75) * .95) / z * 1.7) | 0);
        if (sy >= top[x]) continue;
        const l = clamp(.62 + (H(wx - .035, z) - e) * -9 + (H(wx, z + .04) - e) * -3), sn = clamp((e - .86) * 4) * clamp(f * 2);
        for (let y = sy; y < top[x]; y++) {
          const o = (y * w + x) * 4, q = l * .62 + .5;
          for (let i = 0; i < 3; i++) { const b = (A[i] + (S[i] - A[i]) * sn) * q; d[o + i] = b + (B[i] - b) * Math.min(.9, f * 1.05 + .12); }
          d[o + 3] = 255;
        }
        top[x] = sy;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  class Ribbon {
    constructor(n) { this.n = n; this.x = new Float32Array(n); this.y = new Float32Array(n); this.a = new Float32Array(n); this.i = 0; this.c = 0; }
    clear() { this.c = 0; }
    push(x, y, a) {
      if (this.c) {
        const p = (this.i + this.n - 1) % this.n, dx = x - this.x[p], dy = y - this.y[p];
        if (dx * dx + dy * dy > 90000) this.c = 0;
      }
      this.x[this.i] = x; this.y[this.i] = y; this.a[this.i] = a === undefined ? 1 : a;
      this.i = (this.i + 1) % this.n;
      if (this.c < this.n) this.c++;
    }
    draw(g, w, color, alpha) {
      const c = this.c, n = this.n, X = this.x, Y = this.y;
      if (c < 3 || !DPFx.ok) return;
      g.save();
      g.fillStyle = color;
      let i0 = (this.i - c + n) % n, px = 0, py = 0, has = 0;
      for (let k = 0; k < c - 1; k++) {
        const i1 = (i0 + 1) % n, dx = X[i1] - X[i0], dy = Y[i1] - Y[i0], l = Math.sqrt(dx * dx + dy * dy);
        if (l > .01) {
          const t1 = (k + 1) / (c - 1), hw = w * t1 * .5, nx = -dy / l * hw, ny = dx / l * hw, v = alpha * t1 * Math.min(this.a[i0], this.a[i1]);
          if (!has) { px = nx * .6; py = ny * .6; has = 1; }
          if (v > .01) {
            g.globalAlpha = v;
            g.beginPath();
            g.moveTo(X[i0] + px, Y[i0] + py); g.lineTo(X[i1] + nx, Y[i1] + ny); g.lineTo(X[i1] - nx, Y[i1] - ny); g.lineTo(X[i0] - px, Y[i0] - py);
            g.fill();
          }
          px = nx; py = ny;
        }
        i0 = i1;
      }
      g.restore();
    }
  }

  let disc = null, ring = null, streak = null;
  function flareArt() {
    disc = mk(64, 64); ring = mk(64, 64); streak = mk(128, 8);
    let g = disc.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,246,214,1)'); r.addColorStop(.25, 'rgba(255,226,150,.45)'); r.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    g = ring.getContext('2d'); r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(150,220,255,.25)'); r.addColorStop(.8, 'rgba(150,220,255,.4)'); r.addColorStop(.93, 'rgba(255,190,150,.5)'); r.addColorStop(1, 'rgba(255,190,150,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    g = streak.getContext('2d'); r = g.createLinearGradient(0, 0, 128, 0);
    r.addColorStop(0, 'rgba(255,240,200,0)'); r.addColorStop(.5, 'rgba(255,246,220,.8)'); r.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = r; g.fillRect(0, 3, 128, 2);
  }
  const GH = [.45, .1, .75, .16, 1.25, .07, 1.55, .22, 1.9, .12];
  function flare(g, x, y, w, h, s, a) {
    if (!DPFx.ok) return;
    if (!disc) flareArt();
    const smooth = g.imageSmoothingEnabled;
    g.save();
    g.imageSmoothingEnabled = true;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a;
    g.drawImage(disc, x - s, y - s, s * 2, s * 2);
    g.globalAlpha = a * .6;
    g.drawImage(streak, x - s * 1.9, y - s * .09, s * 3.8, s * .18);
    const dx = w / 2 - x, dy = h / 2 - y;
    for (let i = 0; i < GH.length; i += 2) {
      const r = s * GH[i + 1] * 1.6;
      g.globalAlpha = a * .3;
      g.drawImage(ring, x + dx * GH[i] - r, y + dy * GH[i] - r, r * 2, r * 2);
    }
    g.restore();
    g.imageSmoothingEnabled = smooth;
  }

  let tmp, tg, acc, ag;
  function blur(g, x, y, amt) {
    if (!DPFx.ok || amt <= .003) return;
    const c = g.canvas, k = Math.min(1, 480 / Math.max(c.width, c.height)), w = Math.round(c.width * k), h = Math.round(c.height * k);
    if (!tmp) { tmp = mk(w, h); tg = tmp.getContext('2d'); }
    if (tmp.width !== w || tmp.height !== h) { tmp.width = w; tmp.height = h; }
    tg.globalCompositeOperation = 'copy';
    tg.drawImage(c, 0, 0, w, h);
    if (!acc) { acc = mk(w, h); ag = acc.getContext('2d'); }
    if (acc.width !== w || acc.height !== h) { acc.width = w; acc.height = h; }
    const sx = x * k, sy = y * k;
    for (let i = 1; i <= 5; i++) {
      const z = 1 + amt * i / 5;
      ag.globalAlpha = 1 / i;
      ag.drawImage(tmp, sx - sx * z, sy - sy * z, w * z, h * z);
    }
    const smooth = g.imageSmoothingEnabled;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'low';
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = Math.min(.75, amt * 12);
    g.drawImage(acc, 0, 0, c.width, c.height);
    g.restore();
    g.imageSmoothingEnabled = smooth;
  }

  const N = 64, FX = new Float32Array(N * N), FY = new Float32Array(N * N), HT = new Float32Array(N * N);
  let flowReady = false;
  function flowMap() {
    const T = Math.PI * 2 / N;
    const ph = [];
    for (let i = 0; i < 9; i++) ph.push(hash(i, 3, 1) * N, hash(i, 5, 1) * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      FX[i] = 7 + Math.sin(y * T + Math.sin(x * T) * 1.3) * 5;
      FY[i] = Math.sin(x * T * 2 + Math.cos(y * T)) * 4.5;
      let a = 1e9, b = 1e9;
      for (let k = 0; k < 18; k += 2) {
        let dx = Math.abs(x - ph[k]), dy = Math.abs(y - ph[k + 1]);
        if (dx > N / 2) dx = N - dx;
        if (dy > N / 2) dy = N - dy;
        const r = Math.sqrt(dx * dx + dy * dy * 1.9);
        if (r < a) { b = a; a = r; } else if (r < b) b = r;
      }
      HT[i] = clamp(1 - (b - a) / 3.4);
    }
    flowReady = true;
  }
  class Water {
    constructor(color, power, unit) { this.rgb = hex(color); this.power = power; this.unit = unit || 1; this.c = mk(N, N); this.g = this.c.getContext('2d'); this.im = this.g.createImageData(N, N); this.t = -1; this.p = null; }
    pattern(g, sec) {
      if (!flowReady) flowMap();
      const k = Math.floor(sec * 15);
      if (k !== this.t) {
        this.t = k;
        const s = k / 15 * .42, a = s - Math.floor(s), b = a < .5 ? a + .5 : a - .5, wa = 1 - Math.abs(a * 2 - 1), wb = 1 - wa;
        const d = this.im.data, R = this.rgb[0], G = this.rgb[1], B = this.rgb[2], P = this.power * 255;
        for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
          const u = FX[i], v = FY[i];
          const h = HT[((y - v * a + N) & 63) * N + ((x - u * a + N) & 63)] * wa + HT[((y - v * b + N + 21) & 63) * N + ((x - u * b + N + 33) & 63)] * wb;
          const o = i * 4;
          d[o] = R; d[o + 1] = G; d[o + 2] = B; d[o + 3] = h * h * P;
        }
        this.g.putImageData(this.im, 0, 0);
        this.p = g.createPattern(this.c, 'repeat');
        if (this.unit !== 1 && this.p.setTransform) this.p.setTransform(new DOMMatrix().scale(this.unit));
      }
      return this.p;
    }
  }

  return {
    get ok() { return on && DPQuality.mode !== 'low'; },
    row: { tab: 'screen', type: 'toggle', label: '특수 효과', hint: '끄면 더 가볍게 움직입니다', get: () => on, set: v => { on = v; try { localStorage.setItem(key, v ? '1' : '0'); } catch (e) {} if (DPFx.changed) DPFx.changed(); } },
    changed: null,
    sky, cloud, terrain, flare, blur, Ribbon, Water, mk
  };
})();
