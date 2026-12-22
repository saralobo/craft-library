/* Candy cane progress · Winter set, Sara Lobo Library (saralobolibrary.com). A progress bar in blown glass: a stick of
   candy screws its way in, its stripes turning as it advances. Made with craft by Sara Lobo. */
import { THREE, THEMES, themeOf, Stage, Spring, capsule, paint, litMaterial, glassMaterial, fill, under, style, clamp, reduced } from './core.js';
const CSS = `.wt-progress{position:relative;display:block;width:100%;height:var(--wt-size,28px)}`;
const CANDY = { night: ['#f4e6cf', '#9c1424'], snow: ['#ffffff', '#8fb1dc'], classic: ['#fff6e8', '#c01226'] };
export function mountProgress(host, o = {}) {
  style('wt-progress-css', CSS); const name = themeOf(o.theme), th = THEMES[name], calm = reduced();
  const el = document.createElement('div'); el.className = 'wt-progress'; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', 100); el.setAttribute('aria-label', o.label || 'Progress'); if (o.size) el.style.setProperty('--wt-size', typeof o.size === 'number' ? o.size + 'px' : o.size); host.appendChild(el);
  let value = clamp(o.value == null ? 0 : +o.value, 0, 100); el.setAttribute('aria-valuenow', value); const pos = new Spring(value / 100, 46, 11.5); let turn = 0;
  const build = (ratio) => { const half = Math.max(.01, ratio - 1), a = new THREE.Scene(), b = new THREE.Scene(), sh = under(th, 2 * ratio + 1.6, 1.5, half, -1.06), R = .8, [c1, c2] = CANDY[name].map((h) => new THREE.Color(h)); a.add(sh, fill(th, half, .98, name === 'classic' ? 1 : .8, -.9, ...(name === 'classic' ? [new THREE.Color('#06301b'), new THREE.Color('#15613a')] : name === 'snow' ? [new THREE.Color('#c9d5e6'), new THREE.Color('#f1f5fa')] : [])));
    const candy = litMaterial(th, { gloss: 2.4, stripe: c2, reach: 2.6 }), g = paint(capsule(.0002, R, 26, 72, 2), c1), stick = new THREE.Mesh(g, candy); stick.position.set(-half, 0, 0); stick.frustumCulled = false; a.add(stick);
    const skin = glassMaterial(th, { wall: .9, refl: .95, body: name === 'classic' ? new THREE.Color('#0f4a2b') : th.body, bodyA: .4 }); b.add(new THREE.Mesh(paint(capsule(half, 1, 30, 96, 2), th.snow), skin)); let last = null;
    return { w: 2 * ratio, h: 2, pad: [.5, .8, .85, .8], scenes: [a, b], step(dt) { pos.step(dt); const L = clamp(pos.x, 0, 1.01) * 2 * half; if (last != null && !calm) turn += (L - last) * .3; last = L; stick.visible = value > 0 || pos.x > .004; candy.uniforms.uStretch.value = L; candy.uniforms.uTurn.value = turn; candy.uniforms.uWarmPos.value.set(-half + L + .6, .3, 1.6); candy.uniforms.uWarmI.value = .5 * th.warmI; skin.uniforms.uWarmPos.value.set(-half + L, -.4, .5); skin.uniforms.uWarmI.value = .35; sh.material.uniforms.uX.value = -half + L; sh.material.uniforms.uG.value = th.glow * .45; return !pos.still; } }; };
  const stage = new Stage(el, { build, manual: o.manual }); if (o.manual) stage.frame(.016);
  return { element: el, stage, get value() { return value; }, set(v) { value = clamp(+v || 0, 0, 100); el.setAttribute('aria-valuenow', Math.round(value)); pos.to = value / 100; if (calm) pos.set(pos.to); stage.wake(); }, tick: (dt) => stage.frame(dt), destroy() { stage.destroy(); el.remove(); } };
}
