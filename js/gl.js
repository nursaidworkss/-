/* =========================================================
   Маленький 3D-движок на WebGL2, без библиотек.
   Умеет ровно то, что нужно planka_uz:
   - tubes()   планка: глянцевые валики с лентой
   - kolodka() ряд пятиугольных колодок внахлёст
   - quadro()  ленты в золотистой рамке
   У каждого изделия есть параметр сборки a: 0 = разобрано, 1 = собрано.
   ========================================================= */
(function () {
  "use strict";
  const { PI, sin, cos, min, max, abs, hypot, pow, sign, floor } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const outExpo = (t) => (t >= 1 ? 1 : 1 - pow(2, -10 * t));
  const outBack = (t) => { const c = 1.2; return 1 + (c + 1) * pow(t - 1, 3) + c * pow(t - 1, 2); };
  const inOut = (t) => (t < .5 ? 4 * t * t * t : 1 - pow(-2 * t + 2, 3) / 2);

  /* ---------- Матрицы 4×4 (по столбцам) ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const Sc = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  const RX = (a) => { const c = cos(a), s = sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const RY = (a) => { const c = cos(a), s = sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const RZ = (a) => { const c = cos(a), s = sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  const chain = (...m) => m.reduce(mul);
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };

  /* ---------- Геометрия: массив [x,y,z, nx,ny,nz, u,v] ---------- */
  function grid(nu, nv, fn) {
    const v = [], P = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(fn(i / nu, j / nv));
    const at = (i, j) => P[j * (nu + 1) + i];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); v.push(...a, ...b, ...c, ...a, ...c, ...d); }
    return v;
  }
  // планка вдоль X: в сечении полукруг. Лента на выпуклой стороне, сзади плоскость под крепление (v = 0.5 смотрит на зрителя)
  function tube() {
    return grid(1, 40, (u, k) => { const v = .25 + k * .5, t = v * 2 * PI, y = -sin(t - PI), z = cos(t - PI); return [u - .5, y, z - .5, 0, y, z, u, v]; });
  }
  function capDisc() {
const o = [], N = 32; for (let i = 0; i < N; i++) { const a = i / N * PI - PI / 2, b = (i + 1) / N * PI - PI / 2; o.push(0, 0, -.5, 1, 0, 0, .5, .5, 0, sin(a), cos(a) - .5, 1, 0, 0, .5, .5, 0, sin(b), cos(b) - .5, 1, 0, 0, .5, .5); } return o;
  }
  // тело вращения вокруг Z по профилю [r, z]
  function lathe(p, n = 40) {
    const nr = p.map((_, i) => { const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], dr = b[0] - a[0], dz = b[1] - a[1], l = hypot(dr, dz) || 1; return [-dz / l * -1, -dr / l]; });
    return grid(n, p.length - 1, (u, v) => { const i = Math.round(v * (p.length - 1)), a = u * 2 * PI, r = p[i][0]; return [cos(a) * r, sin(a) * r, p[i][1], cos(a) * nr[i][0], sin(a) * nr[i][0], nr[i][1], u, v]; });
  }
  function torus(R, r, n = 36, m = 14) {
    return grid(n, m, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, k = R + r * cos(b); return [cos(a) * k, sin(a) * k, r * sin(b), cos(a) * cos(b), sin(a) * cos(b), sin(b), u, v]; });
  }
  function box(w, h, d) {
    const o = [], q = (a, b, c, e, n) => { const f = (p, u, v) => [...p, ...n, u, v]; o.push(...f(a, 0, 0), ...f(b, 1, 0), ...f(c, 1, 1), ...f(a, 0, 0), ...f(c, 1, 1), ...f(e, 0, 1)); };
    const x = w / 2, y = h / 2, z = d / 2;
    q([-x, y, z], [x, y, z], [x, -y, z], [-x, -y, z], [0, 0, 1]); q([-x, y, -z], [x, y, -z], [x, -y, -z], [-x, -y, -z], [0, 0, -1]);
    q([-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z], [0, 1, 0]); q([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [0, -1, 0]);
    q([x, y, z], [x, y, -z], [x, -y, -z], [x, -y, z], [1, 0, 0]); q([-x, y, z], [-x, y, -z], [-x, -y, -z], [-x, -y, z], [-1, 0, 0]);
    return o;
  }
  // лента, обёрнутая вокруг пластины: профиль-суперэллипс, вытянутый по X
  function pad(w, h, d) {
    const n = 5, sp = (x) => sign(x) * pow(abs(x), 2 / n);
    const side = grid(1, 72, (u, v) => {
      const t = v * 2 * PI - PI, cy = -sin(t), cz = cos(t), y = sp(cy) * h / 2, z = sp(cz) * d / 2;
      let ny = sign(cy) * pow(abs(y / (h / 2)), n - 1) / (h / 2), nz = sign(cz) * pow(abs(z / (d / 2)), n - 1) / (d / 2); const l = hypot(ny, nz) || 1;
      return [(u - .5) * w, y, z, 0, ny / l, nz / l, u, .5 - (y / h) * .4];
    });
    return side;
  }
  // полоса ткани с толщиной; u считается поперёк ленты, v вдоль
  function strip(poly, slope, z0, th) {
    const o = [], uv = ([x, y]) => [clamp(x + slope * y, .004, .996), -y * .62];
    const P = (p, z, n) => [p[0], p[1], z, ...n, ...uv(p)];
    for (let i = 1; i < poly.length - 1; i++) o.push(...P(poly[0], z0 + th, [0, 0, 1]), ...P(poly[i], z0 + th, [0, 0, 1]), ...P(poly[i + 1], z0 + th, [0, 0, 1]), ...P(poly[0], z0, [0, 0, -1]), ...P(poly[i], z0, [0, 0, -1]), ...P(poly[i + 1], z0, [0, 0, -1]));
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / -l, (b[0] - a[0]) / l, 0];
      o.push(...P(a, z0, n), ...P(b, z0, n), ...P(b, z0 + th, n), ...P(a, z0, n), ...P(b, z0 + th, n), ...P(a, z0 + th, n));
    }
    return o;
  }

  /* ---------- Шейдеры ---------- */
  const VS = `#version 300 es
  in vec3 aP; in vec3 aN; in vec2 aU; uniform mat4 uVP, uM; out vec3 vP, vN, vL; out vec2 vU;
  void main(){ vec4 w = uM*vec4(aP,1.); vP=w.xyz; vL=aP; mat3 m=mat3(uM);
    vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); vN=m*(aN/s); vU=aU; gl_Position=uVP*w; }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vP, vN, vL; in vec2 vU; out vec4 o;
  uniform sampler2D uT; uniform vec3 uC, uBg; uniform int uK; uniform vec4 uS; uniform float uA;
  // студийный свет: верхний софтбокс, узкий контровой и отсвет фона
  vec3 env(vec3 d, float r){
    float s = mix(.05,.42,r);
    float key = smoothstep(.62-s,.62+s,d.y)*smoothstep(1.02,.90-s,d.y+.02)*smoothstep(-.35-s,.05,d.z);
    key *= .72+.28*smoothstep(-.1,.1,sin(d.x*5.+.6));
    float rim = smoothstep(.10+s,0.,abs(d.y+.52))*.35*smoothstep(-.5,.3,d.z);
    float side = smoothstep(.72-s,.80+s,-d.x)*.8;
    return uBg*(.45+.4*max(d.z,0.)) + vec3(1.,.985,.96)*(key*3.1+rim+side);
  }
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){
    if(uK==3){                                   // мягкая тень: размытый скруглённый прямоугольник
      vec2 q=abs(vL.xy)-uS.xy; float d=length(max(q,0.))+min(max(q.x,q.y),0.);
      o=vec4(0.,0.,0.,uA*pow(1.-smoothstep(-uS.z,uS.z,d),1.4)); return; }
    vec3 N=normalize(vN), V=normalize(vec3(0.,0.,12.)-vP); if(dot(N,V)<0.) N=-N;
    vec3 L=normalize(vec3(-.45,.8,.75)); vec3 c;
    if(uK==0||uK==1){
      vec3 al=pow(texture(uT,vU).rgb,vec3(2.2));
      float dif=clamp(dot(N,L)*.62+.38,0.,1.);
      c=al*(.34+1.25*dif*dif);
      if(uK==0){                                 // глянцевая плёнка поверх ленты
        vec3 n2=normalize(N+vec3(.018*sin(vP.x*23.),.02*sin(vP.x*41.+vP.y*9.),0.));
        float f=.045+.955*pow(1.-max(dot(n2,V),0.),5.);
        c+=env(reflect(-V,n2),.10)*f*1.9;
        float e=min(vU.x,1.-vU.x); c*=mix(.55,1.,smoothstep(0.,.016,e));   // стык лент
      } else {
        float e=min(vU.x,1.-vU.x); c*=mix(.72,1.,smoothstep(0.,.03,e));
        c+=al*pow(max(dot(N,normalize(L+V)),0.),18.)*.25;
      }
    } else if(uK==2){                            // золотистый металл
      vec3 R=reflect(-V,normalize(N+vec3(.03*sin(vP.x*3.1),.05*sin(vP.x*1.7+.8),0.)));
      vec3 F=mix(uC,vec3(1.),pow(1.-max(dot(N,V),0.),5.));
      c=F*(env(R,.22)*.75+.42+.5*max(dot(N,L),0.));
    } else if(uK==5){                            // полированная латунная планка с фаской
      float e=vU.y, b=smoothstep(.0,.14,e)*smoothstep(1.,.86,e);
      vec3 n2=normalize(N+vec3(.05*sin(vP.x*1.6),(1.-b)*(e<.5?.9:-.9)+.10*sin(vP.x*.9+vP.y*1.3),0.));
      float w=.5+.5*sin(vP.x*1.15-vP.y*1.9+.7), g=pow(w,3.);
      c=uC*(.16+.62*max(dot(n2,L),0.)+.95*g)+env(reflect(-V,n2),.12)*uC*.28+uBg*.25;
    } else c=uC*(.3+.9*max(dot(N,L),0.));
    o=vec4(pow(aces(c*.92),vec3(1./2.2)),1.);
  }`;

  const GOLD = [.92, .54, .14], D = 12, FOV = PI / 6;

  class Stage {
    constructor(canvas) {
      const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: "high-performance" });
      if (!gl) throw new Error("no webgl2");
      this.gl = gl; this.cv = canvas; this.tex = {}; this.sh = 1; this.bg = [.55, .01, .03];
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
      ["aP", "aN", "aU"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      this.u = {}; ["uVP", "uM", "uT", "uC", "uBg", "uK", "uS", "uA"].forEach((n) => (this.u[n] = gl.getUniformLocation(p, n)));
      const mesh = (arr) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, off); }); return { v, n: arr.length / 8 }; };
      const sl = .265, back = [[0, 0], [1, 0], [.48, -1.8], [-.38, -1.38]], front = [[0, 0], [1, 0], [1.36, -1.42], [.48, -1.8]];
      this.m = {
        tube: mesh(tube()), cap: mesh(capDisc()), flat: mesh(box(1, 2, 0)), quad: mesh(box(1, 1, 0)),
        front: mesh(strip(front, sl, .05, .035)), back: mesh(strip(back, -sl, 0, .035)),
        pad: mesh(pad(1, .78, .16)), rail: mesh(box(1, .17, .06)), post: mesh(box(.12, .9, .05)), tab: mesh(box(.1, .14, .05)),
        ring: mesh(torus(.095, .026)), pin: mesh(lathe([[.001, .02], [.1, .02], [.12, .1], [.18, .12], [.3, .1], [.36, .04], [.37, 0], [.36, -.05], [.001, -.06]])),
      };
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    ribbon(id) {
      const gl = this.gl; if (this.tex[id]) return this.tex[id];
      const t = this.tex[id] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, RIBBONS.paint(RIBBONS.by[id])); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return t;
    }
    begin() {
      const gl = this.gl, dpr = min(devicePixelRatio || 1, 2), w = this.cv.clientWidth, h = this.cv.clientHeight, W = Math.round(w * dpr), H = Math.round(h * dpr);
      if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
      this.asp = w / max(1, h); this.H = 2 * D * Math.tan(FOV / 2); this.W = this.H * this.asp;   // видимая область в единицах сцены
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.p); gl.uniformMatrix4fv(this.u.uVP, false, mul(persp(FOV, this.asp, 1, 60), T(0, 0, -D))); gl.uniform3fv(this.u.uBg, this.bg); gl.uniform1i(this.u.uT, 0);
    }
    draw(mesh, M, kind, opt) {
      const gl = this.gl; gl.uniformMatrix4fv(this.u.uM, false, M); gl.uniform1i(this.u.uK, kind);
      if (typeof opt === "string") gl.bindTexture(gl.TEXTURE_2D, this.ribbon(opt)); else if (opt) gl.uniform3fv(this.u.uC, opt);
      gl.bindVertexArray(this.m[mesh].v); gl.drawArrays(gl.TRIANGLES, 0, this.m[mesh].n);
    }
    // тень на фоне: полуразмеры hx, hy и размытие b
    shadow(G, x, y, hx, hy, b, a) {
      a *= this.sh; if (a <= .005 || hx <= 0) return; const gl = this.gl;
      gl.depthMask(false); gl.uniform4f(this.u.uS, hx, hy, b, 0); gl.uniform1f(this.u.uA, a);
      // квадрат 1×1 растягиваем в шейдере через локальные координаты, поэтому рисуем полигон нужного размера
      const k = [hx + b * 2, hy + b * 2]; this.quadSized(chain(T(.16, -.3, 0), G, T(x, y, -.75)), k); gl.depthMask(true);
    }
    quadSized(M, [x, y]) {
      const gl = this.gl;
      if (!this.sq) { this.sq = { v: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(this.sq.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.sq.b); gl.bufferData(gl.ARRAY_BUFFER, 192, gl.DYNAMIC_DRAW);[[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, off); }); }
      const q = [[-x, y], [x, y], [x, -y], [-x, y], [x, -y], [-x, -y]].flatMap(([a, b]) => [a, b, 0, 0, 0, 1, 0, 0]);
      gl.bindVertexArray(this.sq.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.sq.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(q));
      gl.uniformMatrix4fv(this.u.uM, false, M); gl.uniform1i(this.u.uK, 3); gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    /* ---------- Планка: rows = [[id, id, …], …] ---------- */
    tubes(G, rows, a, o = {}) {
      const r = .34, gap = .7, n = rows.length, at = o.at || (() => 1), q = o.x || 0, k = [];
      rows.forEach((row, j) => {
        const y = ((n - 1) / 2 - j) * gap * (1 + q * .7), dir = j % 2 && !o.right ? 1 : -1, x0 = (o.shift ? o.shift[j] || 0 : 0);
        row.forEach((id, i) => {
          const order = dir < 0 ? i : row.length - 1 - i, t = clamp((a * (1 + (row.length + n) * .09) - order * .09 - j * .09)), e = outExpo(t) * at(j, i);
          const x = (i - (row.length - 1) / 2) + x0 + (1 - e) * dir * -1 * (9 + order * 1.2);
          k.push({ id, x: x + (i - (row.length - 1) / 2) * q * .34, y, e, spin: (1 - e) * dir * 7 + (o.spin || 0) + q * (i % 2 ? .25 : -.25), z: (1 - e) * 1.4 + q * ((i + j) % 2 ? .55 : -.15), cut: q > .02, last: i === row.length - 1, first: i === 0 });
        });
        const e = clamp(a * 1.4); this.shadow(G, x0, y, row.length / 2 * e, r * .9, .34, .42 * e);
      });
      k.forEach((s) => {
        const M = chain(G, T(s.x, s.y, s.z), RX(s.spin)), S = Sc(1, r, r);
        this.draw("tube", mul(M, S), 0, s.id); this.draw("flat", chain(M, T(0, 0, -r / 2), S), 4, [.05, .05, .062]);
        if (s.first || s.cut || s.e < .999) this.draw("cap", chain(M, T(-.5, 0, 0), S), 4, [.035, .035, .045]);
        if (s.last || s.cut || s.e < .999) this.draw("cap", chain(M, T(.5, 0, 0), S), 4, [.035, .035, .045]);
      });
      const cw = Math.max(...rows.map((w) => w.length)); if (a > .9) [-1, 1].forEach((d) => this.clutch(G, d * cw * .27, n % 2 ? 0 : gap / 2, -r / 2 - .06 - q * 1.5, clamp((a - .9) * 10)));
    }
    // зажим с обратной стороны
    clutch(G, x, y, z, k) { k *= clamp(this.back || 0); if (k > .01) this.draw("pin", chain(G, T(x, y, z), RY(PI), Sc(max(.001, .8 * k))), 2, GOLD); }
    pins(G, list, a) {
      list.forEach(([x, y, tilt], i) => {
        const e = outBack(clamp(a * 1.6 - .4 - i * .12)), M = chain(G, T(x, y - (1 - e) * 3, .1), RZ(tilt), RX(-.5 + (1 - e) * 5), RY(.25), Sc(max(.001, .95 * clamp(e, 0, 1.1))));
        this.shadow(chain(G, T(x, y - (1 - e) * 3, 0)), -.05, .06, .18, .16, .22, .4 * clamp(e)); this.draw("pin", M, 2, GOLD);
      });
    }
    /* ---------- Колодка ---------- */
    kolodka(G, row, a, o = {}) {
      const n = row.length, at = o.at || (() => 1), q = o.x || 0, e0 = clamp(a * 1.3);
      this.shadow(G, .25, 0, n / 2 * e0 + .1, .82, .36, .42 * e0);
      row.forEach((id, i) => {
        const t = clamp(a * (1 + n * .12) - i * .12), e = outBack(inOut(t)) * at(0, i);
        const M = chain(G, T(i - n / 2 - .2 * (1 - e) + (i - (n - 1) / 2) * q * .5, .9, -i * .004 + (1 - clamp(e)) * .5), RX((1 - e) * -2.1), RZ((1 - e) * .25));
        if (e <= .02) return;
        this.draw("back", mul(M, T(0, 0, -.03 * (i ? 1 : 0) - q * .8)), 1, id); this.draw("front", M, 1, id);
        this.draw("ring", chain(M, T(.5, -1.83 - q * .4, .02 + q * .3), RY(.95)), 2, GOLD);
      });
      if (a > .9) [-1, 1].forEach((d) => this.clutch(G, d * n * .27, .5, -.1 - q * 1.6, clamp((a - .9) * 10)));
    }
    /* ---------- Квадро: ленты в рамке. rings = петли для медалей ---------- */
    quadro(G, row, a, o = {}) {
      const n = row.length, st = 1.32, L = n * st + .06, at = o.at || (() => 1), fr = outExpo(clamp(a * 1.7)), rings = o.rings !== false, w = o.x || 0;
      this.shadow(G, 0, 0, L / 2 * fr, .5, .32, .45 * fr);
      if (fr > .001) {
        [-1, 1].forEach((s) => this.draw("rail", chain(G, T(-s * (1 - fr) * 7, s * (.46 + w * .32), -w * .1), Sc(L * max(.001, fr), 1, 1)), 5, GOLD));
        row.forEach((_, i) => this.draw("post", chain(G, T((i - (n - 1) / 2) * st, 0, -.03 - w * .9), Sc(5.5 * fr, 1, 1)), 5, GOLD));
      }
      row.forEach((id, i) => {
        const x = (i - (n - 1) / 2) * st, e = outBack(clamp(a * (1.55 + n * .1) - .4 - i * .1)) * at(0, i);
        const M = chain(G, T(x, (1 - e) * 1.2, .05 + (1 - e) * 4.5 + w * .8), RX((1 - e) * -1.6), RY((1 - e) * .8));
        if (e > .01) this.draw("pad", mul(M, Sc(clamp(e, .001, 1.05))), 1, id);
        if (rings) { const q = outBack(clamp(a * 2.4 - 1.2 - i * .1)); if (q > .01) { this.draw("tab", chain(G, T(x, -.58 - w * .42, 0), Sc(clamp(q), clamp(q), 1)), 5, GOLD); this.draw("ring", chain(G, T(x, -.7 - w * .72, .02), Sc(clamp(q, .001, 1.1))), 2, GOLD); } }
      });
    }
  }
  window.GL3 = { Stage, T, Sc, RX, RY, RZ, chain, clamp, outExpo, inOut };
})();
