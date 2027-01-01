// A mão da Carsill: WebGL puro, sem bibliotecas.
// Só desenha quando alguma coisa muda. Parada, não gasta processador.
import { info, malha } from "./mao-dados";

const V_MAO = `
attribute vec3 p; attribute vec4 a;
uniform mat4 M, VP; uniform vec3 lo, hi;
varying vec3 vN, vP, vL; varying vec2 vA;
void main(){
  vL = lo+p*(hi-lo);
  vec2 o = a.xy*2.-1.;
  vec3 n = vec3(o, 1.-abs(o.x)-abs(o.y));
  if(n.z<0.) n.xy = (1.-abs(n.yx))*vec2(n.x>=0.?1.:-1., n.y>=0.?1.:-1.);
  vec4 w = M*vec4(vL,1.);
  vN = mat3(M)*n; vP = w.xyz; vA = a.zw;
  gl_Position = VP*w;
}`;
const COMUM = `
precision highp float;
uniform vec3 olho, luz;
float caixa(vec3 r, vec3 d, vec3 t, vec2 m, float s){
  float f = dot(r,d); if(f<=0.) return 0.;
  vec3 b = normalize(cross(d,t)); vec3 c = cross(b,d);
  vec2 q = abs(vec2(dot(r,b),dot(r,c))/f)-m;
  return (1.-smoothstep(-s,s,q.x))*(1.-smoothstep(-s,s,q.y));
}
// Estúdio: uma janela grande à esquerda, uma tira à direita, uma luz de cima.
vec3 estudio(vec3 r, float s){
  vec3 c = mix(vec3(.30,.25,.21), vec3(.95,.90,.84), smoothstep(-.6,.9,r.y));
  c += vec3(9.5,9.1,8.6)*caixa(r, normalize(luz+vec3(-.15,.1,.55)), vec3(.15,1.,0.), vec2(.13,.40), .03+s);
  c += vec3(3.4,3.1,2.8)*caixa(r, normalize(vec3(.85,.25,.62)), vec3(0.,1.,0.), vec2(.07,.95), .03+s);
  c += vec3(1.2,1.1,1.)*caixa(r, normalize(vec3(.1,1.,.35)), vec3(1.,0.,0.), vec2(.35,.8), .15+s);
  return c;
}
vec3 filme(vec3 c){ c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.), vec3(1./2.2)); }
`;
const F_MAO = COMUM + `
uniform vec3 pele; varying vec3 vN, vP, vL; varying vec2 vA;
uniform vec4 nos[9]; uniform vec3 nosD[9], uO[5], uS[5], uD[5]; uniform float uW[5];
void main(){
  // pregas das articulações, cor mais viva nos nós e dobra de pele à volta da unha
  float prega = 0., rubor = 0., dobra = 0.;
  for(int i=0;i<9;i++){
    vec3 q = (vL-nos[i].xyz)/nos[i].w; float a = dot(q,nosD[i]), lado = length(q-nosD[i]*a);
    if(lado<1.35 && abs(a)<1.6){
      float arco = a+.10*q.x*q.x*sign(a+.01);
      float l = exp(-pow((arco-.02)*17.,2.))+.75*exp(-pow((arco-.24)*19.,2.))+.75*exp(-pow((arco+.21)*19.,2.))+.4*exp(-pow((arco-.42)*21.,2.));
      prega += l*smoothstep(.25,.9,q.z)*smoothstep(1.,.45,abs(q.x));
      rubor += exp(-a*a*2.2)*smoothstep(-.1,.9,q.z);
    }
  }
  for(int i=0;i<5;i++){
    vec3 q = (vL-uO[i])/uW[i]; vec2 u = vec2(dot(q,uS[i]),dot(q,uD[i]));
    if(abs(u.x)<1.2 && u.y>-1.4 && u.y<1.6){
      vec2 b = abs(u-vec2(0.,.72))-vec2(.16,.38); float d = length(max(b,0.))-.34;
      dobra += exp(-max(d,0.)*9.); rubor += .55*exp(-max(d,0.)*2.2);
    }
  }
  vec3 n = normalize(vN), v = normalize(olho-vP);
  float nl = dot(n,luz), ao = vA.x, sm = mix(.35,1.,vA.y);
  float d = smoothstep(-.35,1.12,nl)*sm;
  vec3 tez = pele*mix(vec3(1.),vec3(1.03,.86,.83),min(rubor,1.)*.55)*(1.-.17*min(prega,1.))*mix(vec3(1.),vec3(.80,.62,.57),min(dobra,1.)*.75);
  vec3 quente = tez*mix(vec3(1.), vec3(1.06,.86,.78), .55*(1.-smoothstep(.05,.75,d)));
  vec3 c = quente*(d*vec3(1.13,1.07,1.02) + mix(vec3(.10,.075,.06),vec3(.32,.28,.26),n.y*.5+.5)*(ao*ao*.85+.15));
  float fr = pow(1.-max(dot(n,v),0.),4.);
  c += vec3(.55,.5,.46)*fr*ao*.5;
  vec3 h = normalize(luz+v);
  c += vec3(.16)*pow(max(dot(n,h),0.),22.)*sm + vec3(.07)*pow(max(dot(n,normalize(vec3(.8,.3,.6)+v)),0.),14.)*ao;
  // a curva de luz aplica-se à luminância, para o tom de pele escolhido não mudar de cor
  float l = max(dot(c,vec3(.3,.6,.1)),.001); vec3 t = pow(c*vec3(1.02,.985,.97)/l, vec3(1./2.2))*filme(vec3(l*.72)).x;
  gl_FragColor = vec4(clamp(mix(t, filme(c*.82), .2),0.,1.),1.);
}`;
const V_UNHA = `
attribute vec3 p, n; attribute vec2 u;
uniform mat4 M, VP; uniform vec3 O, S, D, N; uniform float W;
varying vec3 vN, vP, vT; varying vec2 vU;
void main(){
  vec4 w = M*vec4(O+(S*p.x+D*p.y+N*p.z)*W,1.);
  vN = mat3(M)*(S*n.x+D*n.y+N*n.z); vT = mat3(M)*D; vP = w.xyz; vU = u;
  gl_Position = VP*w;
}`;
const F_UNHA = COMUM + `
uniform vec3 cor, corAntes, nua; uniform vec4 efeito, efeitoAntes; // x francesa, y ouro, z gato
uniform float frente, semente, leito; uniform vec2 iman;
varying vec3 vN, vP, vT; varying vec2 vU;
float hs(vec2 p){ p=fract(p*vec2(127.1,311.7)); p+=dot(p,p+34.5); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
vec4 gel(vec3 c, vec4 e){ // rgb e quantidade de metal
  float metal = 0.;
  float linha = leito-.02-.30*vU.x*vU.x*4.*.25;
  vec3 base = mix(c, mix(nua, c, smoothstep(-.018,.018, vU.y-linha)), e.x);
  if(e.z>.01){
    float k = vU.y-(leito*.62+iman.y*.75)-vU.x*iman.x*1.6;
    float b = exp(-k*k*16.), g = hs(floor(vU*170.)+semente);
    vec3 gt = c*.30 + (c*1.9+vec3(.16,.14,.13))*b*(.72+.6*g) + c*g*.16;
    base = mix(base, gt, e.z);
  }
  if(e.y>.01){
    vec2 q = vU*vec2(3.1,2.6)+semente*7.3;
    float f = ruido(q)+.55*ruido(q*2.3+4.)+.25*ruido(q*6.1);
    metal = smoothstep(1.0,1.03,f)*e.y;
  }
  return vec4(base,metal);
}
void main(){
  vec3 n = normalize(vN), v = normalize(olho-vP);
  if(dot(n,v)<0.) n=-n;
  float onda = .05*sin(vU.x*9.+semente*5.)+.09*vU.x*vU.x*4.;
  float k = frente-vU.y+onda, m = smoothstep(-.012,.012,k);
  vec4 g = mix(gel(corAntes,efeitoAntes), gel(cor,efeito), m);
  float crista = exp(-k*k*420.)*step(.001,frente)*step(frente,9.);
  vec3 nt = normalize(n+vT*crista*.7*sign(-k));
  float nl = smoothstep(-.35,1.,dot(nt,luz));
  float borda = smoothstep(.5,.40,abs(vU.x));
  vec3 c = g.rgb*(nl*.62+.16)*mix(.72,1.,borda);
  vec3 r = reflect(-v,nt); float ct = max(dot(nt,v),0.);
  if(g.a>.01){
    vec3 nf = normalize(nt+(vec3(ruido(vU*19.),ruido(vU*21.+3.),0.)-.5)*.75);
    vec3 o = vec3(1.,.70,.36)*estudio(reflect(-v,nf),.22)*.62+vec3(.16,.10,.04);
    c = mix(c,o,g.a);
  }
  float f = .045+.955*pow(1.-ct,5.);
  c += estudio(r,.0)*f*1.1;
  gl_FragColor = vec4(filme(c*.82),1.);
}`;

// Formas: afunila, onde começa a afunilar, comprimento da ponta, expoente e raiz do fecho.
const FORMAS = {
  oval: [0, 1, 0.72, 2, 0.5], amendoa: [0.2, 1.1, 1.15, 2, 0.68],
  quadrada: [0.02, 0.6, 0.13, 2.6, 0.45], bailarina: [0.44, 1.05, 0.1, 2.6, 0.45],
};
const LEITO = 1.32, NU = 25, NV = 38;
const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const suave = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

export function criarMao(canvas, inicial) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const programa = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    const u = {}, a = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
    return { p, u, a };
  };
  const pm = programa(V_MAO, F_MAO), pu = programa(V_UNHA, F_UNHA);
  const buf = (tipo, dados, uso = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(tipo, b); gl.bufferData(tipo, dados, uso); return b; };

  const bytes = Uint8Array.from(atob(malha), (c) => c.charCodeAt(0));
  const { nv, nt } = info;
  const bPos = buf(gl.ARRAY_BUFFER, bytes.subarray(0, nv * 6));
  const bAtt = buf(gl.ARRAY_BUFFER, bytes.subarray(nv * 6, nv * 10));
  const bIdx = buf(gl.ELEMENT_ARRAY_BUFFER, bytes.subarray(nv * 10));

  const idx = [];
  for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU - 1; i++) { const a = j * NU + i; idx.push(a, a + 1, a + NU, a + 1, a + NU + 1, a + NU); }
  const uIdx = buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx));
  const dadosU = new Float32Array(NU * NV * 8), uBuf = buf(gl.ARRAY_BUFFER, dadosU, gl.DYNAMIC_DRAW);

  function moldar([tap, tt, fecho, exp, raiz], livre) {
    const T = LEITO + livre, cl = Math.min(fecho, 0.42 + livre * 0.9), ta = Math.min(tt, 0.35 + livre);
    const P = (i, j) => {
      const y = T * (0.5 - 0.5 * Math.cos((Math.PI * j) / (NV - 1))), un = (i / (NU - 1)) * 2 - 1;
      let hw = 0.5 * (1 - tap * suave((y - (T - ta)) / ta));
      const c = 0.52; if (y < c) hw *= Math.pow(Math.max(0, 1 - ((c - y) / c) ** 2), 0.5);
      const s = (y - (T - cl)) / cl; if (s > 0) hw *= Math.pow(Math.max(0, 1 - s ** exp), raiz);
      const x = un * hw, R = 0.545, cant = Math.min(y / 0.1, (T - y) / 0.05, 1);
      const z = Math.sqrt(R * R - x * x) - R + 0.1 * Math.sin(Math.PI * Math.min(1, y / (T * 1.05))) - 0.05 * Math.max(0, y - 0.8) ** 2
        - 0.05 * Math.abs(un) ** 9 - 0.05 * (1 - Math.max(0, cant)) ** 2 * (y < 0.2 ? 0.4 : 1);
      return [x, y, z];
    };
    const g = [];
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) g.push(P(i, j));
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const jj = Math.max(1, Math.min(NV - 2, j)), a = g[jj * NU + Math.max(0, i - 1)], b = g[jj * NU + Math.min(NU - 1, i + 1)],
        c = g[(jj - 1) * NU + i], d = g[(jj + 1) * NU + i];
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1;
      const p = g[j * NU + i]; dadosU.set([...p, n[0] / l, n[1] / l, n[2] / l, p[0], p[1]], (j * NU + i) * 8);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, uBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dadosU);
  }

  // ---- estado
  const vetor = (acabamento, i, destaque) => {
    const on = destaque.includes(i) ? 1 : 0;
    return [acabamento === "francesinha" ? on : 0, acabamento === "ouro" ? on : 0, acabamento === "gato" ? on : 0, 0];
  };
  let alvo = { ...inicial };
  let forma = [...FORMAS[alvo.forma]], livre = alvo.livre, pele = lin(alvo.pele);
  const unhas = info.unhas.map((u, i) => {
    const cor = lin(alvo.cor), e = vetor(alvo.acabamento, i, alvo.destaque);
    return { ...u, cor, antes: cor, e, eAntes: e, t0: -1, frente: 99 };
  });
  const rato = { x: 0, y: 0, ax: 0, ay: 0 };
  let quadro = 0, antes = 0, visivel = true, luzT = -1;
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- câmara e matrizes (coluna a coluna)
  let VP, olho, W = 0, H = 0, M;
  const mult = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  function camara() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H);
    const { altura = 20, cx = 0, cy = 10 } = alvo.enquadre || {};
    const f = 1 / Math.tan(0.19), dist = (altura / 2) * f, as = W / H, n = 5, l = 200;
    olho = [cx, cy, dist];
    const P = new Float32Array([f / as, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]);
    VP = mult(P, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -cx, -cy, -dist, 1]));
  }
  function modelo() {
    const z = (alvo.enquadre?.roda ?? 0) + rato.x * 0.03, y = rato.x * 0.3, x = -0.06 - rato.y * 0.16;
    const c = Math.cos, s = Math.sin, piv = 8;
    const Rz = new Float32Array([c(z), s(z), 0, 0, -s(z), c(z), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const Ry = new Float32Array([c(y), 0, -s(y), 0, 0, 1, 0, 0, s(y), 0, c(y), 0, 0, 0, 0, 1]);
    const Rx = new Float32Array([1, 0, 0, 0, 0, c(x), s(x), 0, 0, -s(x), c(x), 0, 0, 0, 0, 1]);
    const T = (v) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, v, 0, 1]);
    M = mult(T(piv), mult(Rz, mult(Ry, mult(Rx, T(-piv)))));
  }

  function desenhar(agora) {
    quadro = 0;
    const dt = Math.min(0.05, (agora - antes) / 1000 || 0.016); antes = agora;
    let mexe = false;
    const k = reduz ? 1 : 1 - Math.exp(-dt * 9);
    const chega = (a, b) => { const d = b - a; if (Math.abs(d) < 0.0015) return b; mexe = true; return a + d * k; };
    rato.x = chega(rato.x, rato.ax); rato.y = chega(rato.y, rato.ay);
    const pf = forma.join(), pl = livre;
    forma = forma.map((v, i) => chega(v, FORMAS[alvo.forma][i])); livre = chega(livre, alvo.livre);
    if (forma.join() !== pf || livre !== pl || desenhar.novo) { moldar(forma, livre); desenhar.novo = false; }
    const pa = lin(alvo.pele); pele = pele.map((v, i) => chega(v, pa[i]));
    camara(); modelo();
    const uv = luzT < 0 ? 0 : Math.max(0, 1 - Math.abs((agora - luzT) / 650 - 1)); if (luzT >= 0) { if (agora - luzT > 1300) luzT = -1; mexe = true; }

    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const lz = [-0.55 + rato.x * 0.28, 0.62 - rato.y * 0.2, 0.56], ln = Math.hypot(...lz); lz.forEach((v, i) => (lz[i] = v / ln));
    const comum = ({ p, u }) => { gl.useProgram(p); gl.uniformMatrix4fv(u.M, false, M); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.olho, olho); gl.uniform3fv(u.luz, lz); };
    for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);

    comum(pm); gl.uniform3fv(pm.u.lo, info.lo); gl.uniform3fv(pm.u.hi, info.hi);
    for (const [n, k] of [["uO", "o"], ["uS", "s"], ["uD", "d"]]) gl.uniform3fv(pm.u[n + "[0]"], info.unhas.flatMap((u) => u[k]));
    gl.uniform1fv(pm.u["uW[0]"], info.unhas.map((u) => u.w));
    gl.uniform4fv(pm.u["nos[0]"], info.nos.flatMap((n) => n.slice(0, 4))); gl.uniform3fv(pm.u["nosD[0]"], info.nos.flatMap((n) => n.slice(4)));
    gl.uniform3fv(pm.u.pele, pele.map((v, i) => v * (1 - uv * [0.45, 0.6, -0.25][i])));
    gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.enableVertexAttribArray(pm.a.p); gl.vertexAttribPointer(pm.a.p, 3, gl.UNSIGNED_SHORT, true, 6, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bAtt); gl.enableVertexAttribArray(pm.a.a); gl.vertexAttribPointer(pm.a.a, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.drawElements(gl.TRIANGLES, nt * 3, gl.UNSIGNED_SHORT, 0);
    for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);

    comum(pu); gl.bindBuffer(gl.ARRAY_BUFFER, uBuf);
    for (const [n, t, o] of [["p", 3, 0], ["n", 3, 12], ["u", 2, 24]]) { gl.enableVertexAttribArray(pu.a[n]); gl.vertexAttribPointer(pu.a[n], t, gl.FLOAT, false, 32, o); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, uIdx);
    gl.uniform1f(pu.u.leito, LEITO); gl.uniform2f(pu.u.iman, rato.x, -rato.y); gl.uniform3fv(pu.u.nua, [0.78, 0.47, 0.38]);
    unhas.forEach((u, i) => {
      if (u.t0 >= 0) {
        const t = (agora - u.t0) / 620;
        if (t >= 1 || reduz) { u.t0 = -1; u.frente = 99; } else { mexe = true; u.frente = t < 0 ? -1 : (1 - (1 - t) ** 2.2) * (LEITO + livre + 0.35) - 0.12; }
      }
      gl.uniform3fv(pu.u.cor, u.cor); gl.uniform3fv(pu.u.corAntes, u.antes); gl.uniform4fv(pu.u.efeito, u.e); gl.uniform4fv(pu.u.efeitoAntes, u.eAntes);
      gl.uniform1f(pu.u.frente, u.frente); gl.uniform1f(pu.u.semente, i + 1); gl.uniform1f(pu.u.W, u.w);
      gl.uniform3fv(pu.u.O, u.o); gl.uniform3fv(pu.u.S, u.s); gl.uniform3fv(pu.u.D, u.d); gl.uniform3fv(pu.u.N, u.n);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    });
    api.quadros++;
    if (mexe) pedir();
  }
  desenhar.novo = true;
  const pedir = () => { if (!quadro && visivel) quadro = requestAnimationFrame(desenhar); };

  const api = {
    quadros: 0,
    parar() {},
    /** @param {Record<string, unknown>} novo */
    mudar(novo) {
      const velho = alvo; alvo = { ...alvo, ...novo };
      const agora = performance.now(), cor = lin(alvo.cor);
      unhas.forEach((u, i) => {
        const e = vetor(alvo.acabamento, i, alvo.destaque);
        if (velho.cor === alvo.cor && e.join() === u.e.join()) return;
        u.antes = u.cor; u.eAntes = u.e; u.cor = cor; u.e = e; u.frente = -1; u.t0 = agora + (velho.cor === alvo.cor && velho.acabamento === alvo.acabamento ? 0 : [1, 2, 3, 4, 0][i] * 85);
      });
      pedir();
    },
    apontar(x, y) { rato.ax = x; rato.ay = y; pedir(); },
    lampada() { luzT = performance.now(); pedir(); },
    ver(v) { visivel = v; if (v) pedir(); },
  };
  const ro = new ResizeObserver(pedir), io = new IntersectionObserver((e) => api.ver(e[0].isIntersecting));
  ro.observe(canvas); io.observe(canvas);
  api.parar = () => { visivel = false; cancelAnimationFrame(quadro); ro.disconnect(); io.disconnect(); };
  canvas.addEventListener("webglcontextlost", () => canvas.dispatchEvent(new Event("perdida")));
  desenhar(performance.now());
  return api;
}
