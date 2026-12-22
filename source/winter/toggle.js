/* Snow globe toggle · Winter set, Sara Lobo Library (saralobolibrary.com). A switch whose track is a long glass with a
   winter valley inside and whose thumb is a snow globe. Off, it is night: stars, a moon, everyone asleep. It rolls
   across, the snow flies up, the moon sets, the sun comes up over the hills, and on is broad day. Made with craft by Sara Lobo. */
import { THREE, THEMES, themeOf, Stage, Spring, Shape, at, fir, house, drift, capsule, paint, litMaterial, glassMaterial, flat, flakes, under, style, rng, clamp, lerp, smooth, reduced } from './core.js';

const CSS = `.wt-toggle{appearance:none;-webkit-appearance:none;position:relative;display:inline-block;flex:none;box-sizing:border-box;width:calc(var(--wt-size,64px)*2.14);height:var(--wt-size,64px);margin:0;padding:0;border:0;border-radius:999px;background:none;cursor:pointer;touch-action:pan-y;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.wt-toggle:focus{outline:none}.wt-toggle:focus-visible{outline:2px solid currentColor;outline-offset:6px}.wt-toggle:disabled{cursor:not-allowed;opacity:.45}`;
const HALF = 1.14, OUT = 1, IN = .855, BALL = .79, TRAVEL = HALF + .02;
const hills = (x, z) => -.4 + .07 * Math.sin(x * 2.1 + .8) + .05 * Math.sin(x * 4.3 + z * 3 + 2) - .1 * z;
const moundY = (x, z) => -.3 + .05 * Math.sin(x * 3 + 1) - .16 * z - .1 * x * x;

// the sky and the light, off and on
const SKY = { night: ['#05070f', '#18233f', '#3f8fd6', '#bfe3f7'], snow: ['#22355c', '#5f7bab', '#3f93dc', '#a9d8f4'], classic: ['#0b1230', '#2c3566', '#4a9fdc', '#d3ecf8'] };
export function mountToggle(host, o = {}) {
  style('wt-toggle-css', CSS);
  const name = themeOf(o.theme), th = name === 'snow' ? { ...THEMES.snow, tree: new THREE.Color('#6f9a92'), wall: new THREE.Color('#f3dfbf'), roof: new THREE.Color('#8d6f5c'), door: new THREE.Color('#a8674a') } : THEMES[name], calm = reduced(), R = rng(7);
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'wt-toggle'; btn.setAttribute('role', 'switch'); btn.setAttribute('aria-label', o.label || 'Toggle');
  if (o.size) btn.style.setProperty('--wt-size', typeof o.size === 'number' ? o.size + 'px' : o.size); if (o.disabled) btn.disabled = true;
  host.appendChild(btn);
  let on = !!o.checked;

  // the track: the night at the back, hills, firs, snow in the air
  const back = new THREE.Scene(), ball = new THREE.Scene(), front = new THREE.Scene();
  const shade = under(th, 6.2, 1.6, HALF, -1.1); back.add(shade);
  const [n0, n1, d0, d1] = SKY[name].map((h) => new THREE.Color(h)), skyA = n0.clone(), skyB = n1.clone();
  const nightU = { uA: { value: skyA }, uB: { value: skyB }, uD: { value: 0 }, uHalf: { value: HALF }, uR: { value: IN + .02 }, uPx: { value: .02 } };
  const night = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.2), flat(`uniform vec3 uA,uB;uniform float uD,uHalf,uR,uPx;void main(){vec2 q=vec2(max(abs(vP.x)-uHalf,0.),vP.y);float d=length(q)-uR;float a=smoothstep(.012,-.012,d);
    float k=smoothstep(.7,-.55,vP.y+ (vn(vec3(vP.xy*1.7,3.))-.5)*.35);vec3 c=mix(uA,uB,k);
    vec2 g=vP.xy*9.,ce=floor(g);float s=h31(vec3(ce,2.));vec2 o=vec2(h31(vec3(ce,5.)),h31(vec3(ce,8.)))*.6+.2;float st=smoothstep(.16,.02,length(fract(g)-o))*step(.8,s)*smoothstep(-.3,.2,vP.y);c+=vec3(.75,.82,1.)*st*(1.-uD)*(1.-uD);
    vec2 m=vP.xy-vec2(1.02,mix(.34,-1.1,uD));float md=length(m)-.2,cr=length(m-vec2(-.1,.07))-.18;float mo=smoothstep(uPx,-uPx,md)*smoothstep(-uPx,uPx,cr);c=mix(c,vec3(.95,.93,.82),mo);c+=vec3(.5,.55,.75)*exp(-max(md,0.)*5.)*.22*(1.-uD);
    vec2 u=vP.xy-vec2(-1.0,mix(-1.2,.33,uD));float sd=length(u)-.22;c+=vec3(1.,.72,.32)*exp(-max(sd,0.)*3.4)*.5*uD;c=mix(c,vec3(1.,.83,.42),smoothstep(uPx,-uPx,sd));
    c*=mix(1.,.72,smoothstep(-.3,0.,d));
    gl_FragColor=vec4(pow(c,vec3(1./2.2))*a,a);}`, nightU)); night.position.z = -.9; night.renderOrder = -5; back.add(night);
  const lit = litMaterial(th, { reach: 1.7, grain: 8 });
  const land = new Shape(); land.add(drift(capsule(HALF, IN - .01, 30, 90, 90), hills, HALF, IN - .01), null, th.snow, 1);
  for (const [x, z, s, i] of [[-1.42, -.25, .62, 1], [-1.02, .02, .98, 2], [-.52, -.3, .66, 3], [-.16, -.1, .42, 4], [.34, -.32, .7, 5], [.78, -.02, .5, 6], [1.12, -.28, .84, 7], [1.52, -.12, .54, 8]]) fir(land, th, at(x, hills(x, z) - .03, z, s, i), i * 13);
  back.add(new THREE.Mesh(land.build(), lit));
  const N = 110, air = flakes(N, th, .034), A = air.geometry.attributes; back.add(air);

  // the thumb: a globe with a house, its own snow, and the night behind it
  const globe = new THREE.Group(), inside = new THREE.Group(); ball.add(globe); globe.add(inside);
  const discU = { uA: { value: skyA }, uB: { value: skyB }, uW: { value: th.warm }, uI: { value: 0 } };
  const disc = new THREE.Mesh(new THREE.CircleGeometry(BALL - .004, 72), flat(`uniform vec3 uA,uB,uW;uniform float uI;void main(){float r=length(vU);vec3 c=mix(uA,uB,smoothstep(.8,-.6,vU.y));c*=mix(1.,.7,smoothstep(.55,1.,r));c+=uW*uI*(.34*exp(-dot(vU-vec2(.0,-.12),vU-vec2(.0,-.12))*3.2));gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`, discU));
  disc.position.z = -.02; disc.renderOrder = -5; disc.material.depthTest = false; disc.material.transparent = false; globe.add(disc);
  const litIn = litMaterial(th, { reach: .95, grain: 11 });
  const world = new Shape(); world.add(drift(new THREE.SphereGeometry(BALL - .05, 96, 64), moundY, 0, BALL - .05), null, th.snow, 1);
  house(world, th, at(.03, -.33, .06, .66, -.36)); fir(world, th, at(-.44, -.36, .02, .6, 1), 31); fir(world, th, at(.47, -.4, -.12, .5, 2), 47);
  inside.add(new THREE.Mesh(world.build(), litIn));
  const M = 46, airIn = flakes(M, th, .034), B = airIn.geometry.attributes; inside.add(airIn);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), flat('uniform vec3 uW;uniform float uI;void main(){float g=exp(-dot(vU,vU)*4.5)*uI;vec3 c=pow(uW,vec3(1./2.2))*g;gl_FragColor=vec4(c*.55,g*.1);}', { uW: { value: th.warm }, uI: { value: 0 } })); halo.position.set(.05, -.16, .5); inside.add(halo);
  const orb = glassMaterial(th, { wall: .93, refl: name === 'snow' ? .4 : .7, bodyA: name === 'snow' ? .3 : .34, body: name === 'classic' ? new THREE.Color('#5a1018') : th.body }); globe.add(new THREE.Mesh(paint(new THREE.SphereGeometry(BALL, 96, 64), th.snow), orb));

  // the glass around it all (the classic one is lacquered, with a clear window)
  const skin = glassMaterial(th, { wall: IN / OUT, lacquer: th.frame }); front.add(new THREE.Mesh(paint(capsule(HALF, OUT, 40, 128, 2), th.snow), skin));

  // moonlight and daylight for the two worlds
  const ngt = [new THREE.Color('#2c3a5e'), new THREE.Color('#10131f'), new THREE.Color('#93a8dc').multiplyScalar(.62)], day = [new THREE.Color('#9cc4ea'), new THREE.Color('#8b93a8'), new THREE.Color('#fff3da').multiplyScalar(1.05)];
  if (name === 'snow') { ngt[0].multiplyScalar(1.7); ngt[1].multiplyScalar(2.2); }
  for (const m of [lit, litIn]) { m.uniforms.uSky.value = new THREE.Color(); m.uniforms.uGround.value = new THREE.Color(); m.uniforms.uKey.value = new THREE.Color(); m.uniforms.uExpo.value = name === 'snow' ? .92 : 1.1; }

  // ─── how it moves
  const x = new Spring(on ? 1 : 0, 120, 15.5), light = new Spring(on ? 1 : 0, 60, 13), press = new Spring(0, 420, 30), roll = new Spring(on ? 1 : 0, 105, 12.5);
  let storm = 0, stormIn = 0, t = 0, drag = null;
  const P = [], Q = [];
  const born = (p, half, r, floor, any) => { p.x = (R() * 2 - 1) * (half + r * .8); const m = Math.sqrt(Math.max(0, r * r - Math.pow(Math.max(0, Math.abs(p.x) - half), 2))) * .94; p.z = (R() * 2 - 1) * .4 * m; p.y = any ? lerp(floor(p.x, p.z), m, R()) : Math.sqrt(Math.max(0, m * m - p.z * p.z)); p.vx = p.vy = p.vz = 0; p.a = 0; p.s = R() * 9; p.rest = 0; };
  for (let i = 0; i < N; i++) { const p = {}; born(p, HALF, IN, hills, true); P.push(p); } for (let i = 0; i < M; i++) { const p = {}; born(p, 0, BALL - .06, moundY, true); Q.push(p); }
  const wind = (p, dt, half, r, floor, gust, turb, gx, gy, falling) => {
    p.vx += ((Math.sin(p.y * 5 + t * 1.7 + p.s) * .5 + gust) * turb * 4 - p.vx * 1.7 + gx) * dt; p.vy += (Math.cos(p.x * 4 + t * 2.1 + p.s * 2) * turb * 3.4 + gy * .5 - p.vy * 1.9) * dt; p.vz += (Math.sin(p.x * 3 - t * 1.3 + p.s) * turb * 1.6 - p.vz * 2) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const ax = p.x - clamp(p.x, -half, half), d = Math.hypot(ax, p.y, p.z), lim = r * .95; if (d > lim) { const k = lim / d; p.x = clamp(p.x, -half, half) + ax * k; p.y *= k; p.z *= k; p.vx *= .4; p.vy *= .3; }
    const f = floor(p.x, p.z); if (p.y < f) { p.y = f; p.vy = Math.max(0, p.vy); p.vx *= .8; p.rest += dt; if (falling > .02 && p.rest > .5 + p.s * .1) born(p, half, r, floor, false); } else p.rest = 0;
    p.a += ((p.rest ? .25 : .95) - p.a) * Math.min(1, dt * 5);
  };
  const stage = new Stage(btn, { w: 2 * (HALF + OUT), h: 2, pad: [.3, 1, .85, 1], manual: o.manual, scenes: [back, ball, front], step });
  btn.style.setProperty('--wt-ratio', HALF + OUT);
  function step(dt) {
    t += dt; if (!drag) x.step(dt); roll.to = x.x; if (drag) roll.to = x.x; roll.step(dt); light.to = (drag ? x.x > .5 : on) ? 1 : 0; light.step(dt); press.step(dt);
    const sp = Math.abs(drag ? drag.v : x.v); if (!calm) { storm = Math.max(storm * Math.exp(-dt * .95), Math.min(1, sp * .34)); stormIn = Math.max(stormIn * Math.exp(-dt * .8), Math.min(1, sp * .42)); }
    const I = clamp(light.x, 0, 1.2), flick = I * (1 + (calm ? 0 : .035 * Math.sin(t * 7.3) * Math.sin(t * 3.1))), bx = lerp(-TRAVEL, TRAVEL, x.x), ang = calm ? 0 : -roll.x * Math.PI * 2;
    globe.position.x = bx; const sq = 1 - press.x * .035; globe.scale.setScalar(sq); inside.rotation.z = ang;
    const dir = Math.sign(drag ? drag.v : x.v), fall = calm ? 0 : .55, D = clamp(light.x);
    skyA.lerpColors(n0, d0, D); skyB.lerpColors(n1, d1, D); nightU.uD.value = D; nightU.uPx.value = 1 / (stage ? stage.px : 60); for (const m of [lit, litIn]) { m.uniforms.uSky.value.lerpColors(ngt[0], day[0], D); m.uniforms.uGround.value.lerpColors(ngt[1], day[1], D); m.uniforms.uKey.value.lerpColors(ngt[2], day[2], D); } 
    for (let i = 0; i < N; i++) { const p = P[i], near = Math.exp(-Math.pow(p.x - bx, 2) * 1.6); wind(p, dt, HALF, IN - .02, hills, dir * near * 1.6, storm * (.5 + near), 0, calm ? 0 : -(.5 + .28 * Math.sin(p.s)), fall); if (storm > .3 && p.rest && R() < storm * near * .25) { p.vy = .8 + R() * 1.5; p.y += .02; } A.position.setXYZ(i, p.x, p.y, p.z); A.aA.setX(i, calm ? 0 : p.a * clamp(fall * 1.1 + storm)); }
    const gx = -Math.sin(ang) * .8, gy = -Math.cos(ang) * .9; for (let i = 0; i < M; i++) { const p = Q[i]; wind(p, dt, 0, BALL - .07, moundY, 0, stormIn, gx, gy, fall); if (stormIn > .3 && p.rest && R() < stormIn * .3) { p.vy = .7 + R(); p.y += .02; } B.position.setXYZ(i, p.x, p.y, p.z); B.aA.setX(i, calm ? 0 : p.a * clamp(fall + stormIn)); }
    A.position.needsUpdate = A.aA.needsUpdate = B.position.needsUpdate = B.aA.needsUpdate = true;
    const wp = new THREE.Vector3(.05, -.12, .55).applyMatrix4(inside.updateWorldMatrix(true, false) || inside.matrixWorld), W = flick * th.warmI * .3;
    litIn.uniforms.uWarmPos.value.copy(wp); litIn.uniforms.uWarmI.value = W * (name === 'night' ? .75 : name === 'snow' ? .2 : .34); litIn.uniforms.uEmit.value = clamp(flick) * .4;
    lit.uniforms.uWarmPos.value.set(bx, -.05, .5); lit.uniforms.uWarmI.value = W * 1.15; discU.uI.value = 0; halo.material.uniforms.uI.value = flick * .12;
    for (const m of [skin, orb]) { m.uniforms.uSide.value.copy(th.side).multiplyScalar(th.sideI * lerp(.3, 1, clamp(I))); m.uniforms.uWarmPos.value.set(bx, -.35, .4); m.uniforms.uWarmI.value = W; }
    for (const f of [air, airIn]) { f.material.uniforms.uPx.value = stage ? stage.px : 1; f.material.uniforms.uWarmPos.value.copy(wp); f.material.uniforms.uWarmI.value = W; }
    shade.material.uniforms.uG.value = flick * th.glow * .45; shade.material.uniforms.uX.value = bx;
    return on && !calm || drag || !x.still || !light.still || !press.still || !roll.still || storm > .02 || stormIn > .02;
  }
  const show = () => { btn.setAttribute('aria-checked', String(on)); x.to = on ? 1 : 0; stage.wake(); };
  const set = (v, quiet) => { v = !!v; const changed = v !== on; on = v; if (calm) { x.set(on ? 1 : 0); roll.set(on ? 1 : 0); } show(); if (changed && !quiet && o.onChange) o.onChange(on); };
  let moved = false;
  btn.addEventListener('click', () => { if (moved) { moved = false; return; } set(!on); });
  btn.addEventListener('pointerdown', (e) => { if (btn.disabled || e.button) return; moved = false; press.to = 1; drag = null; const w = btn.offsetWidth, k = 2 * (HALF + OUT) / (2 * TRAVEL) / w; let sx = e.clientX, x0 = x.x, lx = x.x, lt = performance.now();
    const mv = (ev) => { const d = ev.clientX - sx; if (!moved && Math.abs(d) < 5) return; if (!moved) { moved = true; try { btn.setPointerCapture(e.pointerId); } catch (_) {} drag = { v: 0 }; } const n = performance.now(); x.x = clamp(x0 + d * k, -.03, 1.03); drag.v = lerp(drag.v, (x.x - lx) / Math.max(.004, (n - lt) / 1000), .5); lx = x.x; lt = n; stage.wake(); };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); press.to = 0; if (drag) { x.v = clamp(drag.v, -7, 7); const go = x.x + x.v * .12 > .5; drag = null; set(go); setTimeout(() => { moved = false; }, 0); } stage.wake(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); stage.wake(); });
  btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); set(true); } if (e.key === 'ArrowLeft') { e.preventDefault(); set(false); } });
  show(); if (o.manual) stage.frame(.016);
  return { element: btn, stage, get checked() { return on; }, set, tick: (dt) => stage.frame(dt), destroy() { stage.destroy(); btn.remove(); } };
}
