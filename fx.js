// Scroll-driven particle field: one cloud of points that morphs between six shapes.
(() => {
  const canvas = document.getElementById('fx');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true });
  if (!gl) return;
  const small = innerWidth < 700, N = small ? 7000 : 18000, TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const jit = a => (rnd() - .5) * a;
  // a point on a random segment of a wireframe
  const wire = (segments) => {
    const len = segments.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    const total = len.reduce((s, l) => s + l, 0);
    return () => {
      let r = rnd() * total, i = 0;
      while (r > len[i]) r -= len[i++];
      const [a, b] = segments[i], t = r / len[i];
      return [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t + jit(.025));
    };
  };
  const pergola = [];
  for (const x of [-1.1, 1.1]) for (const z of [-.7, .7]) pergola.push([[x, -.8, z], [x, .55, z]]);
  for (const y of [.55, .68]) for (const z of [-.7, .7]) pergola.push([[-1.1, y, z], [1.1, y, z]]);
  for (let i = 0; i <= 12; i++) pergola.push([[-1.1 + i * .1833, .68, -.7], [-1.1 + i * .1833, .68, .7]]);
  for (let i = 0; i <= 5; i++) pergola.push([[-1.5 + i * .6, -.8, -1], [-1.5 + i * .6, -.8, 1]], [[-1.5, -.8, -1 + i * .4], [1.5, -.8, -1 + i * .4]]);

  const shapes = [
    () => { const t = rnd() * TAU, r = 1 + .35 * Math.cos(3 * t), u = rnd() * TAU, w = .16 * Math.sqrt(rnd()); // torus knot
      return [r * Math.cos(2 * t) * .82 + Math.cos(u) * w, r * Math.sin(2 * t) * .82 + Math.sin(u) * w, .45 * Math.sin(3 * t) + jit(.2)]; },
    () => { const c = () => (Math.floor(rnd() * 7) - 3) / 3 * .85, p = [c(), c(), c()]; p[Math.floor(rnd() * 3)] = jit(1.7); return p; }, // lattice
    wire(pergola),
    () => { const y = 1 - 2 * rnd(), a = rnd() * TAU, ring = rnd() < .45, // globe with meridians
        yy = ring && rnd() < .5 ? Math.round(y * 5) / 5 : y, aa = ring && yy === y ? Math.round(a / TAU * 14) / 14 * TAU : a, r = Math.sqrt(1 - yy * yy);
      return [r * Math.cos(aa) * 1.15, yy * 1.15, r * Math.sin(aa) * 1.15]; },
    () => { const x = jit(5.2), z = jit(3); return [x, -.55 + .22 * Math.sin(x * 2.3) * Math.cos(z * 2.1), z]; }, // terrain
    () => { const a = rnd() * TAU, r = 1.25 + Math.pow(rnd(), 3) * 1.1; return [Math.cos(a) * r * 1.25, Math.sin(a) * r * .8, jit(.35)]; } // ring
  ];

  const vs = `precision highp float;
    attribute vec3 a0,a1,a2,a3,a4,a5; attribute float seed;
    uniform float m,time,speed,aspect,shift,alpha,dpr; uniform vec2 mouse;
    varying float vA; varying float vMix;
    float k(float i){ return smoothstep(0.,1.,clamp((m-i)*1.5-seed*.5,0.,1.)); }
    void main(){
      vec3 p=mix(a0,a1,k(0.)); p=mix(p,a2,k(1.)); p=mix(p,a3,k(2.)); p=mix(p,a4,k(3.)); p=mix(p,a5,k(4.));
      float flight=sin(fract(m)*3.14159);
      p+=vec3(sin(time*.7+seed*40.+p.y*3.),cos(time*.6+seed*70.+p.x*3.),sin(time*.5+seed*90.))*(.018+flight*.22+speed*.16);
      float a=time*.11+m*.9, c=cos(a*(m>3.5?.15:1.)), s=sin(a*(m>3.5?.15:1.));
      p.xz=mat2(c,-s,s,c)*p.xz;
      p.yz=mat2(.96,.28,-.28,.96)*p.yz;
      float z=4.2-p.z; vec2 q=p.xy*2.3/z; q.x/=aspect; q.x+=shift;
      vec2 d=q-mouse; d.x*=aspect; float f=smoothstep(.32,0.,length(d)); q+=normalize(d+.0001)*f*.09/vec2(aspect,1.);
      gl_Position=vec4(q,0.,1.);
      gl_PointSize=(1.3+seed*seed*3.2+f*3.)*dpr*3.2/z;
      vA=alpha*(.35+.65*fract(seed*13.))*smoothstep(6.,3.,z); vMix=fract(seed*7.)+f;
    }`;
  const fs = `precision mediump float; varying float vA; varying float vMix;
    void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard;
      vec3 c=mix(vec3(.72,.85,.47),vec3(.55,.83,.74),clamp(vMix,0.,1.));
      gl_FragColor=vec4(c,vA*smoothstep(.5,.15,d)); }`;

  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  const attr = (name, data, size) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); };
  shapes.forEach((shape, i) => { const d = new Float32Array(N * 3); for (let j = 0; j < N; j++) d.set(shape(), j * 3); attr('a' + i, d, 3); });
  attr('seed', Float32Array.from({ length: N }, rnd), 1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  const U = Object.fromEntries(['m', 'time', 'speed', 'aspect', 'shift', 'alpha', 'dpr', 'mouse'].map(n => [n, gl.getUniformLocation(prog, n)]));

  const stops = [...document.querySelectorAll('[data-shape]')];
  const target = () => {
    const mid = innerHeight * .5;
    const at = stops.map(el => { const r = el.getBoundingClientRect(); return { el, c: r.top + Math.min(r.height, innerHeight) * .5 }; });
    let i = 0; while (i < at.length - 1 && at[i + 1].c < mid) i++;
    const a = at[i], b = at[Math.min(i + 1, at.length - 1)];
    let t = b === a ? 0 : Math.min(1, Math.max(0, (mid - a.c) / (b.c - a.c)));
    if (scrollY + innerHeight >= document.body.scrollHeight - 4) return { m: +b.el.dataset.shape, alpha: +stops.at(-1).dataset.alpha, shift: 0 };
    t = Math.min(1, Math.max(0, (t - .15) / .7));
    const lerp = k => +a.el.dataset[k] + (b.el.dataset[k] - a.el.dataset[k]) * t;
    const wide = innerWidth > 900;
    return { m: lerp('shape'), alpha: lerp('alpha') * (wide ? 1 : .55), shift: wide ? lerp('shift') * .46 : 0 };
  };

  const mouse = [9, 9];
  addEventListener('pointermove', e => { mouse[0] = e.clientX / innerWidth * 2 - 1; mouse[1] = 1 - e.clientY / innerHeight * 2; }, { passive: true });
  let dpr = 1;
  const resize = () => { dpr = Math.min(devicePixelRatio || 1, 1.75); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; gl.viewport(0, 0, canvas.width, canvas.height); };
  addEventListener('resize', resize); resize();

  const state = target(); let last = performance.now(), lastY = scrollY, speed = 0, time = 0;
  const frame = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const goal = target(), k = calm ? 1 : 1 - Math.exp(-5 * dt);
    for (const key in state) state[key] += (goal[key] - state[key]) * k;
    speed += (Math.min(1, Math.abs(scrollY - lastY) / 60) - speed) * .08; lastY = scrollY;
    if (!calm) time += dt;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.m, state.m); gl.uniform1f(U.time, time); gl.uniform1f(U.speed, calm ? 0 : speed);
    gl.uniform1f(U.aspect, innerWidth / innerHeight); gl.uniform1f(U.shift, state.shift); gl.uniform1f(U.alpha, state.alpha);
    gl.uniform1f(U.dpr, dpr); gl.uniform2fv(U.mouse, mouse);
    gl.drawArrays(gl.POINTS, 0, N);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
