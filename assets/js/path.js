/* Path scene: one road through four stretches of a landscape (KAIST, ByteDance,
 * Luma AI, Apple). Buttons below the scene zoom the camera to each stop.
 * - Pauses when the scene is off screen (IntersectionObserver).
 * - prefers-reduced-motion: a still frame, camera moves jump instead of glide.
 * - Without JS or WebGL the CSS still image (assets/img/path-still.jpg) is shown.
 */
(() => {
  const view = document.querySelector('.path .view'),
    cv = view.querySelector('canvas'),
    tags = [...view.querySelectorAll('.tag')],
    bt = [...document.querySelectorAll('.path .stops button')];
  const gl = cv.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false
  });
  if (!gl) {
    // No WebGL: CSS shows assets/img/path-still.jpg instead of the live scene.
    view.classList.add('no-gl');
    return
  }
  view.classList.add('live');
  let s = 11;
  const R = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296
    },
    G = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
  const mix = (a, b, t) => a + (b - a) * t,
    mc = (a, b, t) => a.map((v, i) => mix(v, b[i], t)),
    cl = v => Math.max(0, Math.min(1, v)),
    jit = (c, j) => {
      const d = (R() - .5) * j;
      return c.map(v => v + d)
    };
  const E1 = -3.4,
    E2 = 1.75,
    E3 = 6.85;
  const road = x => .75 * Math.sin(x * .52 + .6),
    hill = (x, z) => .45 * cl((z - 2.5) / 6) * (1 + Math.sin(x * .3 + z * .2)) + .03 * Math.max(0, z);
  const loops = [
      [-10.7, -8.9],
      [-8.3, -6.5],
      [-5.9, -4.1]
    ],
    lz = (x, [a, b]) => road(x) - 1.75 * Math.sin(Math.PI * (x - a) / (b - a));
  // kind: 0 fixed, 1 tree sway, 2 picture that resolves, 3 video frame, 4 sound bar
  const P = [];
  const add = (x, y, z, r, as, an, c, a, kind = 0, g = 0, h = 0) => P.push([x, y, z, r, as, an, c[0], c[1], c[2], a, kind, g, h]);
  const seg = x => x + G() * .28 < E1;
  const haze = (c, z) => mc(c, [.72, .81, .85], cl((z - 9) / 34) * .75);
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 260; i++) {
      const x = (R() - .5) * 110,
        z = 40 - k * 8;
      add(x, R() * (4.2 - k * 1.6 + 1.5 * Math.sin(x * .12 + k * 2)), z, 1.25, .6, 0, x < -9 + G() * 3 ? (k ? [.52, .55, .86] : [.62, .68, .93]) : (k ? [.60, .68, .62] : [.55, .68, .76]), .85)
    }
  for (let i = 0; i < 14500; i++) {
    const z = -7.5 + 40 * Math.pow(R(), 1.9),
      w = 18 + Math.max(0, z) * .95,
      ww = 13.5 + Math.max(0, z) * .95,
      x = (R() * 2 - 1) * w,
      sg = seg(z > 4 ? x * 13 / ww : x),
      n = R();
    let on = Math.abs(z - road(x)) < .42,
      edge = 0;
    if (on) edge = Math.abs(z - road(x)) > .35;
    else
      for (const L of loops)
        if (x > L[0] && x < L[1] && Math.abs(z - lz(x, L)) < .27 * Math.hypot(1, 1.1 * Math.cos(Math.PI * (x - L[0]) / (L[1] - L[0])) * 2)) on = 2;
    if (on || z < road(x) && z > road(x) - .62) continue;
    if (sg && z < 0) {
      let hit = 0;
      for (const L of loops)
        if (x > L[0] - .2 && x < L[1] + .2 && z > lz(x, L) - .62 && z < lz(x, L) + .3) hit = 1;
      if (hit && R() < .8) {
        add(x, -.02, z, .16, .4, 0, [.86, .83, .94], .92);
        continue
      }
    }
    let c;
    if (sg) c = on ? (on === 2 ? [.42, .36, .74] : [.27, .22, .53]) : [.86, .83, .94];
    else if (on) c = edge ? [.88, .84, .73] : [.47 + n * .05, .48 + n * .05, .53 + n * .05];
    else {
      const lush = cl((x * 13 / ww - E3 + 1) / 2.2);
      c = n > .85 ? [.56, .55, .27] : mc([.82, .62, .28], [.94, .79, .46], n);
      c = mc(c, n > .5 ? [.58, .66, .30] : [.45, .57, .27], lush * .85)
    }
    add(x, hill(x, z) + R() * .05, z, on ? .11 : .13 + R() * .09 + Math.max(0, z) * .014, on ? .55 : .35 + R() * .35, on ? 0 : 1.57 + (R() - .5), sg ? haze(c, z * .6) : haze(c, z), .92)
  }
  for (let i = 0; i < 4200; i++) {
    const x = (R() * 2 - 1) * 18,
      w = (R() * 2 - 1) * .52,
      sg = seg(x),
      n = R();
    add(x, .1, road(x) + w, .095, .5, 0, sg ? [.27, .22, .53] : [.46 + n * .06, .47 + n * .06, .52 + n * .06], .9)
  }
  for (const L of loops)
    for (let i = 0; i < 900; i++) {
      const u = R(),
        x = mix(L[0], L[1], u),
        a = R() * 6.28,
        q = Math.sqrt(R()) * .24;
      add(x + Math.cos(a) * q, .12, lz(x, L) + Math.sin(a) * q, .08, .7, 0, [.42, .36, .74], .95)
    }
  for (let x = -14; x < 18; x += .62)
    for (let j = 0; j < 4; j++) {
      const X = x + j * .08;
      if (X > E1 + .2) add(X, .17, road(X) - .04, .045, .5, 0, [.98, .95, .84], 1)
    }
  const pan = [
    [.93, .42, .38],
    [.18, .62, .60],
    [.96, .70, .24],
    [.56, .36, .82],
    [.24, .50, .86],
    [.88, .40, .66],
    [.36, .70, .40]
  ];
  let pi = 0;
  // Camera: the four stops (centre x and zoom), a fixed pitch and position.
  const mid = [-7.7, -.8, 4.35, 9.9],
    zo = [1.35, 1.9, 1.9, 2],
    ph = .2,
    cp = Math.cos(ph),
    sp = Math.sin(ph),
    cy = 4.5,
    cz = -13.3;
  // Apples grow on the Apple stretch. Candidate spots on the front of the
  // fruit trees' canopies are collected while the trees are built; the apples
  // are placed once every tree exists (see placeApples below).
  const appleSpots = [],
    treeSplats = [];
  // One apple: two red lobes, a highlight, a stem and a leaf.
  const apple = (x, y, z, q, J) => {
    const s = .15 + .012 * q,
      d = (J() - .5) * .05,
      red = [.84 + d, .13 + d, .12 + d],
      put = (dx, dy, dz, r, as, an, c) => add(x + dx * s, y + dy * s, z - dz, r * s, as, an, c, 1, 1);
    for (const k of [-1, 1]) {
      put(k * .36, .08, 0, .42, 1, 0, red);
      put(k * .24, -.3, .002, .36, 1, 0, red.map(v => v * .9))
    }
    put(-.42, .3, .01, .13, .7, .6, [1, .74, .68]);
    for (let i = 0; i < 4; i++) put(.03 * i, .62 + i * .2, .012, .1, 1, 0, [.33, .2, .12]);
    put(.5, 1.08, .014, .3, .42, -.5, [.62, .80, .30]);
    put(.68, 1.16, .016, .2, .42, -.5, [.70, .86, .38])
  };
  // Pick evenly spread spots where the whole apple stays visible: a spot is
  // skipped if any nearer leaf or trunk splat overlaps the apple's outline as
  // seen from the overview, the Luma AI stop or the Apple stop, or if the
  // zoomed Apple view (top) or the overview (right) would cut it. Uses its
  // own random stream so the rest of the scene is unchanged.
  const placeApples = () => {
    let s2 = 5;
    const J = () => (s2 = (s2 * 1664525 + 1013904223) >>> 0) / 4294967296;
    const views = [0, mid[2], mid[3]],
      occ = [];
    for (const [i0, i1] of treeSplats)
      for (let i = i0; i < i1; i++) occ.push(i);
    const spots = appleSpots.slice();
    for (let i = spots.length - 1; i > 0; i--) {
      const j = J() * (i + 1) | 0;
      [spots[i], spots[j]] = [spots[j], spots[i]]
    }
    const placed = [];
    for (const [x, y, z, q] of spots) {
      if (placed.some(p => Math.hypot(p[0] - x, p[1] - y) < .72)) continue;
      const sz = .15 + .012 * q,
        ay = y + .4 * sz,
        ar = 1.2 * sz;
      const hidden = views.some(vx => {
        const yc = ay - cy,
          zc = z - cz,
          w = zc * cp - yc * sp,
          u = (x - vx) / w,
          v = (yc * cp + zc * sp) / w;
        for (const i of occ) {
          const p = P[i],
            py = p[1] - cy,
            pz = p[2] - cz,
            pw = pz * cp - py * sp;
          if (pw >= w - .02) continue;
          if (Math.hypot((p[0] - vx) / pw - u, (py * cp + pz * sp) / pw - v) < ar / w + 1.95 * p[3] / pw) return true
        }
        return false
      });
      // Also skip apples an edge would cut through: the top edge when the
      // Apple stop is zoomed in (desktop aspect 2.4) and the right edge of the
      // overview. Apples wholly outside a view are fine. Same projection as draw().
      const yc = ay - cy,
        zc = z - cz,
        w = zc * cp - yc * sp,
        fy = 1.13 * zo[3] * 2.4,
        vy = (yc * cp + zc * sp) / w * fy + .3 * (zo[3] - 1) - .06,
        ry = ar / w * fy,
        ux = x / w * 1.13,
        rx = ar / w * 1.13,
        cut = (c, r) => c + r > .97 && c - r < 1.03;
      if (hidden || cut(vy, ry) || cut(ux, rx)) continue;
      placed.push([x, y]);
      apple(x, y, z, q, J)
    }
  };
  const tree = (x0, z0, q, fruit) => {
    const i0 = P.length;
    const sg = x0 < E1,
      y0 = hill(x0, z0),
      flat = pan[pi++ % pan.length];
    for (let i = 0; i < 22; i++) {
      const t = R();
      add(x0 + G() * .06 * q, y0 + t * q * .9, z0, .11 * q, .4, 1.57, sg ? [.38, .28, .42] : [.30, .22, .16], .95)
    }
    for (let k = 0; k < 5; k++) {
      const a = G() * .5 * q,
        b = q * (1.25 + R() * .55),
        c = G() * .4 * q,
        r = q * (.48 + R() * .24);
      for (let i = 0; i < 58; i++) {
        let n = [G(), G(), G()],
          l = Math.hypot(...n);
        n = n.map(v => v / l);
        const li = cl(.42 + .5 * (n[0] * .55 + n[1] * .75 - n[2] * .35));
        add(x0 + a + n[0] * r, y0 + b + n[1] * r * .8, z0 + c + n[2] * r, .15 * q + R() * .07 * q, .6, R() * 3, haze(sg ? jit(flat, .03) : jit(mc([.13, .24, .17], [.60, .68, .28], li), .06), z0), .92, 1);
        if (fruit && n[2] < -.4 && n[1] > -.6) appleSpots.push([x0 + a + n[0] * r, y0 + b + n[1] * r * .8, z0 + c + n[2] * r - .3, q])
      }
    }
    treeSplats.push([i0, P.length]);
  };
  [
    [-12.6, 3.2, 1.5],
    [-10.4, 4.6, 1.35],
    [-8.5, 2.9, 1.25],
    [-6.7, 5.2, 1.6],
    [-4.6, 3.4, 1.3],
    [-13.6, 8, 1.8],
    [-8, 10, 1.8],
    [-11, 13, 2],
    [-5, 12, 1.8],
    [-15.6, 3.4, 1.5],
    [-16.5, 9, 1.9]
  ].forEach(t => tree(...t));
  [
    [-2.6, 6.6, 1.3],
    [1.9, 7.2, 1.4],
    [0, 13, 1.8],
    [5, 12, 1.8],
    [-3, 17, 2],
    [3.2, 18, 2]
  ].forEach(t => tree(...t));
  [
    [7.5, 4.6, 1.35, 1],
    [9.7, 5, 1.5, 1],
    [12, 5, 1.6, 1],
    [8.6, 6.8, 1.7, 1],
    [13.6, 6.4, 1.8, 1],
    [11, 9.5, 1.9, 1],
    [14.6, 4, 1.5, 1],
    [16, 7, 1.9, 1]
  ].forEach(t => tree(...t));
  placeApples();
  const pic = (u, v, k) => {
    if (k === 10) {
      const d = Math.hypot((u - .5) * 1.6, v - .5);
      return v < .42 ? (Math.abs(u - .5) < .09 + .05 * Math.sin(v * 60) ? [.99, .80, .50] : [.13, .40, .50]) : d < .2 ? [1, .93, .70] : mc([.98, .62, .38], [.62, .38, .60], cl((v - .45) * 1.9))
    }
    if (k === 11) {
      const x = (u - .5) * 1.6,
        y = v - .52,
        d = Math.hypot(x, y),
        a = Math.atan2(y, x);
      return d < .1 ? [.98, .78, .25] : d < .27 + .1 * Math.cos(a * 5) ? [.93, .45, .60] : mc([.30, .52, .34], [.62, .78, .50], v)
    }
    if (k === 12) {
      if (Math.hypot((u - .7) * 1.6, v - .7) < .14) return [.99, .96, .82];
      return v < .3 + .13 * Math.sin(u * 7) ? [.16, .25, .38] : mc([.45, .48, .72], [.17, .22, .46], cl((v - .3) * 1.6))
    }
    const hz = .4 + .05 * Math.sin(u * 5 + k),
      tx = .68 - k * .13,
      d = Math.hypot((u - tx) * 1.5, v - .56);
    if (d < .2) return mc([.60, .68, .28], [.13, .26, .17], cl(.5 - (v - .56) * 2 + (tx - u)));
    if (Math.abs(u - tx) < .025 && v > .24 && v < .45) return [.30, .22, .16];
    if (v > hz) return mc([.98, .80, .58], [.33, .55, .74], cl((v - hz) / .5));
    if (Math.abs(u - .36 - (hz - v) * (.1 - k * .12)) < .02 + (hz - v) * .28) return [.48, .49, .54];
    return mc([.82, .60, .27], [.94, .79, .46], cl(.5 + .5 * Math.sin(u * 31 + v * 47)))
  };
  const frame = (x0, y0, z0, w, kind, g, k, nx) => {
    const ny = Math.round(nx * .62),
      h = w * .62,
      r = w / nx * .62;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const u = (i + .5) / nx,
          v = (j + .5) / ny;
        add(x0 + (u - .5) * w, y0 + v * h, z0, r, 1, 0, jit(pic(u, v, k), .04), .95, kind, g, R())
      }
    const m = w * .03,
      n = 150;
    for (let i = 0; i < n; i++) {
      const q = i / n * (2 * w + 2 * h),
        e = q < w ? [q, 0] : q < w + h ? [w, q - w] : q < 2 * w + h ? [2 * w + h - q, h] : [0, 2 * w + 2 * h - q];
      add(x0 - w / 2 - m + e[0] * (1 + 2 * m / w), y0 - m + e[1] * (1 + 2 * m / h), z0 - .03, w * .018, 1, 0, [1, 1, 1], 1, kind === 2 ? 0 : kind, g, 0)
    }
  };
  frame(-.8, .85, 2, 3.5, 2, 0, 0, 34);
  const hands = [];
  const person = (x0, h, shirt, pants, hair, skin, dir, k) => {
    const z0 = road(x0) + .72,
      y0 = hill(x0, z0) + .13,
      g = hands.length;
    const ell = (cx, cy, cz, rx, ry, rz, n, c, sz, f) => {
      for (let i = 0; i < n; i++) {
        let a = [G(), G(), G()],
          l = Math.hypot(...a);
        a = a.map(v => v / l);
        if (f && !f(a)) continue;
        const li = .86 + .2 * (a[1] * .7 + a[0] * .5);
        add(x0 + (cx + a[0] * rx) * h, y0 + (cy + a[1] * ry) * h, z0 + (cz + a[2] * rz) * h, sz * h, 1, 0, c.map(v => cl(v * li)), .95)
      }
    };
    const limb = (a, b, n, c, sz) => {
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        add(x0 + mix(a[0], b[0], t) * h, y0 + mix(a[1], b[1], t) * h, z0 + mix(a[2], b[2], t) * h, sz * h, 1, 0, jit(c, .04), .96)
      }
    };
    for (const q of [-1, 1]) {
      limb([q * .065, .03, 0], [q * .05, .48, 0], 26, pants, .034);
      limb([q * .075, .015, -.03], [q * .075, .015, .02], 5, [.95, .95, .93], .03)
    }
    ell(0, .65, 0, .095, .17, .06, 170, shirt, .035);
    const hx = dir * .17,
      hy = .66;
    for (const q of [-1, 1]) {
      const el = [q * .15 + dir * .02, .6, -.04];
      limb([q * .115, .77, 0], el, 12, shirt, .027);
      limb(el, [hx, hy - .02, -.13], 12, skin, .02)
    }
    limb([0, .8, 0], [0, .86, 0], 6, skin, .026);
    ell(0, .925, 0, .06, .072, .06, 90, skin, .026);
    ell(0, .94, .012, .068, .076, .066, 110, hair, .026, a => a[1] > .35 || a[2] > .1);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 8; j++) add(x0 + (hx + (i - 2) * .016) * h, y0 + (hy + (j - 2) * .017) * h, z0 - .16 * h, .0125 * h, 1, 0, i % 4 && j % 7 ? [.80, .93, .98] : [.12, .16, .20], 1);
    hands.push([x0 + hx * h, y0 + (hy + .06) * h, z0 - .18 * h, x0 + dir * .06 * h, y0 + h * 1.06 + .3]);
    frame(0, 0, 0, 1.12, 5, g, k, 20)
  };
  const K = 4;
  for (let k = 0; k < K; k++) frame(0, 1.35, 0, 2.05, 3, k, k, 21);
  person(8.4, 1.85, [.95, .70, .24], [.24, .30, .42], [.16, .12, .11], [.86, .66, .52], 1, 10);
  person(9.6, 1.95, [.24, .50, .86], [.80, .74, .62], [.12, .10, .10], [.52, .35, .26], -1, 0);
  person(10.7, 1.3, [.92, .42, .38], [.30, .40, .55], [.38, .24, .15], [.95, .78, .66], 1, 11);
  person(11.75, 1.8, [.18, .60, .57], [.27, .25, .30], [.74, .73, .72], [.92, .74, .62], -1, 12);
  const C = 40;
  for (let i = 0; i < 2400; i++) {
    const c = i % C,
      q = R() * 2 - 1,
      w = Math.abs(q);
    add(2.35 + c / (C - 1) * 4, q, -1.9, .045, .8, 1.57, jit(w < .5 ? mc([.13, .32, .36], [.20, .50, .50], w * 2) : mc([.20, .50, .50], [.95, .96, .90], w * 2 - 1), .06), .95, 4, c)
  }
  const N = P.length,
    F = n => new Float32Array(n),
    A = F(N * 13);
  P.forEach((p, i) => A.set(p, i * 13));
  const nz = F(N * 2);
  for (let i = 0; i < N * 2; i++) nz[i] = G();
  const vs = `attribute vec3 p;attribute vec4 q;attribute vec4 c;uniform vec4 v;varying vec4 k;varying vec2 e;varying vec2 r;void main(){gl_Position=vec4(p.x*v.x/p.z,p.y*v.y/p.z+v.w,0.,1.);gl_PointSize=clamp(q.x*q.w/p.z*5.2,1.5,300.);if(p.z<.6)gl_Position=vec4(9.);k=c;e=vec2(1.,max(q.y,.2));r=vec2(cos(q.z),sin(q.z));}`;
  const fs = `precision mediump float;varying vec4 k;varying vec2 e;varying vec2 r;void main(){vec2 d=(gl_PointCoord-.5)*2.;d=vec2(d.x*r.x-d.y*r.y,d.x*r.y+d.y*r.x)/e;float a=k.a*smoothstep(.02,.55,exp(-3.2*dot(d,d)));if(a<.01)discard;gl_FragColor=vec4(k.rgb*a,a);}`;
  const sh = (t, x) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, x);
      gl.compileShader(o);
      return o
    },
    pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  gl.useProgram(pr);
  const out = F(N * 11);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, out.byteLength, gl.DYNAMIC_DRAW);
  [
    ['p', 3, 0],
    ['q', 4, 12],
    ['c', 4, 28]
  ].forEach(([n, z, o]) => {
    const l = gl.getAttribLocation(pr, n);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, z, gl.FLOAT, false, 44, o)
  });
  const U = gl.getUniformLocation(pr, 'v');
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const X = F(N),
    Y = F(N),
    Z = F(N),
    AL = F(N),
    SC = F(N).fill(1),
    key = new Uint16Array(N),
    cnt = new Uint32Array(65537),
    ord = new Uint32Array(N);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 1,
    H = 1,
    dirty = 1,
    vis = true,
    cx = 0,
    zm = 1,
    sel = -1,
    hov = -1;
  const signs = [...view.querySelectorAll('.sign')],
    posts = [-11.75, -3.1, 1.75, 7.05];
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.width = Math.max(1, cv.clientWidth * d);
    H = cv.height = Math.max(1, cv.clientHeight * d);
    gl.viewport(0, 0, W, H);
    dirty = 1
  };

  function draw(ms) {
    const T = still ? 4.2 : ms / 1000,
      fx = 1.13 * zm,
      fy = fx * W / H,
      off = .3 * (zm - 1) * Math.min(1, W / H / 2.4) - .06;
    cnt.fill(0);
    const cyc = (T % 8) / 8,
      fl = still ? 1 : cyc < .5 ? cl(cyc / .42) : cyc < .88 ? 1 : 1 - (cyc - .88) / .12,
      e = fl * fl * (3 - 2 * fl);
    for (let i = 0; i < N; i++) {
      const a = i * 13,
        kd = A[a + 10];
      let x = A[a],
        y = A[a + 1],
        z = A[a + 2],
        al = A[a + 9];
      if (kd === 1) x += Math.sin(T * 1.2 + z + x * .4) * .02 * y;
      else if (kd === 2) {
        const q = 1 - e;
        x += q * (nz[i * 2] * 1.05 + (-.8 - x) * .75);
        y = mix(y, 1.5 + nz[i * 2 + 1] * .75, q);
        al *= mix(.6, 1, e)
      } else if (kd === 3) {
        let u = (A[a + 11] + T * .32) % K;
        x += 2.5 + u * 1.12;
        y += .1 * Math.sin(u * 1.6);
        z += 2.7 - u * .42;
        al *= cl(u / .45) * cl((K - u) / .45)
      } else if (kd === 5) {
        const g = A[a + 11],
          h = hands[g],
          u = still ? .5 : (T * .13 + g * .27) % 1,
          q = cl(u / .2),
          m = q * q * (3 - 2 * q),
          k = mix(.1, 1, m);
        x = mix(h[0], h[3], m) + x * k;
        y = mix(h[1], h[4], m) + y * k + (still ? 0 : Math.sin(T * 1.1 + g * 2) * .04 * m);
        z += h[2];
        al *= cl(u / .04) * cl((1 - u) / .08);
        SC[i] = k
      } else if (kd === 4) {
        const u = A[a + 11] / (C - 1);
        y = .75 + y * (.08 + 1.25 * Math.pow(Math.sin(3.1416 * u), .6) * Math.abs(.55 * Math.sin(u * 15 - T * 2.2) + .3 * Math.sin(u * 37 + T * 3.4) + .15 * Math.sin(u * 61 - T * 5)))
      }
      x -= cx;
      y -= cy;
      z -= cz;
      X[i] = x;
      Y[i] = y * cp + z * sp;
      const w = Z[i] = z * cp - y * sp;
      AL[i] = al;
      // Depth sort key. The sound-wave bars and the picture that forms out of
      // noise are coplanar, and only their height animates; keying them on the
      // animated height made them swap order every frame and flicker, so they
      // are keyed on their rest height instead.
      const ws = kd === 4 ? z * cp - (.75 - cy) * sp : kd === 2 ? z * cp - (A[a + 1] - cy) * sp : w;
      const k = key[i] = 65535 - Math.max(0, Math.min(65535, ws * 1000 | 0));
      cnt[k + 1]++
    }
    for (let i = 1; i < 65537; i++) cnt[i] += cnt[i - 1];
    for (let i = 0; i < N; i++) ord[cnt[key[i]]++] = i;
    for (let j = 0, o = 0; j < N; j++, o += 11) {
      const i = ord[j],
        a = i * 13;
      out[o] = X[i];
      out[o + 1] = Y[i];
      out[o + 2] = Z[i];
      out[o + 3] = A[a + 3] * SC[i];
      out[o + 4] = A[a + 4];
      out[o + 5] = A[a + 5];
      out[o + 6] = H * fy / 2;
      out[o + 7] = A[a + 6];
      out[o + 8] = A[a + 7];
      out[o + 9] = A[a + 8];
      out[o + 10] = AL[i]
    }
    gl.uniform4f(U, fx, fy, 0, off);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, out);
    gl.drawArrays(gl.POINTS, 0, N);
    const vw = cv.clientWidth,
      vh = cv.clientHeight;
    loops.forEach((L, i) => {
      const x = (L[0] + L[1]) / 2,
        z = lz(x, L) - .45 - cz,
        y = -cy,
        w = z * cp - y * sp;
      tags[i].style.transform = `translate(${((x-cx)*fx/w+1)/2*vw}px,${(1-((y*cp+z*sp)*fy/w+off))/2*vh}px) translate(-50%,0)`
    });
    posts.forEach((x, i) => {
      const z = road(x) + .7 - cz,
        y = .1 - cy,
        w = z * cp - y * sp,
        k = vw / 2 * fx / w * 1.5 / 100;
      signs[i].style.transform = `translate(${((x-cx)*fx/w+1)/2*vw-50*k}px,${(1-((y*cp+z*sp)*fy/w+off))/2*vh-150*k}px) scale(${k})`
    })
  }

  function loop(n) {
    if (!vis) return;
    const g = hov >= 0 ? hov : sel,
      tx = g < 0 ? 0 : mid[g],
      tz = g < 0 ? 1 : zo[g],
      k = still ? 1 : .07;
    const mv = Math.abs(tx - cx) + Math.abs(tz - zm) > .003;
    cx += (tx - cx) * k;
    zm += (tz - zm) * k;
    view.classList.toggle('k', g === 0);
    if (!still || dirty || mv) {
      draw(n);
      dirty = 0
    }
    requestAnimationFrame(loop)
  }
  bt.forEach((b, i) => {
    b.addEventListener('click', () => {
      sel = sel === i ? -1 : i;
      hov = -1;
      bt.forEach((c, j) => c.setAttribute('aria-pressed', j === sel))
    });
    b.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') hov = i
    });
    b.addEventListener('pointerleave', () => {
      hov = -1
    })
  });
  new ResizeObserver(size).observe(cv);
  new IntersectionObserver(([e]) => {
    const w = vis;
    vis = e.isIntersecting;
    if (vis && !w) requestAnimationFrame(loop)
  }).observe(view);
  size();
  requestAnimationFrame(loop);
})();