/* Winter set · Sara Lobo Library (saralobolibrary.com). What the ten pieces share: one WebGL renderer for all of them
   (each piece shows its frame on a 2D canvas of its own, so a page can hold as many as it likes), the light, the glass,
   the snow, the three climates (night, snow, classic) and the springs. three.js 0.169 is the only dependency. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';
export { THREE };

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// a spring that keeps its speed when it is sent somewhere else halfway
export class Spring {
  constructor(x, k = 170, c = 20) { this.x = x; this.v = 0; this.to = x; this.k = k; this.c = c; }
  step(dt) { const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.k * (this.to - this.x) - this.c * this.v) * h; this.x += this.v * h; } return this.x; }
  get still() { return Math.abs(this.v) < .002 && Math.abs(this.to - this.x) < .0008; }
  set(x) { this.x = this.to = x; this.v = 0; }
}

// ─── The three climates. Colours are linear light; the shaders turn them into what the screen shows
const c = (hex) => new THREE.Color(hex);                 // sRGB in, linear out
export const THEMES = {
  night: { back0: c('#06070b'), back1: c('#1a1c26'), sky: c('#3a4152'), ground: c('#14131a'), key: c('#bcc4d6'), keyI: 1.1, warm: c('#ff9a3c'), warmI: 1, snow: c('#dfe4f0'),
    tree: c('#26332d'), trunk: c('#2a1c14'), wall: c('#7a4a28'), roof: c('#4a2c1c'), door: c('#3a2014'), envLo: c('#050507'), envHi: c('#2b2f3a'), box: c('#fff1dc'), boxI: 1.5, side: c('#ffa65a'), sideI: 1.35,
    body: c('#0c0c11'), bodyA: .5, frame: 0, shadow: c('#000000'), shadowA: .55, glow: .55, expo: 1.35, ink: '#F3F1EC' },
  snow: { back0: c('#8c9ab0'), back1: c('#bcc8d9'), sky: c('#b9cbee'), ground: c('#8ea3c8'), key: c('#fbfbff'), keyI: .85, warm: c('#ff9a38'), warmI: .85, snow: c('#f7f9fd'),
    tree: c('#c9d3e2'), trunk: c('#aab5c6'), wall: c('#e9edf4'), roof: c('#c4cedd'), door: c('#9fabc0'), envLo: c('#5f6d85'), envHi: c('#b9c4d6'), box: c('#ffffff'), boxI: .95, side: c('#f4f8ff'), sideI: .7,
    body: c('#8b9ab2'), bodyA: .55, frame: 0, shadow: c('#4a566e'), shadowA: .34, glow: .34, expo: 1.02, gexpo: .42, ink: '#2A2F3A' },
  classic: { back0: c('#4a0410'), back1: c('#8a0c1e'), sky: c('#c58f8f'), ground: c('#5a1a20'), key: c('#fff2e2'), keyI: 1.25, warm: c('#ffa544'), warmI: .85, snow: c('#ffffff'),
    tree: c('#14502f'), trunk: c('#5a3418'), wall: c('#d9a066'), roof: c('#b4232c'), door: c('#a01822'), envLo: c('#2a0208'), envHi: c('#a43444'), box: c('#fff4ec'), boxI: 1.7, side: c('#ff8a8a'), sideI: .7,
    body: c('#9c0d20'), bodyA: 1, frame: 1, shadow: c('#1c0004'), shadowA: .5, glow: .3, expo: 1.2, ink: '#FFF4EA' }
};
export const themeOf = (t) => (THEMES[t] ? t : 'night');

// ─── Shaders
const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;
const TONE = `uniform float uExpo;
vec3 tone(vec3 c){c*=uExpo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
// the studio every glass and metal reflects: a dim room, one long softbox above, two tall ones at the sides
const ENV = `uniform vec3 uEnvLo,uEnvHi,uBox,uSide;
float sbox(vec2 p,vec2 c,vec2 s,float e){vec2 d=abs(p-c)-s;return smoothstep(e,-e,max(d.x,d.y));}
vec3 env(vec3 d){vec3 o=mix(uEnvLo,uEnvHi,smoothstep(-.7,.9,d.y));
 vec2 a=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)));
 o+=uBox*sbox(a,vec2(-.15,.98),vec2(.9,.13),.15)*mix(.45,1.,smoothstep(.75,1.15,a.y))*smoothstep(1.3,-.6,a.x);
 o+=uBox*.35*sbox(a,vec2(.95,.62),vec2(.12,.2),.06);
 o+=uSide*sbox(a,vec2(-1.75,.05),vec2(.2,.62),.16);
 o+=uSide*.8*sbox(a,vec2(1.8,-.1),vec2(.16,.7),.16);
 o+=uSide*.35*sbox(a,vec2(0.,-1.05),vec2(1.2,.12),.12);
 return o;}`;
const VS = `attribute vec3 aCol;attribute vec2 aMat;attribute float aS;uniform float uStretch;varying vec3 vP,vN,vL,vLN,vC,vV;varying vec2 vM;varying float vS;
void main(){vS=aS;vec3 position=position+vec3(step(.0001,position.x)*uStretch,0.,0.);vL=position;vLN=normal;vC=aCol;vM=aMat;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);
vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

// everything that is not glass. aMat.x: how much snow lies on it (1 = it is snow), aMat.y: how much it glows when lit
export function litMaterial(th, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uSky: { value: th.sky }, uGround: { value: th.ground }, uKey: { value: th.key.clone().multiplyScalar(th.keyI) }, uKeyDir: { value: new THREE.Vector3(-.45, .72, .62).normalize() },
      uWarm: { value: th.warm.clone() }, uWarmPos: { value: new THREE.Vector3() }, uWarmI: { value: 0 }, uReach: { value: o.reach || 1.6 }, uSnow: { value: th.snow }, uEmit: { value: 0 }, uGrain: { value: o.grain || 9 },
      uExpo: { value: th.expo }, uGloss: { value: o.gloss || 0 }, uFade: { value: 1 }, uCut: { value: 9 }, uStretch: { value: 0 }, uMetal: { value: o.metal || 0 }, uStripe: { value: o.stripe ? 1 : 0 }, uTurn: { value: 0 }, uStripeB: { value: o.stripe || th.snow }, uIce: { value: o.ice || 0 }, uSpark: { value: o.spark == null ? 1 : o.spark },
      uEnvLo: { value: th.envLo }, uEnvHi: { value: th.envHi }, uBox: { value: th.box.clone().multiplyScalar(th.boxI) }, uSide: { value: th.side.clone().multiplyScalar(th.sideI) } },
    vertexShader: VS, side: o.side || THREE.FrontSide, transparent: !!o.transparent, premultipliedAlpha: true,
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
 gl_FragColor=vec4(tone(col)*uFade,uFade);}` });
}

// clear glass seen from the front: a bright edge, softboxes sliding on it, and a wall with thickness (wall: the inner
// radius over the outer one) that bends the room upside down. It draws premultiplied, so light adds over what is behind
export function glassMaterial(th, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uEnvLo: { value: th.envLo }, uEnvHi: { value: th.envHi }, uBox: { value: th.box.clone().multiplyScalar(th.boxI) }, uSide: { value: th.side.clone().multiplyScalar(th.sideI) }, uExpo: { value: th.gexpo || th.expo },
      uWall: { value: o.wall || 1.1 }, uBody: { value: (o.body || th.body).clone() }, uBodyA: { value: o.bodyA == null ? th.bodyA : o.bodyA }, uWarm: { value: th.warm.clone() }, uWarmPos: { value: new THREE.Vector3() }, uWarmI: { value: 0 },
      uLacquer: { value: o.lacquer || 0 }, uRefl: { value: o.refl == null ? 1 : o.refl }, uStretch: { value: 0 } },
    vertexShader: VS, transparent: true, premultipliedAlpha: true, depthWrite: false, side: o.side || THREE.FrontSide,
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
 gl_FragColor=vec4(col*mix(1.,.94,edge),a);}` });
}

// a flat painted layer (the night behind the glass, a halo, a soft shadow under the piece)
export function flat(frag, uniforms, o = {}) {
  return new THREE.ShaderMaterial({ uniforms, transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: o.depthTest !== false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
    vertexShader: 'varying vec2 vU;varying vec3 vP;void main(){vU=uv*2.-1.;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', fragmentShader: NOISE + 'varying vec2 vU;varying vec3 vP;' + frag });
}

// ─── Shapes: everything lit is one mesh, each part with its colour, its snow and its glow
export class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; }
  add(geo, mat4, color, snow = 0, glow = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (mat4) g.applyMatrix4(mat4);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) { this.c.push(color.r, color.g, color.b); this.m.push(snow, glow); }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 2)); return g;
  }
}
export const at = (x, y, z, s = 1, ry = 0, rz = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));

// a fir: tiers of drooping, uneven branches, one unit tall, its foot at the origin
export function fir(shape, th, m, seed, snow = .8) {
  const R = rng(seed), tiers = 6, seg = 22, P = [], push = (a, b, d) => P.push(...a, ...b, ...d);
  shape.add(new THREE.CylinderGeometry(.035, .05, .2, 8), m.clone().multiply(at(0, .08, 0)), th.trunk, 0);
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1), y0 = .13 + k * .68, r = lerp(.31, .075, Math.pow(k, .85)), h = lerp(.3, .2, k), top = [0, y0 + h, 0], ring = [], inner = [];
    const tw = R() * 6;
    for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2 + tw, tip = i % 2 === 0, rr = r * (tip ? .88 + R() * .24 : .58 + R() * .1); ring.push([Math.cos(a) * rr, y0 - (tip ? .035 + R() * .03 : -.02), Math.sin(a) * rr]); const ri = rr * .5; inner.push([Math.cos(a) * ri, y0 + h * .42, Math.sin(a) * ri]); }
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; push(top, inner[j], inner[i]); push(inner[i], inner[j], ring[j]); push(inner[i], ring[j], ring[i]); push(ring[i], ring[j], [0, y0 + .05, 0]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  shape.add(g, m, th.tree, snow);
}
// a small house, about one unit wide, its floor at the origin
export function house(shape, th, m) {
  const box = (w, h, d, x, y, z, col, sn, gl) => shape.add(new THREE.BoxGeometry(w, h, d), m.clone().multiply(at(x, y, z)), col, sn, gl);
  const pane = new THREE.Color('#5b4a3a'), ex = (pts, d, z, col, sn, bev) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!bev, bevelSize: bev || 0, bevelThickness: bev || 0, bevelSegments: 4 }); shape.add(g, m.clone().multiply(at(0, 0, z)), col, sn); };
  ex([[-.42, 0], [.42, 0], [.42, .42], [0, .78], [-.42, .42]], .62, -.31, th.wall, 0);
  for (let i = 0; i < 5; i++) box(.86, .012, .64, 0, .045 + i * .085, 0, th.wall.clone().multiplyScalar(.62), 0);
  ex([[-.55, .37], [-.5, .33], [0, .77], [.5, .33], [.55, .37], [0, .86]], .76, -.38, th.roof, 0, .008);
  ex([[-.56, .39], [-.52, .375], [0, .845], [.52, .375], [.56, .39], [.5, .5], [.06, .95], [-.06, .95], [-.5, .5]], .7, -.35, th.snow, 1, .035);
  box(.13, .3, .13, .26, .84, -.08, th.wall.clone().multiplyScalar(.7), 0); shape.add(new THREE.SphereGeometry(.1, 16, 10), m.clone().multiply(at(.26, 1.0, -.08, [1, .55, 1])), th.snow, 1);
  box(.17, .3, .03, 0, .15, .315, th.door, 0);
  for (const x of [-.255, .255]) { box(.2, .2, .02, x, .23, .312, pane, 0, 1); box(.022, .22, .03, x, .23, .322, th.roof, 0); box(.22, .022, .03, x, .23, .322, th.roof, 0); box(.26, .03, .06, x, .115, .33, th.snow, 1); }
  shape.add(new THREE.CircleGeometry(.075, 20), m.clone().multiply(at(0, .54, .322)), pane, 0, 1); box(.15, .016, .02, 0, .54, .325, th.roof, 0); box(.016, .15, .02, 0, .54, .325, th.roof, 0);
}
// a solid of snow filling the bottom of a glass: the glass's own inside, cut at the height of the hills
export function drift(geo, height, half, r) {
  const g = geo.clone(), p = g.attributes.position, cut = [];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = height(x, z); if (y <= h) { cut.push(0); continue; } cut.push(1);
    for (let k = 0; k < 3; k++) { const cx = clamp(x, -half, half), ax = x - cx, d = Math.hypot(ax, z), m = Math.sqrt(Math.max(0, r * r - h * h)); if (d > m) { x = cx + ax * m / d; z *= m / d; h = height(x, z); } }
    p.setXYZ(i, x, h, z);
  }
  g.computeVertexNormals(); const n = g.attributes.normal, v = new THREE.Vector3(); // the part against the glass is lit as snow seen through it, not as an underside
  for (let i = 0; i < p.count; i++) if (!cut[i]) { v.fromBufferAttribute(n, i); v.y = v.y * .35 + .42; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
// a capsule lying on x: half its straight part, its radius
export const capsule = (half, r, cap = 40, rad = 96, len = 60) => {
  const pts = []; for (let i = 0; i <= cap; i++) { const a = -Math.PI / 2 + (i / cap) * Math.PI / 2; pts.push([-half + Math.sin(a) * r, Math.cos(a) * r, Math.sin(a), Math.cos(a)]); }
  for (let i = 1; i < len; i++) pts.push([-half + (2 * half * i) / len, r, 0, 1]);
  for (let i = 0; i <= cap; i++) { const a = (i / cap) * Math.PI / 2; pts.push([half + Math.sin(a) * r, Math.cos(a) * r, Math.sin(a), Math.cos(a)]); }
  const P = [], N = [], I = [], w = rad + 1;
  for (const [x, rr, nx, nr] of pts) for (let j = 0; j <= rad; j++) { const a = (j / rad) * Math.PI * 2; P.push(x, Math.cos(a) * rr, Math.sin(a) * rr); N.push(nx, Math.cos(a) * nr, Math.sin(a) * nr); }
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < rad; j++) { const a = i * w + j, b = a + w; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
};
// a box with round edges that can change its size at any moment, from a pill to a parcel: a sphere pulled apart at the middle
export class Soft {
  constructor(mat, color) { const g = new THREE.SphereGeometry(1, 72, 48); this.n = g.attributes.position.array.slice(); this.mesh = new THREE.Mesh(paint(g, color), mat); const q = this.mesh.geometry.attributes.position.array; this.n = q.slice(); this.mesh.geometry.attributes.normal.array.set(this.n); }
  to(hx, hy, hz, r) { const P = this.mesh.geometry.attributes.position, a = P.array, n = this.n, cx = Math.max(0, hx - r), cy = Math.max(0, hy - r), cz = Math.max(0, hz - r); for (let i = 0; i < n.length; i += 3) { a[i] = n[i] * r + Math.sign(Math.round(n[i] * 1e4)) * cx; a[i + 1] = n[i + 1] * r + Math.sign(Math.round(n[i + 1] * 1e4)) * cy; a[i + 2] = n[i + 2] * r + Math.sign(Math.round(n[i + 2] * 1e4)) * cz; } P.needsUpdate = true; return this; }
}
export const paint = (geo, color, snow = 0, glow = 0) => new Shape().add(geo, null, color, snow, glow).build();

// falling snow: soft round flakes, moved by whoever owns them
export function flakes(count, th, size) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), al = new Float32Array(count), sz = new Float32Array(count), R = rng(count);
  for (let i = 0; i < count; i++) sz[i] = .55 + R() * R() * 1.1;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(al, 1)); g.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: { uPx: { value: 1 }, uSize: { value: size }, uWarm: { value: th.warm.clone() }, uWarmPos: { value: new THREE.Vector3() }, uWarmI: { value: 0 }, uCol: { value: th.snow } },
    vertexShader: 'attribute float aA,aS;uniform float uPx,uSize,uWarmI;uniform vec3 uWarmPos;varying float vA,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vA=aA;vec3 d=uWarmPos-w.xyz;vW=uWarmI/(1.+dot(d,d)*2.);gl_Position=projectionMatrix*viewMatrix*w;gl_PointSize=max(1.5,uSize*aS*uPx);}',
    fragmentShader: 'uniform vec3 uCol,uWarm;varying float vA,vW;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.25,d)*vA;vec3 c=pow(mix(uCol,uWarm*1.3+.25,clamp(vW*.7,0.,.6)),vec3(1./2.2));gl_FragColor=vec4(min(c,1.)*a,a);}' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; return pts;
}

// ─── One renderer for every piece on the page
let R3 = null, failed = false; const live = new Set(); let raf = 0, last = 0;
function renderer() {
  if (R3 || failed) return R3;
  try { R3 = new THREE.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); R3.setPixelRatio(1); R3.autoClear = false; R3.setClearColor(0, 0); R3.sortObjects = true; } catch (e) { failed = true; }
  return R3;
}
function loop(t) {
  raf = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; let more = false;
  for (const s of live) { if (!s.on || s.manual) continue; if (s.awake) { s.frame(dt); more = true; } }
  if (more) raf = requestAnimationFrame(loop);
}
// a stage: a canvas inside `el`, `w` × `h` units big with `pad` units of air around it for light and shadow.
// step(dt) moves the piece and says whether it is still moving; scenes are drawn in order, each over the last
export class Stage {
  constructor(el, o) {
    const { manual } = o; this.el = el; this.make = o.build; if (this.make) o = this.make(this.ratio()); const { w, h, pad = [.5, .5, .7, .5], step, scenes } = o; this.w = w; this.h = h; this.pad = pad; this.stepFn = step; this.scenes = scenes; this.manual = manual; this.awake = true; this.on = true;
    const cv = this.cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    this.place(); el.appendChild(cv); this.ctx = cv.getContext('2d');
    this.camera = new THREE.PerspectiveCamera(); this.lens();
    this.ok = !!renderer(); live.add(this);
    if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => { this.size(); if (!this.manual) this.wake(); }); this.ro.observe(el); }
    if (typeof IntersectionObserver !== 'undefined' && !manual) { this.io = new IntersectionObserver((e) => { this.on = e[e.length - 1].isIntersecting; if (this.on) this.wake(); }, { rootMargin: '80px' }); this.io.observe(el); }
    this.size(); if (!manual) this.wake();
  }
  ratio() { const r = (this.el.offsetWidth || 1) / (this.el.offsetHeight || 1); return clamp(r, 1, 24); }
  place() { // a piece as wide as its box is built for that width; when the width changes it is built again
    const { w, h, pad } = this, cv = this.cv, [t, r, b, l] = pad; cv.style.cssText = `position:absolute;pointer-events:none;display:block;left:${-l / w * 100}%;top:${-t / h * 100}%;width:${(w + l + r) / w * 100}%;height:${(h + t + b) / h * 100}%`;
  }
  lens() { // the plane z = 0 is the piece's face: one unit there is always the same number of pixels
    this.D = Math.max(14, this.w * 3); const [t, r, b, l] = this.pad, n = this.D * .5, k = n / this.D, W = this.w / 2, H = this.h / 2; this.camera.position.set(0, 0, this.D); this.camera.updateMatrixWorld();
    this.camera.projectionMatrix.makePerspective(-(W + l) * k, (W + r) * k, (H + t) * k, -(H + b) * k, n, this.D * 1.5); this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  }
  size() {
    if (this.make && this.el.offsetWidth && Math.abs(this.ratio() - this.w / this.h) > .02) { const old = this.scenes, o = this.make(this.ratio()); this.w = o.w; this.h = o.h; this.pad = o.pad; this.stepFn = o.step; this.scenes = o.scenes; wipe(old); this.place(); this.lens(); }
    const box = this.el.getBoundingClientRect(), W = this.el.offsetWidth || box.width, H = this.el.offsetHeight || box.height, d = Math.min(3, (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1) || 1), [t, r, b, l] = this.pad;
    this.px = (W / this.w) * d; const cw = Math.max(1, Math.round(W * (this.w + l + r) / this.w * d)), ch = Math.max(1, Math.round(H * (this.h + t + b) / this.h * d));
    if (cw !== this.cv.width || ch !== this.cv.height) { this.cv.width = cw; this.cv.height = ch; this.dirty = true; }
  }
  wake() { this.awake = true; if (!raf && !this.manual && typeof requestAnimationFrame !== 'undefined') { last = performance.now(); raf = requestAnimationFrame(loop); } }
  frame(dt) { this.awake = !!this.stepFn(dt); this.draw(); }
  draw() {
    const g = renderer(); if (!g) return; const w = this.cv.width, h = this.cv.height; if (w < 2 || h < 2) return;
    const s = g.getSize(new THREE.Vector2()); if (s.x < w || s.y < h) g.setSize(Math.max(s.x, w), Math.max(s.y, h), false);
    const H = g.domElement.height; g.setViewport(0, H - h - (H - g.getSize(new THREE.Vector2()).y), w, h); g.setScissor(0, H - h, w, h); g.setScissorTest(true); g.clear();
    this.scenes.forEach((sc, i) => { if (i) g.clearDepth(); g.render(sc, this.camera); });
    this.ctx.clearRect(0, 0, w, h); this.ctx.drawImage(g.domElement, 0, 0, w, h, 0, 0, w, h);
  }
  destroy() { live.delete(this); if (this.ro) this.ro.disconnect(); if (this.io) this.io.disconnect(); wipe(this.scenes); this.cv.remove(); }
}
const wipe = (scenes) => scenes.forEach((s) => s.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }));
export function style(id, text) { if (document.getElementById(id)) return; const s = document.createElement('style'); s.id = id; s.textContent = text; document.head.appendChild(s); }
// the soft light and shadow a piece leaves under itself
export function under(th, W, H, half, y) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), flat(`uniform vec3 uS,uW;uniform float uA,uG,uX,uHalf,uY;void main(){float y=(vP.y-uY);float dx=max(0.,abs(vP.x)-uHalf);float s=exp(-dx*dx*7.)*exp(-y*y*(y>0.?14.:26.))*uA;
    float ex=vP.x-uX;float g=(exp(-ex*ex*1.6)*exp(-y*y*16.)+.55*exp(-ex*ex*.5)*exp(-y*y*5.))*uG;vec3 w=pow(uW,vec3(1./2.2));float e=smoothstep(1.,.6,abs(vU.x))*smoothstep(1.,.55,abs(vU.y));gl_FragColor=vec4(uS*s*(1.-g)+w*g*.8,clamp(s+g*.35,0.,1.))*e;}`,
    { uS: { value: th.shadow.clone() }, uW: { value: th.warm }, uA: { value: th.shadowA }, uG: { value: 0 }, uX: { value: 0 }, uHalf: { value: half }, uY: { value: y } }));
  m.position.set(0, y, -1.2); m.renderOrder = -10; return m;
}

// a pill filled with colour, behind a piece's glass
export function fill(th, half, r, a = 1, z = -.9, c0 = th.back0, c1 = th.back1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * (half + r) + .2, 2 * r + .2), flat(`uniform vec3 uA,uB,uW;uniform float uX,uI,uHalf,uR,uO,uK;void main(){vec2 q=vec2(max(abs(vP.x)-uHalf,0.),vP.y);float d=length(q)-uR;float a=smoothstep(.012,-.012,d)*uO;vec3 c=mix(uA,uB,smoothstep(.9,-1.,vP.y));c*=mix(1.,.6,smoothstep(-.4,0.,d));float g=vP.x-uX;float gk=uI*exp(-(g*g*uK+(vP.y+.75)*(vP.y+.75)*1.5));c=mix(c,uW*1.05,clamp(gk,0.,.92));gl_FragColor=vec4(pow(c,vec3(1./2.2))*a,a);}`,
    { uA: { value: c0 }, uB: { value: c1 }, uW: { value: th.warm }, uX: { value: 0 }, uI: { value: 0 }, uHalf: { value: half }, uR: { value: r }, uO: { value: a }, uK: { value: .12 } }));
  m.position.z = z; m.renderOrder = -5; return m;
}

// ─── Snow that lies on top of a pill (half: its straight part, radius 1). It is a height along the pill: flakes add to
// it, a knock takes some away and that snow leaves as clumps, over the front edge
export class Heap {
  constructor(th, half, o = {}) {
    this.th = th; this.half = half; this.n = Math.round(clamp((half + 1) * 44, 80, 420)); this.m = 15; this.full = o.full || .42; this.R = rng(o.seed || 5);
    const n = this.n, m = this.m; this.H = new Float32Array(n + 1); this.goal = new Float32Array(n + 1); this.lip = new Float32Array(n + 1); this.V = new Float32Array(n + 1);
    const s = (o.seed || 5) * 1.7; for (let i = 0; i <= n; i++) { const x = this.x(i), rho = this.rho(x), e = smooth(.3, .8, rho); this.goal[i] = this.full * e * (.72 + .2 * Math.sin(x * 1.5 + s) + .12 * Math.sin(x * 2.9 + s * 2) + .04 * Math.sin(x * 6.1 + s)); this.lip[i] = .74 + .17 * Math.sin(x * 1.15 + s * 1.3) + .13 * Math.sin(x * 2.6 + s) + .05 * Math.sin(x * 5.1 + s * 3); this.H[i] = this.goal[i] * (o.start == null ? 1 : o.start); }
    const g = new THREE.BufferGeometry(), N = (n + 1) * (m + 1), I = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    this.p = new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3); this.s = new THREE.Float32BufferAttribute(new Float32Array(N), 1); g.setAttribute('position', this.p); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', this.s);
    const col = new Float32Array(N * 3).fill(1), mat = new Float32Array(N * 2); for (let i = 0; i < N; i++) mat[i * 2] = 1; g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 2)); g.setIndex(I);
    this.mat = litMaterial(th, { reach: 2.2, grain: 6.5, side: THREE.DoubleSide }); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false;
    this.mask = new THREE.Mesh(capsule(half, .998, 30, 96, 2), new THREE.MeshBasicMaterial({ colorWrite: false })); this.mask.renderOrder = -9; // the pill itself, only as depth: thin snow ends where it meets it
    this.bits = []; const B = this.B = 90; // clumps are drawn as shaded dots: cheap, and round at any size
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B * 3), 3)); bg.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(B), 1)); bg.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(B), 1));
    this.dots = new THREE.Points(bg, new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: { uPx: { value: 1 }, uSnow: { value: th.snow }, uSky: { value: th.sky }, uKey: { value: th.key.clone().multiplyScalar(th.keyI) }, uE: { value: th.expo } },
      vertexShader: 'attribute float aS,aA;uniform float uPx;varying float vA,vS;void main(){vA=aA;vS=aS+position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=max(1.5,aS*2.*uPx);}',
      fragmentShader: NOISE + 'uniform vec3 uSnow,uSky,uKey;uniform float uE;varying float vA,vS;void main(){vec2 u=gl_PointCoord*2.-1.;u.y=-u.y;float w=vn(vec3(u*2.2,vS*9.))*.35;float r=length(u)+w;float a=smoothstep(1.,.86,r)*vA;vec3 n=normalize(vec3(u+(vn(vec3(u*5.,vS))-.5)*.5,sqrt(max(.05,1.-dot(u,u)))));float d=clamp((dot(n,normalize(vec3(-.45,.72,.62)))+.3)/1.3,0.,1.);vec3 c=uSnow*(uSky*(.35+.3*n.y)+uKey*d*d)*uE;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(pow(c,vec3(1./2.2))*a,a);}' })); this.dots.frustumCulled = false; this.dots.renderOrder = 5;
    this.shape();
  }
  get level() { let a = 0, b = 0; for (let i = 0; i <= this.n; i++) { a += this.H[i]; b += this.goal[i]; } return clamp(a / (b || 1)); }
  x(i) { return lerp(-(this.half + .97), this.half + .97, i / this.n); }
  rho(x) { const a = Math.max(0, Math.abs(x) - this.half); return Math.sqrt(Math.max(0, 1 - a * a)); }
  at(x) { return clamp(Math.round((x + this.half + .97) / (2 * (this.half + .97)) * this.n), 0, this.n); }
  top(x) { return this.rho(x) + this.H[this.at(x)]; }
  land(x, a = .02) { const i = this.at(x); for (let k = -5; k <= 5; k++) { const j = i + k; if (j >= 0 && j <= this.n) this.H[j] = Math.min(this.goal[j] * 1.12, this.H[j] + a * Math.exp(-k * k * .12)); } }
  // a knock at x: snow within `w` leaves; push sends it sideways
  knock(x, w = .5, k = .6, push = 0) {
    let lost = 0; for (let i = 0; i <= this.n; i++) { const d = (this.x(i) - x) / w, t = this.H[i] * k * Math.exp(-d * d); this.H[i] -= t; lost += t; }
    const c = Math.min(26, Math.round(lost * 1.1 + 2)); for (let i = 0; i < c && this.bits.length < this.B; i++) { const bx = clamp(x + (this.R() + this.R() - 1) * w * 1.1, -this.half - .8, this.half + .8), big = this.R(); this.bits.push({ x: bx, y: this.top(bx) - .1 - this.R() * .25, z: .75 + this.R() * .3, vx: (this.R() - .5) * .9 + push * (.5 + this.R()), vy: .3 + this.R() * 1.1, s: .025 + big * big * .1, t: 0 }); }
  }
  step(dt, grow = .1) {
    const { H, goal, n } = this; let busy = this.bits.length > 0;
    for (let i = 0; i <= n; i++) { const g = goal[i] - H[i]; if (g > .004) { H[i] += Math.min(g, grow * dt * goal[i] * (1 + .35 * Math.sin(i * .11))); busy = true; } }
    for (let i = 1; i < n; i++) { const c = (H[i - 1] + H[i + 1]) / 2 - H[i]; H[i] += c * Math.min(.9, dt * 9); }
    for (let i = this.bits.length - 1; i >= 0; i--) { const b = this.bits[i]; b.t += dt; b.vy -= 7.5 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.s *= 1 - dt * .35; if (b.t > 1.1) this.bits.splice(i, 1); }
    const p = this.dots.geometry.attributes; for (let i = 0; i < this.B; i++) { const b = this.bits[i]; if (b) { p.position.setXYZ(i, b.x, b.y, b.z); p.aS.setX(i, b.s); p.aA.setX(i, 1 - smooth(.6, 1.1, b.t)); } else p.aA.setX(i, 0); } p.position.needsUpdate = p.aS.needsUpdate = p.aA.needsUpdate = true;
    if (busy) this.shape(); return busy;
  }
  shape() {
    const { n, m, H, lip, p, s, goal } = this; for (let i = 0; i <= n; i++) { const x = this.x(i), rho = this.rho(x), h = H[i], f = clamp(h / Math.max(.05, this.full * .5)), a0 = -.75, a1 = lerp(.12, lip[i], f) * smooth(.15, .7, rho) + .02;
      for (let j = 0; j <= m; j++) { const u = j / m, a = lerp(a0, a1, u), k = Math.pow(Math.max(0, Math.sin(clamp(u * .94 + .06) * Math.PI)), .42), thick = h * k * lerp(1, .42, smooth(.25, 1.1, a)) - .035 * (1 - smooth(0, .09, h * k)), q = i * (m + 1) + j; p.setXYZ(q, x, Math.cos(a) * rho + thick * (.95 - .25 * u) - (u > .9 ? .015 : 0), Math.sin(a) * rho + thick * .62 * u + .01); s.setX(q, 0); } }
    p.needsUpdate = s.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}
// light snow in the air above a piece; land(x, y) says whether a flake touched something
export class Fall {
  constructor(th, count, box, o = {}) { this.pts = flakes(count, th, o.size || .05); this.box = box; this.R = rng(count + 3); this.f = Array.from({ length: count }, () => ({ x: lerp(box[0], box[1], this.R()), y: lerp(box[2], box[3], this.R()), z: .3 + this.R() * .9, v: .28 + this.R() * .4, s: this.R() * 9 })); }
  step(dt, t, px, k, land) { const [x0, x1, y0, y1] = this.box, a = this.pts.geometry.attributes; this.f.forEach((f, i) => { f.y -= f.v * dt; f.x += Math.sin(t * .9 + f.s) * .16 * dt; if (f.y < y0 || (land && land(f))) { f.y = y1; f.x = lerp(x0, x1, this.R()); } a.position.setXYZ(i, f.x, f.y, f.z); a.aA.setX(i, k * smooth(y1, y1 - .35, f.y) * smooth(y0, y0 + .4, f.y) * smooth(x0, x0 + .3, f.x) * smooth(x1, x1 - .3, f.x)); }); a.position.needsUpdate = a.aA.needsUpdate = true; this.pts.material.uniforms.uPx.value = px; }
}
