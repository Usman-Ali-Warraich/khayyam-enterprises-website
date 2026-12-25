/* Khayyam Trader: sacks of flour and a heap of powder with more pouring on to it.
   Drawn into the same picture as the blocks; js/blocks.js calls draw() while the "flour" scene is on screen. */
window.KhayyamFlour = function (gl, small) {
  "use strict";
  var H = 7.6, R = 10.2, AT = [6.2, 2.6], ready = null;

  var NOISE = `
  float hash(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
  var HEAP = `
  const float H = ${H.toFixed(1)}, R = ${R.toFixed(1)}; const vec2 AT = vec2(${AT[0].toFixed(1)}, ${AT[1].toFixed(1)});
  float heap(vec2 d){ // height of the heap, d from its middle
    float a = atan(d.y, d.x), q = length(d) / (R * (1. + .05 * sin(a * 3. + 1.) + .035 * sin(a * 7.)));
    float s = max(0., 1. - q), h = H * (pow(s, 1.22) - .05 * exp(-q * q * 160.)); // a small dent where the flour lands
    h += .16 * sin(a * 9. + q * 7.) * s * q * 1.6 + .10 * sin(a * 17. - q * 11.) * s * q; // little slides down the sides
    return max(0., h);
  }`;

  var MESH_V = `#version 300 es
  precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec2 t;
  uniform mat4 uVP; uniform vec2 uShift; uniform bool uShadow; uniform float uK; out vec3 vP, vN, vC; out vec2 vT;
  void main(){ vec3 w = p; float k = clamp(uK * 1.5 - .35 - p.x * .012, 0., 1.); k = k*k*(3.-2.*k); w.y *= k; w.xz = mix(vec2(-6., -2.), w.xz, .4 + .6 * k); vP = p; vN = n; vC = c; vT = t;
    if (uShadow) { w.xz += vec2(.55, -.42) * w.y; w.y = 0.; } gl_Position = uVP * vec4(w, 1.); gl_Position.xy += uShift * gl_Position.w; }`;
  var MESH_F = `#version 300 es
  precision highp float; in vec3 vP, vN, vC; in vec2 vT; uniform bool uShadow; uniform vec3 uShade; uniform float uK; uniform sampler2D uTex; out vec4 o;${NOISE}
  void main(){ if (uK < .25) discard; if (uShadow) { o = vec4(uShade, 1.); return; }
    vec3 n = normalize(vN); float l = dot(n, normalize(vec3(-.45, .8, .5))), sky = .5 + .5 * n.y;
    float weave = sin(vP.x * 26.) * sin(vP.y * 26. + vP.z * 26.), cloth = vn(vP * 2.2) * .6 + vn(vP * 6.) * .4;
    vec3 c = vC; if (vT.x > 0.) c = mix(c, vec3(.13, .27, .42), texture(uTex, vT).a * .92);
    c *= .52 + .36 * max(0., l * .75 + .25) + .20 * sky; c *= .965 + .05 * cloth + .018 * weave; c *= mix(.72, 1., smoothstep(0., 1.6, vP.y));
    o = vec4(c, 1.); }`;

  var HEAP_V = `#version 300 es
  precision highp float; layout(location=0) in vec2 d; uniform mat4 uVP; uniform vec2 uShift; uniform bool uShadow; uniform float uK; out vec3 vP; out float vQ;${HEAP}
  void main(){ float k = clamp(uK * 1.4 - .4, 0., 1.); k = k*k*(3.-2.*k); vec2 e = d * R * mix(.35, 1., k); float h = heap(d * R) * k; vec3 w = vec3(AT.x + e.x, h, AT.y + e.y);
    vP = vec3(d.x * R, h, d.y * R); vQ = length(d);
    if (uShadow) { w.xz += vec2(.55, -.42) * w.y; w.y = 0.; } gl_Position = uVP * vec4(w, 1.); gl_Position.xy += uShift * gl_Position.w; }`;
  var HEAP_F = `#version 300 es
  precision highp float; in vec3 vP; in float vQ; uniform bool uShadow; uniform vec3 uShade; uniform float uK, uTime; out vec4 o;${NOISE}${HEAP}
  void main(){ if (uK < .3) discard;
    float edge = vn(vP * 1.3) * .10 + vn(vP * 5.) * .07;
    if (uShadow) { if (vP.y < .05) discard; o = vec4(uShade, 1.); return; }
    vec2 d = vP.xz; float e = .09;
    vec3 n = normalize(vec3(heap(d - vec2(e, 0)) - heap(d + vec2(e, 0)), 2. * e, heap(d - vec2(0, e)) - heap(d + vec2(0, e))));
    // powder: fine grain and small soft lumps, no hard shapes
    float g1 = vn(vP * 3.1), g2 = vn(vP * 9.), g3 = hash(floor(vP * 34.));
    n = normalize(n + .30 * (vec3(vn(vP * 4. + 7.), 0., vn(vP * 4. + 31.)) - vec3(.5, 0., .5)) + .16 * (vec3(vn(vP * 13. + 3.), 0., vn(vP * 13. + 57.)) - vec3(.5, 0., .5)));
    float l = dot(n, normalize(vec3(-.62, .62, .48))) * .5 + .5; // wrapped light: flour glows a little in its own shade
    vec3 c = mix(vec3(.78, .70, .58), vec3(1., .995, .975), smoothstep(.18, .86, l));
    c *= .965 + .03 * g1 + .02 * g2 + .018 * g3; c *= mix(.93, 1., smoothstep(0., 1.4, vP.y));
    float a = smoothstep(1.0, .90, vQ + edge - .06); // the rim thins out into dust
    float dust = step(.80 + (vQ - .9) * .75, hash(floor(vP * 15.))) * smoothstep(1.28, .95, vQ) * .8;
    o = vec4(c, max(a, dust)); }`;

  // every grain has its own four random numbers; kind says what it does
  var DUST_V = `#version 300 es
  precision highp float; layout(location=0) in vec4 r; layout(location=1) in float kind; uniform mat4 uVP; uniform vec2 uShift; uniform float uTime, uPx, uK, uF; out float vA; out float vS;${HEAP}
  void main(){
    vec3 w; float size, a = r.y * 6.2832; float k = clamp(uK * 1.6 - .6, 0., 1.);
    if (kind < .5) { // the stream
      float u = fract(r.x + uTime * (.52 + .06 * r.z)), y = mix(24., H * .97, u * (.45 + .55 * u)), spread = mix(.62, .30, u) * (1. + .25 * sin(uTime * 1.7 + u * 5.));
      float q = sqrt(r.z) * spread; w = vec3(AT.x + cos(a) * q + .12 * sin(uTime * 2.1 + y * .5), y, AT.y + sin(a) * q);
      size = r.w > .9 ? .85 : .10 + .16 * r.w; vA = r.w > .9 ? .16 : .75; vA *= smoothstep(1., .96, u);
    } else if (kind < 1.5) { // grains running down the sides
      float u = fract(r.x + uTime * (.16 + .16 * r.z)), q = .02 + .80 * u * (.4 + .6 * r.w); vec2 d = vec2(cos(a), sin(a)) * q * R;
      w = vec3(AT.x + d.x, heap(d) + .05 + .5 * exp(-u * 9.) * abs(sin(u * 40.)) * r.w, AT.y + d.y); size = .09 + .10 * r.w; vA = .8 * (1. - u) * smoothstep(0., .05, u);
    } else { // fine dust hanging in the air
      float u = fract(r.x + uTime * .11), q = .4 + u * (3.5 + 4. * r.z); w = vec3(AT.x + cos(a + u) * q, H * (.96 - .25 * r.w) - u * u * 3. * r.z + u * (1.8 + 1.4 * r.w), AT.y + sin(a + u) * q);
      size = 1.0 + u * 3.6; vA = .13 * smoothstep(0., .12, u) * (1. - u) * (1. - u);
    }
    vA *= k; vS = size; gl_Position = uVP * vec4(w, 1.); gl_PointSize = max(1., size * uF * uPx * .5 / gl_Position.w); gl_Position.xy += uShift * gl_Position.w; }`;
  var DUST_F = `#version 300 es
  precision mediump float; in float vA, vS; out vec4 o;
  void main(){ vec2 c = gl_PointCoord * 2. - 1.; float d = dot(c, c); if (d > 1.) discard; o = vec4(vec3(1., .992, .97) * (.95 + .05 * -c.x), vA * (1. - d) * (vS > .5 ? 1. - d : 1.4)); }`;

  function program(v, f) {
    var P = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(P, s); });
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(P)); return null; }
    var U = {}, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var u = gl.getActiveUniform(P, i).name; U[u] = gl.getUniformLocation(P, u); }
    return { P: P, U: U };
  }
  function object(data, sizes, index) {
    var v = gl.createVertexArray(), stride = sizes.reduce(function (a, b) { return a + b; }, 0) * 4, at = 0; gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    sizes.forEach(function (s, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, stride, at); at += s * 4; });
    if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW); }
    return { v: v, n: index ? index.length : data.length / (stride / 4) };
  }

  /* ----- sacks: smooth cloth, tied or open ----- */
  var CLOTH = [0.98, 0.93, 0.82], STRIPE = [0.30, 0.50, 0.68], FLOUR = [1.06, 1.05, 1.03];
  function sacks() {
    var data = [], index = [];
    // point(u, v) gives [x, y, z, colour, tx, ty]; u goes round, v goes along
    function skin(nu, nv, point) {
      var base = data.length / 11, P = [], i, j;
      for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) P.push(point(i / nu, j / nv));
      for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) {
        var a = P[j * (nu + 1) + (i + 1) % nu], b = P[j * (nu + 1) + (i + nu - 1) % nu], c = P[Math.min(nv, j + 1) * (nu + 1) + i], d = P[Math.max(0, j - 1) * (nu + 1) + i], p = P[j * (nu + 1) + i];
        var e = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], f = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
        var n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(n[0], n[1], n[2]) || 1, g = p[6] || 1;
        data.push(p[0], p[1], p[2], n[0] / L * g, n[1] / L * g, n[2] / L * g, p[3][0], p[3][1], p[3][2], p[4] || 0, p[5] || 0);
        if (i < nu && j < nv) { var q = base + j * (nu + 1) + i; index.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
      }
    }
    function pw(x, e) { return Math.sign(x) * Math.pow(Math.abs(x), e); }
    function lying(cx, cy, cz, turn, seed) {
      var co = Math.cos(turn), si = Math.sin(turn);
      skin(64, 60, function (u, v) {
        var a = u * 6.28318, s = v * 2 - 1, end = 1 - Math.pow(Math.abs(s), 5), pinch = 0.14 + 0.86 * Math.pow(Math.max(0, end), 0.55), flat = 1 + 0.10 * Math.pow(Math.abs(s), 3);
        var fold = 1 + 0.030 * Math.sin(a * 6 + seed) * Math.pow(Math.abs(s), 2) + 0.018 * Math.sin(a * 3 + s * 7 + seed * 2);
        var x = s * 4.3, y = pw(Math.sin(a), 0.72) * 1.62 * pinch * fold, z = pw(Math.cos(a), 0.62) * 2.45 * flat * (0.72 + 0.28 * pinch) * fold;
        y -= 0.16 * (1 - s * s) * (y > 0 ? 1 : 0); // sags a little under its own weight
        var front = Math.cos(a) > 0 && Math.abs(Math.sin(a)) < 0.93, tx = 0, ty = 0;
        if (front) { tx = (x + 2.5) / 5; ty = 0.5 - y / 2.7; if (tx <= 0.001 || tx >= 1 || ty <= 0 || ty >= 1) tx = ty = 0; }
        return [cx + x * co + z * si, cy + y, cz - x * si + z * co, Math.abs(Math.abs(s) - 0.80) < 0.045 ? STRIPE : CLOTH, tx, ty, -1];
      });
    }
    lying(-11, 1.55, -5.2, 0.05, 1); lying(-2.1, 1.55, -5.6, -0.04, 2); lying(-6.6, 4.35, -5.4, 0.02, 3); lying(-6.3, 7.15, -5.5, -0.05, 4);
    // an open sack, standing, with its edge rolled back and flour inside
    var X = -6.6, Z = 2.4;
    function ring(a, w, d) { return [pw(Math.cos(a), 0.62) * w, pw(Math.sin(a), 0.62) * d]; }
    skin(72, 56, function (u, v) {
      var a = u * 6.28318, h = 5.6, y, w;
      if (v < 0.8) { var t = v / 0.8; y = t * h; w = 1 - 0.20 * Math.pow(1 - t, 6) + 0.10 * Math.sin(t * 3.1) - 0.05 * t + 0.02 * Math.sin(a * 5 + t * 6) + 0.014 * Math.sin(a * 9 - t * 9); }
      else { var o = (v - 0.8) / 0.2 * 4.4; y = h + 0.02 + Math.sin(o) * 0.34; w = 0.95 + 0.115 * (1 - Math.cos(o)) * 1.0; } // the rolled edge
      var p = ring(a, 2.75 * w, 2.05 * w), front = v < 0.8 && Math.sin(a) > 0.25, tx = front ? (p[0] + 2.1) / 4.2 : 0, ty = front ? 1.62 - y / 2.35 : 0;
      if (tx <= 0.001 || tx >= 1 || ty <= 0 || ty >= 1) tx = ty = 0;
      return [X + p[0], y, Z + p[1], v < 0.8 && (Math.abs(y - 0.9) < 0.11 || Math.abs(y - 4.75) < 0.11) ? STRIPE : CLOTH, tx, ty, -1];
    });
    skin(48, 14, function (u, v) { var a = u * 6.28318, p = ring(a, 2.62 * (1 - v), 1.95 * (1 - v)); return [X + p[0], 5.35 + 1.0 * Math.sqrt(v) + 0.10 * Math.sin(a * 4 + v * 5) * (1 - v), Z + p[1], FLOUR, 0, 0, -1]; });
    return object(data, [3, 3, 3, 2], index);
  }

  function label() {
    var c = document.createElement("canvas"); c.width = 512; c.height = 256; var x = c.getContext("2d"), t = gl.createTexture();
    x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#000"; x.font = "800 132px 'Mona Sans', Arial, sans-serif"; try { x.fontStretch = "expanded"; } catch (e) {}
    x.fillText("FLOUR", 256, 138, 440);
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }

  function build() {
    var i, j, d = [], ix = [], na = small ? 90 : 150, nr = small ? 44 : 76;
    for (j = 0; j <= nr; j++) for (i = 0; i <= na; i++) { var q = Math.pow(j / nr, 1.15) * 1.28, a = i / na * 6.28318; d.push(Math.cos(a) * q, Math.sin(a) * q); }
    for (j = 0; j < nr; j++) for (i = 0; i < na; i++) { var k = j * (na + 1) + i; ix.push(k, k + 1, k + na + 1, k + 1, k + na + 2, k + na + 1); }
    var dust = [], n = small ? [2200, 500, 60] : [7000, 1500, 110];
    n.forEach(function (c, kind) { for (i = 0; i < c; i++) dust.push(Math.random(), Math.random(), Math.random(), Math.random(), kind); });
    ready = { mesh: program(MESH_V, MESH_F), heap: program(HEAP_V, HEAP_F), dust: program(DUST_V, DUST_F), sacks: sacks(), hill: object(d, [2], ix), grains: object(dust, [4, 1]), tex: label() };
    if (document.fonts) document.fonts.load("800 40px 'Mona Sans'").then(function () { ready.tex = label(); });
  }

  function draw(o) {
    if (!ready) build();
    function use(p, shadow) {
      gl.useProgram(p.P); var U = p.U; gl.uniformMatrix4fv(U.uVP, false, o.vp); gl.uniform2f(U.uShift, o.shift[0], o.shift[1]); gl.uniform1f(U.uK, o.k);
      if (U.uShadow) gl.uniform1i(U.uShadow, shadow ? 1 : 0); if (U.uShade) gl.uniform3f(U.uShade, o.shade[0], o.shade[1], o.shade[2]);
      if (U.uTime) gl.uniform1f(U.uTime, o.still ? 40 : o.time); if (U.uPx) gl.uniform1f(U.uPx, o.px); if (U.uF) gl.uniform1f(U.uF, o.f);
    }
    function mesh(m) { gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
    gl.disable(gl.CULL_FACE); gl.bindTexture(gl.TEXTURE_2D, ready.tex);
    gl.depthMask(false); use(ready.heap, true); mesh(ready.hill); use(ready.mesh, true); mesh(ready.sacks); gl.depthMask(true);
    use(ready.mesh, false); mesh(ready.sacks);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    use(ready.heap, false); mesh(ready.hill);
    gl.depthMask(false); use(ready.dust); gl.bindVertexArray(ready.grains.v); gl.drawArrays(gl.POINTS, 0, ready.grains.n);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  }
  return { draw: draw };
};
