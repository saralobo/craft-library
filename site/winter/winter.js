/*! Sara Lobo Library · craft-library 0.13.0 · interface pieces by Sara Lobo · https://saralobolibrary.com · MIT */
// source/winter/core.js
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";
var clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var lerp = (a, b, k) => a + (b - a) * k;
var smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
var reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
var rng = (s) => () => {
  s |= 0;
  s = s + 1831565813 | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
var Spring = class {
  constructor(x, k = 170, c2 = 20) {
    this.x = x;
    this.v = 0;
    this.to = x;
    this.k = k;
    this.c = c2;
  }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / 4e-3)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (this.k * (this.to - this.x) - this.c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  get still() {
    return Math.abs(this.v) < 2e-3 && Math.abs(this.to - this.x) < 8e-4;
  }
  set(x) {
    this.x = this.to = x;
    this.v = 0;
  }
};
var c = (hex) => new THREE.Color(hex);
var THEMES = {
  night: {
    back0: c("#06070b"),
    back1: c("#1a1c26"),
    sky: c("#3a4152"),
    ground: c("#14131a"),
    key: c("#bcc4d6"),
    keyI: 1.1,
    warm: c("#ff9a3c"),
    warmI: 1,
    snow: c("#dfe4f0"),
    tree: c("#26332d"),
    trunk: c("#2a1c14"),
    wall: c("#7a4a28"),
    roof: c("#4a2c1c"),
    door: c("#3a2014"),
    envLo: c("#050507"),
    envHi: c("#2b2f3a"),
    box: c("#fff1dc"),
    boxI: 1.5,
    side: c("#ffa65a"),
    sideI: 1.35,
    body: c("#0c0c11"),
    bodyA: 0.5,
    frame: 0,
    shadow: c("#000000"),
    shadowA: 0.55,
    glow: 0.55,
    expo: 1.35,
    ink: "#F3F1EC"
  },
  snow: {
    back0: c("#8c9ab0"),
    back1: c("#bcc8d9"),
    sky: c("#b9cbee"),
    ground: c("#8ea3c8"),
    key: c("#fbfbff"),
    keyI: 0.85,
    warm: c("#ff9a38"),
    warmI: 0.85,
    snow: c("#f7f9fd"),
    tree: c("#c9d3e2"),
    trunk: c("#aab5c6"),
    wall: c("#e9edf4"),
    roof: c("#c4cedd"),
    door: c("#9fabc0"),
    envLo: c("#5f6d85"),
    envHi: c("#b9c4d6"),
    box: c("#ffffff"),
    boxI: 0.95,
    side: c("#f4f8ff"),
    sideI: 0.7,
    body: c("#8b9ab2"),
    bodyA: 0.55,
    frame: 0,
    shadow: c("#4a566e"),
    shadowA: 0.34,
    glow: 0.34,
    expo: 1.02,
    gexpo: 0.42,
    ink: "#2A2F3A"
  },
  classic: {
    back0: c("#4a0410"),
    back1: c("#8a0c1e"),
    sky: c("#c58f8f"),
    ground: c("#5a1a20"),
    key: c("#fff2e2"),
    keyI: 1.25,
    warm: c("#ffa544"),
    warmI: 0.85,
    snow: c("#ffffff"),
    tree: c("#14502f"),
    trunk: c("#5a3418"),
    wall: c("#d9a066"),
    roof: c("#b4232c"),
    door: c("#a01822"),
    envLo: c("#2a0208"),
    envHi: c("#a43444"),
    box: c("#fff4ec"),
    boxI: 1.7,
    side: c("#ff8a8a"),
    sideI: 0.7,
    body: c("#9c0d20"),
    bodyA: 1,
    frame: 1,
    shadow: c("#1c0004"),
    shadowA: 0.5,
    glow: 0.3,
    expo: 1.2,
    ink: "#FFF4EA"
  }
};
var themeOf = (t) => THEMES[t] ? t : "night";
var NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;
var TONE = `uniform float uExpo;
vec3 tone(vec3 c){c*=uExpo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
var ENV = `uniform vec3 uEnvLo,uEnvHi,uBox,uSide;
float sbox(vec2 p,vec2 c,vec2 s,float e){vec2 d=abs(p-c)-s;return smoothstep(e,-e,max(d.x,d.y));}
vec3 env(vec3 d){vec3 o=mix(uEnvLo,uEnvHi,smoothstep(-.7,.9,d.y));
 vec2 a=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)));
 o+=uBox*sbox(a,vec2(-.15,.98),vec2(.9,.13),.15)*mix(.45,1.,smoothstep(.75,1.15,a.y))*smoothstep(1.3,-.6,a.x);
 o+=uBox*.35*sbox(a,vec2(.95,.62),vec2(.12,.2),.06);
 o+=uSide*sbox(a,vec2(-1.75,.05),vec2(.2,.62),.16);
 o+=uSide*.8*sbox(a,vec2(1.8,-.1),vec2(.16,.7),.16);
 o+=uSide*.35*sbox(a,vec2(0.,-1.05),vec2(1.2,.12),.12);
 return o;}`;
var VS = `attribute vec3 aCol;attribute vec2 aMat;attribute float aS;uniform float uStretch;varying vec3 vP,vN,vL,vLN,vC,vV;varying vec2 vM;varying float vS;
void main(){vS=aS;vec3 position=position+vec3(step(.0001,position.x)*uStretch,0.,0.);vL=position;vLN=normal;vC=aCol;vM=aMat;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);
vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
function litMaterial(th, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSky: { value: th.sky },
      uGround: { value: th.ground },
      uKey: { value: th.key.clone().multiplyScalar(th.keyI) },
      uKeyDir: { value: new THREE.Vector3(-0.45, 0.72, 0.62).normalize() },
      uWarm: { value: th.warm.clone() },
      uWarmPos: { value: new THREE.Vector3() },
      uWarmI: { value: 0 },
      uReach: { value: o.reach || 1.6 },
      uSnow: { value: th.snow },
      uEmit: { value: 0 },
      uGrain: { value: o.grain || 9 },
      uExpo: { value: th.expo },
      uGloss: { value: o.gloss || 0 },
      uFade: { value: 1 },
      uCut: { value: 9 },
      uStretch: { value: 0 },
      uMetal: { value: o.metal || 0 },
      uStripe: { value: o.stripe ? 1 : 0 },
      uTurn: { value: 0 },
      uStripeB: { value: o.stripe || th.snow },
      uIce: { value: o.ice || 0 },
      uSpark: { value: o.spark == null ? 1 : o.spark },
      uEnvLo: { value: th.envLo },
      uEnvHi: { value: th.envHi },
      uBox: { value: th.box.clone().multiplyScalar(th.boxI) },
      uSide: { value: th.side.clone().multiplyScalar(th.sideI) }
    },
    vertexShader: VS,
    side: o.side || THREE.FrontSide,
    transparent: !!o.transparent,
    premultipliedAlpha: true,
    fragmentShader: NOISE + TONE + ENV + `
uniform vec3 uSky,uGround,uKey,uKeyDir,uWarm,uWarmPos,uSnow;uniform float uWarmI,uReach,uEmit,uGrain,uGloss,uFade,uSpark,uCut,uMetal,uStripe,uTurn,uIce;uniform vec3 uStripeB;varying float vS;
varying vec3 vP,vN,vL,vLN,vC,vV;varying vec2 vM;
void main(){if(vS>uCut)discard;vec3 n=normalize(vN),v=normalize(vV);vec3 q=vL*uGrain;
 float sn=max(step(.99,vM.x),smoothstep(.32,.6,normalize(vLN).y+(vn(q*1.3)-.5)*.5)*step(.01,vM.x)*smoothstep(0.,.3,vM.x));
 vec3 g=vec3(vn(q*3.+vec3(.12,0,0))-vn(q*3.-vec3(.12,0,0)),vn(q*3.+vec3(0,.12,0))-vn(q*3.-vec3(0,.12,0)),vn(q*3.+vec3(0,0,.12))-vn(q*3.-vec3(0,0,.12)));
 vec3 g2=vec3(vn(q*9.)-.5,vn(q*9.+5.)-.5,vn(q*9.+11.)-.5);
 n=normalize(n-(g*.75+g2*.34)*sn);
 vec3 bc=vC;if(uStripe>.5){float a=atan(vL.y,vL.z)/6.28318+vL.x*.36-uTurn;float f=abs(fract(a*2.)-.5)*2.;float e=fwidth(f)+.012;bc=mix(vC,uStripeB,smoothstep(.5-e,.5+e,f));}
 vec3 al=mix(bc,uSnow,sn);
 float d=clamp((dot(n,uKeyDir)+.3)/1.3,0.,1.);
 vec3 amb=mix(uGround,uSky,n.y*.5+.5);
 vec3 L=uWarmPos-vP;float r=length(L)/uReach;L=normalize(L);
 float wd=clamp((dot(n,L)+.45)/1.45,0.,1.)/(1.+r*r*5.);
 vec3 col=al*(amb*.62+uKey*d*d+uWarm*uWarmI*wd*2.3);
 float f=.04+.96*pow(1.-max(dot(n,v),0.),5.);
 vec3 er=env(reflect(-v,n));float el=dot(er,vec3(.3,.5,.2)),ml=.13+min(el,1.3)*.62+d*d*dot(uKey,vec3(.33))*.3;col=mix(col,al*ml+al*uWarm*uWarmI*wd*.7+vec3(1.,.93,.8)*smoothstep(.95,1.7,el)*.45,uMetal*(1.-sn));col+=env(reflect(-v,n))*f*uGloss*(1.-sn);
 if(uIce>0.){float z=max(dot(n,v),0.);vec3 ee=env(reflect(-v,n));float fc=clamp(dot(n,normalize(vec3(-.5,.75,.42))),0.,1.);col=al*(.1+.45*dot(env(normalize(vec3(-n.xy*1.3,.35))),vec3(.33))+1.5*fc*fc)+vec3(1.1)*pow(fc,7.)+ee*(.12+.9*pow(1.-z,3.))+uWarm*uWarmI*pow(1.-z,2.)*.45;}
 float sp=h31(floor(vL*uGrain*11.));sp=smoothstep(.985,1.,sp)*sn*uSpark;
 col+=sp*(uKey*d*1.4+uWarm*uWarmI*wd*3.);
 col+=mix(vC*.12,uWarm*mix(1.,2.6,uEmit),uEmit)*vM.y*mix(.6,1.6,uEmit);
 gl_FragColor=vec4(tone(col)*uFade,uFade);}`
  });
}
function glassMaterial(th, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uEnvLo: { value: th.envLo },
      uEnvHi: { value: th.envHi },
      uBox: { value: th.box.clone().multiplyScalar(th.boxI) },
      uSide: { value: th.side.clone().multiplyScalar(th.sideI) },
      uExpo: { value: th.gexpo || th.expo },
      uWall: { value: o.wall || 1.1 },
      uBody: { value: (o.body || th.body).clone() },
      uBodyA: { value: o.bodyA == null ? th.bodyA : o.bodyA },
      uWarm: { value: th.warm.clone() },
      uWarmPos: { value: new THREE.Vector3() },
      uWarmI: { value: 0 },
      uLacquer: { value: o.lacquer || 0 },
      uRefl: { value: o.refl == null ? 1 : o.refl },
      uStretch: { value: 0 }
    },
    vertexShader: VS,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: o.side || THREE.FrontSide,
    fragmentShader: TONE + ENV + `
uniform float uWall,uBodyA,uWarmI,uLacquer,uRefl;uniform vec3 uBody,uWarm,uWarmPos;varying vec3 vP,vN,vL,vLN,vC,vV;varying vec2 vM;
void main(){vec3 n=normalize(vN),v=normalize(vV);if(dot(n,v)<0.)n=-n;float z=max(dot(n,v),0.),rho=sqrt(max(0.,1.-z*z));
 float F=.045+.955*pow(1.-z,4.);vec3 rf=env(reflect(-v,n))*uRefl;
 float w=smoothstep(uWall-.012,uWall+.012,rho);
 vec3 L=uWarmPos-vP;float wl=uWarmI/(1.+dot(L,L)*1.5);
 float t=clamp((rho-uWall)/(1.-uWall),0.,1.);
 vec3 bent=env(normalize(vec3(-n.xy*(1.2+t),.55-t*.9)));
 vec3 wallc=mix(uBody+bent*.55+uWarm*wl*(.25+.9*pow(t,3.)),uBody*(.35+.95*smoothstep(-.7,.8,n.y))+uWarm*wl*.12,uLacquer);
 float lip=exp(-pow((rho-uWall)/.022,2.));
 vec3 col=rf*(F*1.25+.05)+w*wallc*uBodyA+lip*(env(vec3(n.xy,.2))*.5+uWarm*wl*.5)*(1.-uLacquer*.6);
 float edge=smoothstep(.965,1.,rho);
 float a=clamp(w*uBodyA+edge*.25*(1.-uLacquer)+F*.25,0.,1.);
 col=tone(col);a=max(a,max(col.r,max(col.g,col.b))*.35);
 gl_FragColor=vec4(col*mix(1.,.94,edge),a);}`
  });
}
function flat(frag, uniforms, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    depthTest: o.depthTest !== false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: "varying vec2 vU;varying vec3 vP;void main(){vU=uv*2.-1.;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}",
    fragmentShader: NOISE + "varying vec2 vU;varying vec3 vP;" + frag
  });
}
var Shape2 = class {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.m = [];
  }
  add(geo, mat4, color, snow = 0, glow = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (mat4) g.applyMatrix4(mat4);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) {
      this.p.push(P[i]);
      this.n.push(N[i]);
    }
    for (let i = 0; i < P.length / 3; i++) {
      this.c.push(color.r, color.g, color.b);
      this.m.push(snow, glow);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("aCol", new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute("aMat", new THREE.Float32BufferAttribute(this.m, 2));
    return g;
  }
};
var at = (x, y, z, s = 1, ry = 0, rz = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
function fir(shape, th, m, seed, snow = 0.8) {
  const R = rng(seed), tiers = 6, seg = 22, P = [], push = (a, b, d) => P.push(...a, ...b, ...d);
  shape.add(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 8), m.clone().multiply(at(0, 0.08, 0)), th.trunk, 0);
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1), y0 = 0.13 + k * 0.68, r = lerp(0.31, 0.075, Math.pow(k, 0.85)), h = lerp(0.3, 0.2, k), top = [0, y0 + h, 0], ring = [], inner = [];
    const tw = R() * 6;
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2 + tw, tip = i % 2 === 0, rr = r * (tip ? 0.88 + R() * 0.24 : 0.58 + R() * 0.1);
      ring.push([Math.cos(a) * rr, y0 - (tip ? 0.035 + R() * 0.03 : -0.02), Math.sin(a) * rr]);
      const ri = rr * 0.5;
      inner.push([Math.cos(a) * ri, y0 + h * 0.42, Math.sin(a) * ri]);
    }
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      push(top, inner[j], inner[i]);
      push(inner[i], inner[j], ring[j]);
      push(inner[i], ring[j], ring[i]);
      push(ring[i], ring[j], [0, y0 + 0.05, 0]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  shape.add(g, m, th.tree, snow);
}
function house(shape, th, m) {
  const box = (w, h, d, x, y, z, col2, sn, gl) => shape.add(new THREE.BoxGeometry(w, h, d), m.clone().multiply(at(x, y, z)), col2, sn, gl);
  const pane = new THREE.Color("#5b4a3a"), ex = (pts, d, z, col2, sn, bev) => {
    const s = new THREE.Shape();
    pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p));
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!bev, bevelSize: bev || 0, bevelThickness: bev || 0, bevelSegments: 4 });
    shape.add(g, m.clone().multiply(at(0, 0, z)), col2, sn);
  };
  ex([[-0.42, 0], [0.42, 0], [0.42, 0.42], [0, 0.78], [-0.42, 0.42]], 0.62, -0.31, th.wall, 0);
  for (let i = 0; i < 5; i++) box(0.86, 0.012, 0.64, 0, 0.045 + i * 0.085, 0, th.wall.clone().multiplyScalar(0.62), 0);
  ex([[-0.55, 0.37], [-0.5, 0.33], [0, 0.77], [0.5, 0.33], [0.55, 0.37], [0, 0.86]], 0.76, -0.38, th.roof, 0, 8e-3);
  ex([[-0.56, 0.39], [-0.52, 0.375], [0, 0.845], [0.52, 0.375], [0.56, 0.39], [0.5, 0.5], [0.06, 0.95], [-0.06, 0.95], [-0.5, 0.5]], 0.7, -0.35, th.snow, 1, 0.035);
  box(0.13, 0.3, 0.13, 0.26, 0.84, -0.08, th.wall.clone().multiplyScalar(0.7), 0);
  shape.add(new THREE.SphereGeometry(0.1, 16, 10), m.clone().multiply(at(0.26, 1, -0.08, [1, 0.55, 1])), th.snow, 1);
  box(0.17, 0.3, 0.03, 0, 0.15, 0.315, th.door, 0);
  for (const x of [-0.255, 0.255]) {
    box(0.2, 0.2, 0.02, x, 0.23, 0.312, pane, 0, 1);
    box(0.022, 0.22, 0.03, x, 0.23, 0.322, th.roof, 0);
    box(0.22, 0.022, 0.03, x, 0.23, 0.322, th.roof, 0);
    box(0.26, 0.03, 0.06, x, 0.115, 0.33, th.snow, 1);
  }
  shape.add(new THREE.CircleGeometry(0.075, 20), m.clone().multiply(at(0, 0.54, 0.322)), pane, 0, 1);
  box(0.15, 0.016, 0.02, 0, 0.54, 0.325, th.roof, 0);
  box(0.016, 0.15, 0.02, 0, 0.54, 0.325, th.roof, 0);
}
function drift(geo, height, half, r) {
  const g = geo.clone(), p = g.attributes.position, cut = [];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = height(x, z);
    if (y <= h) {
      cut.push(0);
      continue;
    }
    cut.push(1);
    for (let k = 0; k < 3; k++) {
      const cx = clamp(x, -half, half), ax = x - cx, d = Math.hypot(ax, z), m = Math.sqrt(Math.max(0, r * r - h * h));
      if (d > m) {
        x = cx + ax * m / d;
        z *= m / d;
        h = height(x, z);
      }
    }
    p.setXYZ(i, x, h, z);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) if (!cut[i]) {
    v.fromBufferAttribute(n, i);
    v.y = v.y * 0.35 + 0.42;
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
var capsule = (half, r, cap = 40, rad = 96, len = 60) => {
  const pts = [];
  for (let i = 0; i <= cap; i++) {
    const a = -Math.PI / 2 + i / cap * Math.PI / 2;
    pts.push([-half + Math.sin(a) * r, Math.cos(a) * r, Math.sin(a), Math.cos(a)]);
  }
  for (let i = 1; i < len; i++) pts.push([-half + 2 * half * i / len, r, 0, 1]);
  for (let i = 0; i <= cap; i++) {
    const a = i / cap * Math.PI / 2;
    pts.push([half + Math.sin(a) * r, Math.cos(a) * r, Math.sin(a), Math.cos(a)]);
  }
  const P = [], N = [], I = [], w = rad + 1;
  for (const [x, rr, nx, nr] of pts) for (let j = 0; j <= rad; j++) {
    const a = j / rad * Math.PI * 2;
    P.push(x, Math.cos(a) * rr, Math.sin(a) * rr);
    N.push(nx, Math.cos(a) * nr, Math.sin(a) * nr);
  }
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < rad; j++) {
    const a = i * w + j, b = a + w;
    I.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  return g;
};
var Soft = class {
  constructor(mat, color) {
    const g = new THREE.SphereGeometry(1, 72, 48);
    this.n = g.attributes.position.array.slice();
    this.mesh = new THREE.Mesh(paint(g, color), mat);
    const q = this.mesh.geometry.attributes.position.array;
    this.n = q.slice();
    this.mesh.geometry.attributes.normal.array.set(this.n);
  }
  to(hx, hy, hz, r) {
    const P = this.mesh.geometry.attributes.position, a = P.array, n = this.n, cx = Math.max(0, hx - r), cy = Math.max(0, hy - r), cz = Math.max(0, hz - r);
    for (let i = 0; i < n.length; i += 3) {
      a[i] = n[i] * r + Math.sign(Math.round(n[i] * 1e4)) * cx;
      a[i + 1] = n[i + 1] * r + Math.sign(Math.round(n[i + 1] * 1e4)) * cy;
      a[i + 2] = n[i + 2] * r + Math.sign(Math.round(n[i + 2] * 1e4)) * cz;
    }
    P.needsUpdate = true;
    return this;
  }
};
var paint = (geo, color, snow = 0, glow = 0) => new Shape2().add(geo, null, color, snow, glow).build();
function flakes(count, th, size) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), al = new Float32Array(count), sz = new Float32Array(count), R = rng(count);
  for (let i = 0; i < count; i++) sz[i] = 0.55 + R() * R() * 1.1;
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aA", new THREE.BufferAttribute(al, 1));
  g.setAttribute("aS", new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: { uPx: { value: 1 }, uSize: { value: size }, uWarm: { value: th.warm.clone() }, uWarmPos: { value: new THREE.Vector3() }, uWarmI: { value: 0 }, uCol: { value: th.snow } },
    vertexShader: "attribute float aA,aS;uniform float uPx,uSize,uWarmI;uniform vec3 uWarmPos;varying float vA,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vA=aA;vec3 d=uWarmPos-w.xyz;vW=uWarmI/(1.+dot(d,d)*2.);gl_Position=projectionMatrix*viewMatrix*w;gl_PointSize=max(1.5,uSize*aS*uPx);}",
    fragmentShader: "uniform vec3 uCol,uWarm;varying float vA,vW;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.25,d)*vA;vec3 c=pow(mix(uCol,uWarm*1.3+.25,clamp(vW*.7,0.,.6)),vec3(1./2.2));gl_FragColor=vec4(min(c,1.)*a,a);}"
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  return pts;
}
var R3 = null;
var failed = false;
var live = /* @__PURE__ */ new Set();
var raf = 0;
var last = 0;
function renderer() {
  if (R3 || failed) return R3;
  try {
    R3 = new THREE.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" });
    R3.setPixelRatio(1);
    R3.autoClear = false;
    R3.setClearColor(0, 0);
    R3.sortObjects = true;
  } catch (e) {
    failed = true;
  }
  return R3;
}
function loop(t) {
  raf = 0;
  const dt = Math.min(0.05, (t - last) / 1e3 || 0.016);
  last = t;
  let more = false;
  for (const s of live) {
    if (!s.on || s.manual) continue;
    if (s.awake) {
      s.frame(dt);
      more = true;
    }
  }
  if (more) raf = requestAnimationFrame(loop);
}
var Stage = class {
  constructor(el, o) {
    const { manual } = o;
    this.el = el;
    this.make = o.build;
    if (this.make) o = this.make(this.ratio());
    const { w, h, pad = [0.5, 0.5, 0.7, 0.5], step, scenes } = o;
    this.w = w;
    this.h = h;
    this.pad = pad;
    this.stepFn = step;
    this.scenes = scenes;
    this.manual = manual;
    this.awake = true;
    this.on = true;
    const cv = this.cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    this.place();
    el.appendChild(cv);
    this.ctx = cv.getContext("2d");
    this.camera = new THREE.PerspectiveCamera();
    this.lens();
    this.ok = !!renderer();
    live.add(this);
    if (typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => {
        this.size();
        if (!this.manual) this.wake();
      });
      this.ro.observe(el);
    }
    if (typeof IntersectionObserver !== "undefined" && !manual) {
      this.io = new IntersectionObserver((e) => {
        this.on = e[e.length - 1].isIntersecting;
        if (this.on) this.wake();
      }, { rootMargin: "80px" });
      this.io.observe(el);
    }
    this.size();
    if (!manual) this.wake();
  }
  ratio() {
    const r = (this.el.offsetWidth || 1) / (this.el.offsetHeight || 1);
    return clamp(r, 1, 24);
  }
  place() {
    const { w, h, pad } = this, cv = this.cv, [t, r, b, l] = pad;
    cv.style.cssText = `position:absolute;pointer-events:none;display:block;left:${-l / w * 100}%;top:${-t / h * 100}%;width:${(w + l + r) / w * 100}%;height:${(h + t + b) / h * 100}%`;
  }
  lens() {
    this.D = Math.max(14, this.w * 3);
    const [t, r, b, l] = this.pad, n = this.D * 0.5, k = n / this.D, W = this.w / 2, H = this.h / 2;
    this.camera.position.set(0, 0, this.D);
    this.camera.updateMatrixWorld();
    this.camera.projectionMatrix.makePerspective(-(W + l) * k, (W + r) * k, (H + t) * k, -(H + b) * k, n, this.D * 1.5);
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  }
  size() {
    if (this.make && this.el.offsetWidth && Math.abs(this.ratio() - this.w / this.h) > 0.02) {
      const old = this.scenes, o = this.make(this.ratio());
      this.w = o.w;
      this.h = o.h;
      this.pad = o.pad;
      this.stepFn = o.step;
      this.scenes = o.scenes;
      wipe(old);
      this.place();
      this.lens();
    }
    const box = this.el.getBoundingClientRect(), W = this.el.offsetWidth || box.width, H = this.el.offsetHeight || box.height, d = Math.min(3, (typeof devicePixelRatio === "number" ? devicePixelRatio : 1) || 1), [t, r, b, l] = this.pad;
    this.px = W / this.w * d;
    const cw = Math.max(1, Math.round(W * (this.w + l + r) / this.w * d)), ch = Math.max(1, Math.round(H * (this.h + t + b) / this.h * d));
    if (cw !== this.cv.width || ch !== this.cv.height) {
      this.cv.width = cw;
      this.cv.height = ch;
      this.dirty = true;
    }
  }
  wake() {
    this.awake = true;
    if (!raf && !this.manual && typeof requestAnimationFrame !== "undefined") {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  }
  frame(dt) {
    this.awake = !!this.stepFn(dt);
    this.draw();
  }
  draw() {
    const g = renderer();
    if (!g) return;
    const w = this.cv.width, h = this.cv.height;
    if (w < 2 || h < 2) return;
    const s = g.getSize(new THREE.Vector2());
    if (s.x < w || s.y < h) g.setSize(Math.max(s.x, w), Math.max(s.y, h), false);
    const H = g.domElement.height;
    g.setViewport(0, H - h - (H - g.getSize(new THREE.Vector2()).y), w, h);
    g.setScissor(0, H - h, w, h);
    g.setScissorTest(true);
    g.clear();
    this.scenes.forEach((sc, i) => {
      if (i) g.clearDepth();
      g.render(sc, this.camera);
    });
    this.ctx.clearRect(0, 0, w, h);
    this.ctx.drawImage(g.domElement, 0, 0, w, h, 0, 0, w, h);
  }
  destroy() {
    live.delete(this);
    if (this.ro) this.ro.disconnect();
    if (this.io) this.io.disconnect();
    wipe(this.scenes);
    this.cv.remove();
  }
};
var wipe = (scenes) => scenes.forEach((s) => s.traverse((o) => {
  if (o.geometry) o.geometry.dispose();
  if (o.material) o.material.dispose();
}));
function style(id, text) {
  if (document.getElementById(id)) return;
  const s = document.createElement("style");
  s.id = id;
  s.textContent = text;
  document.head.appendChild(s);
}
function under(th, W, H, half, y) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), flat(
    `uniform vec3 uS,uW;uniform float uA,uG,uX,uHalf,uY;void main(){float y=(vP.y-uY);float dx=max(0.,abs(vP.x)-uHalf);float s=exp(-dx*dx*7.)*exp(-y*y*(y>0.?14.:26.))*uA;
    float ex=vP.x-uX;float g=(exp(-ex*ex*1.6)*exp(-y*y*16.)+.55*exp(-ex*ex*.5)*exp(-y*y*5.))*uG;vec3 w=pow(uW,vec3(1./2.2));float e=smoothstep(1.,.6,abs(vU.x))*smoothstep(1.,.55,abs(vU.y));gl_FragColor=vec4(uS*s*(1.-g)+w*g*.8,clamp(s+g*.35,0.,1.))*e;}`,
    { uS: { value: th.shadow.clone() }, uW: { value: th.warm }, uA: { value: th.shadowA }, uG: { value: 0 }, uX: { value: 0 }, uHalf: { value: half }, uY: { value: y } }
  ));
  m.position.set(0, y, -1.2);
  m.renderOrder = -10;
  return m;
}
function fill(th, half, r, a = 1, z = -0.9, c0 = th.back0, c1 = th.back1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * (half + r) + 0.2, 2 * r + 0.2), flat(
    `uniform vec3 uA,uB,uW;uniform float uX,uI,uHalf,uR,uO,uK;void main(){vec2 q=vec2(max(abs(vP.x)-uHalf,0.),vP.y);float d=length(q)-uR;float a=smoothstep(.012,-.012,d)*uO;vec3 c=mix(uA,uB,smoothstep(.9,-1.,vP.y));c*=mix(1.,.6,smoothstep(-.4,0.,d));float g=vP.x-uX;float gk=uI*exp(-(g*g*uK+(vP.y+.75)*(vP.y+.75)*1.5));c=mix(c,uW*1.05,clamp(gk,0.,.92));gl_FragColor=vec4(pow(c,vec3(1./2.2))*a,a);}`,
    { uA: { value: c0 }, uB: { value: c1 }, uW: { value: th.warm }, uX: { value: 0 }, uI: { value: 0 }, uHalf: { value: half }, uR: { value: r }, uO: { value: a }, uK: { value: 0.12 } }
  ));
  m.position.z = z;
  m.renderOrder = -5;
  return m;
}

// source/winter/toggle.js
var CSS = `.wt-toggle{appearance:none;-webkit-appearance:none;position:relative;display:inline-block;flex:none;box-sizing:border-box;width:calc(var(--wt-size,64px)*2.14);height:var(--wt-size,64px);margin:0;padding:0;border:0;border-radius:999px;background:none;cursor:pointer;touch-action:pan-y;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.wt-toggle:focus{outline:none}.wt-toggle:focus-visible{outline:2px solid currentColor;outline-offset:6px}.wt-toggle:disabled{cursor:not-allowed;opacity:.45}`;
var HALF = 1.14;
var OUT = 1;
var IN = 0.855;
var BALL = 0.79;
var TRAVEL = HALF + 0.02;
var hills = (x, z) => -0.4 + 0.07 * Math.sin(x * 2.1 + 0.8) + 0.05 * Math.sin(x * 4.3 + z * 3 + 2) - 0.1 * z;
var moundY = (x, z) => -0.3 + 0.05 * Math.sin(x * 3 + 1) - 0.16 * z - 0.1 * x * x;
var SKY = { night: ["#05070f", "#18233f", "#3f8fd6", "#bfe3f7"], snow: ["#22355c", "#5f7bab", "#3f93dc", "#a9d8f4"], classic: ["#0b1230", "#2c3566", "#4a9fdc", "#d3ecf8"] };
function mountToggle(host, o = {}) {
  style("wt-toggle-css", CSS);
  const name = themeOf(o.theme), th = name === "snow" ? { ...THEMES.snow, tree: new THREE.Color("#6f9a92"), wall: new THREE.Color("#f3dfbf"), roof: new THREE.Color("#8d6f5c"), door: new THREE.Color("#a8674a") } : THEMES[name], calm = reduced(), R = rng(7);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "wt-toggle";
  btn.setAttribute("role", "switch");
  btn.setAttribute("aria-label", o.label || "Toggle");
  if (o.size) btn.style.setProperty("--wt-size", typeof o.size === "number" ? o.size + "px" : o.size);
  if (o.disabled) btn.disabled = true;
  host.appendChild(btn);
  let on = !!o.checked;
  const back = new THREE.Scene(), ball = new THREE.Scene(), front = new THREE.Scene();
  const shade = under(th, 6.2, 1.6, HALF, -1.1);
  back.add(shade);
  const [n0, n1, d0, d1] = SKY[name].map((h) => new THREE.Color(h)), skyA = n0.clone(), skyB = n1.clone();
  const nightU = { uA: { value: skyA }, uB: { value: skyB }, uD: { value: 0 }, uHalf: { value: HALF }, uR: { value: IN + 0.02 }, uPx: { value: 0.02 } };
  const night = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.2), flat(`uniform vec3 uA,uB;uniform float uD,uHalf,uR,uPx;void main(){vec2 q=vec2(max(abs(vP.x)-uHalf,0.),vP.y);float d=length(q)-uR;float a=smoothstep(.012,-.012,d);
    float k=smoothstep(.7,-.55,vP.y+ (vn(vec3(vP.xy*1.7,3.))-.5)*.35);vec3 c=mix(uA,uB,k);
    vec2 g=vP.xy*9.,ce=floor(g);float s=h31(vec3(ce,2.));vec2 o=vec2(h31(vec3(ce,5.)),h31(vec3(ce,8.)))*.6+.2;float st=smoothstep(.16,.02,length(fract(g)-o))*step(.8,s)*smoothstep(-.3,.2,vP.y);c+=vec3(.75,.82,1.)*st*(1.-uD)*(1.-uD);
    vec2 m=vP.xy-vec2(1.02,mix(.34,-1.1,uD));float md=length(m)-.2,cr=length(m-vec2(-.1,.07))-.18;float mo=smoothstep(uPx,-uPx,md)*smoothstep(-uPx,uPx,cr);c=mix(c,vec3(.95,.93,.82),mo);c+=vec3(.5,.55,.75)*exp(-max(md,0.)*5.)*.22*(1.-uD);
    vec2 u=vP.xy-vec2(-1.0,mix(-1.2,.33,uD));float sd=length(u)-.22;c+=vec3(1.,.72,.32)*exp(-max(sd,0.)*3.4)*.5*uD;c=mix(c,vec3(1.,.83,.42),smoothstep(uPx,-uPx,sd));
    c*=mix(1.,.72,smoothstep(-.3,0.,d));
    gl_FragColor=vec4(pow(c,vec3(1./2.2))*a,a);}`, nightU));
  night.position.z = -0.9;
  night.renderOrder = -5;
  back.add(night);
  const lit = litMaterial(th, { reach: 1.7, grain: 8 });
  const land = new Shape2();
  land.add(drift(capsule(HALF, IN - 0.01, 30, 90, 90), hills, HALF, IN - 0.01), null, th.snow, 1);
  for (const [x2, z, s, i] of [[-1.42, -0.25, 0.62, 1], [-1.02, 0.02, 0.98, 2], [-0.52, -0.3, 0.66, 3], [-0.16, -0.1, 0.42, 4], [0.34, -0.32, 0.7, 5], [0.78, -0.02, 0.5, 6], [1.12, -0.28, 0.84, 7], [1.52, -0.12, 0.54, 8]]) fir(land, th, at(x2, hills(x2, z) - 0.03, z, s, i), i * 13);
  back.add(new THREE.Mesh(land.build(), lit));
  const N = 110, air = flakes(N, th, 0.034), A = air.geometry.attributes;
  back.add(air);
  const globe = new THREE.Group(), inside = new THREE.Group();
  ball.add(globe);
  globe.add(inside);
  const discU = { uA: { value: skyA }, uB: { value: skyB }, uW: { value: th.warm }, uI: { value: 0 } };
  const disc = new THREE.Mesh(new THREE.CircleGeometry(BALL - 4e-3, 72), flat(`uniform vec3 uA,uB,uW;uniform float uI;void main(){float r=length(vU);vec3 c=mix(uA,uB,smoothstep(.8,-.6,vU.y));c*=mix(1.,.7,smoothstep(.55,1.,r));c+=uW*uI*(.34*exp(-dot(vU-vec2(.0,-.12),vU-vec2(.0,-.12))*3.2));gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`, discU));
  disc.position.z = -0.02;
  disc.renderOrder = -5;
  disc.material.depthTest = false;
  disc.material.transparent = false;
  globe.add(disc);
  const litIn = litMaterial(th, { reach: 0.95, grain: 11 });
  const world = new Shape2();
  world.add(drift(new THREE.SphereGeometry(BALL - 0.05, 96, 64), moundY, 0, BALL - 0.05), null, th.snow, 1);
  house(world, th, at(0.03, -0.33, 0.06, 0.66, -0.36));
  fir(world, th, at(-0.44, -0.36, 0.02, 0.6, 1), 31);
  fir(world, th, at(0.47, -0.4, -0.12, 0.5, 2), 47);
  inside.add(new THREE.Mesh(world.build(), litIn));
  const M = 46, airIn = flakes(M, th, 0.034), B = airIn.geometry.attributes;
  inside.add(airIn);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), flat("uniform vec3 uW;uniform float uI;void main(){float g=exp(-dot(vU,vU)*4.5)*uI;vec3 c=pow(uW,vec3(1./2.2))*g;gl_FragColor=vec4(c*.55,g*.1);}", { uW: { value: th.warm }, uI: { value: 0 } }));
  halo.position.set(0.05, -0.16, 0.5);
  inside.add(halo);
  const orb = glassMaterial(th, { wall: 0.93, refl: name === "snow" ? 0.4 : 0.7, bodyA: name === "snow" ? 0.3 : 0.34, body: name === "classic" ? new THREE.Color("#5a1018") : th.body });
  globe.add(new THREE.Mesh(paint(new THREE.SphereGeometry(BALL, 96, 64), th.snow), orb));
  const skin = glassMaterial(th, { wall: IN / OUT, lacquer: th.frame });
  front.add(new THREE.Mesh(paint(capsule(HALF, OUT, 40, 128, 2), th.snow), skin));
  const ngt = [new THREE.Color("#2c3a5e"), new THREE.Color("#10131f"), new THREE.Color("#93a8dc").multiplyScalar(0.62)], day = [new THREE.Color("#9cc4ea"), new THREE.Color("#8b93a8"), new THREE.Color("#fff3da").multiplyScalar(1.05)];
  if (name === "snow") {
    ngt[0].multiplyScalar(1.7);
    ngt[1].multiplyScalar(2.2);
  }
  for (const m of [lit, litIn]) {
    m.uniforms.uSky.value = new THREE.Color();
    m.uniforms.uGround.value = new THREE.Color();
    m.uniforms.uKey.value = new THREE.Color();
    m.uniforms.uExpo.value = name === "snow" ? 0.92 : 1.1;
  }
  const x = new Spring(on ? 1 : 0, 120, 15.5), light = new Spring(on ? 1 : 0, 60, 13), press = new Spring(0, 420, 30), roll = new Spring(on ? 1 : 0, 105, 12.5);
  let storm = 0, stormIn = 0, t = 0, drag = null;
  const P = [], Q = [];
  const born = (p, half, r, floor, any) => {
    p.x = (R() * 2 - 1) * (half + r * 0.8);
    const m = Math.sqrt(Math.max(0, r * r - Math.pow(Math.max(0, Math.abs(p.x) - half), 2))) * 0.94;
    p.z = (R() * 2 - 1) * 0.4 * m;
    p.y = any ? lerp(floor(p.x, p.z), m, R()) : Math.sqrt(Math.max(0, m * m - p.z * p.z));
    p.vx = p.vy = p.vz = 0;
    p.a = 0;
    p.s = R() * 9;
    p.rest = 0;
  };
  for (let i = 0; i < N; i++) {
    const p = {};
    born(p, HALF, IN, hills, true);
    P.push(p);
  }
  for (let i = 0; i < M; i++) {
    const p = {};
    born(p, 0, BALL - 0.06, moundY, true);
    Q.push(p);
  }
  const wind = (p, dt, half, r, floor, gust, turb, gx, gy, falling) => {
    p.vx += ((Math.sin(p.y * 5 + t * 1.7 + p.s) * 0.5 + gust) * turb * 4 - p.vx * 1.7 + gx) * dt;
    p.vy += (Math.cos(p.x * 4 + t * 2.1 + p.s * 2) * turb * 3.4 + gy * 0.5 - p.vy * 1.9) * dt;
    p.vz += (Math.sin(p.x * 3 - t * 1.3 + p.s) * turb * 1.6 - p.vz * 2) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    const ax = p.x - clamp(p.x, -half, half), d = Math.hypot(ax, p.y, p.z), lim = r * 0.95;
    if (d > lim) {
      const k = lim / d;
      p.x = clamp(p.x, -half, half) + ax * k;
      p.y *= k;
      p.z *= k;
      p.vx *= 0.4;
      p.vy *= 0.3;
    }
    const f = floor(p.x, p.z);
    if (p.y < f) {
      p.y = f;
      p.vy = Math.max(0, p.vy);
      p.vx *= 0.8;
      p.rest += dt;
      if (falling > 0.02 && p.rest > 0.5 + p.s * 0.1) born(p, half, r, floor, false);
    } else p.rest = 0;
    p.a += ((p.rest ? 0.25 : 0.95) - p.a) * Math.min(1, dt * 5);
  };
  const stage = new Stage(btn, { w: 2 * (HALF + OUT), h: 2, pad: [0.3, 1, 0.85, 1], manual: o.manual, scenes: [back, ball, front], step });
  btn.style.setProperty("--wt-ratio", HALF + OUT);
  function step(dt) {
    t += dt;
    if (!drag) x.step(dt);
    roll.to = x.x;
    if (drag) roll.to = x.x;
    roll.step(dt);
    light.to = (drag ? x.x > 0.5 : on) ? 1 : 0;
    light.step(dt);
    press.step(dt);
    const sp = Math.abs(drag ? drag.v : x.v);
    if (!calm) {
      storm = Math.max(storm * Math.exp(-dt * 0.95), Math.min(1, sp * 0.34));
      stormIn = Math.max(stormIn * Math.exp(-dt * 0.8), Math.min(1, sp * 0.42));
    }
    const I = clamp(light.x, 0, 1.2), flick = I * (1 + (calm ? 0 : 0.035 * Math.sin(t * 7.3) * Math.sin(t * 3.1))), bx = lerp(-TRAVEL, TRAVEL, x.x), ang = calm ? 0 : -roll.x * Math.PI * 2;
    globe.position.x = bx;
    const sq = 1 - press.x * 0.035;
    globe.scale.setScalar(sq);
    inside.rotation.z = ang;
    const dir = Math.sign(drag ? drag.v : x.v), fall = calm ? 0 : 0.55, D = clamp(light.x);
    skyA.lerpColors(n0, d0, D);
    skyB.lerpColors(n1, d1, D);
    nightU.uD.value = D;
    nightU.uPx.value = 1 / (stage ? stage.px : 60);
    for (const m of [lit, litIn]) {
      m.uniforms.uSky.value.lerpColors(ngt[0], day[0], D);
      m.uniforms.uGround.value.lerpColors(ngt[1], day[1], D);
      m.uniforms.uKey.value.lerpColors(ngt[2], day[2], D);
    }
    for (let i = 0; i < N; i++) {
      const p = P[i], near = Math.exp(-Math.pow(p.x - bx, 2) * 1.6);
      wind(p, dt, HALF, IN - 0.02, hills, dir * near * 1.6, storm * (0.5 + near), 0, calm ? 0 : -(0.5 + 0.28 * Math.sin(p.s)), fall);
      if (storm > 0.3 && p.rest && R() < storm * near * 0.25) {
        p.vy = 0.8 + R() * 1.5;
        p.y += 0.02;
      }
      A.position.setXYZ(i, p.x, p.y, p.z);
      A.aA.setX(i, calm ? 0 : p.a * clamp(fall * 1.1 + storm));
    }
    const gx = -Math.sin(ang) * 0.8, gy = -Math.cos(ang) * 0.9;
    for (let i = 0; i < M; i++) {
      const p = Q[i];
      wind(p, dt, 0, BALL - 0.07, moundY, 0, stormIn, gx, gy, fall);
      if (stormIn > 0.3 && p.rest && R() < stormIn * 0.3) {
        p.vy = 0.7 + R();
        p.y += 0.02;
      }
      B.position.setXYZ(i, p.x, p.y, p.z);
      B.aA.setX(i, calm ? 0 : p.a * clamp(fall + stormIn));
    }
    A.position.needsUpdate = A.aA.needsUpdate = B.position.needsUpdate = B.aA.needsUpdate = true;
    const wp = new THREE.Vector3(0.05, -0.12, 0.55).applyMatrix4(inside.updateWorldMatrix(true, false) || inside.matrixWorld), W = flick * th.warmI * 0.3;
    litIn.uniforms.uWarmPos.value.copy(wp);
    litIn.uniforms.uWarmI.value = W * (name === "night" ? 0.75 : name === "snow" ? 0.2 : 0.34);
    litIn.uniforms.uEmit.value = clamp(flick) * 0.4;
    lit.uniforms.uWarmPos.value.set(bx, -0.05, 0.5);
    lit.uniforms.uWarmI.value = W * 1.15;
    discU.uI.value = 0;
    halo.material.uniforms.uI.value = flick * 0.12;
    for (const m of [skin, orb]) {
      m.uniforms.uSide.value.copy(th.side).multiplyScalar(th.sideI * lerp(0.3, 1, clamp(I)));
      m.uniforms.uWarmPos.value.set(bx, -0.35, 0.4);
      m.uniforms.uWarmI.value = W;
    }
    for (const f of [air, airIn]) {
      f.material.uniforms.uPx.value = stage ? stage.px : 1;
      f.material.uniforms.uWarmPos.value.copy(wp);
      f.material.uniforms.uWarmI.value = W;
    }
    shade.material.uniforms.uG.value = flick * th.glow * 0.45;
    shade.material.uniforms.uX.value = bx;
    return on && !calm || drag || !x.still || !light.still || !press.still || !roll.still || storm > 0.02 || stormIn > 0.02;
  }
  const show = () => {
    btn.setAttribute("aria-checked", String(on));
    x.to = on ? 1 : 0;
    stage.wake();
  };
  const set = (v, quiet) => {
    v = !!v;
    const changed = v !== on;
    on = v;
    if (calm) {
      x.set(on ? 1 : 0);
      roll.set(on ? 1 : 0);
    }
    show();
    if (changed && !quiet && o.onChange) o.onChange(on);
  };
  let moved = false;
  btn.addEventListener("click", () => {
    if (moved) {
      moved = false;
      return;
    }
    set(!on);
  });
  btn.addEventListener("pointerdown", (e) => {
    if (btn.disabled || e.button) return;
    moved = false;
    press.to = 1;
    drag = null;
    const w = btn.offsetWidth, k = 2 * (HALF + OUT) / (2 * TRAVEL) / w;
    let sx = e.clientX, x0 = x.x, lx = x.x, lt = performance.now();
    const mv = (ev) => {
      const d = ev.clientX - sx;
      if (!moved && Math.abs(d) < 5) return;
      if (!moved) {
        moved = true;
        try {
          btn.setPointerCapture(e.pointerId);
        } catch (_) {
        }
        drag = { v: 0 };
      }
      const n = performance.now();
      x.x = clamp(x0 + d * k, -0.03, 1.03);
      drag.v = lerp(drag.v, (x.x - lx) / Math.max(4e-3, (n - lt) / 1e3), 0.5);
      lx = x.x;
      lt = n;
      stage.wake();
    };
    const up = () => {
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      press.to = 0;
      if (drag) {
        x.v = clamp(drag.v, -7, 7);
        const go = x.x + x.v * 0.12 > 0.5;
        drag = null;
        set(go);
        setTimeout(() => {
          moved = false;
        }, 0);
      }
      stage.wake();
    };
    addEventListener("pointermove", mv);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    stage.wake();
  });
  btn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      set(true);
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      set(false);
    }
  });
  show();
  if (o.manual) stage.frame(0.016);
  return { element: btn, stage, get checked() {
    return on;
  }, set, tick: (dt) => stage.frame(dt), destroy() {
    stage.destroy();
    btn.remove();
  } };
}

// source/winter/slider.js
var CSS2 = `.wt-slider{position:relative;display:block;width:100%;height:var(--wt-size,44px);box-sizing:border-box;color:var(--wt-ink)}
.wt-slider input{position:absolute;z-index:1;inset:-6px 0;width:100%;height:calc(100% + 12px);margin:0;opacity:0;cursor:grab;touch-action:pan-y}.wt-slider input:active{cursor:grabbing}.wt-slider input:disabled{cursor:not-allowed}
.wt-slider:has(input:focus-visible){outline:2px solid currentColor;outline-offset:8px;border-radius:999px}`;
var GROUND = { night: ["#2c5688", "#5a8fc0"], snow: ["#5f9fd6", "#9ccdf0"], classic: ["#8f0c1c", "#c61a2e"] };
function mountSlider(host, o = {}) {
  style("wt-slider-css", CSS2);
  const name = themeOf(o.theme), th = THEMES[name], calm = reduced(), R = rng(11);
  const el = document.createElement("div");
  el.className = "wt-slider";
  el.style.setProperty("--wt-ink", th.ink);
  if (o.size) el.style.setProperty("--wt-size", typeof o.size === "number" ? o.size + "px" : o.size);
  const input = document.createElement("input");
  input.type = "range";
  input.min = o.min == null ? 0 : o.min;
  input.max = o.max == null ? 100 : o.max;
  input.step = o.step == null ? 1 : o.step;
  input.value = o.value == null ? 40 : o.value;
  input.setAttribute("aria-label", o.label || "Value");
  if (o.disabled) {
    input.disabled = true;
    el.style.opacity = 0.45;
  }
  el.appendChild(input);
  host.appendChild(el);
  const frac = () => (input.value - input.min) / (input.max - input.min || 1), pos = new Spring(frac(), 260, 26), glow = new Spring(0, 90, 16);
  let W = 1, roll = 0, t = 0, px0 = null;
  const quat = new THREE.Quaternion(), axis = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const rad = (v) => lerp(0.6, 1.22, Math.sqrt(clamp(v)));
  const span = (v) => lerp(-W + 0.82, W - 1.2, v);
  const build = (ratio) => {
    W = ratio;
    const half = Math.max(0.01, ratio - 1), a = new THREE.Scene(), b = new THREE.Scene(), [ga, gb] = GROUND[name].map((h) => new THREE.Color(h));
    const shade = under(th, 2 * W + 1.6, 1.5, half, -1.08);
    a.add(shade);
    const U = { uSnow: { value: th.snow }, uSky: { value: th.sky }, uGround: { value: th.ground }, uKey: { value: th.key.clone().multiplyScalar(th.keyI) }, uGa: { value: ga }, uGb: { value: gb }, uX: { value: 0 }, uHalf: { value: half }, uE: { value: th.expo }, uI: { value: 1 }, uR: { value: 1 }, uG: { value: 0 } };
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(2 * W + 0.2, 2.2), flat(`uniform vec3 uSnow,uSky,uGround,uKey,uGa,uGb;uniform float uX,uHalf,uE,uI,uR,uG;
      float rim(vec2 p){return length(vec2(max(abs(p.x)-uHalf,0.),p.y))-.93+(vn(vec3(p*2.6,6.))-.5)*.13+(vn(vec3(p*9.,2.))-.5)*.035;}
      float gr(vec2 p){float dx=max(0.,p.x-uX)*2.2+max(0.,-uHalf-.02-p.x);float w=.43+.07*(vn(vec3(p.x*2.3,sign(p.y)*3.,1.))-.5)+.05*(vn(vec3(p*7.,1.))-.5);return 1.-smoothstep(.72,1.06,length(vec2(dx,p.y))/w);}
      float ht(vec2 p){float q=gr(p);float e=clamp(-rim(p)/.42,0.,1.);float ridge=exp(-pow((abs(p.y)-.54)/.11,2.))*step(p.x,uX)*.06;return (sqrt(1.-(1.-e)*(1.-e))*.34+fb(vec3(p*2.1,2.))*.12+vn(vec3(p*13.,4.))*.01+ridge)*(1.-q)+q*(.05+.012*vn(vec3(p.x*1.2,p.y*16.,3.)));}
      void main(){vec2 p=vP.xy;float d=rim(p);float a=smoothstep(.016,-.016,d);float e=.014;float h=ht(p);vec3 n=normalize(vec3(h-ht(p+vec2(e,0.)),h-ht(p+vec2(0.,e)),e*1.15));vec3 L=normalize(vec3(-.45,.72,.62));
      float k=clamp((dot(n,L)+.3)/1.3,0.,1.),q=gr(p);vec3 am=mix(uGround,uSky,n.y*.4+.6);am=mix(am,vec3(dot(am,vec3(.3,.5,.2)))*1.15,.35);
      vec3 snow=uSnow*(am*.75+uKey*k*k);snow+=smoothstep(.988,1.,h31(floor(vec3(p*74.,1.))))*uKey*k*1.1;
      vec3 gc=mix(uGa,uGb,smoothstep(.4,-.45,p.y)+.35*(vn(vec3(p.x*1.6,p.y*5.,9.))-.5));gc*=mix(.5,1.,smoothstep(.46,.2,p.y));gc+=vec3(.55,.6,.65)*pow(k,14.)*.35+uG*.06;
      vec3 c=mix(snow,gc,smoothstep(.35,.75,q));float bx=length((p-vec2(uX+.1,-.12))/uR);c*=mix(.45,1.,smoothstep(.75,1.25,bx));c*=uE;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(pow(c,vec3(1./2.2))*a,a);}`, U));
    a.add(bed);
    const lit = litMaterial(th, { grain: 3.4, reach: 1.5 }), geo = new THREE.SphereGeometry(1, 72, 48), v = new THREE.Vector3(), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k2 = 1 + 0.025 * Math.sin(v.x * 4 + 1) * Math.sin(v.y * 5) + 0.02 * Math.sin(v.z * 7 + v.x * 3);
      p.setXYZ(i, v.x * k2, v.y * k2, v.z * k2);
    }
    geo.computeVertexNormals();
    const ball = new THREE.Mesh(paint(geo, th.snow, 1), lit);
    b.add(ball);
    const N = 26, puff = flakes(N, th, 0.09), P = Array.from({ length: N }, () => ({ l: 0, x: 0, y: 0, vx: 0, vy: 0 }));
    b.add(puff);
    let k = 0, owed = 0;
    return { w: 2 * W, h: 2, pad: [0.6, 0.8, 0.85, 0.8], scenes: [a, b], step(dt) {
      t += dt;
      pos.step(dt);
      glow.step(dt);
      const x = span(pos.x), r = rad(pos.x), dx = px0 == null ? 0 : x - px0;
      px0 = x;
      if (!calm) {
        q.setFromAxisAngle(axis, dx / r);
        quat.premultiply(q).normalize();
      }
      ball.position.set(x, 0, 0.35);
      ball.scale.setScalar(r * 0.94);
      ball.quaternion.copy(quat);
      U.uX.value = x;
      U.uR.value = r;
      U.uG.value = glow.x;
      let alive = false;
      if (!calm) {
        owed += Math.abs(dx) * 7;
        while (owed > 1) {
          owed--;
          const f = P[k++ % N];
          f.l = 1;
          f.x = x + Math.sign(dx) * r * 0.5;
          f.y = (R() > 0.5 ? 1 : -1) * r * (0.6 + R() * 0.3);
          f.vx = dx / dt * 0.25 + (R() - 0.5);
          f.vy = Math.sign(f.y) * (0.4 + R() * 1.2);
        }
      }
      const A = puff.geometry.attributes;
      P.forEach((f, i) => {
        if (f.l > 0) {
          f.l -= dt * 1.9;
          f.vy -= 2.4 * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          alive = true;
        }
        A.position.setXYZ(i, f.x, f.y, 1.4);
        A.aA.setX(i, clamp(f.l));
      });
      A.position.needsUpdate = A.aA.needsUpdate = true;
      puff.material.uniforms.uPx.value = stage ? stage.px : 1;
      return alive || !pos.still || !glow.still;
    } };
  };
  const stage = new Stage(el, { build, manual: o.manual });
  const say = () => {
    pos.to = frac();
    if (calm) pos.set(pos.to);
    stage.wake();
  };
  const byPointer = (e) => {
    const b = el.getBoundingClientRect(), X = ((e.clientX - b.left) / b.width * 2 - 1) * W, f = clamp((X - span(0)) / (span(1) - span(0))), s = +input.step || 0, mn = +input.min, mx = +input.max;
    let v = mn + f * (mx - mn);
    if (s) v = mn + Math.round((v - mn) / s) * s;
    v = clamp(v, mn, mx);
    if (+input.value !== v) {
      input.value = v;
      changed();
    }
  };
  const changed = () => {
    say();
    if (o.onChange) o.onChange(+input.value);
  };
  input.addEventListener("input", changed);
  input.addEventListener("pointerdown", (e) => {
    if (input.disabled || e.button) return;
    e.preventDefault();
    input.focus({ preventScroll: true });
    try {
      input.setPointerCapture(e.pointerId);
    } catch (_) {
    }
    glow.to = 1;
    byPointer(e);
    const mv = (ev) => byPointer(ev), up = () => {
      input.removeEventListener("pointermove", mv);
      input.removeEventListener("pointerup", up);
      input.removeEventListener("pointercancel", up);
      glow.to = 0;
      stage.wake();
    };
    input.addEventListener("pointermove", mv);
    input.addEventListener("pointerup", up);
    input.addEventListener("pointercancel", up);
    stage.wake();
  });
  if (o.manual) stage.frame(0.016);
  return { element: el, input, stage, get value() {
    return +input.value;
  }, set(v) {
    input.value = v;
    say();
  }, tick: (dt) => stage.frame(dt), destroy() {
    stage.destroy();
    el.remove();
  } };
}

// source/winter/radio.js
var CSS3 = `.wt-radio{position:relative;display:inline-grid;grid-auto-flow:column;grid-auto-columns:calc(var(--wt-size,64px)*1.62);border:0;margin:0;padding:0;min-width:0;color:var(--wt-ink);font-family:inherit}
.wt-radio label{position:relative;z-index:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:calc(var(--wt-size,64px)*2.35);cursor:pointer;-webkit-tap-highlight-color:transparent}
.wt-radio input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.wt-radio span{font-size:max(13px,calc(var(--wt-size,64px)*.22));line-height:1.3;letter-spacing:-.005em;opacity:.66;transition:opacity .16s cubic-bezier(.16,1,.3,1);padding:2px 8px;border-radius:8px;white-space:nowrap}
.wt-radio input:checked~span{opacity:1}.wt-radio input:focus-visible~span{outline:2px solid currentColor;outline-offset:2px}.wt-radio label:hover span{opacity:1}`;
var uid = 0;
function mountRadio(host, o = {}) {
  style("wt-radio-css", CSS3);
  const name = themeOf(o.theme), th = THEMES[name], calm = reduced(), items = o.options || ["Standard", "Express", "Pickup"], n = items.length;
  const el = document.createElement("fieldset");
  el.className = "wt-radio";
  el.setAttribute("role", "radiogroup");
  el.setAttribute("aria-label", o.label || "Options");
  el.style.setProperty("--wt-ink", th.ink);
  if (o.size) el.style.setProperty("--wt-size", typeof o.size === "number" ? o.size + "px" : o.size);
  let sel = clamp(o.value == null ? 0 : typeof o.value === "number" ? o.value : items.indexOf(o.value), -1, n - 1);
  const group = o.name || "wt-radio-" + ++uid;
  const inputs = items.map((s, i) => {
    const l = document.createElement("label"), r = document.createElement("input"), t2 = document.createElement("span");
    r.type = "radio";
    r.name = group;
    r.value = s;
    r.checked = i === sel;
    t2.textContent = s;
    l.append(r, t2);
    el.appendChild(l);
    r.addEventListener("change", () => pick(i));
    return r;
  });
  host.appendChild(el);
  const back = new THREE.Scene(), front = new THREE.Scene(), GAP = 3.24, H = 4.7, metal = litMaterial(th, { metal: 1, gloss: 1 }), cap = new Shape2(), silver = new THREE.Color(name === "classic" ? "#e2b25a" : name === "night" ? "#b9a88f" : "#c9d0da");
  cap.add(new THREE.LatheGeometry([[0, 0.2], [0.17, 0.2], [0.2, 0.17], [0.205, 0], [0.225, -0.02], [0.225, -0.05], [0.19, -0.06]].reverse().map((p) => new THREE.Vector2(...p)), 40), at(0, 1, 0), silver);
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2;
    cap.add(new THREE.BoxGeometry(0.012, 0.15, 0.012), at(Math.cos(a) * 0.205, 1.09, Math.sin(a) * 0.205), silver);
  }
  cap.add(new THREE.TorusGeometry(0.085, 0.018, 10, 28), at(0, 1.27, 0), silver);
  cap.add(new THREE.CylinderGeometry(9e-3, 9e-3, 2.6, 6), at(0, 2.65, 0), silver.clone().multiplyScalar(0.6));
  const capG = cap.build(), sph = paint(new THREE.SphereGeometry(1, 80, 56), th.snow), tint = { night: new THREE.Color("#0d0e13"), snow: new THREE.Color("#8b9ab2"), classic: new THREE.Color("#a30d21") }[name];
  const B = items.map((_, i) => {
    const g = new THREE.Group(), x = (i - (n - 1) / 2) * GAP, f = new THREE.Group();
    g.position.set(x, 2.5, 0);
    f.position.copy(g.position);
    const glowM = flat(`uniform vec3 uW,uT;uniform float uI,uS;void main(){float r=length(vU)*1.02;float a=smoothstep(1.,.985,r);vec3 c=uT*(.35+.65*smoothstep(-1.,1.,vU.y))*mix(1.,.55,r*r);vec2 q=vU-vec2(0.,-.02);float d=dot(q,q);c+=uW*uI*(.95*exp(-d*4.2)+.22*exp(-d*1.1));c=mix(c,vec3(1.,.86,.62)*1.15,uI*exp(-d*70.)*.98);float o=mix(uS,1.,clamp(uI*(exp(-d*1.6)),0.,1.))*a;gl_FragColor=vec4(pow(c,vec3(1./2.2))*o,o);}`, { uW: { value: th.warm }, uT: { value: tint.clone().multiplyScalar(name === "classic" ? 0.8 : 1) }, uI: { value: 0 }, uS: { value: name === "classic" ? 1 : name === "snow" ? 0.5 : 0.62 } });
    const fillM = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.98), glowM);
    fillM.position.set(0, -2.5, -0.2);
    fillM.renderOrder = -2;
    const hm = new THREE.Mesh(capG, metal);
    hm.position.y = -2.5;
    g.add(hm, fillM);
    back.add(g);
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), flat("uniform vec3 uW;uniform float uI;void main(){float d=dot(vU,vU);float g=exp(-d*7.)*uI*smoothstep(1.,.4,d);gl_FragColor=vec4(pow(uW,vec3(1./2.2))*g*.42,g*.12);}", { uW: { value: th.warm }, uI: { value: 0 } }));
    wash.position.set(0, -2.5, -1);
    wash.renderOrder = -6;
    g.add(wash);
    const skin = glassMaterial(th, { wall: name === "classic" ? 0.8 : 0.95, refl: name === "snow" ? 1.05 : 1.15, bodyA: name === "classic" ? 0.55 : 0.5, body: tint }), gl = new THREE.Mesh(sph, skin);
    gl.position.y = -2.5;
    f.add(gl);
    front.add(f);
    return { g, f, glowM, wash, skin, a: new Spring(0, 34, 1.9), l: new Spring(i === sel ? 1 : 0, 90, 13), x };
  });
  let t = 0;
  const stage = new Stage(el, { w: GAP * n, h: H, pad: [0.3, 0.6, 0.4, 0.6], manual: o.manual, scenes: [back, front], step(dt) {
    t += dt;
    let busy = false;
    B.forEach((b, i) => {
      b.a.step(dt);
      b.l.step(dt);
      if (!b.a.still || !b.l.still) busy = true;
      const I = clamp(b.l.x, 0, 1.25), a = calm ? 0 : b.a.x;
      b.g.rotation.z = b.f.rotation.z = a;
      b.glowM.uniforms.uI.value = I * (name === "snow" ? 0.95 : 1);
      b.wash.material.uniforms.uI.value = I * (name === "night" ? 1 : 0.8);
      b.skin.uniforms.uWarmPos.value.set(b.x + Math.sin(a) * 2.5, 0.1, 0.2);
      b.skin.uniforms.uWarmI.value = I * 0.75;
      b.skin.uniforms.uSide.value.copy(th.side).multiplyScalar(th.sideI * lerp(0.4, 1, clamp(I)));
    });
    if (sel >= 0) {
      metal.uniforms.uWarmPos.value.set(B[sel].x, 0.4, 0.6);
      metal.uniforms.uWarmI.value = clamp(B[sel].l.x) * 0.8;
    }
    return busy;
  } });
  stage.cv.style.zIndex = 0;
  for (const b of B) b.g.position.y = b.f.position.y = 2.62;
  function pick(i, quiet, dir) {
    const old = sel;
    sel = i;
    inputs.forEach((r, j) => {
      r.checked = j === i;
    });
    B.forEach((b, j) => {
      b.l.to = j === i ? 1 : 0;
      const d = Math.abs(j - i), s = dir || Math.sign(i - old) || 1;
      if (!calm) b.a.v += j === i ? s * 1.35 : s * 0.5 * Math.pow(0.45, d - 1);
      if (calm) b.l.set(b.l.to);
    });
    stage.wake();
    if (!quiet && o.onChange) o.onChange(items[i], i);
  }
  el.addEventListener("pointermove", (e) => {
    if (calm || e.pointerType !== "mouse") return;
    const b = el.getBoundingClientRect(), i = Math.floor((e.clientX - b.left) / b.width * n);
    if (B[i] && Math.abs(e.movementX) > 1) {
      B[i].a.v = clamp(B[i].a.v + clamp(e.movementX, -12, 12) * 0.012, -1.6, 1.6);
      stage.wake();
    }
  });
  if (o.manual) stage.frame(0.016);
  return { element: el, stage, get value() {
    return items[sel];
  }, set: (i) => pick(typeof i === "number" ? i : items.indexOf(i), true), pick, tick: (dt) => stage.frame(dt), destroy() {
    stage.destroy();
    el.remove();
  } };
}

// source/winter/checkbox.js
var CSS4 = `.wt-check{position:relative;display:inline-flex;align-items:center;gap:calc(var(--wt-size,40px)*.32);cursor:pointer;color:var(--wt-ink);font-family:inherit;font-size:16px;line-height:1.35;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.wt-check i{position:relative;display:block;flex:none;width:var(--wt-size,40px);height:var(--wt-size,40px)}.wt-check input{position:absolute;z-index:1;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.wt-check i:has(input:focus-visible){outline:2px solid currentColor;outline-offset:4px;border-radius:26%}.wt-check:has(input:disabled){opacity:.45;cursor:not-allowed}`;
var DOUGH = { night: ["#a5703f", "#6e4222", "#fff4e2", "#fff4e2"], snow: ["#dcb27c", "#ab7842", "#ffffff", "#c01f33"], classic: ["#b07b48", "#784a26", "#fff6e8", "#fff6e8"] };
var mesh = (P, C, I, S) => {
  const g = new THREE.BufferGeometry(), n = P.length / 3;
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("aCol", new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute("aMat", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  if (S) g.setAttribute("aS", new THREE.Float32BufferAttribute(S, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
var edge = (a, e = 0.9) => e / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4.2) + Math.pow(Math.abs(Math.sin(a)), 4.2), 1 / 4.2);
function cookie(base, brown) {
  const n = 220, m = 60, P = [], C = [], I = [], c2 = new THREE.Color(), h = (i, j) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }, vn = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), f = smooth(0, 1, x - i), g = smooth(0, 1, y - j);
    return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g) - 0.5;
  }, pore = (x, y) => 0.022 * vn(x * 3 + 9, y * 3 + 4) + 0.014 * vn(x * 9 + 40, y * 9 + 20) + 8e-3 * vn(x * 19 + 7, y * 19 + 60);
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
    const u = i / m, a = j / n * Math.PI * 2, R = edge(a) * (1 + 8e-3 * Math.cos(a * 24));
    let r, z;
    if (u < 0.8) {
      r = u / 0.8 * 0.9;
      z = 0.2 - 0.05 * Math.pow(r, 6);
    } else {
      const k = (u - 0.8) / 0.2 * Math.PI * 0.75;
      r = 0.9 + Math.sin(k) * 0.1;
      z = -0.02 + Math.cos(k) * 0.17;
    }
    const x = Math.cos(a) * R * r, y = Math.sin(a) * R * r;
    P.push(x, y, z + (u < 0.95 ? pore(x, y) : 0));
    c2.copy(base).lerp(brown, clamp(smooth(0.72, 1, r) * 0.8 + 0.12 + pore(x * 0.7 + 3, y * 0.7) * 9));
    C.push(c2.r, c2.g, c2.b);
  }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const a = i * (n + 1) + j, b = a + n + 1;
    I.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return mesh(P, C, I);
}
function bead(path, w, col2, closed) {
  const n = path.length - 1, m = 14, P = [], C = [], S = [], I = [];
  for (let i = 0; i <= n; i++) {
    const a = path[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = path[closed ? (i + 1) % n : Math.min(n, i + 1)], p = path[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / n, cap = closed ? 1 : Math.sqrt(clamp(1 - Math.pow(clamp(1 - u * n / 11), 2))) * Math.sqrt(clamp(1 - Math.pow(clamp(1 - (1 - u) * n / 11), 2))), ww = w * (1 + 0.035 * Math.sin(i * 0.23 + 1)) * Math.max(0.02, cap);
    for (let j = 0; j <= m; j++) {
      const t = j / m * Math.PI * 2;
      P.push(p[0] - dy / l * Math.cos(t) * ww, p[1] + dx / l * Math.cos(t) * ww, p[2] + Math.sin(t) * ww * 0.8);
      C.push(col2.r, col2.g, col2.b);
      S.push(u);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * (m + 1) + j, b = a + m + 1;
    I.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return mesh(P, C, I, S);
}
function mountCheckbox(host, o = {}) {
  style("wt-check-css", CSS4);
  const name = themeOf(o.theme), th = THEMES[name], calm = reduced();
  const el = document.createElement("label"), box = document.createElement("i"), input = document.createElement("input");
  el.className = "wt-check";
  el.style.setProperty("--wt-ink", th.ink);
  if (o.size) el.style.setProperty("--wt-size", typeof o.size === "number" ? o.size + "px" : o.size);
  input.type = "checkbox";
  input.checked = !!o.checked;
  if (o.name) input.name = o.name;
  if (o.disabled) input.disabled = true;
  box.appendChild(input);
  el.appendChild(box);
  if (o.text) {
    const s = document.createElement("span");
    s.textContent = o.text;
    el.appendChild(s);
  } else input.setAttribute("aria-label", o.label || "Checkbox");
  host.appendChild(el);
  const [base, brown, white, ink] = DOUGH[name].map((h) => new THREE.Color(h)), sc = new THREE.Scene(), sh = under(th, 3.1, 1.2, 0.55, -0.98), g = new THREE.Group();
  sh.material.uniforms.uA.value *= 0.7;
  sc.add(sh, g);
  const warmLight = (m) => {
    m.uniforms.uKey.value = new THREE.Color("#fff0dc").multiplyScalar(1.15);
    m.uniforms.uSky.value = new THREE.Color("#8d8790");
    m.uniforms.uGround.value = new THREE.Color("#4a3a36");
    m.uniforms.uExpo.value = 1.15;
    return m;
  };
  const dough = warmLight(litMaterial(th, { gloss: 0.25 })), sugar = warmLight(litMaterial(th, { gloss: 1.2, side: THREE.DoubleSide })), piped = warmLight(litMaterial(th, { gloss: 1.2, side: THREE.DoubleSide }));
  const rim = Array.from({ length: 161 }, (_, i) => {
    const a = i / 160 * Math.PI * 2, R = edge(a, 0.73);
    return [Math.cos(a) * R, Math.sin(a) * R, 0.19];
  });
  const path = new THREE.CatmullRomCurve3([[-0.45, 0.03], [-0.31, -0.12], [-0.16, -0.3], [-0.07, -0.34], [0.02, -0.23], [0.21, 0.07], [0.47, 0.43]].map(([x, y]) => new THREE.Vector3(x, y, 0.25)), false, "centripetal").getSpacedPoints(110).map((p) => p.toArray());
  const check = new THREE.Mesh(bead(path, 0.135, ink), piped), tip = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), piped);
  {
    const k = tip.geometry.attributes.position.count, C = new Float32Array(k * 3);
    for (let i = 0; i < k; i++) ink.toArray(C, i * 3);
    tip.geometry.setAttribute("aCol", new THREE.BufferAttribute(C, 3));
    tip.geometry.setAttribute("aMat", new THREE.BufferAttribute(new Float32Array(k * 2), 2));
  }
  g.add(new THREE.Mesh(cookie(base, brown), dough), new THREE.Mesh(bead(rim, 0.058, white, true), sugar), check, tip);
  const draw = new Spring(input.checked ? 1 : 0, 95, 17), press = new Spring(0, 420, 26), hop = new Spring(0, 260, 13);
  const stage = new Stage(box, { w: 2, h: 2, pad: [0.25, 0.4, 0.6, 0.4], manual: o.manual, scenes: [sc], step(dt) {
    draw.step(dt);
    press.step(dt);
    hop.step(dt);
    const d = clamp(draw.x), i = Math.min(110, Math.floor(d * 110)), p = path[i], swell = smooth(0, 0.06, d) * smooth(1, 0.93, d);
    piped.uniforms.uCut.value = d < 0.01 ? -1 : d >= 0.999 ? 9 : d;
    tip.visible = swell > 0.01;
    tip.position.set(p[0], p[1], p[2] + 0.02);
    tip.scale.setScalar(0.135 * (1 + 0.22 * swell) * Math.max(0.01, swell));
    g.scale.setScalar(1 - press.x * 0.06 + hop.x * 0.04);
    g.rotation.set(-0.24 - press.x * 0.05 + hop.x * 0.05, 0.16 + hop.x * 0.08, hop.x * 0.03);
    return !draw.still || !press.still || !hop.still;
  } });
  const show = () => {
    draw.to = input.checked ? 1 : 0;
    if (calm) draw.set(draw.to);
    else hop.v += input.checked ? 6 : -4;
    stage.wake();
  };
  input.addEventListener("change", () => {
    show();
    if (o.onChange) o.onChange(input.checked);
  });
  el.addEventListener("pointerdown", () => {
    if (input.disabled) return;
    press.to = 1;
    stage.wake();
    const up = () => {
      press.to = 0;
      stage.wake();
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  });
  if (o.manual) stage.frame(0.016);
  return { element: el, input, stage, get checked() {
    return input.checked;
  }, set(v) {
    if (input.checked !== !!v) {
      input.checked = !!v;
      show();
    }
  }, tick: (dt) => stage.frame(dt), destroy() {
    stage.destroy();
    el.remove();
  } };
}

// source/winter/button.js
var CSS5 = `.wt-button{appearance:none;-webkit-appearance:none;position:relative;display:inline-block;height:var(--wt-size,56px);min-width:calc(var(--wt-size,56px)*2.4);padding:0 calc(var(--wt-size,56px)*.56);margin:0;border:0;border-radius:999px;background:none;color:var(--wt-ink);font:inherit;font-weight:600;font-size:calc(var(--wt-size,56px)*.32);letter-spacing:-.015em;line-height:1;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.wt-button b{position:relative;z-index:1;display:inline-block;font-weight:inherit;white-space:pre}.wt-button b i{display:inline-block;font-style:normal;will-change:transform}.wt-button b+b{position:absolute;inset:0;display:grid;place-items:center;opacity:0}
.wt-button:focus{outline:none}.wt-button:focus-visible{outline:2px solid var(--wt-ring);outline-offset:5px}.wt-button:disabled{opacity:.45;cursor:not-allowed}`;
var SKIN = { night: ["#b3142a", "#fff3e0", "#f0c983"], snow: ["#1e6148", "#ffffff", "#f3f6fb"], classic: ["#f6e7cd", "#8c0d1f", "#c0152b"] };
var col = (h) => new THREE.Color(h);
function bow(mat, c2) {
  const s = new Shape2(), knot = new THREE.SphereGeometry(0.13, 24, 16);
  s.add(knot, at(0, 0.06, 0, [1.1, 0.85, 1]), c2);
  for (const g of [1, -1]) {
    const P = [], N = 44;
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, k = (1 - Math.cos(a)) / 2;
      P.push([g * k * 0.62, 0.05 + Math.sin(a) * 0.2 * (0.35 + k) + k * 0.2]);
    }
    const v = [], w = (i) => 0.1 + 0.07 * Math.sin(i / N * Math.PI);
    for (let i = 0; i < N; i++) {
      const [a, b] = [P[i], P[i + 1]];
      v.push(a[0], a[1], -w(i), b[0], b[1], -w(i + 1), a[0], a[1], w(i), a[0], a[1], w(i), b[0], b[1], -w(i + 1), b[0], b[1], w(i + 1));
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    q.computeVertexNormals();
    s.add(q, null, c2);
  }
  return new THREE.Mesh(s.build(), mat);
}
function sleigh(body, trim) {
  const s = new Shape2(), pr = new THREE.Shape();
  pr.moveTo(-0.82, 0.16);
  pr.bezierCurveTo(-0.98, 0.5, -1, 0.82, -1.06, 1);
  pr.bezierCurveTo(-0.9, 1.06, -0.72, 0.98, -0.66, 0.78);
  pr.bezierCurveTo(-0.58, 0.54, -0.2, 0.5, 0.1, 0.52);
  pr.bezierCurveTo(0.4, 0.54, 0.5, 0.66, 0.62, 0.82);
  pr.bezierCurveTo(0.76, 0.98, 0.98, 0.92, 0.96, 0.74);
  pr.bezierCurveTo(0.95, 0.64, 0.84, 0.66, 0.8, 0.7);
  pr.bezierCurveTo(0.76, 0.5, 0.72, 0.3, 0.56, 0.16);
  pr.closePath();
  s.add(new THREE.ExtrudeGeometry(pr, { depth: 0.56, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.06, bevelSegments: 6, curveSegments: 24 }), at(0, 0, -0.28), body);
  const tube = (pts, r, z, c2) => s.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, z))), 60, r, 10), null, c2);
  tube([[-1.02, 0.98], [-0.9, 1.02], [-0.7, 0.84], [-0.54, 0.6], [-0.1, 0.52], [0.3, 0.56], [0.56, 0.76], [0.76, 0.94], [0.93, 0.86], [0.92, 0.72]], 0.035, 0.36, trim);
  for (const z of [0.3, -0.3]) {
    tube([[-1.02, -0.02], [-0.5, -0.06], [0.3, -0.06], [0.8, -0.04], [1.06, 0.1], [1.12, 0.3], [0.98, 0.38]], 0.038, z, trim);
    for (const x of [-0.55, 0.3]) s.add(new THREE.CylinderGeometry(0.028, 0.028, 0.26, 10), at(x, 0.06, z), trim);
  }
  return s;
}
function santa(s, m, red) {
  const white = col("#fffaf2"), skin = col("#f0b48c"), dark = col("#2a1712"), add = (g, a, c2) => s.add(g, m.clone().multiply(a), c2), ball = (x, y, z, r, c2) => add(new THREE.SphereGeometry(1, 28, 20), at(x, y, z, r), c2);
  ball(0, 0.2, 0, [0.27, 0.31, 0.25], red);
  add(new THREE.TorusGeometry(0.262, 0.026, 10, 40), at(0, 0.14, 0, [1, 1, 1], 0, 0, Math.PI / 2), dark);
  ball(0.05, 0.56, 0, 0.175, skin);
  ball(0.13, 0.47, 0, [0.15, 0.19, 0.17], white);
  ball(0.225, 0.57, 0, 0.035, col("#e58a6a"));
  ball(0.185, 0.625, 0.075, 0.018, dark);
  ball(0.2, 0.525, 0.05, [0.05, 0.03, 0.07], white);
  add(new THREE.TorusGeometry(0.165, 0.045, 12, 32), at(0.03, 0.67, 0, 1, 0, 0.18, Math.PI / 2), white);
  add(new THREE.ConeGeometry(0.16, 0.3, 28), at(-0.04, 0.81, 0, 1, 0, 0.4), red);
  ball(-0.15, 0.93, 0, 0.06, white);
  ball(0.24, 0.27, 0.16, [0.15, 0.075, 0.075], red);
  ball(0.38, 0.29, 0.16, 0.062, white);
}
function sack(s, m, c2, rib) {
  s.add(new THREE.SphereGeometry(1, 28, 20), m.clone().multiply(at(0, 0.22, 0, [0.32, 0.34, 0.27])), c2);
  s.add(new THREE.TorusGeometry(0.11, 0.032, 10, 28), m.clone().multiply(at(0.02, 0.54, 0, 1, 0, 0, Math.PI / 2)), rib);
  s.add(new THREE.ConeGeometry(0.15, 0.16, 20, 1), m.clone().multiply(at(0.02, 0.63, 0, 1, 0, Math.PI)), c2);
}
function deer() {
  const g = new THREE.Group(), s = new Shape2(), fur = col("#9a6236"), pale = col("#e2c19a"), dark = col("#4a2a18"), horn = col("#d9b98c"), ball = (x, y, z, r, c2, rz = 0) => s.add(new THREE.SphereGeometry(1, 24, 18), at(x, y, z, r, 0, rz), c2), stick = (x0, y0, x1, y1, z0, z1, r, c2) => {
    const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1);
    s.add(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, r, 10), null, c2);
    ball(x1, y1, z1, r, c2);
  };
  ball(0, 0.62, 0, [0.4, 0.2, 0.18], fur);
  ball(0.05, 0.55, 0, [0.3, 0.15, 0.15], pale);
  ball(-0.4, 0.7, 0, [0.09, 0.07, 0.06], pale, 0.5);
  stick(0.28, 0.68, 0.47, 1, 0, 0, 0.095, fur);
  ball(0.53, 1.08, 0, [0.19, 0.115, 0.105], fur, -0.25);
  ball(0.71, 1.03, 0, 0.055, col("#ff2b2b"));
  ball(0.55, 1.12, 0.095, 0.02, dark);
  ball(0.4, 1.16, 0.11, [0.085, 0.035, 0.03], fur, 0.6);
  s.add(new THREE.TorusGeometry(0.115, 0.028, 10, 28), at(0.385, 0.86, 0, 1, 0, -0.55, Math.PI / 2), col("#c0152b"));
  for (const z of [0.06, -0.06]) {
    const k = Math.sign(z);
    stick(0.46, 1.17, 0.36, 1.44, z, z + k * 0.07, 0.02, horn);
    stick(0.36, 1.44, 0.46, 1.62, z + k * 0.07, z + k * 0.1, 0.018, horn);
    stick(0.4, 1.34, 0.24, 1.46, z + k * 0.05, z + k * 0.09, 0.016, horn);
    stick(0.4, 1.5, 0.27, 1.62, z + k * 0.08, z + k * 0.1, 0.015, horn);
  }
  const legs = [];
  for (const [x, z, f] of [[0.24, 0.09, 0], [0.2, -0.09, 0.5], [-0.24, 0.09, 2.4], [-0.28, -0.09, 2.9]]) {
    const l = new Shape2(), p = new THREE.Group();
    l.add(new THREE.CapsuleGeometry(0.04, 0.3, 6, 12), at(0, -0.19, 0), fur);
    l.add(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 12), at(0, -0.4, 0), dark);
    p.position.set(x, 0.54, z);
    p.userData = { l, f };
    g.add(p);
    legs.push(p);
  }
  return { g, s, legs };
}
function mountButton(host, o = {}) {
  style("wt-button-css", CSS5);
  const name = themeOf(o.theme), th = THEMES[name], calm = reduced(), [skin, ink, trim] = SKIN[name], kind = o.variant === "sleigh" ? "sleigh" : "gift", R = rng(4);
  const el = document.createElement("button"), txt = document.createElement("b"), end = document.createElement("b"), say = o.text || "Send gift", letters = [];
  el.type = o.type || "button";
  el.className = "wt-button";
  el.setAttribute("aria-label", say);
  txt.setAttribute("aria-hidden", "true");
  end.setAttribute("aria-hidden", "true");
  for (const ch of say) {
    const i = document.createElement("i");
    i.textContent = ch === " " ? " " : ch;
    txt.appendChild(i);
    letters.push(i);
  }
  end.textContent = o.done == null ? "Sent" : o.done;
  el.append(txt, end);
  el.style.setProperty("--wt-ink", ink);
  el.style.setProperty("--wt-ring", th.ink);
  if (o.size) el.style.setProperty("--wt-size", typeof o.size === "number" ? o.size + "px" : o.size);
  if (o.disabled) el.disabled = true;
  host.appendChild(el);
  const press = new Spring(0, 480, 24), hover = new Spring(0, 200, 20), fold = new Spring(0, 130, 17), a1 = new Spring(0, 170, 19), a2 = new Spring(0, 170, 19), pop = new Spring(0, 240, 12), turn = new Spring(0, 90, 13), words = new Spring(1, 150, 21), done = new Spring(0, 170, 19), hop = new Spring(0, 210, 11), crew = new Spring(0, 200, 14), fly = new Spring(0, 1, 1), all = [press, hover, fold, a1, a2, pop, turn, words, done, hop, crew];
  let T = -1, W = 2.4, step2, t = 0, xs = null;
  const shiny = (k = 1) => {
    const m = litMaterial(th, { gloss: 0.7 * k, side: THREE.DoubleSide });
    m.uniforms.uKey.value = new THREE.Color("#fff2e0").multiplyScalar(1.2);
    m.uniforms.uSky.value = new THREE.Color("#8f929c");
    m.uniforms.uGround.value = new THREE.Color("#50454a");
    m.uniforms.uExpo.value = 1.12;
    m.uniforms.uSide.value = new THREE.Color("#fff4ea").multiplyScalar(0.5);
    return m;
  };
  const sc = new THREE.Scene(), ride = new THREE.Group(), mat = shiny(), silk = shiny(1.2), face = new Soft(mat, col(skin));
  ride.add(face.mesh);
  const extra = new THREE.Group();
  ride.add(extra);
  let shade;
  const sparks = flakes(70, th, 0.085), S = Array.from({ length: 70 }, () => ({ l: 0, x: 0, y: 0, vx: 0, vy: 0 }));
  let sk = 0, owed = 0;
  sparks.material.uniforms.uCol.value = col(name === "snow" ? "#e0a53c" : "#ffe3a1");
  const spark = (x, y, vx, vy, l = 1) => {
    Object.assign(S[sk++ % 70], { l, x, y, vx, vy });
  };
  if (kind === "gift") {
    const rib = col(trim), v = new Soft(silk, rib), h = new Soft(silk, rib), lid = new Soft(mat, col(skin)), knot = bow(silk, rib);
    extra.add(v.mesh, h.mesh, lid.mesh, knot);
    const B = 0.8;
    step2 = () => {
      const f = fold.x, k = clamp(f);
      face.to(lerp(W, B, f), lerp(1, B * 0.94, f), lerp(0.98, B, f), lerp(0.98, 0.1, k));
      ride.rotation.set(0.42 * f + hop.x * 0.1, -0.62 * f + turn.x * Math.PI * 2, 0);
      ride.position.y = -0.06 * f + Math.max(-0.08, hop.x * 0.5);
      const L = smooth(0.9, 0.995, k);
      lid.mesh.visible = L > 0.01;
      lid.to((B + 0.04) * lerp(0.84, 1, L), 0.16, (B + 0.04) * lerp(0.84, 1, L), 0.06);
      lid.mesh.position.y = B * 0.78 - (1 - L) * 0.12;
      v.mesh.visible = a1.x > 0.02;
      v.to(0.15, 0.79 * clamp(a1.x), B + 0.058, 0.03);
      v.mesh.position.y = lerp(-0.77, 0.02, clamp(a1.x));
      h.mesh.visible = a2.x > 0.02;
      h.to(B + 0.058, 0.79 * clamp(a2.x), 0.15, 0.03);
      h.mesh.position.y = lerp(-0.77, 0.02, clamp(a2.x));
      knot.visible = pop.x > 0.03;
      knot.position.y = B * 0.78 + 0.2;
      knot.scale.setScalar(Math.max(0.01, pop.x) * 1.05);
      knot.rotation.y = 0.5 + (1 - pop.x) * 1.5;
    };
  } else {
    const gold = col(trim), red = col("#c4182d"), sl = sleigh(col(skin), gold), car = new THREE.Group(), body = new THREE.Mesh(sl.build(), mat), who = new THREE.Group(), p1 = new Shape2(), p2 = new Shape2(), d = deer(), line = new Shape2();
    santa(p1, at(0.12, 0.42, 0), red);
    sack(p2, at(-0.42, 0.52, 0), col(name === "snow" ? "#b9854c" : "#c79456"), red);
    const sa = new THREE.Mesh(p1.build(), mat), sb = new THREE.Mesh(p2.build(), mat);
    who.add(sb, sa);
    d.g.add(new THREE.Mesh(d.s.build(), mat));
    for (const l of d.legs) l.add(new THREE.Mesh(l.userData.l.build(), mat));
    for (const z of [0.12, -0.12]) line.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.78, 0.72, z), new THREE.Vector3(1.15, 0.5, z), new THREE.Vector3(1.72, 0.72, z)), 20, 0.014, 6), null, gold);
    const rope = new THREE.Mesh(line.build(), mat);
    d.g.position.set(1.72, 0, 0);
    car.add(body, who, rope, d.g);
    extra.add(car);
    step2 = () => {
      const f = fold.x, k = clamp(f), c2 = Math.max(0, crew.x), u = fly.x;
      face.to(lerp(W, 1.12, f), lerp(1, 0.5, f), lerp(0.98, 0.4, f), lerp(0.98, 0.34, k));
      face.mesh.position.set(lerp(0, -0.8, k), lerp(0, -0.4, k), 0);
      face.mesh.visible = a1.x < 0.17;
      const g = clamp(a1.x, 0, 1.3);
      car.visible = a1.x >= 0.17;
      car.position.set(-0.8, -0.9, 0);
      car.scale.setScalar(1.32);
      body.scale.set(lerp(0.94, 1, g), lerp(0.55, 1, g), lerp(0.8, 1, g));
      who.scale.setScalar(Math.max(0.01, c2));
      who.position.y = (1 - c2) * 0.42;
      d.g.scale.setScalar(Math.max(0.01, a2.x));
      d.g.position.x = 1.72 + (1 - a2.x) * -0.7;
      rope.scale.set(clamp(a2.x), clamp(a2.x), 1);
      rope.visible = a2.x > 0.3;
      const run = u > 0 && u < 1;
      for (const l of d.legs) l.rotation.z = Math.sin(t * 15 + l.userData.f) * 0.6 * (run ? 1 : clamp(a2.x) * 0.12) + (run ? 0.1 : 0);
      d.g.rotation.z = run ? Math.sin(t * 15) * 0.05 : 0;
      let x = 0, y = 0, s = 1, r = 0, al = 1;
      if (run) {
        if (u < 0.52) {
          const q = u / 0.52, e = q * q * (1.6 - 0.6 * q);
          x = e * (W + 3.6);
          y = 1.9 * Math.pow(q, 1.7) - 0.12 * Math.sin(q * Math.PI);
          s = 1 - 0.45 * q * q;
          r = 0.42 * smooth(0, 0.5, q);
          al = smooth(1, 0.8, q);
        } else {
          const q = (u - 0.52) / 0.48, e = 1 - Math.pow(1 - q, 2.2);
          x = lerp(-W - 3.6, 0, e);
          y = 1.7 * Math.pow(1 - e, 1.3);
          s = lerp(0.55, 1, e);
          r = -0.3 * (1 - smooth(0.35, 0.95, q));
          al = smooth(0, 0.2, q);
        }
      }
      ride.position.set(x, y + Math.max(-0.05, hop.x * 0.3), 0);
      ride.scale.setScalar(s);
      ride.rotation.z = r;
      mat.uniforms.uFade.value = al;
      mat.transparent = al < 1;
      ride.visible = al > 0.01;
      if (run && !calm) {
        owed += 0.9;
        while (owed > 1) {
          owed--;
          spark(x - Math.cos(r) * 1.5 * s + (R() - 0.5) * 0.3, y - 0.5 * s + (R() - 0.5) * 0.35, -0.5 - R() * 0.6, -0.1 - R() * 0.4, 0.8 + R() * 0.4);
        }
      }
    };
  }
  const PLAY = kind === "gift" ? [[0, () => {
    words.to = 0;
    fold.to = 1;
  }], [0.34, () => {
    a1.to = 1;
  }], [0.36, () => {
    a2.to = 1;
  }], [0.62, () => {
    pop.to = 1;
    hop.v += 5;
    for (let i = 0; i < 22; i++) {
      const a = R() * 6.28;
      spark(Math.cos(a) * 0.3, 0.7 + Math.sin(a) * 0.2, Math.cos(a) * (1 + R()), 0.4 + Math.sin(a) * (1 + R()), 0.7 + R() * 0.4);
    }
  }], [1.05, () => {
    turn.to = 1;
  }], [1.95, () => {
    pop.to = 0;
  }], [2.05, () => {
    a1.to = a2.to = 0;
  }], [2.36, () => {
    fold.to = 0;
    turn.set(0);
  }], [2.5, () => {
    done.to = 1;
  }], [3.9, () => {
    done.to = 0;
    words.to = 1;
  }], [4.5, () => {
    T = -1;
  }]] : [[0, () => {
    words.to = 0;
  }], [0.16, () => {
    fold.to = 1;
  }], [0.36, () => {
    a1.to = 1;
  }], [0.42, () => {
    crew.to = 1;
  }], [0.54, () => {
    a2.to = 1;
    hop.v += 2.5;
  }], [1.12, () => {
    fly.x = 1e-4;
  }], [3.25, () => {
    a2.to = 0;
    hop.v -= 3;
  }], [3.38, () => {
    crew.to = 0;
  }], [3.42, () => {
    a1.to = 0;
  }], [3.5, () => {
    fold.to = 0;
    done.to = 1;
  }], [4.9, () => {
    done.to = 0;
    words.to = 1;
  }], [5.5, () => {
    T = -1;
  }]];
  let at1 = 0;
  const FLY = 2.05;
  const build = (ratio) => {
    W = ratio;
    xs = null;
    const was = shade;
    shade = under(th, 2 * W + 1.4, 1.5, Math.max(0.05, W - 1), -1.05);
    shade.material.uniforms.uA.value = th.shadowA * 0.85;
    const s = new THREE.Scene();
    s.add(shade);
    if (was) was.geometry.dispose();
    sc.add(sparks);
    sc.add(ride);
    return { w: 2 * W, h: 2, pad: kind === "gift" ? [0.95, 0.6, 0.8, 0.6] : [2.9, 2.8, 0.8, 2.8], scenes: [s, sc], step(dt) {
      t += dt;
      if (T >= 0) {
        T += dt;
        while (at1 < PLAY.length && T >= PLAY[at1][0]) PLAY[at1++][1]();
      }
      if (fly.x > 0) {
        fly.x += dt / FLY;
        if (fly.x >= 1) fly.x = 0;
      }
      for (const s2 of all) s2.step(dt);
      step2();
      const p = press.x * (1 - clamp(fold.x));
      if (kind === "gift") ride.scale.setScalar(1);
      ride.scale.x *= 1 - p * 0.02 + hover.x * 0.012;
      ride.scale.y *= 1 - p * 0.07 + hover.x * 0.02;
      const flying = fly.x > 0 ? Math.sin(fly.x * Math.PI) : 0;
      shade.material.uniforms.uHalf.value = lerp(Math.max(0.05, W - 1), 0.3, clamp(fold.x));
      shade.material.uniforms.uA.value = th.shadowA * 0.85 * (1 - smooth(0.05, 0.5, flying));
      shade.material.uniforms.uG.value = 0;
      if (!xs) xs = letters.map((l) => l.offsetLeft + l.offsetWidth / 2 - txt.offsetWidth / 2);
      const n = letters.length, q = 1 - words.x;
      letters.forEach((l, i) => {
        const u = clamp(q * 1.5 - Math.abs(i / (n - 1 || 1) - 0.5) * 0.9 + 0), e = u * u * (3 - 2 * u);
        l.style.transform = `translate(${(-xs[i] * e).toFixed(2)}px,${((kind === "sleigh" ? -Math.sin(e * Math.PI) * 0.42 : 0) * el.offsetHeight + p * 2).toFixed(2)}px) scale(${(1 - e * 0.75).toFixed(3)})`;
        l.style.opacity = clamp(1.25 - e * 1.4).toFixed(3);
      });
      end.style.opacity = clamp(done.x * 1.4 - 0.4).toFixed(3);
      end.style.transform = `scale(${lerp(0.7, 1, done.x).toFixed(3)})`;
      let alive = false;
      const A = sparks.geometry.attributes;
      S.forEach((f, i) => {
        if (f.l > 0) {
          f.l -= dt * 1.2;
          f.vy -= 1.1 * dt;
          f.vx *= 1 - dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          alive = true;
        }
        A.position.setXYZ(i, f.x, f.y, 1.2);
        A.aA.setX(i, clamp(f.l) * (0.6 + 0.4 * Math.sin(t * 20 + i)));
      });
      A.position.needsUpdate = A.aA.needsUpdate = true;
      sparks.material.uniforms.uPx.value = stage ? stage.px : 1;
      return T >= 0 || alive || fly.x > 0 || all.some((s2) => !s2.still);
    } };
  };
  const stage = new Stage(el, { build, manual: o.manual });
  el.insertBefore(stage.cv, txt);
  let calmT;
  const play = () => {
    if (T >= 0) return;
    if (calm) {
      words.set(0);
      done.set(1);
      stage.wake();
      clearTimeout(calmT);
      calmT = setTimeout(() => {
        words.set(1);
        done.set(0);
        stage.wake();
      }, 1600);
      return;
    }
    T = 0;
    at1 = 0;
    xs = null;
    stage.wake();
  };
  el.addEventListener("pointerdown", (e) => {
    if (el.disabled || e.button) return;
    press.to = 1;
    stage.wake();
    const up = () => {
      press.to = 0;
      stage.wake();
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  });
  el.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") {
      hover.to = 1;
      stage.wake();
    }
  });
  el.addEventListener("pointerleave", () => {
    hover.to = 0;
    stage.wake();
  });
  el.addEventListener("click", (e) => {
    play();
    if (o.onClick) o.onClick(e);
  });
  if (o.manual) stage.frame(0.016);
  return { element: el, stage, press: play, play, tick: (dt) => stage.frame(dt), destroy() {
    clearTimeout(calmT);
    stage.destroy();
    el.remove();
  } };
}

// source/winter/progress.js
var CSS6 = `.wt-progress{position:relative;display:block;width:100%;height:var(--wt-size,28px)}`;
var CANDY = { night: ["#f4e6cf", "#9c1424"], snow: ["#ffffff", "#8fb1dc"], classic: ["#fff6e8", "#c01226"] };
function mountProgress(host, o = {}) {
  style("wt-progress-css", CSS6);
  const name = themeOf(o.theme), th = THEMES[name], calm = reduced();
  const el = document.createElement("div");
  el.className = "wt-progress";
  el.setAttribute("role", "progressbar");
  el.setAttribute("aria-valuemin", 0);
  el.setAttribute("aria-valuemax", 100);
  el.setAttribute("aria-label", o.label || "Progress");
  if (o.size) el.style.setProperty("--wt-size", typeof o.size === "number" ? o.size + "px" : o.size);
  host.appendChild(el);
  let value = clamp(o.value == null ? 0 : +o.value, 0, 100);
  el.setAttribute("aria-valuenow", value);
  const pos = new Spring(value / 100, 46, 11.5);
  let turn = 0;
  const build = (ratio) => {
    const half = Math.max(0.01, ratio - 1), a = new THREE.Scene(), b = new THREE.Scene(), sh = under(th, 2 * ratio + 1.6, 1.5, half, -1.06), R = 0.8, [c1, c2] = CANDY[name].map((h) => new THREE.Color(h));
    a.add(sh, fill(th, half, 0.98, name === "classic" ? 1 : 0.8, -0.9, ...name === "classic" ? [new THREE.Color("#06301b"), new THREE.Color("#15613a")] : name === "snow" ? [new THREE.Color("#c9d5e6"), new THREE.Color("#f1f5fa")] : []));
    const candy = litMaterial(th, { gloss: 2.4, stripe: c2, reach: 2.6 }), g = paint(capsule(2e-4, R, 26, 72, 2), c1), stick = new THREE.Mesh(g, candy);
    stick.position.set(-half, 0, 0);
    stick.frustumCulled = false;
    a.add(stick);
    const skin = glassMaterial(th, { wall: 0.9, refl: 0.95, body: name === "classic" ? new THREE.Color("#0f4a2b") : th.body, bodyA: 0.4 });
    b.add(new THREE.Mesh(paint(capsule(half, 1, 30, 96, 2), th.snow), skin));
    let last2 = null;
    return { w: 2 * ratio, h: 2, pad: [0.5, 0.8, 0.85, 0.8], scenes: [a, b], step(dt) {
      pos.step(dt);
      const L = clamp(pos.x, 0, 1.01) * 2 * half;
      if (last2 != null && !calm) turn += (L - last2) * 0.3;
      last2 = L;
      stick.visible = value > 0 || pos.x > 4e-3;
      candy.uniforms.uStretch.value = L;
      candy.uniforms.uTurn.value = turn;
      candy.uniforms.uWarmPos.value.set(-half + L + 0.6, 0.3, 1.6);
      candy.uniforms.uWarmI.value = 0.5 * th.warmI;
      skin.uniforms.uWarmPos.value.set(-half + L, -0.4, 0.5);
      skin.uniforms.uWarmI.value = 0.35;
      sh.material.uniforms.uX.value = -half + L;
      sh.material.uniforms.uG.value = th.glow * 0.45;
      return !pos.still;
    } };
  };
  const stage = new Stage(el, { build, manual: o.manual });
  if (o.manual) stage.frame(0.016);
  return { element: el, stage, get value() {
    return value;
  }, set(v) {
    value = clamp(+v || 0, 0, 100);
    el.setAttribute("aria-valuenow", Math.round(value));
    pos.to = value / 100;
    if (calm) pos.set(pos.to);
    stage.wake();
  }, tick: (dt) => stage.frame(dt), destroy() {
    stage.destroy();
    el.remove();
  } };
}

// source/winter/tabs.js
var CSS7 = `.wt-tabs{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;width:100%;height:var(--wt-size,72px);box-sizing:border-box;padding:0 calc(var(--wt-size,72px)*.2);color:var(--wt-ink);font-family:inherit}
.wt-tabs button{appearance:none;-webkit-appearance:none;position:relative;z-index:1;min-width:0;margin:0;padding:0 4px calc(var(--wt-size,72px)*.17);display:flex;align-items:flex-end;justify-content:center;border:0;background:none;color:inherit;font:inherit;font-weight:500;font-size:clamp(12px,calc(var(--wt-size,72px)*.215),20px);line-height:1.2;letter-spacing:-.01em;cursor:pointer;-webkit-tap-highlight-color:transparent}
.wt-tabs button:focus{outline:none}.wt-tabs button:focus-visible{outline:2px solid currentColor;outline-offset:-6px;border-radius:999px}`;
function mountTabs(host, o = {}) {
  style("wt-tabs-css", CSS7);
  const name = themeOf(o.theme), th = THEMES[name], calm = reduced(), items = o.tabs || ["Home", "Gifts", "Orders", "You"], n = items.length;
  const el = document.createElement("div");
  el.className = "wt-tabs";
  el.setAttribute("role", "tablist");
  el.setAttribute("aria-label", o.label || "Sections");
  el.style.setProperty("--wt-ink", name === "snow" ? "#1E2430" : th.ink);
  if (o.size) el.style.setProperty("--wt-size", typeof o.size === "number" ? o.size + "px" : o.size);
  let sel = clamp(+o.value || 0, 0, n - 1);
  const btns = items.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.textContent = s;
    b.setAttribute("aria-selected", i === sel);
    b.tabIndex = i === sel ? 0 : -1;
    b.addEventListener("click", () => pick(i));
    el.appendChild(b);
    return b;
  });
  host.appendChild(el);
  el.addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const to = d ? (sel + d + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to == null) return;
    e.preventDefault();
    pick(to);
    btns[to].focus();
  });
  const run = new Spring(sel, 210, 27), L = items.map((_, i) => new Spring(i === sel ? 1 : 0, 260, 24)), sw = items.map(() => new Spring(0, 60, 3.1));
  const EXTRA = 2;
  const build = (ratio) => {
    const half = Math.max(0.01, ratio - 1), W = ratio, a = new THREE.Scene(), b = new THREE.Scene(), sh = under(th, 2 * W + 1.6, 1.5, half, -1.06), bg = fill(th, half, 0.99, name === "night" ? 0.94 : 1, -0.9, name === "snow" ? new THREE.Color("#c9d5e6") : th.back0, name === "snow" ? new THREE.Color("#f1f5fa") : th.back1), skin = glassMaterial(th, { wall: 0.945, refl: 0.42, lacquer: th.frame });
    a.add(sh, bg, new THREE.Mesh(paint(capsule(half, 1, 30, 96, 2), th.snow), skin));
    a.children[2].renderOrder = -3;
    const inner = 2 * W - 0.8, cx = (i) => -inner / 2 + inner * (i + 0.5) / n, cy = 0.6, cord = new THREE.Color(name === "snow" ? "#5d6a80" : name === "classic" ? "#0e3a22" : "#2a2724"), lit = litMaterial(th, { gloss: 1, reach: 1.3 });
    const pts = [[-W + 0.3, 0.8], ...items.map((_, i) => [cx(i), cy]), [W - 0.3, 0.8]], seg = 24, rad = 7, NN = (pts.length - 1) * seg, cg = new THREE.BufferGeometry(), cp = new Float32Array((NN + 1) * (rad + 1) * 3), cn = new Float32Array(cp.length), idx = [];
    for (let i = 0; i < NN; i++) for (let j = 0; j < rad; j++) {
      const q = i * (rad + 1) + j, r = q + rad + 1;
      idx.push(q, q + 1, r, r, q + 1, r + 1);
    }
    cg.setAttribute("position", new THREE.BufferAttribute(cp, 3));
    cg.setAttribute("normal", new THREE.BufferAttribute(cn, 3));
    cg.setAttribute("aCol", new THREE.BufferAttribute(new Float32Array(cp.length).map((_, i) => [cord.r, cord.g, cord.b][i % 3]), 3));
    cg.setAttribute("aMat", new THREE.BufferAttribute(new Float32Array(cp.length / 3 * 2), 2));
    cg.setIndex(idx);
    const cm = new THREE.Mesh(cg, lit);
    cm.frustumCulled = false;
    b.add(cm);
    const lay = () => {
      for (let i = 0; i <= NN; i++) {
        const s = Math.min(pts.length - 2, Math.floor(i / seg)), u = i / seg - s, p = pts[s], q = pts[s + 1], w = (sw[clamp(s - 1, 0, n - 1)].x + sw[clamp(s, 0, n - 1)].x) * 0.07, x = lerp(p[0], q[0], u), y = lerp(p[1], q[1], u) - 4 * u * (1 - u) * Math.min(0.17, Math.abs(q[0] - p[0]) * 0.05) * (1 + w), z = 0.72 + 4 * u * (1 - u) * w;
        for (let j = 0; j <= rad; j++) {
          const t = j / rad * Math.PI * 2, k = i * (rad + 1) + j;
          cp[k * 3] = x;
          cp[k * 3 + 1] = y + Math.cos(t) * 0.024;
          cp[k * 3 + 2] = z + Math.sin(t) * 0.024;
          cn[k * 3 + 1] = Math.cos(t);
          cn[k * 3 + 2] = Math.sin(t);
        }
      }
      cg.attributes.position.needsUpdate = cg.attributes.normal.needsUpdate = true;
    };
    lay();
    const sock = new Shape2();
    sock.add(new THREE.CylinderGeometry(0.075, 0.085, 0.17, 20), at(0, -0.07, 0), cord.clone().multiplyScalar(1.3));
    const sg = sock.build(), prof = [[0, -0.52], [0.05, -0.515], [0.11, -0.485], [0.155, -0.43], [0.17, -0.36], [0.155, -0.29], [0.115, -0.22], [0.08, -0.16], [0.07, -0.13]].map((p) => new THREE.Vector2(...p)), bulbG = paint(new THREE.LatheGeometry(prof, 40), th.snow);
    const bulbs = items.map((_, i) => {
      const g = new THREE.Group();
      g.position.set(cx(i), cy, 0.72);
      g.scale.setScalar(1.28);
      g.add(new THREE.Mesh(sg, lit));
      const core = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), flat(`uniform vec3 uW,uG;uniform float uI,uA;void main(){vec2 q=vU;float d=dot(q,q);float b=smoothstep(.2,.175,length(q*vec2(1.08,1.)));vec3 c=uG*b*.8;float o=b*uA;float g=(exp(-d*120.)*1.6+exp(-d*26.)*.8+exp(-d*7.)*.3)*uI*smoothstep(1.,.5,length(q));vec3 w=mix(uW,vec3(1.,.9,.7),exp(-d*90.));vec3 r=pow(c,vec3(1./2.2))*o*(1.-clamp(g,0.,1.))+pow(w,vec3(1./2.2))*min(g,1.);gl_FragColor=vec4(r,clamp(o+g*.6,0.,1.));}`, { uW: { value: th.warm }, uG: { value: new THREE.Color(name === "snow" ? "#dfe7f3" : name === "classic" ? "#7a1020" : "#26272e") }, uI: { value: 0 }, uA: { value: 0.6 } }));
      core.position.set(0, -0.36, -0.02);
      g.add(core);
      const gm = glassMaterial(th, { wall: 0.97, bodyA: 0.3, refl: 1.1 });
      g.add(new THREE.Mesh(bulbG, gm));
      b.add(g);
      return { g, core, gm };
    });
    return { w: 2 * W, h: 2, pad: [0.5, 0.8, 0.85, 0.8], scenes: [a, b], step(dt) {
      run.step(dt);
      let busy = !run.still, gx = 0, gs = 0;
      items.forEach((_, i) => {
        const pass = Math.exp(-Math.pow(run.x - i, 2) * 5);
        L[i].to = Math.max(i === sel && Math.abs(run.x - sel) < 0.6 ? 1 : 0, Math.abs(run.v) > 0.4 ? pass * 0.85 : 0);
        L[i].step(dt);
        sw[i].step(dt);
        if (!L[i].still || !sw[i].still) busy = true;
        const I = clamp(L[i].x, 0, 1.2);
        btns[i].style.opacity = (0.74 + 0.26 * clamp(I)).toFixed(3);
        const B = bulbs[i];
        B.g.rotation.z = calm ? 0 : sw[i].x * 0.3;
        B.core.material.uniforms.uI.value = I;
        B.gm.uniforms.uWarmPos.value.set(cx(i), 0.2, 0.8);
        B.gm.uniforms.uWarmI.value = I;
      });
      gx = lerp(cx(0), cx(n - 1), n > 1 ? run.x / (n - 1) : 0);
      bg.material.uniforms.uX.value = gx;
      bg.material.uniforms.uI.value = 0.55 * th.warmI;
      bg.material.uniforms.uK.value = 1.1;
      skin.uniforms.uWarmPos.value.set(gx, -0.4, 0.6);
      skin.uniforms.uWarmI.value = 0.6;
      lit.uniforms.uWarmPos.value.set(gx, 0.2, 1);
      lit.uniforms.uWarmI.value = 0.9;
      sh.material.uniforms.uX.value = gx;
      sh.material.uniforms.uG.value = th.glow * 0.4;
      if (busy) lay();
      return busy;
    } };
  };
  const stage = new Stage(el, { build, manual: o.manual });
  el.insertBefore(stage.cv, el.firstChild);
  function pick(i, quiet) {
    if (i === sel) return;
    const d = Math.sign(i - sel);
    sel = i;
    btns.forEach((b, j) => {
      b.setAttribute("aria-selected", j === i);
      b.tabIndex = j === i ? 0 : -1;
    });
    run.to = i;
    if (calm) {
      run.set(i);
      L.forEach((l, j) => l.set(j === i ? 1 : 0));
    } else sw.forEach((s, j) => {
      s.v += d * (j === i ? 5 : 2.2 / (1 + Math.abs(j - i)));
    });
    stage.wake();
    if (!quiet && o.onChange) o.onChange(items[i], i);
  }
  if (o.manual) stage.frame(0.016);
  return { element: el, stage, get value() {
    return sel;
  }, set: (i) => pick(i, true), tick: (dt) => stage.frame(dt), destroy() {
    stage.destroy();
    el.remove();
  } };
}

// source/winter/bell.js
var CSS8 = `.wt-bell{appearance:none;-webkit-appearance:none;position:relative;display:inline-block;width:var(--wt-size,56px);height:var(--wt-size,56px);margin:0;padding:0;border:0;border-radius:50%;background:none;color:var(--wt-ink);font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.wt-bell:focus{outline:none}.wt-bell:focus-visible{outline:2px solid currentColor;outline-offset:5px}
.wt-bell b{position:absolute;z-index:1;top:-4%;right:-6%;min-width:calc(var(--wt-size,56px)*.36);height:calc(var(--wt-size,56px)*.36);padding:0 calc(var(--wt-size,56px)*.09);box-sizing:border-box;border-radius:999px;display:grid;place-items:center;background:var(--wt-dot);color:var(--wt-dot-ink);font-weight:600;font-size:calc(var(--wt-size,56px)*.2);line-height:1;font-variant-numeric:tabular-nums;transform:scale(0)}`;
var DOT = { night: ["#FFB05C", "#2A1602"], snow: ["#B3202F", "#FFFFFF"], classic: ["#FFF1DC", "#7A0C1B"] };
function mountBell(host, o = {}) {
  style("wt-bell-css", CSS8);
  const name = themeOf(o.theme), th = THEMES[name], calm = reduced(), what = o.label || "Notifications";
  const el = document.createElement("button"), dot = document.createElement("b");
  el.type = "button";
  el.className = "wt-bell";
  el.append(dot);
  el.style.setProperty("--wt-ink", th.ink);
  el.style.setProperty("--wt-dot", DOT[name][0]);
  el.style.setProperty("--wt-dot-ink", DOT[name][1]);
  dot.setAttribute("aria-hidden", "true");
  if (o.size) el.style.setProperty("--wt-size", typeof o.size === "number" ? o.size + "px" : o.size);
  host.appendChild(el);
  let count = Math.max(0, +o.count || 0);
  const say = () => {
    el.setAttribute("aria-label", count ? `${what}, ${count} new` : what);
    if (count) dot.textContent = count > 99 ? "99+" : count;
  };
  say();
  const a = new THREE.Scene(), b = new THREE.Scene(), sh = under(th, 3.2, 1.5, 0.3, -1.02), bg = fill(th, 1e-4, 0.985, name === "night" ? 0.94 : 1), skin = glassMaterial(th, { wall: 0.93, refl: 0.6, lacquer: th.frame }), ball = new THREE.Mesh(paint(new THREE.SphereGeometry(1, 80, 56), th.snow), skin);
  a.add(sh, bg);
  const brass = new THREE.Color(name === "snow" ? "#d9a544" : "#e0a038"), m = litMaterial(th, { metal: 1, gloss: 1.2, reach: 1.8, side: THREE.DoubleSide }), P = [[0, 0.5], [0.1, 0.495], [0.19, 0.46], [0.255, 0.39], [0.285, 0.29], [0.3, 0.14], [0.325, -0.02], [0.375, -0.16], [0.45, -0.27], [0.5, -0.33], [0.515, -0.375], [0.5, -0.41], [0.465, -0.415], [0.44, -0.39]].reverse().map((p) => new THREE.Vector2(...p));
  const curve = new THREE.SplineCurve(P).getPoints(70), s = new Shape2();
  s.add(new THREE.LatheGeometry(curve, 72), null, brass);
  s.add(new THREE.TorusGeometry(0.1, 0.032, 14, 36), at(0, 0.585, 0), brass);
  for (const [y, r] of [[-0.215, 0.418], [0.33, 0.283]]) s.add(new THREE.TorusGeometry(r, 0.013, 8, 72), at(0, y, 0, 1, 0, 0, Math.PI / 2), brass);
  const bell = new THREE.Group(), clap = new THREE.Group(), body = new THREE.Mesh(s.build(), m), c2 = new Shape2();
  c2.add(new THREE.SphereGeometry(0.115, 28, 20), at(0, -0.94, 0), brass.clone().multiplyScalar(0.8));
  c2.add(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 8), at(0, -0.55, 0), brass.clone().multiplyScalar(0.5));
  body.position.y = -0.62;
  clap.add(new THREE.Mesh(c2.build(), m));
  clap.position.y = -0.14;
  bell.add(body, clap);
  bell.position.set(0, 0.66, 0.1);
  bell.rotation.order = "ZXY";
  bell.scale.setScalar(0.98);
  a.add(bell);
  b.add(ball);
  const sw = new Spring(0, 150, 2.6), cl = new Spring(0, 95, 1.7), pop = new Spring(count ? 1 : 0, 320, 17), press = new Spring(0, 420, 26);
  const stage = new Stage(el, { w: 2, h: 2, pad: [0.5, 0.6, 0.8, 0.6], manual: o.manual, scenes: [a, b], step(dt) {
    sw.step(dt);
    cl.v += -sw.v * dt * 7;
    cl.step(dt);
    pop.step(dt);
    press.step(dt);
    const lim = 0.42;
    if (Math.abs(cl.x) > lim) {
      cl.x = Math.sign(cl.x) * lim;
      cl.v *= -0.55;
      sw.v += cl.v * 0.02;
    }
    bell.rotation.z = sw.x;
    bell.rotation.x = 0.16;
    body.rotation.y = sw.x * 0.5;
    clap.rotation.z = cl.x;
    const k = 1 - press.x * 0.05;
    for (const g of [ball, bg]) g.scale.setScalar(k);
    bell.scale.setScalar(0.98 * k);
    dot.style.transform = `scale(${Math.max(0, pop.x).toFixed(3)})`;
    const I = clamp(pop.x) * 0.8 + 0.2;
    bg.material.uniforms.uI.value = I * 0.5 * th.warmI;
    bg.material.uniforms.uK.value = 1.1;
    m.uniforms.uWarmPos.value.set(0.7, 0.5, 1.4);
    m.uniforms.uWarmI.value = I * 0.7;
    skin.uniforms.uWarmPos.value.set(0.3, -0.5, 0.5);
    skin.uniforms.uWarmI.value = I * 0.7;
    sh.material.uniforms.uG.value = I * th.glow * 0.5;
    return !sw.still || !cl.still || !pop.still || !press.still;
  } });
  const ring = (n = count) => {
    if (!calm) {
      const f = lerp(4.2, 9.5, clamp((n - 1) / 8));
      sw.v += (sw.v >= 0 ? 1 : -1) * f;
    }
    stage.wake();
  };
  const set = (n) => {
    n = Math.max(0, +n || 0);
    const more = n > count;
    count = n;
    say();
    pop.to = n ? 1 : 0;
    if (calm) pop.set(pop.to);
    else if (more && pop.x > 0.5) pop.v += 7;
    if (more) ring(n);
    stage.wake();
  };
  el.addEventListener("pointerdown", () => {
    press.to = 1;
    stage.wake();
    const up = () => {
      press.to = 0;
      stage.wake();
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  });
  el.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse" && !calm && Math.abs(sw.v) < 1) {
      sw.v += 1.8;
      stage.wake();
    }
  });
  el.addEventListener("click", (e) => {
    if (o.onClick) o.onClick(e);
  });
  if (o.manual) stage.frame(0.016);
  return { element: el, stage, get count() {
    return count;
  }, set, ring, tick: (dt) => stage.frame(dt), destroy() {
    stage.destroy();
    el.remove();
  } };
}

// source/winter/loader.js
var CSS9 = `.wt-loader{position:relative;display:inline-flex;align-items:center;gap:calc(var(--wt-size,40px)*.16);color:var(--wt-ink);font-family:inherit;font-size:clamp(13px,calc(var(--wt-size,40px)*.38),22px);line-height:1.2;letter-spacing:-.01em}.wt-loader i{position:relative;display:block;flex:none;width:var(--wt-size,40px);height:var(--wt-size,40px)}`;
function crystal(seed, col2) {
  const R = rng(seed), P = [], S = [], C = [], M = [], bar = (x0, y0, x1, y1, w0, w1, s0, s1) => {
    const L = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / L, dy = (y1 - y0) / L, nx = -dy, ny = dx, K = 7, ring = (u) => {
      const cx = lerp(x0, x1, u), cy = lerp(y0, y1, u), w = lerp(w0, w1, u), d = w * 0.8;
      return [[cx + nx * w, cy + ny * w, 0], [cx + nx * w * 0.42, cy + ny * w * 0.42, d], [cx - nx * w * 0.42, cy - ny * w * 0.42, d], [cx - nx * w, cy - ny * w, 0], [cx - nx * w * 0.42, cy - ny * w * 0.42, -d], [cx + nx * w * 0.42, cy + ny * w * 0.42, -d]].map((p) => [...p, lerp(s0, s1, u)]);
    }, tri = (a, b, c2) => {
      for (const p of [a, b, c2]) {
        P.push(p[0], p[1], p[2]);
        S.push(p[3]);
        C.push(col2.r, col2.g, col2.b);
        M.push(0, 0);
      }
    };
    for (let i = 0; i < K; i++) {
      const a = ring(i / K), b = ring((i + 1) / K);
      for (let j = 0; j < 6; j++) {
        const k = (j + 1) % 6;
        tri(a[j], a[k], b[j]);
        tri(b[j], a[k], b[k]);
      }
    }
    const e = ring(1), tip = [x1 + dx * w1 * 1.7, y1 + dy * w1 * 1.7, 0, s1 + 0.01];
    for (let j = 0; j < 6; j++) tri(e[j], e[(j + 1) % 6], tip);
  };
  const nB = 2 + Math.floor(R() * 2), br = Array.from({ length: nB }, (_, i) => {
    const u = lerp(0.3, 0.82, (i + R() * 0.4) / nB);
    return { u, l: (0.24 + R() * 0.2) * (1 - Math.abs(u - 0.5) * 0.7), sub: R() > 0.7 };
  }), len = 0.86, plate = 0.13 + R() * 0.09, ang = Math.PI / 3;
  for (let a = 0; a < 6; a++) {
    const t = a * ang + Math.PI / 2, c2 = Math.cos(t), s = Math.sin(t), rot = (x, y) => [x * c2 - y * s, x * s + y * c2], B = (x0, y0, x1, y1, ...r) => bar(...rot(x0, y0), ...rot(x1, y1), ...r);
    B(0, 0, len, 0, 0.074, 0.046, 0, 0.62);
    B(plate * 1.02, -plate * 0.56, plate * 1.02, plate * 0.56, 0.046, 0.046, 0.06, 0.16);
    for (const b of br) {
      const s0 = b.u * 0.62 + 0.02, s1 = Math.min(0.98, s0 + 0.3 + b.l * 0.5);
      for (const g2 of [1, -1]) {
        const x1 = b.u * len + Math.cos(ang) * b.l, y1 = g2 * Math.sin(ang) * b.l;
        B(b.u * len, 0, x1, y1, 0.05, 0.032, s0, s1);
        if (b.sub) {
          const x2 = lerp(b.u * len, x1, 0.55), y2 = y1 * 0.55;
          B(x2, y2, x2 + b.l * 0.34, y2, 0.034, 0.024, lerp(s0, s1, 0.6), Math.min(1, s1 + 0.04));
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("aS", new THREE.Float32BufferAttribute(S, 1));
  g.setAttribute("aCol", new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute("aMat", new THREE.Float32BufferAttribute(M, 2));
  g.computeVertexNormals();
  return g;
}
function mountLoader(host, o = {}) {
  style("wt-loader-css", CSS9);
  const name = themeOf(o.theme), th = THEMES[name], calm = reduced(), text = o.text == null ? "Loading" : o.text;
  const el = document.createElement("span"), box = document.createElement("i");
  el.className = "wt-loader";
  el.setAttribute("role", "status");
  el.style.setProperty("--wt-ink", th.ink);
  el.appendChild(box);
  if (o.size) el.style.setProperty("--wt-size", typeof o.size === "number" ? o.size + "px" : o.size);
  if (text) {
    const s = document.createElement("span");
    s.textContent = text;
    el.appendChild(s);
  } else el.setAttribute("aria-label", "Loading");
  host.appendChild(el);
  const ice = new THREE.Color(name === "snow" ? "#8fb6e6" : name === "classic" ? "#ffe9e6" : "#cfe0f5"), sc = new THREE.Scene(), m = litMaterial(th, { ice: 1, side: THREE.DoubleSide }), g = new THREE.Group();
  let seed = o.seed || 3 + Math.floor((o.manual ? 0 : Math.random()) * 900), mesh2 = new THREE.Mesh(crystal(seed, ice), m);
  g.add(mesh2);
  sc.add(g);
  const GROW = 1.7, HOLD = 0.75, MELT = 0.5;
  let t = 0, spin = 0, all = 0;
  const stage = new Stage(box, { w: 2, h: 2, pad: [0.15, 0.15, 0.15, 0.15], manual: o.manual, scenes: [sc], step(dt) {
    t += dt;
    all += dt;
    if (t > GROW + HOLD + MELT) {
      t = 0;
      mesh2.geometry.dispose();
      mesh2.geometry = crystal(seed = (seed * 31 + 7) % 99991, ice);
    }
    const u = clamp(t / GROW), grow = calm ? 1 : 1 - Math.pow(1 - u, 1.7), out = calm ? 0 : smooth(GROW + HOLD, GROW + HOLD + MELT, t);
    m.uniforms.uCut.value = grow * 1.03;
    g.scale.setScalar(lerp(0.9, 1, grow) * (1 - out * out));
    spin += dt * (calm ? 0 : 0.35 + 1.1 * smooth(GROW * 0.8, GROW + 0.3, t));
    g.rotation.set(Math.sin(all * 0.9) * 0.3 - 0.12, Math.sin(all * 1.3) * 0.5, spin * 0.5);
    m.uniforms.uWarmPos.value.set(1, -1, 1);
    m.uniforms.uWarmI.value = 0.5;
    return !calm;
  } });
  if (o.manual) stage.frame(0.016);
  return { element: el, stage, tick: (dt) => stage.frame(dt), destroy() {
    stage.destroy();
    el.remove();
  } };
}
export {
  mountBell,
  mountButton,
  mountCheckbox,
  mountLoader,
  mountProgress,
  mountRadio,
  mountSlider,
  mountTabs,
  mountToggle
};
