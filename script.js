(() => {

const TAU = Math.PI * 2, CAM = 4, PIVOT = .22, TOP = 1.06, AMB = .34, TILT = .30;
const CEN = [0, .14, 0], DOME = .68, CORE_R = .5, NECK_Y = -.1, STEM_CUT = .24;
const Y0 = -.3, Y1 = .3, R0 = .05, R1 = .44, KC = (R1 - R0) / (Y1 - Y0), BY = -.06;
const LL = [-.45, .6, .66], LN = Math.hypot(...LL), [LX, LY, LZ] = LL.map(v => v / LN);
const SHADE = ".:-=+*%@", PS = ".:+*#%", CS = ".:-=+*", HEART = "\u2665";

const PINK = [89,125,161,168,175,211,218,224,225], BLUSH = [95,132,138,175,181,217,224,225,231],
  CORAL = [88,124,160,166,203,209,215,216,223], WHITE = [102,138,145,181,188,224,230,231,255],
  MAGENTA = [53,89,125,126,162,198,205,212,218], BURG = [52,88,89,125,161,162,168,204],
  YELLOW = [136,142,178,184,220,226,229,230], GOLD = [94,136,178,214,220],
  GREENS = [22,28,28,34,35,71,77,114], LEAF = [22,22,28,28,34,35,64,70,71,107],
  CORE_G = [22,22,23,28,29,34], P_PINK = [95,132,168,174,211,217,224], P_LAV = [97,103,140,146,183,189,225],
  P_CREAM = [101,137,144,180,187,223,230,231], TISSUE = [138,175,181,218,224,225,231],
  TISSUE_L = [97,103,140,147,183,189,225], RIBBON = [52,88,124,160,197,204,217,231],
  TWINE = [94,137,180,223], CUT = [151,187,230], HC = [161,197,204,205,211,218], PC = [175,211,217,218,224,225];

const rgb = n => {
  if (n < 16) return "rgb(200,200,200)";
  if (n >= 232) { const v = 8 + (n - 232) * 10; return `rgb(${v},${v},${v})`; }
  n -= 16; const f = v => v ? 55 + 40 * v : 0;
  return `rgb(${f(Math.floor(n / 36))},${f(Math.floor(n % 36 / 6))},${f(n % 6)})`;
};
const COL = Array.from({ length: 256 }, (_, i) => rgb(i));

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const norm = v => { const m = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / m, v[1] / m, v[2] / m]; };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
const basis = a => { const h = Math.abs(a[1]) < .9 ? [0,1,0] : [1,0,0], u = norm(cross(h, a)); return [u, cross(a, u)]; };
const backEase = x => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (x-1) ** 3 + c1 * (x-1) ** 2; };
const coneR = y => Math.max(R0, R0 + KC * (y - Y0));
const rot = (v, ca, sa, ct, st) => { const xr = v[0]*ca - v[2]*sa, zr = v[0]*sa + v[2]*ca; return [xr, v[1]*ct - zr*st, v[1]*st + zr*ct]; };
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const NTAB = 96, REACH = [];
for (let i = 0; i < NTAB; i++) { const ph = (i + .5) / NTAB * TAU; REACH.push(Math.min(1, .88 + .12 * Math.abs(Math.cos(4 * ph)) + .03 * Math.sin(13 * ph))); }

const PEONY = 0, SEMI = 1, BUD = 2;
const LEAF_OFFS = [[-.7,0],[-.3,-.45],[-.3,0],[-.3,.45],[.1,-.5],[.1,0],[.1,.5],[.5,0]];

function build(K) {
  const rnd = mulberry(21), U = (a, b) => a + (b - a) * rnd(), G = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(TAU * rnd());
  const n1 = n => Math.max(3, Math.floor(n * K));
  const pts = [], P = (x, y, z, n, pal, tone = 0, two = true, ov = null, zb = 0) => pts.push({ x, y, z, nx: n[0], ny: n[1], nz: n[2], pal, tone, two, ov, zb });

  const pals = [PINK, BLUSH, CORAL, WHITE, MAGENTA, BLUSH, PINK, CORAL, BURG, YELLOW, WHITE];
  const sizes = [.27, .26, .25, .24, .235, .23, .225, .22, .21, .205, .2];
  const wish = pals.map((p, i) => [i === 3 || i === 9 ? SEMI : PEONY, p, sizes[i]]);
  [PINK, BLUSH, CORAL, PINK, MAGENTA, BLUSH].forEach(p => wish.push([BUD, p, .075]));

  const placed = [], slots = [], slo = Math.sin(12 * Math.PI / 180), shi = Math.sin(86 * Math.PI / 180);
  wish.map((_, i) => i).sort((a, b) => wish[b][2] - wish[a][2]).forEach(idx => {
    const [kind, pal, R] = wish[idx]; let factor = .82, pos, d;
    for (let a = 0; a < 480; a++) {
      if (a && a % 80 === 0) factor *= .92;
      const s = U(slo, shi), c = Math.sqrt(1 - s * s), az = U(0, TAU);
      d = [c * Math.cos(az), s, c * Math.sin(az)];
      pos = add(CEN, d, DOME * (kind === BUD ? 1.06 : 1) * U(.97, 1.04));
      if (placed.every(([q, Rq]) => dist(pos, q) >= factor * (R + Rq))) break;
    }
    placed.push([pos, R]); slots.push({ kind, pal, R, pos, d });
  });
  slots.sort((a, b) => a.d[1] - b.d[1]);

  const flowers = [];
  slots.forEach(({ kind, pal, R, pos, d }, rank) => {
    const axis = norm([d[0] + U(-.18, .18), d[1] + U(-.08, .2), d[2] + U(-.18, .18)]);
    const base = add(pos, axis, -.03);
    if (base[1] > STEM_CUT) {
      const tc = (base[1] - STEM_CUT) / (base[1] - NECK_Y), ns = n1(22);
      for (let j = 0; j < ns; j++) { const tt = tc * j / (ns - 1); P(base[0] * (1 - tt), base[1] + (NECK_Y - base[1]) * tt, base[2] * (1 - tt), [axis[0], 0, axis[2]], GREENS, -.25); }
    }
    if (kind === BUD) {
      for (let i = 0; i < n1(90); i++) {
        const v = norm([G(), G(), G()]), al = v[0]*axis[0] + v[1]*axis[1] + v[2]*axis[2], q = add(add(pos, v, R * U(.88, 1)), axis, R * .25 * al);
        if (al > .22) P(q[0], q[1], q[2], v, pal, U(-.05, .14), false, null, .01);
        else if (al > -.25) P(q[0], q[1], q[2], v, GREENS, U(-.1, .08), false);
      }
      return;
    }
    const [u, v] = basis(axis);
    flowers.push({ kind, pos, axis, u, v, pal, R, seed: U(0, 6.28), delay: .45 + rank * .085 + U(0, .12),
      cr: kind === SEMI ? .15 : 0, cup: kind === SEMI ? .5 : .55, cpal: GOLD });
  });

  const leaf = (q, e, f, ln, wd, tone) => {
    const n = norm(cross(e, f));
    LEAF_OFFS.forEach(([a, b]) => P(q[0] + e[0]*a*ln + f[0]*b*wd, q[1] + e[1]*a*ln + f[1]*b*wd, q[2] + e[2]*a*ln + f[2]*b*wd, n, LEAF, tone - .1 + .1 * a - .05 * Math.abs(b)));
  };
  for (let i = 0; i < 10; i++) {
    const az = (i + U(0, .8)) / 10 * TAU, c = Math.cos(az), s = Math.sin(az), d = norm([c, U(.15, .7), s]), side = [-s, 0, c];
    const base = [.3 * c, .27, .3 * s], Ls = U(.42, .58), dr = U(.1, .22);
    const sp = u => [base[0] + d[0]*Ls*u, base[1] + d[1]*Ls*u - dr*u*u, base[2] + d[2]*Ls*u];
    for (let j = 0, nst = n1(12); j < nst; j++) { const p = sp(j / (nst - 1)); P(p[0], p[1], p[2], [c, .3, s], LEAF, -.2); }
    for (let k = 0; k < 6; k++) {
      const u = .28 + .12 * k, p = sp(u), p2 = sp(Math.min(1, u + .05)), tg = norm([p2[0]-p[0], p2[1]-p[1], p2[2]-p[2]]);
      [-1, 1].forEach(sg => {
        const e = norm([tg[0] + side[0]*sg*.9, tg[1], tg[2] + side[2]*sg*.9]); let f = norm(cross(e, [0,1,0]));
        if (!f[0] && !f[1] && !f[2]) f = basis(e)[0];
        leaf(add(p, e, .03), e, f, .085 - .014 * k / 5, .048, U(-.08, .08));
      });
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) / 8 * TAU + U(-.1, .1), c = Math.cos(a), s = Math.sin(a), base = [.3*c, .27, .3*s];
    const d = norm([c, .3 + U(-.1, .15), s]), side = [-s, 0, c], n = norm(cross(side, d)), Ll = U(.3, .4), W = .075, nu = n1(24), nv = n1(9) | 1;
    for (let ti = 0; ti < nu; ti++) {
      const t = ti / (nu - 1), wid = W * Math.sin(Math.PI * t ** .85) * (1 + .1 * Math.sin(26 * t));
      for (let wi = 0; wi < nv; wi++) {
        const w = wi / (nv - 1) * 2 - 1, rib = wi === nv >> 1 ? .22 : 0;
        P(base[0] + d[0]*Ll*t + side[0]*wid*w + n[0]*.03*w*w, base[1] + d[1]*Ll*t - .16*t*t + n[1]*.03*w*w,
          base[2] + d[2]*Ll*t + side[2]*wid*w + n[2]*.03*w*w, n, GREENS, rib - .28 - .15 * Math.abs(w));
      }
    }
  }
  const rings = n1(52);
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), r = R0 + (R1 - R0) * t, cnt = Math.max(10, Math.floor(170 * r * K));
    for (let j = 0; j < cnt; j++) {
      const ph = (j + rnd() * .9) / cnt * TAU, c = Math.cos(ph), s = Math.sin(ph), cuff = t > .9;
      let rr = r * (1 + .05 * (.3 + .7 * t) * Math.sin(7 * ph + 1.3 * t)); if (cuff) rr *= 1 + .08 * (t - .9) / .1;
      const y = Y0 + (Y1 - Y0) * t + .045 * (Math.abs(Math.sin(5 * ph + .3)) - .55) * t ** 4;
      const d = ((ph - (.7 + 2.1 * t) + Math.PI) % TAU + TAU) % TAU - Math.PI;
      let tone = .3 + .17 * Math.cos(7 * ph + 1.3 * t) - .14 * (1 - t), pal;
      if (cuff) { pal = P_CREAM; tone += .1; } else if (Math.abs(d) < .55) { pal = P_LAV; if (Math.abs(Math.abs(d) - .55) < .05) tone += .3; } else pal = P_PINK;
      P(rr * c, y, rr * s, norm([c, -KC, s]), pal, tone);
    }
  }
  const collar = (ya, yb, ra, rb, nr0, kc, pal, crink, rim, phase) => {
    const nr = n1(nr0), slope = (rb - ra) / (yb - ya);
    for (let i = 0; i < nr; i++) {
      const t = i / (nr - 1), r = ra + (rb - ra) * t ** .8, cnt = Math.max(10, Math.floor(kc * r * K));
      for (let j = 0; j < cnt; j++) {
        const ph = (j + rnd()) / cnt * TAU, c = Math.cos(ph), s = Math.sin(ph);
        const rr = r * (1 + crink * t * (Math.sin(9 * ph + 3 * t + phase) + .5 * Math.sin(23 * ph + phase)));
        const y = ya + (yb - ya) * t + rim * t ** 3 * (Math.abs(Math.sin(6.5 * ph + phase)) - .5);
        P(rr * c, y, rr * s, norm([c, -slope * .8, s]), pal, .18 + .22 * Math.cos(9 * ph + 3 * t + phase) + .1 * Math.sin(23 * ph) - .1 * (1 - t));
      }
    }
  };
  collar(.24, .45, .34, .66, 18, 120, TISSUE, .07, .07, .4);
  collar(.24, .56, .32, .5, 14, 100, TISSUE_L, .06, .06, 2);

  const br = coneR(BY) + .012, nb = n1(110);
  for (let j = 0; j < nb; j++) {
    const ph = j / nb * TAU, c = Math.cos(ph), s = Math.sin(ph);
    [-.016, -.005, .005, .016].forEach(dy => { const rr = br + KC * dy; P(rr * c, BY + dy, rr * s, [c, -.1, s], RIBBON, .28 + .12 * Math.sin(3 * ph) + (dy === .005 ? .12 : 0)); });
  }
  const k0z = coneR(BY) + .03, e2 = norm([0, 1, KC]), nB = norm([0, -KC, 1]);
  const bow = (xx, yy, h) => [xx + 0, BY + yy * e2[1] + nB[1] * h, k0z + yy * e2[2] + nB[2] * h];
  for (const side of [-1, 1]) {
    const dx2 = side * Math.cos(.42), dy2 = Math.sin(.42), nu = n1(24), nv = n1(9);
    for (let iu = 0; iu < nu; iu++) {
      const u = .06 + .94 * iu / (nu - 1), wv = .075 * Math.max(0, Math.sin(Math.PI * u ** .8)) ** .8 * Math.min(1, .35 + u * 1.2);
      for (let iv = 0; iv < nv; iv++) {
        const v = iv / (nv - 1) * 2 - 1, p = bow(dx2 * .2 * u - dy2 * wv * v, dy2 * .2 * u + dx2 * wv * v, .01);
        P(p[0], p[1], p[2], nB, RIBBON, .26 - .34 * (1 - Math.abs(v)) * Math.sin(Math.PI * u) + (Math.abs(v) > .8 ? .1 : 0), true, null, .01);
      }
    }
  }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const p = bow((i / 5 * 2 - 1) * .03, (j / 5 * 2 - 1) * .026, .02); P(p[0], p[1], p[2], nB, RIBBON, .4 - .08 * j / 5, true, null, .02); }
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + U(-.2, .2), ca = Math.cos(a), sa = Math.sin(a), sp = U(.02, .07), ey = -.56 - U(0, .03), ns = n1(26);
    for (let j = 0; j < ns; j++) { const t = j / (ns - 1), rad = .02 + (sp - .02) * t; P(rad * ca, Y0 + .04 + (ey - Y0 - .04) * t, rad * sa, [ca, 0, sa], GREENS, 0); }
    P(sp * ca, ey, sp * sa, [ca, -1, sa], CUT, .2, true, "o", .01);
  }
  for (const yy of [-.43, -.445]) for (let j = 0; j < 24; j++) { const ph = j / 24 * TAU; P(.055 * Math.cos(ph), yy, .055 * Math.sin(ph), [Math.cos(ph), 0, Math.sin(ph)], TWINE, .25, true, null, .02); }

  const sparkles = Array.from({ length: 50 }, () => { const a = U(0, TAU), r = U(.8, 1.05); return [r * Math.cos(a), U(-.3, 1), r * Math.sin(a), U(0, 6.28), U(1.5, 4)]; });
  const stars = Array.from({ length: 70 }, () => [rnd(), rnd(), U(0, 6.28), U(.6, 2.2)]);
  return { pts, flowers, sparkles, stars, K };
}

const cv = document.getElementById("c"), cx2 = cv.getContext("2d");
let cols, rows, cw, chh, fs, zb, chr, clr, scene, sceneK;
let ang = 0, spinMul = 1, spinOn = true, hearts = [], petals = [];

function resize() {
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  fs = clamp(Math.floor(Math.min(w / 90 / .6, h / 40 / 1.2)), 8, 18);
  cx2.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx2.font = `bold ${fs}px ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace`;
  cw = cx2.measureText("M").width; chh = fs * 1.2;
  cols = Math.max(20, Math.floor(w / cw)); rows = Math.max(12, Math.floor(h / chh));
  zb = new Float32Array(cols * rows); chr = new Array(cols * rows); clr = new Uint8Array(cols * rows);
}
function plot(c, r, z, ch, co) {
  if (r < 0 || r >= viewRows || c < 0 || c >= cols) return;
  const i = r * cols + c; if (z > zb[i]) { zb[i] = z; chr[i] = ch; clr[i] = co; }
}

let viewRows = 0;
function drawCore(cam) {
  const { ca, sa, ct, st, cx, cy, sxs, sc } = cam, [x, y, z] = CEN;
  const xr = x * ca - z * sa, zr = x * sa + z * ca, yt = (y - PIVOT) * ct - zr * st, zt = (y - PIVOT) * st + zr * ct, f = CAM / (CAM - zt);
  const fx = cx + xr * f * sxs, fy = cy - yt * f * sc, rx = CORE_R * f * sxs, ry = CORE_R * f * sc;
  for (let row = Math.max(0, Math.floor(fy - ry) - 1); row < Math.min(viewRows, Math.floor(fy + ry) + 2); row++) {
    const dy = (row + .5 - fy) / ry;
    for (let col = Math.max(0, Math.floor(fx - rx) - 1); col < Math.min(cols, Math.floor(fx + rx) + 2); col++) {
      const dx = (col + .5 - fx) / rx, q = dx * dx + dy * dy; if (q >= 1) continue;
      const nz = Math.sqrt(1 - q), zz = zt + CORE_R * nz, i = row * cols + col; if (zz <= zb[i]) continue;
      const oy = -dy * CORE_R, oz = nz * CORE_R; if (CEN[1] + oy * ct + oz * st < .27) continue;
      const ox = dx * CORE_R, zr2 = -oy * st + oz * ct, xo = ox * ca + zr2 * sa, zo = -ox * sa + zr2 * ca, yw = CEN[1] + oy * ct + oz * st;
      const h = (Math.imul(Math.floor((xo + 4) * 20), 73856093) ^ Math.imul(Math.floor((yw + 4) * 20), 19349663) ^ Math.imul(Math.floor((zo + 4) * 20), 83492791)) & 7;
      const b = clamp(.3 + .35 * Math.max(0, dx * LX - dy * LY + nz * LZ) + (h - 3.5) * .035, 0, .999);
      zb[i] = zz; chr[i] = CS[Math.floor(b * CS.length)]; clr[i] = CORE_G[Math.floor(b * CORE_G.length)];
    }
  }
}

function drawPoints(list, cam) {
  const { ca, sa, ct, st, cx, cy, sxs, sc } = cam;
  for (const p of list) {
    const xr = p.x * ca - p.z * sa, zr = p.x * sa + p.z * ca, yp = p.y - PIVOT, yt = yp * ct - zr * st, zt = yp * st + zr * ct, f = CAM / (CAM - zt);
    const col = Math.floor(cx + xr * f * sxs), row = Math.floor(cy - yt * f * sc);
    if (row < 0 || row >= viewRows || col < 0 || col >= cols) continue;
    const zz = zt + p.zb, i = row * cols + col; if (zz <= zb[i]) continue;
    const nxr = p.nx * ca - p.nz * sa, nzr = p.nx * sa + p.nz * ca, nyt = p.ny * ct - nzr * st, nzt = p.ny * st + nzr * ct;
    let dot = nxr * LX + nyt * LY + nzt * LZ; if (p.two && dot < 0) dot = -dot * .55;
    const b = clamp(AMB + .7 * Math.max(0, dot) + p.tone, 0, .999);
    zb[i] = zz; chr[i] = p.ov || SHADE[Math.floor(b * SHADE.length)]; clr[i] = p.pal[Math.floor(b * p.pal.length)];
  }
}

function rasterFlower(fl, g, t, cam) {
  const { ca, sa, ct, st, cx, cy, sxs, sc } = cam, [x, y, z] = fl.pos;
  const xr = x * ca - z * sa, zr = x * sa + z * ca, yp = y - PIVOT, yt = yp * ct - zr * st, zt = yp * st + zr * ct, f = CAM / (CAM - zt);
  const fx = cx + xr * f * sxs, fy = cy - yt * f * sc, R = fl.R * g * (1 + .03 * Math.sin(t * 1.6 + fl.seed));
  const dim = -.4 * (1 - clamp((zt + .6) / 1.2)), Rx = R * f * sxs, Ry = R * f * sc, pal = fl.pal, np = pal.length;
  const [uxr, uyt, uzt] = rot(fl.u, ca, sa, ct, st), [vxr, vyt, vzt] = rot(fl.v, ca, sa, ct, st), [axr, ayt, azt] = rot(fl.axis, ca, sa, ct, st);
  const m11 = uxr * Rx, m12 = vxr * Rx, m21 = -uyt * Ry, m22 = -vyt * Ry, big = Math.max(Math.abs(m11), Math.abs(m12), Math.abs(m21), Math.abs(m22));
  if (big < .55) { const c0 = Math.floor(fx), r0 = Math.floor(fy); if (big > .05) plot(c0, r0, zt, "o", GREENS[7]); return; }
  let det = m11 * m22 - m12 * m21; const thr = .55 * big; if (Math.abs(det) < thr) det = det >= 0 ? thr : -thr;
  const inv = 1 / det, ex = Math.hypot(m11, m12), ey = Math.hypot(m21, m22);
  const back = azt < -.08, bl = .2 * (axr * LX + ayt * LY + azt * LZ), kz = R * fl.cup * azt, off = (fl.seed + t * .3 + (1 - Math.min(g, 1)) * 2.5) / TAU;
  const sid = Math.floor(fl.seed * 10), nl = clamp(Math.floor(.7 * Ry) + 1, 3, 7), detail = Rx > 7 && Ry > 3.5, base = .52, cr = fl.cr, nc = fl.cpal.length;
  for (let row = Math.max(0, Math.floor(fy - ey) - 1); row < Math.min(viewRows, Math.floor(fy + ey) + 2); row++) {
    const sy = row + .5 - fy, shy = -.26 * sy / ey;
    for (let col = Math.max(0, Math.floor(fx - ex) - 1); col < Math.min(cols, Math.floor(fx + ex) + 2); col++) {
      const sx = col + .5 - fx, a = (m22 * sx - m12 * sy) * inv, b2 = (m11 * sy - m21 * sx) * inv, s2 = a * a + b2 * b2; if (s2 > 1) continue;
      const i = row * cols + col, zc = zt + R * (a * uzt + b2 * vzt) + kz * (1 - s2); if (zc <= zb[i]) continue;
      const s = Math.sqrt(s2), u01 = Math.atan2(b2, a) / TAU + off, ti = Math.min(NTAB - 1, Math.floor((((u01 % 1) + 1) % 1) * NTAB)), rch = REACH[ti]; if (s > rch) continue;
      const sh = shy - .2 * sx / ex; let b, ch, color;
      if (back) {
        if (s < .5) { b = clamp(.3 + sh + dim * .5, 0, .999); ch = "%"; color = GREENS[Math.floor(b * GREENS.length)]; }
        else { b = clamp(.3 + sh + dim - (s > rch - .1 ? .2 : 0), 0, .999); ch = PS[Math.floor(b * PS.length)]; color = pal[Math.floor(b * np)]; }
      } else if (fl.kind === SEMI && s < cr) {
        const chk = (Math.floor(s * 14) + Math.floor(((u01 % 1 + 1) % 1) * 29)) & 1;
        b = clamp(.45 + .35 * chk + .5 * sh + .5 * dim, 0, .999); ch = chk ? "@" : "o"; color = fl.cpal[Math.floor(b * nc)];
      } else {
        const ph01 = (u01 % 1 + 1) % 1, L0 = (1 - s) * nl, li0 = Math.floor(L0), npet = 8 + Math.floor(li0 * 6 / (nl > 1 ? nl - 1 : 1));
        const pf = (ph01 * npet + li0 * .37) % 1, L1 = L0 + .3 * Math.sin(Math.PI * pf) ** .8, li = Math.floor(L1), fr = L1 - li;
        b = base + sh + bl + dim - .1 * (1 - s) - .1 + .3 * (1 - fr) ** 1.6;
        if (fr > .85) b -= .28 * (fr - .85) / .15;
        if (detail) { const d = pf < .5 ? pf : 1 - pf; if (d < .07) b -= .12 * (1 - d / .07); }
        b += (((li * 37 + sid) & 7) - 3.5) * .02;
        if (s < .1) b -= .16; else if (s > rch - .13) b -= .32 * (s - (rch - .13)) / .13 + .06;
        b = clamp(b, 0, .999); ch = PS[Math.floor(b * PS.length)]; color = pal[Math.floor(b * np)];
      }
      zb[i] = zc; chr[i] = ch; clr[i] = color;
    }
  }
}


function frame(t, dt) {
  zb.fill(-1e9); chr.fill(" "); clr.fill(0);
  viewRows = rows;
  const asp = chh / cw, scale = Math.max(1, Math.min((viewRows - 2) / 1.8, (cols - 2) / (1.75 * asp)));
  const K = Math.round(clamp(scale / 24, .6, 1.6) * 4) / 4;
  if (!scene || K !== sceneK) { scene = build(K); sceneK = K; }
  if (spinOn) ang += .55 * spinMul * dt;
  const tilt = TILT + .035 * Math.sin(t * .5), cam = { ca: Math.cos(ang), sa: Math.sin(ang), ct: Math.cos(tilt), st: Math.sin(tilt), cx: cols / 2, cy: 1 + (TOP - PIVOT) * scale, sxs: scale * asp, sc: scale };

  while (hearts.length < 16) hearts.push([Math.random(), Math.random() * 1.25, .03 + Math.random() * .05, Math.random() * 6.28, HC[Math.floor(Math.random() * HC.length)]]);
  while (petals.length < 26) petals.push([Math.random(), Math.random() * 1.25, .05 + Math.random() * .06, Math.random() * 6.28, PC[Math.floor(Math.random() * PC.length)]]);
  [hearts, petals].forEach(grp => grp.forEach(h => { h[1] -= h[2] * dt; if (h[1] < 0) { h[0] = Math.random(); h[1] = 1; } }));

  for (const [sx, sy, ph, sp] of scene.stars) { const tw = Math.sin(t * sp + ph), c = Math.floor(sx * cols), r = Math.floor(sy * viewRows); if (tw > .93) plot(c, r, -80, "+", 252); else if (tw > .5) plot(c, r, -80, "\u00b7", 247); else if (tw > 0) plot(c, r, -80, "\u00b7", 240); }
  for (const [x, y, , ph, co] of hearts) plot(Math.floor(((x + .015 * Math.sin(t * 1.2 + ph)) % 1) * cols), Math.floor(y * viewRows), -50, HEART, co);
  for (const [x, y, , ph, co] of petals) plot(Math.floor(((x + .04 * Math.sin(t * .9 + ph)) % 1) * cols), Math.floor(y * viewRows), -50, ",'`."[Math.floor(t * 2.2 + ph * 3) % 4], co);

  drawCore(cam);
  for (const fl of scene.flowers) { const g = backEase((t - fl.delay) / 1.1); if (g > .02) rasterFlower(fl, g, t, cam); }
  drawPoints(scene.pts, cam);

  const show = clamp((t - 2.5) / 2);
  if (show > 0) for (const [x, y, z, ph, sp] of scene.sparkles) {
    const xr = x * cam.ca - z * cam.sa, zr = x * cam.sa + z * cam.ca, yp = y - PIVOT, yt = yp * cam.ct - zr * cam.st, zt = yp * cam.st + zr * cam.ct, f = CAM / (CAM - zt);
    const tw = Math.sin(t * sp + ph), c = Math.floor(cam.cx + xr * f * cam.sxs), r = Math.floor(cam.cy - yt * f * scale);
    if (tw > .85) plot(c, r, zt, "*", 231); else if (tw > .4) plot(c, r, zt, "+", 225); else if (tw > 0) plot(c, r, zt, "\u00b7", 218);
  }


  cx2.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
  cx2.font = `bold ${fs}px ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace`; cx2.textBaseline = "top";
  let last = -1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, ch = chr[i]; if (ch === " ") continue;
    if (clr[i] !== last) { last = clr[i]; cx2.fillStyle = COL[last]; }
    cx2.fillText(ch, c * cw, r * chh);
  }
}

addEventListener("resize", resize);
addEventListener("keydown", e => {
  const k = e.key;
  if (k === " ") { spinOn = !spinOn; e.preventDefault(); }
  else if (k === "+" || k === "=") spinMul = Math.min(6, spinMul * 1.25);
  else if (k === "-" || k === "_") spinMul = Math.max(.1, spinMul / 1.25);
  else if (k === "r" || k === "R") spinMul = -spinMul;
});
let drag = null, moved = 0;
cv.addEventListener("pointerdown", e => { drag = e.clientX; moved = 0; cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", e => { if (drag !== null) { ang += (e.clientX - drag) * .01; moved += Math.abs(e.clientX - drag); drag = e.clientX; } });
cv.addEventListener("pointerup", () => { drag = null; });

const t0 = performance.now() / 1000; let prev = t0, t = 0;
resize();
(function loop(now) {
  const n = performance.now() / 1000, dt = Math.min(.1, Math.max(0, n - prev)); prev = n; t = n - t0;
  try { frame(t, dt); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
})();
})();
