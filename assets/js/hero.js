/* Hero scene: soft 3D splats that form out of noise into an image, a video,
 * a sound wave and a full scene. Plain WebGL, no libraries.
 * - Buttons pick what to generate; the slider scrubs from noise to result.
 * - Pauses when the hero is off screen (IntersectionObserver).
 * - prefers-reduced-motion: shows the finished "All together" scene, no animation.
 * - Without JS or WebGL the CSS still image (assets/img/hero-still.jpg) is shown.
 */
(() => {
  const hero = document.querySelector('.hero'),
    cv = hero.querySelector('canvas'),
    sl = hero.querySelector('input');
  const gl = cv.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false
  });
  if (!gl) {
    // No WebGL: keep the still image (CSS) and drop the controls that need the scene.
    hero.classList.add('no-gl');
    hero.querySelector('.ctl').remove();
    cv.remove();
    return
  }
  hero.classList.add('live');
  let s = 7;
  const R = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296
  };
  const G = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
  const mix = (a, b, t) => a + (b - a) * t,
    mc = (a, b, t) => a.map((v, i) => mix(v, b[i], t)),
    cl = (v) => Math.max(0, Math.min(1, v));
  const road = z => 2.6 + 2.7 * Math.sin(z * .17 + .5) + z * .05;
  const H = (x, z) => {
    const d = Math.abs(x - road(z)),
      f = cl((d - 1.2) / 6);
    return f * (.9 * Math.sin(x * .21 + 1) * Math.cos(z * .16) + .035 * Math.max(0, z) + .5 * Math.sin(x * .09 + z * .11)) - .2
  };
  const P = []; // x y z size aspect angle r g b a
  const haze = [.71, .80, .84];
  const add = (x, y, z, r, as, an, c, a) => {
    const h = cl((z - 8) / 55) * .75;
    P.push([x, y, z, r, as, an, ...mc(c, haze, h), a])
  };
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 420; i++) {
      const x = (R() - .5) * 150,
        z = 62 - k * 7,
        top = (6.2 - k * 1.7) + 2.2 * Math.sin(x * .07 + k * 2) + 1.1 * Math.sin(x * .19 + k);
      const c = mc([.50, .64, .72], [.58, .62, .52], k / 2);
      P.push([x, R() * top, z, 1.9, .6, 0, ...c.map(v => v + (R() - .5) * .05), .8])
    }
  const n1 = P.length;
  for (let i = 0; i < 13000; i++) {
    const u = R(),
      z = -7 + 62 * Math.pow(u, 1.75),
      w = 8 + (z + 7) * .95,
      x = (R() * 2 - 1) * w,
      d = Math.abs(x - road(z)),
      y = H(x, z);
    const g = .5 + .5 * Math.sin(x * .5 + z * .31) * Math.cos(z * .23 - x * .2),
      n = R();
    let c = mc([.80, .60, .27], [.93, .78, .45], g * .6 + n * .4);
    if (n > .86) c = [.56, .55, .27];
    if (n < .05) c = [.62, .42, .2];
    if (d < 1.15) {
      const e = d > .98;
      c = e ? [.86, .82, .72] : [.47 + n * .06, .48 + n * .06, .52 + n * .06];
      add(x, y, z, .2 + z * .012, .45, 0, c, .9)
    } else add(x, y + R() * .12, z, .17 + R() * .13 + Math.max(0, z) * .013, .3 + R() * .4, 1.57 + (R() - .5) * 1.1, c, .88)
  }
  for (let z = -6; z < 34; z += 1.5)
    for (let j = 0; j < 4; j++) add(road(z + j * .16), H(road(z), z) + .02, z + j * .16, .07, .6, 1.57, [.97, .93, .8], .95);
  const n2 = P.length;
  const T = [
    [-6.5, 5, 1.5],
    [-9.5, 9, 1.9],
    [-3.6, 12, 1.5],
    [8.6, 6, 1.7],
    [11.5, 11, 2.1],
    [-14, 16, 2.4],
    [-7, 20, 2],
    [14, 20, 2.3],
    [3, 24, 1.7],
    [-18, 27, 2.6],
    [20, 28, 2.6],
    [-2, 32, 2.2],
    [9, 33, 2.2],
    [-11, 34, 2.4],
    [7.4, 1.2, .9]
  ];
  for (const [x0, z0, q] of T) {
    const y0 = H(x0, z0);
    for (let i = 0; i < 34; i++) {
      const t = R();
      add(x0 + G() * .07 * q + t * .12, y0 + t * q * .95, z0 + G() * .06, .12 * q, .4, 1.57, [.30, .22, .16], .95)
    }
    const L = [];
    for (let i = 0; i < 6; i++) L.push([G() * .62 * q, q * (1.35 + R() * .65), G() * .5 * q, q * (.5 + R() * .28)]);
    for (const [a, b, c, r] of L)
      for (let i = 0; i < 85; i++) {
        let n = [G(), G(), G()],
          l = Math.hypot(...n);
        n = n.map(v => v / l);
        const li = cl(.42 + .5 * (n[0] * .55 + n[1] * .75 - n[2] * .35)),
          col = mc([.13, .23, .17], [.60, .66, .28], li);
        add(x0 + a + n[0] * r, y0 + b + n[1] * r * .75, z0 + c + n[2] * r, .15 * q + R() * .09 * q, .6, R() * 3.1, col.map(v => v + (R() - .5) * .06), .9)
      }
    for (let i = 0; i < 50; i++) add(x0 - q * .5 + G() * q * .75, y0 + .06, z0 + G() * q * .35, .3 * q, .35, 0, [.42, .34, .2], .4)
  }
  const n3 = P.length;
  for (const [x, y, z, w] of [
      [-30, 24, 58, 9],
      [16, 27, 58, 12],
      [44, 19, 58, 8]
    ])
    for (let i = 0; i < 46; i++) P.push([x + G() * w * .6, y + G() * .9, z, 2.6 + R() * 2, .45, 0, 1, .985, .95, .2]);

  const N = P.length,
    F32 = n => new Float32Array(n),
    nz = F32(N * 3),
    T4 = [F32(N * 10), F32(N * 10), F32(N * 10), F32(N * 10)];
  for (let i = 0; i < N; i++) {
    nz[i * 3] = G() * 6.5;
    nz[i * 3 + 1] = 2.2 + G() * 2.3;
    nz[i * 3 + 2] = 4 + G() * 5
  }
  P.forEach((p, i) => T4[3].set(p, i * 10));
  const skyAt = v => v > .36 ? mc([.98, .80, .58], [.33, .55, .74], cl((v - .36) / .6)) : [.84, .65, .33];
  // paint the world, seen from a camera, onto a flat frame centred on 0,0
  function paint(ids, cx, cz, hw, k, put) {
    const hh = hw / 2,
      rest = [];
    for (const i of ids) {
      const p = P[i],
        z = p[2] - cz;
      let ok = z > 2.2 && i < n3;
      if (ok) {
        const u = 1.75 * (p[0] - cx) / z,
          v = 1.75 * (p[1] - 2.5) / z,
          m = hw / 1.5;
        let x = u * m,
          y = (v - .2) * m;
        if (Math.abs(x) < hw && Math.abs(y) < hh) {
          const r = Math.min(p[3] * 1.75 / z * m * k, hw * .07),
            c = 1.75 * r;
          x = Math.max(c - hw, Math.min(hw - c, x));
          y = Math.max(c - hh, Math.min(hh - c, y));
          put(i, x, y, .35 * Math.log(z) / 4.3, r, p[4], p[5], [p[6], p[7], p[8]], p[9])
        } else ok = false
      }
      if (!ok) rest.push(i)
    }
    const nb = Math.min(rest.length >> 2, 520);
    for (let j = 0; j < nb; j++) {
      const q = j / nb * 6,
        i = rest.pop();
      const [x, y] = q < 2 ? [q - 1, 1] : q < 3 ? [1, (3 - q) * 2 - 1] : q < 5 ? [4 - q, -1] : [-1, (q - 5) * 2 - 1];
      put(i, x * hw, y * hh, -.02, .045, 1, 0, [1, 1, 1], 1)
    }
    const cols = Math.max(4, Math.round(Math.sqrt(rest.length * 2))),
      rows = Math.floor(rest.length / cols),
      r = hw * 2 / cols * .75;
    rest.forEach((i, j) => {
      const c = 1.3 * r,
        a = j % cols,
        b = Math.floor(j / cols) % rows,
        x = mix(c - hw, hw - c, a / (cols - 1)),
        v = b / (rows - 1 || 1);
      put(i, x, mix(c - hh, hh - c, v), .4, r, 1, 0, skyAt(v).map(q => q + (R() - .5) * .03), .9)
    })
  }
  const all = [...Array(N).keys()];
  paint(all, 0, -9, 4.15, 1, (i, x, y, z, r, as, an, c, a) => T4[0].set([x, y + 2.85, z, r, as, an, ...c, a], i * 10));
  const K = 5,
    sh5 = all.slice();
  for (let i = N - 1; i > 0; i--) {
    const j = R() * (i + 1) | 0;
    [sh5[i], sh5[j]] = [sh5[j], sh5[i]]
  }
  const fr = new Uint8Array(N);
  for (let k = 0; k < K; k++) {
    const ids = sh5.filter((_, j) => j % K === k);
    ids.forEach(i => fr[i] = k);
    paint(ids, k * .35, -9 + k * 1.5, 3, 1.75, (i, x, y, z, r, as, an, c, a) => T4[1].set([x, y, z, r, as, an, ...c, a], i * 10))
  }
  const C = 76,
    col = new Uint8Array(N),
    amp = F32(C);
  for (let i = 0; i < N; i++) {
    const c = col[i] = i % C,
      q = R() * 2 - 1,
      w = Math.abs(q),
      h = w < .5 ? mc([.15, .30, .26], [.45, .56, .26], w * 2) : mc([.45, .56, .26], [.90, .62, .22], w * 2 - 1);
    T4[2].set([(c / (C - 1) - .5) * 11 + G() * .012, q, G() * .12, .05, .8, 1.57, ...h.map(v => v + (R() - .5) * .08), .9], i * 10)
  }
  const vs = `attribute vec3 p;attribute vec4 q;attribute vec4 c;uniform vec4 v;uniform vec3 b;uniform float t;varying vec4 k;varying vec2 e;varying vec2 r;
void main(){gl_Position=vec4(p.x*v.x/p.z+v.z,p.y*v.y/p.z+v.w,0.,1.);gl_Position.xy=vec2(gl_Position.x*b.y,(gl_Position.y-b.x)*b.y+b.z);gl_PointSize=clamp(q.x*q.w/p.z*5.2*b.y,1.5,420.);if(p.z<.6)gl_Position=vec4(9.);
k=c;e=vec2(1.,max(q.y,.2));r=vec2(cos(q.z),sin(q.z));}`;
  const fs = `precision mediump float;varying vec4 k;varying vec2 e;varying vec2 r;void main(){vec2 d=(gl_PointCoord-.5)*2.;d=vec2(d.x*r.x-d.y*r.y,d.x*r.y+d.y*r.x)/e;
float a=k.a*smoothstep(.02,.55,exp(-3.2*dot(d,d)));if(a<.01)discard;gl_FragColor=vec4(k.rgb*a,a);}`;
  const sh = (t, x) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, x);
    gl.compileShader(o);
    return o
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  gl.useProgram(pr);
  const B = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, B);
  const out = new Float32Array(N * 11);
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
  const U = gl.getUniformLocation(pr, 'v'),
    UB = gl.getUniformLocation(pr, 'b');
  // Band fitting: the flat modes (image, video, audio) are scaled and moved so
  // they sit in the free band between the intro text and the controls, which
  // matters on short or very wide screens. Values are in clip space.
  const copyEl = hero.querySelector('.copy'),
    ctlEl = hero.querySelector('.ctl');
  const C0 = -.33, H0 = .45;
  let band = [C0, 1],
    bs = 1,
    bc = C0;
  const measure = () => {
    const r = hero.getBoundingClientRect();
    if (!r.height) return;
    const top = 1 - 2 * (copyEl.getBoundingClientRect().bottom - r.top + 24) / r.height,
      bot = 1 - 2 * (ctlEl.getBoundingClientRect().top - r.top - 12) / r.height;
    const sc = Math.max(.35, Math.min(1, (top - bot) / 2 / H0));
    const lo = bot + H0 * sc,
      hi = top - H0 * sc;
    band = [lo > hi ? (top + bot) / 2 : Math.max(lo, Math.min(hi, C0)), sc];
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let W = 0,
    Hh = 0;
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth * d;
    Hh = cv.clientHeight * d;
    cv.width = W;
    cv.height = Hh;
    gl.viewport(0, 0, W, Hh);
    measure();
    dirty = 1
  };
  const X = F32(N),
    Y = F32(N),
    Z = F32(N),
    key = new Uint16Array(N),
    cnt = new Uint32Array(65537),
    ord = new Uint32Array(N);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = still ? 3 : 0,
    t = still ? 1 : 0,
    next = -1,
    auto = !still,
    hold = 0,
    last = 0,
    mx = 0,
    my = 0,
    cx = 0,
    cy = 0,
    vis = true,
    dirty = 1;
  const bt = [...hero.querySelectorAll('.modes button')],
    mark = m => bt.forEach((b, i) => b.setAttribute('aria-pressed', i === m));
  mark(mode);
  sl.value = t;

  function draw(time) {
    const T = still ? 0 : time / 1000,
      A = T4[mode],
      e = t * t * (3 - 2 * t),
      flat = mode < 3,
      sway = still ? 0 : Math.sin(T / 5.2) * .35;
    const yaw = (cx + sway * .35) * (flat ? .42 : .34),
      px = -yaw * (flat ? 9 : 15),
      py = 2.5 + cy * .9,
      pz = -9,
      cs = Math.cos(yaw),
      sn = Math.sin(yaw);
    const fit1 = flat ? Math.min(1, W / Hh * .78) : 1;
    if (mode === 2)
      for (let c = 0; c < C; c++) {
        const u = c / (C - 1);
        amp[c] = (.12 + 2.05 * Math.pow(Math.sin(3.1416 * u), .7) * Math.abs(.5 * Math.sin(u * 17 - T * 2.1) + .3 * Math.sin(u * 41 + T * 3.3) + .2 * Math.sin(u * 73 - T * 4.7)))
      }
    cnt.fill(0);
    for (let i = 0, o = 0; i < N; i++) {
      const a = i * 10,
        b = i * 3;
      let x = A[a],
        y = A[a + 1],
        z = A[a + 2],
        al = A[a + 9],
        li = 1,
        vs1 = 0;
      if (mode === 1) {
        let s = (fr[i] - T * .42) % K;
        if (s < 0) s += K;
        vs1 = s;
        x += -2.5 + s * 1.45;
        y += 2.0 + s * .52;
        z += s * 1.5;
        al *= cl(s / .5) * cl((K - s) / .6)
      } else if (mode === 2) {
        y = 2.65 + y * amp[col[i]]
      } else if (mode === 3 && i >= n1 && i < n3) {
        const g = Math.sin(Math.hypot(x - 2, z + 4) * .95 - T * 2.4),
          f = cl(1 - z / 34);
        if (i < n2) {
          y += g * .2 * f;
          li = 1 + g * .26 * f
        } else x += Math.sin(T * 1.3 + z) * .035 * y
      }
      if (fit1 < 1) {
        x *= fit1;
        y = 2.65 + (y - 2.65) * fit1;
        z *= fit1
      }
      x = mix(nz[b], x, e) - px;
      y = mix(nz[b + 1], y, e) - py;
      z = mix(nz[b + 2], z, e) - pz;
      X[i] = x * cs - z * sn;
      Y[i] = y;
      const w = Z[i] = x * sn + z * cs;
      AL[i] = al;
      LI[i] = li;
      // Depth sort key. The flat modes (image, video, audio) sort by unrotated scene
      // depth so nearly coplanar splats keep their order while the camera sways
      // (sorting by view depth made them swap every frame and flicker). In video
      // the frame offset is quantised on its own so frames stay layered. The full
      // 3D scene keeps true view depth.
      const d = mode === 1 && e === 1 ? ((A[a + 2] * fit1 + 9) * 700 | 0) + (vs1 * 1.5 * fit1 * 700 | 0) : (mode === 3 ? w : z) * 700 | 0;
      const k = key[i] = 65535 - Math.max(0, Math.min(65535, d));
      cnt[k + 1]++
    }
    for (let i = 1; i < 65537; i++) cnt[i] += cnt[i - 1];
    for (let i = 0; i < N; i++) ord[cnt[key[i]]++] = i;
    const f = 1.75;
    for (let j = 0, o = 0; j < N; j++, o += 11) {
      const i = ord[j],
        a = i * 10,
        l = LI[i];
      out[o] = X[i];
      out[o + 1] = Y[i];
      out[o + 2] = Z[i];
      out[o + 3] = mix(.1, A[a + 3] * fit1, e);
      out[o + 4] = mix(1, A[a + 4], e);
      out[o + 5] = A[a + 5];
      out[o + 6] = Hh * f / 2;
      out[o + 7] = A[a + 6] * l;
      out[o + 8] = A[a + 7] * l;
      out[o + 9] = A[a + 8] * l;
      out[o + 10] = mix(.4, AL[i], e) * cl((Z[i] - 1.6) / 2.4)
    }
    const tc = flat ? band[0] : C0,
      ts = flat ? band[1] : 1,
      bk = still ? 1 : .08;
    bc += (tc - bc) * bk;
    bs += (ts - bs) * bk;
    gl.uniform3f(UB, C0, bs, bc);
    gl.uniform4f(U, f * Hh / W, f, 0, -.4);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, out);
    gl.drawArrays(gl.POINTS, 0, N)
  }
  const AL = F32(N),
    LI = F32(N);

  function go(m) {
    if (still) {
      mode = m;
      t = 1;
      sl.value = 1;
      dirty = 1
    } else if (m !== mode) next = m;
    else run = true;
    mark(m)
  }
  let run = !still;

  function loop(n) {
    if (!vis) return;
    const dt = Math.min(.05, (n - (last || n)) / 1000);
    last = n;
    if (next >= 0) {
      t -= dt / .75;
      if (t <= 0) {
        t = 0;
        mode = next;
        next = -1;
        run = true
      }
      sl.value = t
    } else if (run) {
      t += dt / 2.1;
      if (t >= 1) {
        t = 1;
        run = false;
        hold = 0
      }
      sl.value = t
    } else if (auto) {
      hold += dt;
      if (mode === 3) auto = false;
      else if (hold > 2.6) go(mode + 1)
    }
    cx += (mx - cx) * .06;
    cy += (my - cy) * .06;
    const mv = Math.abs(mx - cx) + Math.abs(my - cy) > .002;
    if (!still || dirty || mv) {
      draw(n);
      dirty = 0
    }
    requestAnimationFrame(loop)
  }
  bt.forEach((b, i) => b.addEventListener('click', () => {
    auto = false;
    go(i)
  }));
  sl.addEventListener('input', () => {
    auto = run = false;
    if (next >= 0) {
      mode = next;
      next = -1
    }
    t = +sl.value;
    dirty = 1
  });
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - .5) * 2;
    my = (.5 - (e.clientY - r.top) / r.height) * 1.4
  });
  hero.addEventListener('pointerleave', () => {
    mx = my = 0
  });
  new ResizeObserver(fit).observe(cv);
  new IntersectionObserver(([e]) => {
    const w = vis;
    vis = e.isIntersecting;
    if (vis && !w) {
      last = 0;
      requestAnimationFrame(loop)
    }
  }).observe(hero);
  fit();
  if (document.fonts) document.fonts.ready.then(() => { measure(); dirty = 1; });
  requestAnimationFrame(loop);
})();