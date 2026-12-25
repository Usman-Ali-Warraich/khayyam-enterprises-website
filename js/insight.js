/* Home page, Khayyam Consultancy: data points rain down and pile up into a smooth landscape,
   with the same data drawn as two curves on the walls behind it. js/blocks.js calls draw() while "insight" is on screen. */
window.KhayyamInsight = function (gl, small) {
  "use strict";
  var A = 13, B = 11, ready = null;

  // three groups of data; their sizes shift slowly, so the landscape is always being worked out again
  var LAND = `
  uniform float uTime, uK; const float A = ${A}., B = ${B}.;
  vec4 hill(int i){ float t = uTime * .32;
    if (i == 0) return vec4(-5.2 + .7*sin(t*.7), -2.2 + .8*cos(t*.6), 2.9, 5.2 + 1.5*sin(t));
    if (i == 1) return vec4(4.6 + .8*cos(t*.5), 1.4 + .7*sin(t*.8), 3.2, 8.2 + 1.6*sin(t + 2.1));
    return vec4(-.6 + .6*sin(t*.9), 6. + .4*cos(t), 2.3, 3.2 + 1.2*sin(t + 4.2)); }
  float land(vec2 p){ float h = 0.; for (int i = 0; i < 3; i++) { vec4 g = hill(i); vec2 d = p - g.xy; h += g.w * exp(-dot(d, d) / (2. * g.z * g.z)); } return h; }
  float side(float x, bool other){ float h = 0.; for (int i = 0; i < 3; i++) { vec4 g = hill(i); float d = x - (other ? g.y : g.x); h += g.w * g.z * exp(-d * d / (2. * g.z * g.z)); } return h * .27; }
  vec3 tint(float h){ return mix(mix(vec3(.07,.33,.25), vec3(.20,.66,.49), smoothstep(0., 4.2, h)), vec3(.96,.76,.36), smoothstep(4., 9.2, h)); }`;
  var HEAD = "#version 300 es\n  precision highp float; precision highp int;";

  var LAND_V = HEAD + LAND + `
  layout(location=0) in vec2 q; uniform mat4 uVP; uniform vec2 uShift; out vec3 vP; out vec3 vN;
  void main(){ vec2 p = q * vec2(A, B); float h = land(p), e = .08; vP = vec3(p.x, h, p.y);
    vN = normalize(vec3(land(p - vec2(e, 0)) - land(p + vec2(e, 0)), 2. * e, land(p - vec2(0, e)) - land(p + vec2(0, e))));
    gl_Position = uVP * vec4(p.x, h * uK, p.y, 1.); gl_Position.xy += uShift * gl_Position.w; }`;
  var LAND_F = HEAD + LAND + `
  in vec3 vP, vN; out vec4 o;
  float line(float x){ float w = fwidth(x) * 1.1; return 1. - smoothstep(w * .5, w * 1.5, abs(fract(x - .5) - .5)); }
  void main(){ vec3 n = normalize(vN); float l = max(0., dot(n, normalize(vec3(-.55, .75, .4))));
    vec3 c = tint(vP.y) * (.50 + .66 * l); c += vec3(1., .95, .8) * .22 * pow(max(0., dot(n, normalize(vec3(-.1, .75, .75)))), 26.);
    float g = max(line(vP.x / 1.3), line(vP.z / 1.1)), k = line(vP.y / 1.25) * smoothstep(.5, .9, vP.y);
    c = mix(c, c * 1.35 + .05, g * .38); c = mix(c, vec3(.93, 1., .95), k * .42);
    vec2 r = abs(vP.xz) / vec2(A, B); float a = smoothstep(1., .86, max(r.x, r.y));
    o = vec4(c, a * smoothstep(.1, .6, uK)); }`;

  // the two curves standing on the far edges
  var WALL_V = HEAD + LAND + `
  layout(location=0) in vec2 q; uniform mat4 uVP; uniform vec2 uShift; uniform bool uSide; out float vH, vY, vS;
  void main(){ float s = q.x * (uSide ? B : A), h = side(s, uSide); vH = h; vY = q.y * h; vS = q.x; vec3 w = uSide ? vec3(-A - 1.2, vY * uK, s) : vec3(s, vY * uK, -B - 1.2);
    gl_Position = uVP * vec4(w, 1.); gl_Position.xy += uShift * gl_Position.w; }`;
  var WALL_F = HEAD + `
  uniform float uK; in float vH, vY, vS; out vec4 o;
  void main(){ float d = vH - vY, w = max(fwidth(vY), .001), e = smoothstep(w * 3.4, w * 2.2, d); float a = .10 + .16 * vY / max(vH, .1);
    o = vec4(mix(vec3(.36, .80, .63), vec3(.97, .80, .45), e), mix(a, 1., e) * smoothstep(1., .93, abs(vS)) * smoothstep(.1, .7, uK)); }`;

  // one point of data: it falls, rests on the landscape, then makes room for another
  var DOT_V = HEAD + LAND + `
  layout(location=0) in vec4 r; layout(location=1) in vec2 g; uniform mat4 uVP; uniform vec2 uShift; uniform float uPx, uF; out vec4 vC;
  void main(){ float u = fract(r.x + uTime * (.055 + .03 * r.y)); vec4 h = hill(int(r.z * 2.999)); vec2 p = h.xy + g * h.z * .95; float y = land(p), f = clamp(u / .3, 0., 1.);
    float top = y + mix(9. + 7. * r.w, .17, f * f); if (u > .3) top = y + .17; float in1 = smoothstep(0., .07, u), out1 = smoothstep(1., .93, u);
    vec2 b = abs(p) / vec2(A, B); float ok = step(max(b.x, b.y), .9); float s = (.36 + .20 * r.w) * out1 * ok * smoothstep(.55, 1., uK);
    vC = vec4(mix(vec3(1.), tint(y) * 1.25 + .16, .35 * step(.3, u)), in1);
    gl_Position = uVP * vec4(p.x, top * uK, p.y, 1.); gl_PointSize = s * uF * uPx * .5 / gl_Position.w; if (s < .01) gl_Position.z = 9e9; gl_Position.xy += uShift * gl_Position.w; }`;
  var DOT_F = HEAD + `
  in vec4 vC; out vec4 o;
  void main(){ vec2 c = gl_PointCoord * 2. - 1.; float d = dot(c, c); if (d > 1.) discard; vec3 n = vec3(c.x, -c.y, sqrt(1. - d)); float l = max(0., dot(n, normalize(vec3(-.5, .7, .55))));
    o = vec4(vC.rgb * (.50 + .55 * l) + pow(l, 24.) * .35, vC.a * smoothstep(1., .78, d)); }`;

  function program(v, f) {
    var P = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(P, s); });
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(P));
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
  function build() {
    var d = [], ix = [], w = [], dots = [], i, j, nx = small ? 70 : 130, ny = small ? 60 : 110, nw = 120, k;
    for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) d.push(i / nx * 2 - 1, j / ny * 2 - 1);
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { k = j * (nx + 1) + i; ix.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
    for (i = 0; i <= nw; i++) w.push(i / nw * 2 - 1, 0, i / nw * 2 - 1, 1);
    for (i = 0; i < (small ? 260 : 620); i++) { var a = Math.random() * 6.2832, q = Math.sqrt(-2 * Math.log(1 - Math.random() * 0.97)); dots.push(Math.random(), Math.random(), Math.random(), Math.random(), Math.cos(a) * q, Math.sin(a) * q); }
    ready = { land: program(LAND_V, LAND_F), wall: program(WALL_V, WALL_F), dot: program(DOT_V, DOT_F), mesh: object(d, [2], ix), strip: object(w, [2]), dots: object(dots, [4, 2]) };
  }
  function draw(o) {
    if (!ready) build();
    var k = Math.max(0, Math.min(1, (o.k - 0.35) / 0.65)); if (!k) return; k = k * k * (3 - 2 * k);
    function use(p) {
      gl.useProgram(p.P); var U = p.U; gl.uniformMatrix4fv(U.uVP, false, o.vp); gl.uniform2f(U.uShift, o.shift[0], o.shift[1]); gl.uniform1f(U.uK, k);
      if (U.uTime) gl.uniform1f(U.uTime, o.still ? 30 : o.time); if (U.uPx) gl.uniform1f(U.uPx, o.px); if (U.uF) gl.uniform1f(U.uF, o.f); return U;
    }
    gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false); var U = use(ready.wall); gl.bindVertexArray(ready.strip.v);
    [0, 1].forEach(function (s) { gl.uniform1i(U.uSide, s); gl.drawArrays(gl.TRIANGLE_STRIP, 0, ready.strip.n); });
    gl.depthMask(true); use(ready.land); gl.bindVertexArray(ready.mesh.v); gl.drawElements(gl.TRIANGLES, ready.mesh.n, gl.UNSIGNED_INT, 0);
    use(ready.dot); gl.bindVertexArray(ready.dots.v); gl.drawArrays(gl.POINTS, 0, ready.dots.n);
    gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  }
  return { draw: draw };
};
