/* Cookie checkbox · Winter set, Sara Lobo Library (saralobolibrary.com). A checkbox baked as a Christmas cookie: the icing
   round the edge is the empty box, and checking it pipes the check in one squeeze. Made with craft by Sara Lobo. */
import { THREE, THEMES, themeOf, Stage, Spring, litMaterial, under, style, clamp, lerp, smooth, reduced } from './core.js';
const CSS = `.wt-check{position:relative;display:inline-flex;align-items:center;gap:calc(var(--wt-size,40px)*.32);cursor:pointer;color:var(--wt-ink);font-family:inherit;font-size:16px;line-height:1.35;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.wt-check i{position:relative;display:block;flex:none;width:var(--wt-size,40px);height:var(--wt-size,40px)}.wt-check input{position:absolute;z-index:1;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.wt-check i:has(input:focus-visible){outline:2px solid currentColor;outline-offset:4px;border-radius:26%}.wt-check:has(input:disabled){opacity:.45;cursor:not-allowed}`;
const DOUGH = { night: ['#a5703f', '#6e4222', '#fff4e2', '#fff4e2'], snow: ['#dcb27c', '#ab7842', '#ffffff', '#c01f33'], classic: ['#b07b48', '#784a26', '#fff6e8', '#fff6e8'] };
const mesh = (P, C, I, S) => { const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); if (S) g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals(); return g; };
// the outline, a soft square; the edge ripples a little, as a cutter leaves it
const edge = (a, e = .9) => e / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4.2) + Math.pow(Math.abs(Math.sin(a)), 4.2), 1 / 4.2);
function cookie(base, brown) {
  const n = 220, m = 60, P = [], C = [], I = [], c = new THREE.Color(), h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(0, 1, x - i), g = smooth(0, 1, y - j); return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g) - .5; }, pore = (x, y) => .022 * vn(x * 3 + 9, y * 3 + 4) + .014 * vn(x * 9 + 40, y * 9 + 20) + .008 * vn(x * 19 + 7, y * 19 + 60);
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const u = i / m, a = j / n * Math.PI * 2, R = edge(a) * (1 + .008 * Math.cos(a * 24)); let r, z; if (u < .8) { r = u / .8 * .9; z = .2 - .05 * Math.pow(r, 6); } else { const k = (u - .8) / .2 * Math.PI * .75; r = .9 + Math.sin(k) * .1; z = -.02 + Math.cos(k) * .17; }
    const x = Math.cos(a) * R * r, y = Math.sin(a) * R * r; P.push(x, y, z + (u < .95 ? pore(x, y) : 0)); c.copy(base).lerp(brown, clamp(smooth(.72, 1, r) * .8 + .12 + pore(x * .7 + 3, y * .7) * 9)); C.push(c.r, c.g, c.b); }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } return mesh(P, C, I);
}
// a line of icing: a round bead squeezed along a path, a touch uneven; aS runs along it, so it can be piped
function bead(path, w, col, closed) {
  const n = path.length - 1, m = 14, P = [], C = [], S = [], I = []; for (let i = 0; i <= n; i++) { const a = path[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = path[closed ? (i + 1) % n : Math.min(n, i + 1)], p = path[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / n, cap = closed ? 1 : Math.sqrt(clamp(1 - Math.pow(clamp(1 - u * n / 11), 2))) * Math.sqrt(clamp(1 - Math.pow(clamp(1 - (1 - u) * n / 11), 2))), ww = w * (1 + .035 * Math.sin(i * .23 + 1)) * Math.max(.02, cap);
    for (let j = 0; j <= m; j++) { const t = j / m * Math.PI * 2; P.push(p[0] - dy / l * Math.cos(t) * ww, p[1] + dx / l * Math.cos(t) * ww, p[2] + Math.sin(t) * ww * .8); C.push(col.r, col.g, col.b); S.push(u); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } return mesh(P, C, I, S);
}
export function mountCheckbox(host, o = {}) {
  style('wt-check-css', CSS); const name = themeOf(o.theme), th = THEMES[name], calm = reduced();
  const el = document.createElement('label'), box = document.createElement('i'), input = document.createElement('input'); el.className = 'wt-check'; el.style.setProperty('--wt-ink', th.ink); if (o.size) el.style.setProperty('--wt-size', typeof o.size === 'number' ? o.size + 'px' : o.size);
  input.type = 'checkbox'; input.checked = !!o.checked; if (o.name) input.name = o.name; if (o.disabled) input.disabled = true; box.appendChild(input); el.appendChild(box); if (o.text) { const s = document.createElement('span'); s.textContent = o.text; el.appendChild(s); } else input.setAttribute('aria-label', o.label || 'Checkbox'); host.appendChild(el);
  const [base, brown, white, ink] = DOUGH[name].map((h) => new THREE.Color(h)), sc = new THREE.Scene(), sh = under(th, 3.1, 1.2, .55, -.98), g = new THREE.Group(); sh.material.uniforms.uA.value *= .7; sc.add(sh, g);
  const warmLight = (m) => { m.uniforms.uKey.value = new THREE.Color('#fff0dc').multiplyScalar(1.15); m.uniforms.uSky.value = new THREE.Color('#8d8790'); m.uniforms.uGround.value = new THREE.Color('#4a3a36'); m.uniforms.uExpo.value = 1.15; return m; };
  const dough = warmLight(litMaterial(th, { gloss: .25 })), sugar = warmLight(litMaterial(th, { gloss: 1.2, side: THREE.DoubleSide })), piped = warmLight(litMaterial(th, { gloss: 1.2, side: THREE.DoubleSide }));
  const rim = Array.from({ length: 161 }, (_, i) => { const a = i / 160 * Math.PI * 2, R = edge(a, .73); return [Math.cos(a) * R, Math.sin(a) * R, .19]; });
  const path = new THREE.CatmullRomCurve3([[-.45, .03], [-.31, -.12], [-.16, -.3], [-.07, -.34], [.02, -.23], [.21, .07], [.47, .43]].map(([x, y]) => new THREE.Vector3(x, y, .25)), false, 'centripetal').getSpacedPoints(110).map((p) => p.toArray());
  const check = new THREE.Mesh(bead(path, .135, ink), piped), tip = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), piped); { const k = tip.geometry.attributes.position.count, C = new Float32Array(k * 3); for (let i = 0; i < k; i++) ink.toArray(C, i * 3); tip.geometry.setAttribute('aCol', new THREE.BufferAttribute(C, 3)); tip.geometry.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(k * 2), 2)); }
  g.add(new THREE.Mesh(cookie(base, brown), dough), new THREE.Mesh(bead(rim, .058, white, true), sugar), check, tip);
  const draw = new Spring(input.checked ? 1 : 0, 95, 17), press = new Spring(0, 420, 26), hop = new Spring(0, 260, 13);
  const stage = new Stage(box, { w: 2, h: 2, pad: [.25, .4, .6, .4], manual: o.manual, scenes: [sc], step(dt) { draw.step(dt); press.step(dt); hop.step(dt); const d = clamp(draw.x), i = Math.min(110, Math.floor(d * 110)), p = path[i], swell = smooth(0, .06, d) * smooth(1, .93, d);
    piped.uniforms.uCut.value = d < .01 ? -1 : d >= .999 ? 9 : d; tip.visible = swell > .01; tip.position.set(p[0], p[1], p[2] + .02); tip.scale.setScalar(.135 * (1 + .22 * swell) * Math.max(.01, swell));
    g.scale.setScalar(1 - press.x * .06 + hop.x * .04); g.rotation.set(-.24 - press.x * .05 + hop.x * .05, .16 + hop.x * .08, hop.x * .03); return !draw.still || !press.still || !hop.still; } });
  const show = () => { draw.to = input.checked ? 1 : 0; if (calm) draw.set(draw.to); else hop.v += input.checked ? 6 : -4; stage.wake(); };
  input.addEventListener('change', () => { show(); if (o.onChange) o.onChange(input.checked); }); el.addEventListener('pointerdown', () => { if (input.disabled) return; press.to = 1; stage.wake(); const up = () => { press.to = 0; stage.wake(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); });
  if (o.manual) stage.frame(.016);
  return { element: el, input, stage, get checked() { return input.checked; }, set(v) { if (input.checked !== !!v) { input.checked = !!v; show(); } }, tick: (dt) => stage.frame(dt), destroy() { stage.destroy(); el.remove(); } };
}
