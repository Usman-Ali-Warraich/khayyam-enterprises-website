/* Scenes for Khayyam Consultancy. "insight": data points rain down and pile up into a smooth landscape,
   with the same data drawn as two curves on the walls behind it.
   "net": a neural network at work, signals running from left to right. js/blocks.js calls draw() while one is on screen. */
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

  // the two curves stand on whichever edges are far from the camera, and fade while they change sides
  var WALL_V = HEAD + LAND + `
  layout(location=0) in vec2 q; uniform mat4 uVP; uniform vec2 uShift; uniform bool uSide; uniform float uFar; out float vH, vY, vS;
  void main(){ float s = q.x * (uSide ? B : A), h = side(s, uSide); vH = h; vY = q.y * h; vS = q.x; vec3 w = uSide ? vec3(uFar * (A + 1.2), vY * uK, s) : vec3(s, vY * uK, uFar * (B + 1.2));
    gl_Position = uVP * vec4(w, 1.); gl_Position.xy += uShift * gl_Position.w; }`;
  var WALL_F = HEAD + `
  uniform float uK, uClear; in float vH, vY, vS; out vec4 o;
  void main(){ float d = vH - vY, w = max(fwidth(vY), .001), e = smoothstep(w * 3.4, w * 2.2, d); float a = .10 + .16 * vY / max(vH, .1);
    o = vec4(mix(vec3(.36, .80, .63), vec3(.97, .80, .45), e), mix(a, 1., e) * uClear * smoothstep(1., .93, abs(vS)) * smoothstep(.1, .7, uK)); }`;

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
  /* ----- the neural network ----- */
  var BEAT = `
  float beat(float x, float t){ float w = fract(t * .2) * 46. - 23.; return exp(-pow((x - w) / 2.6, 2.)); }`; // the wave that runs through the network
  var EDGE_V = HEAD + BEAT + `
  layout(location=0) in vec2 q; layout(location=1) in vec3 a; layout(location=2) in vec3 b; layout(location=3) in vec2 w;
  uniform mat4 uVP; uniform vec2 uShift; uniform float uTime, uK, uRatio; out vec2 vQ; out vec2 vW; out float vB;
  void main(){ float e = q.x, c = e * e * (3. - 2. * e); vec3 p = vec3(mix(a.x, b.x, e), mix(a.yz, b.yz, c)), n = vec3(mix(a.x, b.x, e + .02), mix(a.yz, b.yz, c + .02 * 6. * e * (1. - e)));
    vec4 P = uVP * vec4(p.x, p.y * uK, p.z, 1.), Q = uVP * vec4(n.x, n.y * uK, n.z, 1.); vec2 d = normalize((Q.xy / Q.w - P.xy / P.w) * vec2(uRatio, 1.) + 1e-5);
    P.xy += vec2(-d.y / uRatio, d.x) * q.y * mix(.045, .17, w.x) * 2.7; vB = beat(p.x, uTime + w.y * .5); vQ = q; vW = w; gl_Position = P; gl_Position.xy += uShift * P.w; }`;
  var EDGE_F = HEAD + `
  uniform float uK, uTime; in vec2 vQ, vW; in float vB; out vec4 o;
  void main(){ float s = 1. - abs(vQ.y), run = pow(max(0., 1. - abs(fract(vQ.x - uTime * (.28 + .2 * vW.y) + vW.y * 7.) - .5) * 5.), 2.); vec3 c = mix(vec3(.22, .56, .43), vec3(.96, .74, .36), smoothstep(.6, .8, vW.x));
    o = vec4(c * (.7 + .5 * run + .7 * vB), smoothstep(0., .6, s) * (.22 + .5 * vW.x * vW.x + .5 * run + .5 * vB) * smoothstep(.3, 1., uK)); }`;
  var NODE_V = HEAD + BEAT + `
  layout(location=0) in vec3 p; layout(location=1) in vec4 c; uniform mat4 uVP; uniform vec2 uShift; uniform float uTime, uK, uPx, uF, uHalo; out vec3 vC; out float vB;
  void main(){ vB = beat(p.x, uTime); vC = c.rgb; gl_Position = uVP * vec4(p.x, p.y * uK, p.z, 1.); gl_PointSize = c.a * (1. + .16 * vB) * mix(2., 4.6, uHalo) * smoothstep(.35, 1., uK) * uF * uPx * .5 / gl_Position.w; gl_Position.xy += uShift * gl_Position.w; }`;
  var NODE_F = HEAD + `
  uniform float uHalo; in vec3 vC; in float vB; out vec4 o;
  void main(){ vec2 c = gl_PointCoord * 2. - 1.; float d = dot(c, c); if (d > 1.) discard;
    if (uHalo > .5) { o = vec4(vC, pow(1. - d, 2.5) * (.10 + .5 * vB)); return; }
    vec3 n = vec3(c.x, -c.y, sqrt(1. - d)); float l = max(0., dot(n, normalize(vec3(-.5, .7, .6)))); vec3 k = vC * (.34 + .72 * l) + vC * vB * .3 + pow(l, 30.) * .6 + pow(1. - n.z, 3.) * .18; o = vec4(k, smoothstep(1., .93, d)); }`;
  var FLOOR_V = HEAD + BEAT + `
  layout(location=0) in vec2 q; uniform mat4 uVP; uniform vec2 uShift; uniform float uTime, uK, uPx, uF; out float vB; out float vA;
  void main(){ vec2 p = q * vec2(24., 14.); vB = beat(p.x + .12 * p.y, uTime); float h = .25 * sin(p.x * .5 + uTime) * cos(p.y * .45) + vB * 1.5 - .4; gl_Position = uVP * vec4(p.x, h, p.y, 1.); gl_PointSize = (.2 + .16 * vB) * uF * uPx * .5 / gl_Position.w; vA = smoothstep(1., .55, max(abs(q.x), abs(q.y))) * uK; gl_Position.xy += uShift * gl_Position.w; }`;
  var FLOOR_F = HEAD + `
  in float vB, vA; out vec4 o; void main(){ vec2 c = gl_PointCoord * 2. - 1.; if (dot(c, c) > 1.) discard; o = vec4(mix(vec3(.22, .56, .43), vec3(.96, .74, .36), vB), vA * (.45 + .5 * vB)); }`;
  var web = null;
  function weave() {
    var L = [[-15, 5, 3.6], [-5, 7, 2.75], [5, 7, 2.75], [15, 3, 4.6]], r = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(4021), at, nodes = [], edges = [], floor = [], i, j;
    at = L.map(function (l) { var o = []; for (var q = 0; q < l[1]; q++) o.push([l[0], 10.4 + (q - (l[1] - 1) / 2) * l[2], ((q % 2) - 0.5) * 4.4]); return o; });
    at.forEach(function (l, n) { var c = [[0.55, 0.76, 0.92], [0.90, 0.96, 0.93], [0.90, 0.96, 0.93], [0.96, 0.72, 0.32]][n]; l.forEach(function (p) { nodes.push(p[0], p[1], p[2], c[0], c[1], c[2], n === 3 ? 1.5 : 1.1); }); });
    for (i = 0; i < 3; i++) at[i].forEach(function (a) { at[i + 1].forEach(function (b) {
      var w = r(), v = r(), n = 16; for (j = 0; j < n; j++) [[j, -1], [j + 1, -1], [j, 1], [j, 1], [j + 1, -1], [j + 1, 1]].forEach(function (k) { edges.push(k[0] / n, k[1], a[0], a[1], a[2], b[0], b[1], b[2], w, v); });
    }); });
    for (i = 0; i <= 64; i++) for (j = 0; j <= 30; j++) floor.push(i / 32 - 1, j / 15 - 1);
    web = { edge: program(EDGE_V, EDGE_F), node: program(NODE_V, NODE_F), floor: program(FLOOR_V, FLOOR_F), edges: object(edges, [2, 3, 3, 2]), nodes: object(nodes, [3, 4]), dots: object(floor, [2]) };
  }
  function net(o) {
    var k = Math.max(0, Math.min(1, (o.k - 0.35) / 0.65)); if (!k) return; if (!web) weave(); k = k * k * (3 - 2 * k);
    function use(p) {
      gl.useProgram(p.P); var U = p.U; gl.uniformMatrix4fv(U.uVP, false, o.vp); gl.uniform2f(U.uShift, o.shift[0], o.shift[1]); gl.uniform1f(U.uK, k); if (U.uTime) gl.uniform1f(U.uTime, o.still ? 2.9 : o.time);
      if (U.uPx) gl.uniform1f(U.uPx, o.px); if (U.uF) gl.uniform1f(U.uF, o.f); if (U.uRatio) gl.uniform1f(U.uRatio, gl.canvas.width / gl.canvas.height); return U;
    }
    gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    use(web.floor); gl.bindVertexArray(web.dots.v); gl.drawArrays(gl.POINTS, 0, web.dots.n);
    use(web.edge); gl.bindVertexArray(web.edges.v); gl.drawArrays(gl.TRIANGLES, 0, web.edges.n);
    var U = use(web.node); gl.bindVertexArray(web.nodes.v); gl.uniform1f(U.uHalo, 1); gl.drawArrays(gl.POINTS, 0, web.nodes.n);
    gl.depthMask(true); gl.uniform1f(U.uHalo, 0); gl.drawArrays(gl.POINTS, 0, web.nodes.n); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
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
    [0, 1].forEach(function (s) { var d = o.from[1 - s]; gl.uniform1i(U.uSide, s); gl.uniform1f(U.uFar, d > 0 ? -1 : 1); gl.uniform1f(U.uClear, Math.max(0, Math.min(1, (Math.abs(d) - 0.06) / 0.3))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, ready.strip.n); });
    gl.depthMask(true); use(ready.land); gl.bindVertexArray(ready.mesh.v); gl.drawElements(gl.TRIANGLES, ready.mesh.n, gl.UNSIGNED_INT, 0);
    use(ready.dot); gl.bindVertexArray(ready.dots.v); gl.drawArrays(gl.POINTS, 0, ready.dots.n);
    gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  }

  /* ----- streams of data between the logo and the sectors, both ways ----- */
  var LINK_V = HEAD + `
  layout(location=0) in vec3 e; layout(location=1) in vec3 r; uniform mat4 uVP; uniform vec2 uShift; uniform float uTime, uK, uPx, uF; out vec4 vC;
  void main(){ bool go = r.z > .5; float u = go ? fract(r.x + uTime * (.10 + .05 * r.y)) : r.x; if (go && r.y > .5) u = 1. - u;
    vec3 p = mix(vec3(0., 8., -3.), e, u); p.y += 4. * u * (1. - u) * 5.5; if (go) p += vec3(sin(r.x * 60.), cos(r.x * 47.), sin(r.x * 83.)) * .28 * sin(u * 3.1416);
    vC = go ? vec4(r.y > .5 ? vec3(.98, .78, .38) : vec3(.86, .97, .92), smoothstep(0., .1, u) * smoothstep(1., .9, u)) : vec4(.32, .72, .56, .75); vC.a *= smoothstep(.7, 1., uK);
    gl_Position = uVP * vec4(p, 1.); gl_PointSize = (go ? .52 : .16) * uF * uPx * .5 / gl_Position.w; gl_Position.xy += uShift * gl_Position.w; }`;
  var wire = null;
  function links(o) {
    if (!wire) {
      var d = [], i; o.spots.forEach(function (p) { for (i = 0; i <= 90; i++) d.push(p[0], 3.4, p[2], i / 90, 0, 0); for (i = 0; i < 22; i++) d.push(p[0], 3.4, p[2], Math.random(), Math.random(), 1); });
      wire = { p: program(LINK_V, DOT_F), v: object(d, [3, 3]) };
    }
    var U = wire.p.U; gl.useProgram(wire.p.P); gl.uniformMatrix4fv(U.uVP, false, o.vp); gl.uniform2f(U.uShift, o.shift[0], o.shift[1]); gl.uniform1f(U.uK, o.k); gl.uniform1f(U.uTime, o.still ? 4 : o.time); gl.uniform1f(U.uPx, o.px); gl.uniform1f(U.uF, o.f);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(wire.v.v); gl.drawArrays(gl.POINTS, 0, wire.v.n); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  return { draw: draw, net: net, links: links };
};
