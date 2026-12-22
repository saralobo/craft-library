/* Gift and sleigh buttons · Winter set, Sara Lobo Library (saralobolibrary.com). Buttons that become what they do.
   gift: the button folds itself into a parcel, the ribbon crosses it and the bow springs open.
   sleigh: the words climb in, the button turns into the sleigh, the reindeer pulls, and it flies off and comes back empty.
   Both end on the done word, then go back to being a button. Made with craft by Sara Lobo. */
import { THREE, THEMES, themeOf, Stage, Spring, Soft, Shape, at, paint, litMaterial, under, flakes, style, clamp, lerp, smooth, reduced, rng } from './core.js';
const CSS = `.wt-button{appearance:none;-webkit-appearance:none;position:relative;display:inline-block;height:var(--wt-size,56px);min-width:calc(var(--wt-size,56px)*2.4);padding:0 calc(var(--wt-size,56px)*.56);margin:0;border:0;border-radius:999px;background:none;color:var(--wt-ink);font:inherit;font-weight:600;font-size:calc(var(--wt-size,56px)*.32);letter-spacing:-.015em;line-height:1;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.wt-button b{position:relative;z-index:1;display:inline-block;font-weight:inherit;white-space:pre}.wt-button b i{display:inline-block;font-style:normal;will-change:transform}.wt-button b+b{position:absolute;inset:0;display:grid;place-items:center;opacity:0}
.wt-button:focus{outline:none}.wt-button:focus-visible{outline:2px solid var(--wt-ring);outline-offset:5px}.wt-button:disabled{opacity:.45;cursor:not-allowed}`;
// the enamel, the words, the ribbon and trim
const SKIN = { night: ['#b3142a', '#fff3e0', '#f0c983'], snow: ['#1e6148', '#ffffff', '#f3f6fb'], classic: ['#f6e7cd', '#8c0d1f', '#c0152b'] };
const col = (h) => new THREE.Color(h);

// ─── the parcel's ribbon and bow
function bow(mat, c) {
  const s = new Shape(), knot = new THREE.SphereGeometry(.13, 24, 16); s.add(knot, at(0, .06, 0, [1.1, .85, 1]), c);
  for (const g of [1, -1]) { const P = [], N = 44; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, k = (1 - Math.cos(a)) / 2; P.push([g * k * .62, .05 + Math.sin(a) * .2 * (.35 + k) + k * .2]); }
    const v = [], w = (i) => .1 + .07 * Math.sin(i / N * Math.PI); for (let i = 0; i < N; i++) { const [a, b] = [P[i], P[i + 1]]; v.push(a[0], a[1], -w(i), b[0], b[1], -w(i + 1), a[0], a[1], w(i), a[0], a[1], w(i), b[0], b[1], -w(i + 1), b[0], b[1], w(i + 1)); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); s.add(q, null, c); }
  return new THREE.Mesh(s.build(), mat);
}

// ─── the sleigh, seen from the side, facing right; its floor is y = 0
function sleigh(body, trim) {
  const s = new Shape(), pr = new THREE.Shape(); pr.moveTo(-.82, .16); pr.bezierCurveTo(-.98, .5, -1.0, .82, -1.06, 1.0); pr.bezierCurveTo(-.9, 1.06, -.72, .98, -.66, .78); pr.bezierCurveTo(-.58, .54, -.2, .5, .1, .52); pr.bezierCurveTo(.4, .54, .5, .66, .62, .82); pr.bezierCurveTo(.76, .98, .98, .92, .96, .74); pr.bezierCurveTo(.95, .64, .84, .66, .8, .7); pr.bezierCurveTo(.76, .5, .72, .3, .56, .16); pr.closePath();
  s.add(new THREE.ExtrudeGeometry(pr, { depth: .56, bevelEnabled: true, bevelSize: .045, bevelThickness: .06, bevelSegments: 6, curveSegments: 24 }), at(0, 0, -.28), body);
  const tube = (pts, r, z, c) => s.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, z))), 60, r, 10), null, c);
  tube([[-1.02, .98], [-.9, 1.02], [-.7, .84], [-.54, .6], [-.1, .52], [.3, .56], [.56, .76], [.76, .94], [.93, .86], [.92, .72]], .035, .36, trim);
  for (const z of [.3, -.3]) { tube([[-1.02, -.02], [-.5, -.06], [.3, -.06], [.8, -.04], [1.06, .1], [1.12, .3], [.98, .38]], .038, z, trim); for (const x of [-.55, .3]) s.add(new THREE.CylinderGeometry(.028, .028, .26, 10), at(x, .06, z), trim); }
  return s;
}
function santa(s, m, red) {
  const white = col('#fffaf2'), skin = col('#f0b48c'), dark = col('#2a1712'), add = (g, a, c) => s.add(g, m.clone().multiply(a), c), ball = (x, y, z, r, c) => add(new THREE.SphereGeometry(1, 28, 20), at(x, y, z, r), c);
  ball(0, .2, 0, [.27, .31, .25], red); add(new THREE.TorusGeometry(.262, .026, 10, 40), at(0, .14, 0, [1, 1, 1], 0, 0, Math.PI / 2), dark); ball(.05, .56, 0, .175, skin); ball(.13, .47, 0, [.15, .19, .17], white); ball(.225, .57, 0, .035, col('#e58a6a')); ball(.185, .625, .075, .018, dark); ball(.2, .525, .05, [.05, .03, .07], white);
  add(new THREE.TorusGeometry(.165, .045, 12, 32), at(.03, .67, 0, 1, 0, .18, Math.PI / 2), white); add(new THREE.ConeGeometry(.16, .3, 28), at(-.04, .81, 0, 1, 0, .4), red); ball(-.15, .93, 0, .06, white); ball(.24, .27, .16, [.15, .075, .075], red); ball(.38, .29, .16, .062, white);
}
function sack(s, m, c, rib) { s.add(new THREE.SphereGeometry(1, 28, 20), m.clone().multiply(at(0, .22, 0, [.32, .34, .27])), c); s.add(new THREE.TorusGeometry(.11, .032, 10, 28), m.clone().multiply(at(.02, .54, 0, 1, 0, 0, Math.PI / 2)), rib); s.add(new THREE.ConeGeometry(.15, .16, 20, 1), m.clone().multiply(at(.02, .63, 0, 1, 0, Math.PI)), c); }
function deer() {
  const g = new THREE.Group(), s = new Shape(), fur = col('#9a6236'), pale = col('#e2c19a'), dark = col('#4a2a18'), horn = col('#d9b98c'), ball = (x, y, z, r, c, rz = 0) => s.add(new THREE.SphereGeometry(1, 24, 18), at(x, y, z, r, 0, rz), c), stick = (x0, y0, x1, y1, z0, z1, r, c) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1); s.add(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, r, 10), null, c); ball(x1, y1, z1, r, c); };
  ball(0, .62, 0, [.4, .2, .18], fur); ball(.05, .55, 0, [.3, .15, .15], pale); ball(-.4, .7, 0, [.09, .07, .06], pale, .5); stick(.28, .68, .47, 1.0, 0, 0, .095, fur); ball(.53, 1.08, 0, [.19, .115, .105], fur, -.25); ball(.71, 1.03, 0, .055, col('#ff2b2b')); ball(.55, 1.12, .095, .02, dark); ball(.4, 1.16, .11, [.085, .035, .03], fur, .6); s.add(new THREE.TorusGeometry(.115, .028, 10, 28), at(.385, .86, 0, 1, 0, -.55, Math.PI / 2), col('#c0152b'));
  for (const z of [.06, -.06]) { const k = Math.sign(z); stick(.46, 1.17, .36, 1.44, z, z + k * .07, .02, horn); stick(.36, 1.44, .46, 1.62, z + k * .07, z + k * .1, .018, horn); stick(.4, 1.34, .24, 1.46, z + k * .05, z + k * .09, .016, horn); stick(.4, 1.5, .27, 1.62, z + k * .08, z + k * .1, .015, horn); }
  const legs = []; for (const [x, z, f] of [[.24, .09, 0], [.2, -.09, .5], [-.24, .09, 2.4], [-.28, -.09, 2.9]]) { const l = new Shape(), p = new THREE.Group(); l.add(new THREE.CapsuleGeometry(.04, .3, 6, 12), at(0, -.19, 0), fur); l.add(new THREE.CylinderGeometry(.04, .05, .08, 12), at(0, -.4, 0), dark); p.position.set(x, .54, z); p.userData = { l, f }; g.add(p); legs.push(p); }
  return { g, s, legs };
}

export function mountButton(host, o = {}) {
  style('wt-button-css', CSS); const name = themeOf(o.theme), th = THEMES[name], calm = reduced(), [skin, ink, trim] = SKIN[name], kind = o.variant === 'sleigh' ? 'sleigh' : 'gift', R = rng(4);
  const el = document.createElement('button'), txt = document.createElement('b'), end = document.createElement('b'), say = o.text || 'Send gift', letters = []; el.type = o.type || 'button'; el.className = 'wt-button'; el.setAttribute('aria-label', say); txt.setAttribute('aria-hidden', 'true'); end.setAttribute('aria-hidden', 'true');
  for (const ch of say) { const i = document.createElement('i'); i.textContent = ch === ' ' ? '\u00a0' : ch; txt.appendChild(i); letters.push(i); } end.textContent = o.done == null ? 'Sent' : o.done; el.append(txt, end);
  el.style.setProperty('--wt-ink', ink); el.style.setProperty('--wt-ring', th.ink); if (o.size) el.style.setProperty('--wt-size', typeof o.size === 'number' ? o.size + 'px' : o.size); if (o.disabled) el.disabled = true; host.appendChild(el);
  // one clock for the act; springs carry everything it asks for, so nothing starts or stops dead
  const press = new Spring(0, 480, 24), hover = new Spring(0, 200, 20), fold = new Spring(0, 130, 17), a1 = new Spring(0, 170, 19), a2 = new Spring(0, 170, 19), pop = new Spring(0, 240, 12), turn = new Spring(0, 90, 13), words = new Spring(1, 150, 21), done = new Spring(0, 170, 19), hop = new Spring(0, 210, 11), crew = new Spring(0, 200, 14), fly = new Spring(0, 1, 1), all = [press, hover, fold, a1, a2, pop, turn, words, done, hop, crew];
  let T = -1, W = 2.4, step2, t = 0, xs = null;
  const shiny = (k = 1) => { const m = litMaterial(th, { gloss: .7 * k, side: THREE.DoubleSide }); m.uniforms.uKey.value = new THREE.Color('#fff2e0').multiplyScalar(1.2); m.uniforms.uSky.value = new THREE.Color('#8f929c'); m.uniforms.uGround.value = new THREE.Color('#50454a'); m.uniforms.uExpo.value = 1.12; m.uniforms.uSide.value = new THREE.Color('#fff4ea').multiplyScalar(.5); return m; };
  const sc = new THREE.Scene(), ride = new THREE.Group(), mat = shiny(), silk = shiny(1.2), face = new Soft(mat, col(skin)); ride.add(face.mesh); const extra = new THREE.Group(); ride.add(extra); let shade;
  const sparks = flakes(70, th, .085), S = Array.from({ length: 70 }, () => ({ l: 0, x: 0, y: 0, vx: 0, vy: 0 })); let sk = 0, owed = 0; sparks.material.uniforms.uCol.value = col(name === 'snow' ? '#e0a53c' : '#ffe3a1');
  const spark = (x, y, vx, vy, l = 1) => { Object.assign(S[sk++ % 70], { l, x, y, vx, vy }); };
  if (kind === 'gift') {
    const rib = col(trim), v = new Soft(silk, rib), h = new Soft(silk, rib), lid = new Soft(mat, col(skin)), knot = bow(silk, rib); extra.add(v.mesh, h.mesh, lid.mesh, knot); const B = .8;
    step2 = () => { const f = fold.x, k = clamp(f); face.to(lerp(W, B, f), lerp(1, B * .94, f), lerp(.98, B, f), lerp(.98, .1, k)); ride.rotation.set(.42 * f + hop.x * .1, -.62 * f + turn.x * Math.PI * 2, 0); ride.position.y = -.06 * f + Math.max(-.08, hop.x * .5);
      const L = smooth(.9, .995, k); lid.mesh.visible = L > .01; lid.to((B + .04) * lerp(.84, 1, L), .16, (B + .04) * lerp(.84, 1, L), .06); lid.mesh.position.y = B * .78 - (1 - L) * .12;
      v.mesh.visible = a1.x > .02; v.to(.15, .79 * clamp(a1.x), B + .058, .03); v.mesh.position.y = lerp(-.77, .02, clamp(a1.x)); h.mesh.visible = a2.x > .02; h.to(B + .058, .79 * clamp(a2.x), .15, .03); h.mesh.position.y = lerp(-.77, .02, clamp(a2.x));
      knot.visible = pop.x > .03; knot.position.y = B * .78 + .2; knot.scale.setScalar(Math.max(.01, pop.x) * 1.05); knot.rotation.y = .5 + (1 - pop.x) * 1.5; };
  } else {
    const gold = col(trim), red = col('#c4182d'), sl = sleigh(col(skin), gold), car = new THREE.Group(), body = new THREE.Mesh(sl.build(), mat), who = new THREE.Group(), p1 = new Shape(), p2 = new Shape(), d = deer(), line = new Shape(); santa(p1, at(.12, .42, 0), red); sack(p2, at(-.42, .52, 0), col(name === 'snow' ? '#b9854c' : '#c79456'), red); const sa = new THREE.Mesh(p1.build(), mat), sb = new THREE.Mesh(p2.build(), mat); who.add(sb, sa);
    d.g.add(new THREE.Mesh(d.s.build(), mat)); for (const l of d.legs) l.add(new THREE.Mesh(l.userData.l.build(), mat)); for (const z of [.12, -.12]) line.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(.78, .72, z), new THREE.Vector3(1.15, .5, z), new THREE.Vector3(1.72, .72, z)), 20, .014, 6), null, gold); const rope = new THREE.Mesh(line.build(), mat); d.g.position.set(1.72, 0, 0); car.add(body, who, rope, d.g); extra.add(car);
    step2 = () => { const f = fold.x, k = clamp(f), c = Math.max(0, crew.x), u = fly.x; face.to(lerp(W, 1.12, f), lerp(1, .5, f), lerp(.98, .4, f), lerp(.98, .34, k)); face.mesh.position.set(lerp(0, -.8, k), lerp(0, -.4, k), 0); face.mesh.visible = a1.x < .17;
      const g = clamp(a1.x, 0, 1.3); car.visible = a1.x >= .17; car.position.set(-.8, -.9, 0); car.scale.setScalar(1.32); body.scale.set(lerp(.94, 1, g), lerp(.55, 1, g), lerp(.8, 1, g)); who.scale.setScalar(Math.max(.01, c)); who.position.y = (1 - c) * .42; d.g.scale.setScalar(Math.max(.01, a2.x)); d.g.position.x = 1.72 + (1 - a2.x) * -.7; rope.scale.set(clamp(a2.x), clamp(a2.x), 1); rope.visible = a2.x > .3;
      const run = u > 0 && u < 1; for (const l of d.legs) l.rotation.z = Math.sin(t * 15 + l.userData.f) * .6 * (run ? 1 : clamp(a2.x) * .12) + (run ? .1 : 0); d.g.rotation.z = run ? Math.sin(t * 15) * .05 : 0;
      // out over the right end and up into the distance, then down again from the left
      let x = 0, y = 0, s = 1, r = 0, al = 1; if (run) { if (u < .52) { const q = u / .52, e = q * q * (1.6 - .6 * q); x = e * (W + 3.6); y = 1.9 * Math.pow(q, 1.7) - .12 * Math.sin(q * Math.PI); s = 1 - .45 * q * q; r = .42 * smooth(0, .5, q); al = smooth(1, .8, q); } else { const q = (u - .52) / .48, e = 1 - Math.pow(1 - q, 2.2); x = lerp(-W - 3.6, 0, e); y = 1.7 * Math.pow(1 - e, 1.3); s = lerp(.55, 1, e); r = -.3 * (1 - smooth(.35, .95, q)); al = smooth(0, .2, q); } } ride.position.set(x, y + Math.max(-.05, hop.x * .3), 0); ride.scale.setScalar(s); ride.rotation.z = r; mat.uniforms.uFade.value = al; mat.transparent = al < 1; ride.visible = al > .01;
      if (run && !calm) { owed += .9; while (owed > 1) { owed--; spark(x - Math.cos(r) * 1.5 * s + (R() - .5) * .3, y - .5 * s + (R() - .5) * .35, -.5 - R() * .6, -.1 - R() * .4, .8 + R() * .4); } } };
  }
  // what happens when, in seconds
  const PLAY = kind === 'gift' ? [[0, () => { words.to = 0; fold.to = 1; }], [.34, () => { a1.to = 1; }], [.36, () => { a2.to = 1; }], [.62, () => { pop.to = 1; hop.v += 5; for (let i = 0; i < 22; i++) { const a = R() * 6.28; spark(Math.cos(a) * .3, .7 + Math.sin(a) * .2, Math.cos(a) * (1 + R()), .4 + Math.sin(a) * (1 + R()), .7 + R() * .4); } }], [1.05, () => { turn.to = 1; }], [1.95, () => { pop.to = 0; }], [2.05, () => { a1.to = a2.to = 0; }], [2.36, () => { fold.to = 0; turn.set(0); }], [2.5, () => { done.to = 1; }], [3.9, () => { done.to = 0; words.to = 1; }], [4.5, () => { T = -1; }]]
    : [[0, () => { words.to = 0; }], [.16, () => { fold.to = 1; }], [.36, () => { a1.to = 1; }], [.42, () => { crew.to = 1; }], [.54, () => { a2.to = 1; hop.v += 2.5; }], [1.12, () => { fly.x = .0001; }], [3.25, () => { a2.to = 0; hop.v -= 3; }], [3.38, () => { crew.to = 0; }], [3.42, () => { a1.to = 0; }], [3.5, () => { fold.to = 0; done.to = 1; }], [4.9, () => { done.to = 0; words.to = 1; }], [5.5, () => { T = -1; }]]; let at1 = 0;
  const FLY = 2.05;
  const build = (ratio) => { W = ratio; xs = null; const was = shade; shade = under(th, 2 * W + 1.4, 1.5, Math.max(.05, W - 1), -1.05); shade.material.uniforms.uA.value = th.shadowA * .85; const s = new THREE.Scene(); s.add(shade); if (was) was.geometry.dispose(); sc.add(sparks); sc.add(ride);
    return { w: 2 * W, h: 2, pad: kind === 'gift' ? [.95, .6, .8, .6] : [2.9, 2.8, .8, 2.8], scenes: [s, sc], step(dt) {
      t += dt; if (T >= 0) { T += dt; while (at1 < PLAY.length && T >= PLAY[at1][0]) PLAY[at1++][1](); } if (fly.x > 0) { fly.x += dt / FLY; if (fly.x >= 1) fly.x = 0; } for (const s of all) s.step(dt);
      step2(); const p = press.x * (1 - clamp(fold.x)); if (kind === 'gift') ride.scale.setScalar(1); ride.scale.x *= 1 - p * .02 + hover.x * .012; ride.scale.y *= 1 - p * .07 + hover.x * .02;
      const flying = fly.x > 0 ? Math.sin(fly.x * Math.PI) : 0; shade.material.uniforms.uHalf.value = lerp(Math.max(.05, W - 1), .3, clamp(fold.x)); shade.material.uniforms.uA.value = th.shadowA * .85 * (1 - smooth(.05, .5, flying)); shade.material.uniforms.uG.value = 0;
      if (!xs) xs = letters.map((l) => l.offsetLeft + l.offsetWidth / 2 - txt.offsetWidth / 2); const n = letters.length, q = 1 - words.x; letters.forEach((l, i) => { const u = clamp(q * 1.5 - Math.abs(i / (n - 1 || 1) - .5) * .9 + .0), e = u * u * (3 - 2 * u); l.style.transform = `translate(${(-xs[i] * e).toFixed(2)}px,${((kind === 'sleigh' ? -Math.sin(e * Math.PI) * .42 : 0) * el.offsetHeight + p * 2).toFixed(2)}px) scale(${(1 - e * .75).toFixed(3)})`; l.style.opacity = clamp(1.25 - e * 1.4).toFixed(3); });
      end.style.opacity = clamp(done.x * 1.4 - .4).toFixed(3); end.style.transform = `scale(${lerp(.7, 1, done.x).toFixed(3)})`;
      let alive = false; const A = sparks.geometry.attributes; S.forEach((f, i) => { if (f.l > 0) { f.l -= dt * 1.2; f.vy -= 1.1 * dt; f.vx *= 1 - dt; f.x += f.vx * dt; f.y += f.vy * dt; alive = true; } A.position.setXYZ(i, f.x, f.y, 1.2); A.aA.setX(i, clamp(f.l) * (.6 + .4 * Math.sin(t * 20 + i))); }); A.position.needsUpdate = A.aA.needsUpdate = true; sparks.material.uniforms.uPx.value = stage ? stage.px : 1;
      return T >= 0 || alive || fly.x > 0 || all.some((s) => !s.still); } }; };
  const stage = new Stage(el, { build, manual: o.manual }); el.insertBefore(stage.cv, txt); let calmT;
  const play = () => { if (T >= 0) return; if (calm) { words.set(0); done.set(1); stage.wake(); clearTimeout(calmT); calmT = setTimeout(() => { words.set(1); done.set(0); stage.wake(); }, 1600); return; } T = 0; at1 = 0; xs = null; stage.wake(); };
  el.addEventListener('pointerdown', (e) => { if (el.disabled || e.button) return; press.to = 1; stage.wake(); const up = () => { press.to = 0; stage.wake(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); });
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover.to = 1; stage.wake(); } }); el.addEventListener('pointerleave', () => { hover.to = 0; stage.wake(); });
  el.addEventListener('click', (e) => { play(); if (o.onClick) o.onClick(e); });
  if (o.manual) stage.frame(.016);
  return { element: el, stage, press: play, play, tick: (dt) => stage.frame(dt), destroy() { clearTimeout(calmT); stage.destroy(); el.remove(); } };
}
