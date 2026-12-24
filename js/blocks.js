/* Khayyam Enterprises: one set of blocks that rebuilds itself into each business.
   Plain WebGL2, no libraries. Shapes are made in the "shapes" section below.
   Pages drive it through data-stage="logo|city|flour|bread|data" in the HTML. */
(function () {
  "use strict";

  var N = 3249; // 57 x 57
  var STRIDE = 10; // x y z, sx sy sz, r g b, flag

  /* ---------- colours and camera for each shape ---------- */
  // view: turn, tilt, size (bigger number = further away), look-at height
  var STAGES = {
    land:  { bg: "#dbe7ef", shade: "#c3d3df", view: [0.0, 0.16, 47, 10.5] },
    logo:  { bg: "#dbe7ef", shade: "#c3d3df", view: [0.0, 0.10, 47, 10.5] },
    city:  { bg: "#c9d6dc", shade: "#adbdc6", view: [0.62, 0.46, 59, 6.0] },
    flour: { bg: "#2f659b", shade: "#245380", view: [-0.42, 0.24, 43, 7.5] },
    bread: { bg: "#e2a342", shade: "#c68525", view: [0.62, 0.40, 40, 4.0] },
    data:  { bg: "#0f2a45", shade: "#0a1f35", view: [0.72, 0.46, 50, 5.0] }
  };

  /* ---------- helpers ---------- */
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hex(h) {
    var n = parseInt(h.slice(1), 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mix3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(t) { return t * t * (3 - 2 * t); }

  function Shape() { this.items = []; }
  Shape.prototype.add = function (x, y, z, sx, sy, sz, c, flag) {
    this.items.push([x, y, z, sx, sy, sz, c[0], c[1], c[2], flag || 0]);
  };
  // Every shape must hold exactly N blocks. Spare ones shrink to nothing inside the shape.
  Shape.prototype.pack = function (seed) {
    var r = rng(seed), it = this.items, i, j, t, own = it.length;
    if (own > N) { console.warn("shape has " + own + " blocks, limit is " + N); it.length = N; }
    while (it.length < N) {
      t = it[Math.floor(r() * Math.min(own, N))].slice();
      t[3] = t[4] = t[5] = 0; t[9] = 0;
      it.push(t);
    }
    for (i = N - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = it[i]; it[i] = it[j]; it[j] = t; }
    var out = new Float32Array(N * STRIDE);
    for (i = 0; i < N; i++) out.set(it[i], i * STRIDE);
    return out;
  };

  /* ---------- shapes ---------- */
  var WHITE = hex("#f7f9fa"), PALE = hex("#e3e9ed"), BLUE = hex("#33699a"), SKY = hex("#7fa9cc"),
      GREY = hex("#74777b"), DEEP = hex("#1d3f60"), CREAM = hex("#fbf3df"), CRUST = hex("#a55a1c"),
      CRUSTD = hex("#7c3d10"), GOLD = hex("#f0b04a");

  var SHAPES = {
    land: function () {
      var s = new Shape(), n = 57;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++)
        s.add((i - 28) * 1.05, 0.05, (j - 28) * 0.7 , 0.8, 0.1, 0.5, (i + j) % 7 ? PALE : SKY);
      return s;
    },

    logo: function () {
      var s = new Shape(), L = window.KHAYYAM_LOGO, g = L.rows, H = g.length, W = g[0].length, r = rng(4);
      var c = Math.min(42 / W, 21 / H), keys = Object.keys(L.colors), col = {};
      keys.forEach(function (k) { col[k] = hex(L.colors[k]); });
      for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) {
        var k = g[j][i], q = col[k];
        if (!q) continue;
        var tone = 0.94 + r() * 0.12, front = k === keys[0];
        s.add((i - W / 2 + 0.5) * c, (H - j - 0.5) * c, front ? 1.2 : -0.6,
          c * 0.98, c * 0.98, front ? 2.6 : 1.3, [q[0] * tone, q[1] * tone, q[2] * tone]);
      }
      return s;
    },

    city: function () {
      var s = new Shape(), r = rng(21), lots = 9, pitch = 3.7, i, j, f, q;
      for (i = 0; i < lots; i++) for (j = 0; j < lots; j++) {
        var x = (i - 4) * pitch + (i > 5 ? 1.2 : i > 2 ? 0 : -1.2), z = (j - 4) * pitch + (j > 5 ? 1.2 : j > 2 ? 0 : -1.2);
        s.add(x, 0.06, z, 3.3, 0.12, 3.3, PALE);
        var pick = r(), near = 1 - Math.min(1, Math.hypot(i - 4, j - 4) / 6);
        if (i === 6 && j === 6) continue; // the crane's plot
        if (pick < 0.17) { // empty plot with its boundary marked
          [[0, 1.5, 3, 0.14], [0, -1.5, 3, 0.14], [1.5, 0, 0.14, 3], [-1.5, 0, 0.14, 3]].forEach(function (b) {
            s.add(x + b[0], 0.3, z + b[1], b[2], 0.45, b[3], BLUE);
          });
          continue;
        }
        var floors = Math.round(3 + r() * 5 + near * r() * 17), col = pick > 0.84 ? BLUE : pick > 0.7 ? SKY : WHITE;
        for (f = 0; f < floors; f++) for (q = 0; q < 4; q++)
          s.add(x + (q & 1 ? 0.62 : -0.62), 0.5 + f * 0.78, z + (q & 2 ? 0.62 : -0.62), 1.12, 0.6, 1.12, col);
        s.add(x, 0.3 + floors * 0.78, z, 1.7, 0.3, 1.7, GREY);
      }
      // tower crane over a half-built frame
      var cx = 2 * pitch + 1.2, cz = 2 * pitch + 1.2, k;
      for (k = 0; k < 24; k++) s.add(cx + 1.2, 0.4 + k * 0.72, cz + 1.2, k % 2 ? 0.42 : 0.62, 0.7, k % 2 ? 0.42 : 0.62, GOLD);
      for (k = -5; k < 17; k++) s.add(cx + 1.2 - k * 0.72, 17.6, cz + 1.2, 0.7, k % 2 ? 0.34 : 0.5, 0.42, GOLD);
      s.add(cx + 1.2 + 3.6, 16.9, cz + 1.2, 1.2, 1.1, 1.0, GREY);
      s.add(cx + 1.2 - 9, 14, cz + 1.2, 0.09, 6.8, 0.09, GREY);
      s.add(cx + 1.2 - 9, 10.4, cz + 1.2, 1.7, 0.3, 0.7, BLUE);
      for (f = 0; f < 5; f++) {
        s.add(cx - 0.3, 0.9 + f * 1.3, cz - 0.3, 2.3, 0.18, 2.3, PALE);
        for (q = 0; q < 4; q++) s.add(cx - 0.3 + (q & 1 ? 0.95 : -0.95), 0.35 + f * 1.3, cz - 0.3 + (q & 2 ? 0.95 : -0.95), 0.2, 1.1, 0.2, GREY);
      }
      return s;
    },

    flour: function () {
      var s = new Shape(), r = rng(8), i;
      // sacks: pillow shapes, a blue band round the middle
      function sack(cx, cy, cz, turn) {
        var hx = 4.1, hy = 1.55, hz = 2.5, u = 0.52, a, b, c, co = Math.cos(turn), si = Math.sin(turn);
        function inside(x, y, z) {
          return Math.pow(Math.abs(x / hx), 4) + Math.pow(Math.abs(y / hy), 2.4) + Math.pow(Math.abs(z / hz), 4) <= 1;
        }
        for (a = -8; a <= 8; a++) for (b = -3; b <= 3; b++) for (c = -5; c <= 5; c++) {
          var x = a * u, y = b * u, z = c * u;
          if (!inside(x, y, z)) continue;
          if (inside(x + u, y, z) && inside(x - u, y, z) && inside(x, y + u, z) && inside(x, y - u, z) && inside(x, y, z + u) && inside(x, y, z - u)) continue;
          s.add(cx + x * co + z * si, cy + y, cz - x * si + z * co, u, u, u, Math.abs(a) < 2 ? SKY : a === 7 || a === -7 ? PALE : CREAM);
        }
      }
      sack(-10.5, 1.6, -5, 0); sack(-1.6, 1.6, -5.4, 0); sack(-6.2, 4.75, -5.2, 0); sack(-6, 7.9, -5.2, 0);
      // a heap of maida, with more pouring on to it
      var H = 8.2, R = 9.5, hx = 6.5, hz = 3;
      while (s.items.length < N - 330) {
        var q = Math.sqrt(r()), an = r() * 6.2832, w = 0.5 + r() * 0.42;
        var top = H * Math.pow(1 - q, 1.15) + Math.sin(an * 3) * 0.25 * q;
        var t = 0.93 + r() * 0.07;
        s.add(hx + Math.cos(an) * q * R, Math.max(w / 2, top - w * 0.3), hz + Math.sin(an) * q * R, w, w, w, [t, t, t * 0.985]);
      }
      for (i = 0; i < 330; i++) {
        var p = Math.sqrt(r()) * 0.85, o = r() * 6.2832, g = 0.16 + r() * 0.22;
        s.add(hx + Math.cos(o) * p, r() * 15, hz + Math.sin(o) * p, g, g, g, WHITE, 1);
      }
      return s;
    },

    bread: function () {
      var s = new Shape(), r = rng(13), u = 0.72, k, i, j;
      // a sliced loaf: square sides, a domed top wider than the base
      function inProfile(a, y) {
        if (y < 0 || y > 15) return false;
        var x = Math.abs(a), half = 6.3;
        if (y >= 8) half = 7.4 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 10) / 5.4, 2)));
        return x <= half;
      }
      function edge(a, y) { return !(inProfile(a + 1, y) && inProfile(a - 1, y) && inProfile(a, y + 1) && inProfile(a, y - 1)); }
      function crust(y) { return mix3(CRUST, CRUSTD, clamp((y - 8) / 7) * (0.7 + r() * 0.3)); }
      function layer(x, full, lean) {
        for (var a = -8; a <= 8; a++) for (var y = 0; y <= 15; y++) {
          if (!inProfile(a, y)) continue;
          var e = edge(a, y);
          if (!e && !full) continue;
          var t = 0.95 + r() * 0.06;
          s.add(x + y * lean * u, (y + 0.5) * u, a * u - 1, u, u, u, e ? crust(y) : [1.24 * t, 1.16 * t, 1.0 * t]);
        }
      }
      for (k = 0; k < 21; k++) layer(-13 + k * u, k === 20, 0);
      layer(4.6, true, 0.10); layer(7.4, true, 0.22); layer(10.6, true, 0.36);
      // soft rolls in front
      for (k = 0; k < 4; k++) {
        var bx = -10.5 + k * 5.1, bz = 10, R = 2.35, w = 0.5;
        for (i = -5; i <= 5; i++) for (j = -5; j <= 5; j++) {
          var d = Math.hypot(i * w, j * w) / R;
          if (d > 1) continue;
          var h = 0.5 + 2.1 * Math.sqrt(1 - d * d);
          s.add(bx + i * w, h / 2, bz + j * w, w, h, w, mix3(GOLD, CRUST, clamp(h / 2.6) * 0.75 + r() * 0.12));
        }
      }
      return s;
    },

    data: function () {
      // a bell curve in two directions: 57 x 57 bars
      var s = new Shape(), r = rng(2);
      for (var i = 0; i < 57; i++) for (var j = 0; j < 57; j++) {
        var x = (i - 28) / 9.2, z = (j - 28) / 9.2, g = Math.exp(-(x * x + z * z - 0.9 * x * z) / 1.6);
        var h = 0.18 + 14 * g * (0.9 + r() * 0.2);
        var c = g < 0.45 ? mix3(DEEP, SKY, g / 0.45) : mix3(SKY, GOLD, (g - 0.45) / 0.5);
        s.add((i - 28) * 0.6, h / 2, (j - 28) * 0.6, 0.44, h, 0.44, [clamp(c[0]), clamp(c[1]), clamp(c[2])], 2);
      }
      return s;
    }
  };

  /* ---------- shaders ---------- */
  var VERT = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
  layout(location=2) in vec3 p0; layout(location=3) in vec3 s0; layout(location=4) in vec3 c0; layout(location=5) in float f0;
  layout(location=6) in vec3 p1; layout(location=7) in vec3 s1; layout(location=8) in vec3 c1; layout(location=9) in float f1;
  layout(location=10) in vec3 rnd;
  uniform mat4 uVP; uniform float uT, uTime, uTumble, uPush; uniform vec3 uPtr, uShade; uniform bool uShadow; uniform vec2 uShift;
  out vec3 vCol;
  void alive(inout vec3 p, inout vec3 s, float f){
    if (f > .5 && f < 1.5) { p.y = mod(p.y - uTime * 12., 15.) + 7.4; s *= smoothstep(22.4, 18., p.y); s.y *= 2.; }
    if (f > 1.5) { s.y *= 1. + .13 * sin(uTime * 1.3 + p.x * .33 + p.z * .22); p.y = s.y * .5; }
  }
  vec3 turn(vec3 v, float a, float b){
    float c = cos(a), s = sin(a); v = vec3(c*v.x + s*v.z, v.y, c*v.z - s*v.x);
    c = cos(b); s = sin(b); return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z);
  }
  void main(){
    vec3 pa = p0, sa = s0, pb = p1, sb = s1;
    alive(pa, sa, f0); alive(pb, sb, f1);
    // low blocks land first, so things get built from the ground up
    float wait = rnd.x * .3 + clamp(pb.y / 20., 0., 1.) * .5;
    float t = clamp(uT * 1.8 - wait, 0., 1.); t = t*t*(3. - 2.*t);
    float air = sin(3.14159 * t) * uTumble;
    vec3 p = mix(pa, pb, t), s = mix(sa, sb, t);
    p += air * vec3((rnd.y - .5) * 9., 3. + rnd.z * 7., (rnd.x - .5) * 9.);
    vec3 away = p - uPtr; float near = 1. - smoothstep(0., 5.2, length(away));
    p += normalize(away + 1e-3) * near * uPush * 2.6;
    float ra = air * (rnd.y - .5) * 7. + near * uPush * (rnd.z - .5) * 2., rb = air * (rnd.z - .5) * 7.;
    vec3 n = turn(aNor, ra, rb), w = p + turn(aPos * s, ra, rb);
    w.y = max(w.y, 0.);
    vec3 col = mix(c0, c1, t);
    if (uShadow) { w.xz += vec2(.55, -.42) * w.y; w.y = 0.; vCol = uShade; }
    else {
      float l = .80 + .24 * max(n.y, 0.) + .13 * max(n.z, 0.) - .17 * max(n.x, 0.) - .12 * max(-n.x, 0.);
      vCol = col * l * mix(.86, 1., smoothstep(0., 3., w.y));
    }
    gl_Position = uVP * vec4(w, 1.);
    gl_Position.xy += uShift * gl_Position.w;
  }`;
  var FRAG = `#version 300 es
  precision mediump float; in vec3 vCol; out vec4 o; void main(){ o = vec4(vCol, 1.); }`;

  function cube() {
    var v = [], f = [[0, 1, 2], [1, 2, 0], [2, 0, 1]], q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    f.forEach(function (ax) {
      [1, -1].forEach(function (sg) {
        q.forEach(function (c) {
          var p = [0, 0, 0], n = [0, 0, 0];
          p[ax[0]] = sg / 2; p[ax[1]] = c[0] * sg / 2; p[ax[2]] = c[1] / 2; n[ax[0]] = sg;
          v.push(p[0], p[1], p[2], n[0], n[1], n[2]);
        });
      });
    });
    return new Float32Array(v);
  }

  /* ---------- engine ---------- */
  function Blocks(canvas) {
    var gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return null;
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (d) {
      var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    var U = {};
    ["uVP", "uT", "uTime", "uTumble", "uPush", "uPtr", "uShade", "uShadow", "uShift"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    function buf(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    gl.bindVertexArray(gl.createVertexArray());
    buf(cube());
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    var r = rng(77), rand = new Float32Array(N * 3).map(function () { return r(); });
    buf(rand); gl.enableVertexAttribArray(10); gl.vertexAttribPointer(10, 3, gl.FLOAT, false, 12, 0); gl.vertexAttribDivisor(10, 1);

    var cache = {}, seed = 100, bound = [null, null];
    function shape(name) { return cache[name] || (cache[name] = buf(SHAPES[name]().pack(seed++))); }
    function bind(name, slot) {
      if (bound[slot] === name) return;
      bound[slot] = name;
      gl.bindBuffer(gl.ARRAY_BUFFER, shape(name));
      [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(function (a, i) {
        var loc = 2 + slot * 4 + i;
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, a[0], gl.FLOAT, false, STRIDE * 4, a[1]); gl.vertexAttribDivisor(loc, 1);
      });
    }
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);

    var W = 1, H = 1, quality = 1, me = this;
    this.shift = [0, 0]; this.zoom = 1;
    this.resize = function () {
      W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
      var d = Math.min(window.devicePixelRatio || 1, 2) * quality;
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    this.lighter = function () { if (quality > 0.5) { quality *= 0.75; me.resize(); } };
    this.warm = function (names) { names.forEach(shape); };

    // a, b: shape names. t: 0..1 between them. o: {time, ptr:[x,y], push, still}
    this.draw = function (a, b, t, o) {
      bind(a, 0); bind(b, 1);
      var A = STAGES[a], B = STAGES[b], k = ease(clamp(t)), v = A.view.map(function (x, i) { return mix(x, B.view[i], k); });
      var bg = mix3(hex(A.bg), hex(B.bg), ease(clamp(t * 1.6 - 0.2))), sh = mix3(hex(A.shade), hex(B.shade), ease(clamp(t * 1.6 - 0.2)));
      var sway = o.still ? 0 : Math.sin(o.time * 0.35) * 0.07;
      var yaw = v[0] + sway + o.ptr[0] * 0.16, tilt = v[1] - o.ptr[1] * 0.07, asp = W / H;
      tilt = Math.max(0.05, tilt);
      var fov = 0.42, f = 1 / Math.tan(fov / 2), dist = v[2] * me.zoom / (2 * Math.tan(fov / 2)) / Math.min(asp, 1.7) ;
      // camera basis
      var cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
      var F = [-sy * ct, -st, -cy * ct], R = [cy, 0, -sy], Up = [-sy * st, ct, -cy * st];
      var E = [-F[0] * dist, v[3] - F[1] * dist, -F[2] * dist], zn = 5, zf = dist * 2 + 100;
      function dot(p, q) { return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; }
      var X = f / asp, Z = (zf + zn) / (zn - zf), ZW = 2 * zf * zn / (zn - zf), M = new Float32Array(16), i;
      for (i = 0; i < 3; i++) { M[i * 4] = R[i] * X; M[i * 4 + 1] = Up[i] * f; M[i * 4 + 2] = -F[i] * Z; M[i * 4 + 3] = F[i]; }
      M[12] = -dot(R, E) * X; M[13] = -dot(Up, E) * f; M[14] = dot(F, E) * Z + ZW; M[15] = -dot(F, E);
      // pointer, on a plane through the middle of the shape
      var px = (o.ptr[0] - me.shift[0]) * dist / X, py = (o.ptr[1] - me.shift[1]) * dist / f;
      gl.uniformMatrix4fv(U.uVP, false, M);
      gl.uniform1f(U.uT, t); gl.uniform1f(U.uTime, o.time); gl.uniform1f(U.uTumble, o.still ? 0 : 1); gl.uniform1f(U.uPush, o.push);
      gl.uniform3f(U.uPtr, R[0] * px + Up[0] * py, v[3] + Up[1] * py, R[2] * px + Up[2] * py);
      gl.uniform3f(U.uShade, sh[0], sh[1], sh[2]); gl.uniform2f(U.uShift, me.shift[0], me.shift[1]);
      gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(U.uShadow, 1); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
      gl.uniform1i(U.uShadow, 0); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
    };
    this.ok = true;
  }

  window.KhayyamBlocks = { create: function (c) { var b = new Blocks(c); return b && b.ok ? b : null; }, stages: STAGES };
})();
