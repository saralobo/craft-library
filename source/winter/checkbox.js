/* Gift checkbox · Winter set, Sara Lobo Library (saralobolibrary.com). A checkbox that is a small present seen from
   above: checking it ties it, a satin ribbon that runs down, folds and shoots up into the check.
   Made with craft by Sara Lobo. */
import { THREE, THEMES, themeOf, Stage, Spring, paint, litMaterial, under, style, clamp, lerp, smooth, reduced } from './core.js';
const CSS = `.wt-check{position:relative;display:inline-flex;align-items:center;gap:calc(var(--wt-size,40px)*.36);cursor:pointer;color:var(--wt-ink);font-family:inherit;font-size:16px;line-height:1.35;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.wt-check i{position:relative;display:block;flex:none;width:var(--wt-size,40px);height:var(--wt-size,40px)}.wt-check input{position:absolute;z-index:1;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.wt-check i:has(input:focus-visible){outline:2px solid currentColor;outline-offset:4px;border-radius:26%}.wt-check:has(input:disabled){opacity:.45;cursor:not-allowed}`;
const PAPER = { night: ['#5a4a3e', '#f0dcae'], snow: ['#eef1f7', '#b3202f'], classic: ['#1c5a38', '#fff3df'] };
// a flat band along a path, folded where the path turns; aS runs 0 → 1 with its length, so it can be drawn as it goes
function band(path, w, s0, s1, color, wave) {
  const n = 120, m = 8, P = [], S = [], I = [], C = [], M = []; const p = (u) => { const f = u * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), k = f - i; return path[i].map((v, j) => lerp(v, path[i + 1][j], k)); };
  for (let i = 0; i <= n; i++) { const u = i / n, a = p(Math.max(0, u - .01)), b = p(Math.min(1, u + .01)), c = p(u), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1, tail = wave.end ? Math.max(0, (u - .86) / .14) * (Math.abs(v) - .62) * .22 : 0, z = c[2] + (1 - v * v) * .06 + Math.sin(u * wave.f + wave.p + v * .9) * wave.a * (1 - .3 * v * v); P.push(c[0] + nx * v * w + dx / l * tail, c[1] + ny * v * w + dy / l * tail, z); S.push(lerp(s0, s1, u)); C.push(color.r, color.g, color.b); M.push(0, 0); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(M, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function mountCheckbox(host, o = {}) {
  style('wt-check-css', CSS); const name = themeOf(o.theme), th = THEMES[name], calm = reduced();
  const el = document.createElement('label'), box = document.createElement('i'), input = document.createElement('input'); el.className = 'wt-check'; el.style.setProperty('--wt-ink', th.ink); if (o.size) el.style.setProperty('--wt-size', typeof o.size === 'number' ? o.size + 'px' : o.size);
  input.type = 'checkbox'; input.checked = !!o.checked; if (o.name) input.name = o.name; if (o.disabled) input.disabled = true; box.appendChild(input); el.appendChild(box); if (o.text) { const s = document.createElement('span'); s.textContent = o.text; el.appendChild(s); } else input.setAttribute('aria-label', o.label || 'Checkbox'); host.appendChild(el);
  const [pc, rc] = PAPER[name].map((h) => new THREE.Color(h)), sc = new THREE.Scene(), sh = under(th, 3.1, 1.4, .55, -1.02), g = new THREE.Group(); sc.add(sh, g);
  // a box and its lid, a little wider, seen from above and slightly from the front
  const slab = (e, r, d, bev) => { const s = new THREE.Shape(); s.moveTo(-e + r, -e); s.lineTo(e - r, -e); s.quadraticCurveTo(e, -e, e, -e + r); s.lineTo(e, e - r); s.quadraticCurveTo(e, e, e - r, e); s.lineTo(-e + r, e); s.quadraticCurveTo(-e, e, -e, e - r); s.lineTo(-e, -e + r); s.quadraticCurveTo(-e, -e, -e + r, -e); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 8, curveSegments: 20 }); };
  const paper = litMaterial(th, { gloss: .9, reach: 2 }), low = new THREE.Mesh(paint(slab(.76, .26, .5, .06), pc.clone().multiplyScalar(.72)), paper), lid = new THREE.Mesh(paint(slab(.82, .28, .16, .08), pc), paper); low.position.z = -.42; lid.position.z = .22; g.add(low, lid);
  // the seam of the wrapping paper, folded to a point at each side
  const seam = pc.clone().multiplyScalar(name === 'snow' ? .8 : .62), lines = new THREE.Group(), line = (x0, y0, x1, y1) => { const m = new THREE.Mesh(paint(new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), .02, .01), seam), paper); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, .458); m.rotation.z = Math.atan2(y1 - y0, x1 - x0); lines.add(m); }; line(0, -.42, 0, .42); for (const s of [1, -1]) { line(0, s * .42, .4, s * .84); line(0, s * .42, -.4, s * .84); } g.add(lines);
  const satin = litMaterial(th, { gloss: 3.4, side: THREE.DoubleSide, reach: 2, metal: .45 });
  const curve = new THREE.CatmullRomCurve3([[-.93, .3, .06], [-.93, .27, .3], [-.84, .21, .5], [-.6, .0, .55], [-.32, -.31, .54], [-.19, -.42, .53], [-.06, -.33, .6], [.2, .04, .7], [.52, .46, .62], [.82, .82, .66], [1.0, 1.02, .8]].map((p) => new THREE.Vector3(...p)), false, 'centripetal').getSpacedPoints(90).map((p) => p.toArray());
  const tie = new THREE.Mesh(band(curve, .165, 0, 1, rc, { f: 10, p: 1.4, a: .05, end: true }), satin); g.add(tie);
  const draw = new Spring(input.checked ? 1 : 0, 105, 17), press = new Spring(0, 420, 26), hop = new Spring(0, 260, 13);
  const stage = new Stage(box, { w: 2, h: 2, pad: [.45, .55, .75, .55], manual: o.manual, scenes: [sc], step(dt) { draw.step(dt); press.step(dt); hop.step(dt); const d = draw.x; satin.uniforms.uCut.value = d < .012 ? -1 : d * 1.02; const lead = smooth(0, .4, d);
    g.scale.setScalar(1 - press.x * .06 + hop.x * .05); g.rotation.set(-.42 - press.x * .06 + hop.x * .06, .2 + hop.x * .08, .02); lines.visible = true; tie.position.z = hop.x * .1; sh.material.uniforms.uG.value = lead * th.glow * .5;
    paper.uniforms.uWarmPos.value.set(lerp(-.6, .5, d), .3, 1.3); paper.uniforms.uWarmI.value = lead * .32 * th.warmI; satin.uniforms.uWarmPos.value.set(lerp(-.6, .7, d), .5, 1.5); satin.uniforms.uWarmI.value = .3 * th.warmI; return !draw.still || !press.still || !hop.still; } });
  const show = () => { draw.to = input.checked ? 1 : 0; if (calm) draw.set(draw.to); else hop.v += input.checked ? 7 : -4; stage.wake(); };
  input.addEventListener('change', () => { show(); if (o.onChange) o.onChange(input.checked); }); el.addEventListener('pointerdown', () => { if (input.disabled) return; press.to = 1; stage.wake(); const up = () => { press.to = 0; stage.wake(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); });
  if (o.manual) stage.frame(.016);
  return { element: el, input, stage, get checked() { return input.checked; }, set(v) { if (input.checked !== !!v) { input.checked = !!v; show(); } }, tick: (dt) => stage.frame(dt), destroy() { stage.destroy(); el.remove(); } };
}
