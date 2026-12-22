/* Snowed-in field · Winter set, Sara Lobo Library (saralobolibrary.com). A text field left out in the snow: it piles up on
   the top edge while nobody writes; every letter knocks the glass and shakes some of it off right above the caret, and a
   warm light follows the writing. Made with craft by Sara Lobo. */
import { THREE, THEMES, themeOf, Stage, Spring, Heap, Fall, capsule, paint, glassMaterial, fill, under, style, clamp, lerp, reduced } from './core.js';
const CSS = `.wt-field{position:relative;display:block;width:100%;height:var(--wt-size,60px);box-sizing:border-box;font-family:inherit;color:var(--wt-ink)}
.wt-field input{position:absolute;inset:0;z-index:1;width:100%;height:100%;box-sizing:border-box;margin:0;padding:0 calc(var(--wt-size,60px)*.5);padding-top:calc(var(--wt-size,60px)*.1);border:0;border-radius:999px;background:none;color:inherit;font:inherit;font-size:calc(var(--wt-size,60px)*.28);line-height:1.2;letter-spacing:-.005em;caret-color:var(--wt-warm);outline:none;-webkit-appearance:none;appearance:none}
.wt-field input::placeholder{color:inherit;opacity:.78}.wt-field input:focus-visible{outline:2px solid var(--wt-warm);outline-offset:4px}.wt-field input:disabled{opacity:.45}
.wt-field input:-webkit-autofill{-webkit-text-fill-color:var(--wt-ink);transition:background-color 99999s}`;
export function mountField(host, o = {}) {
  style('wt-field-css', CSS); const name = themeOf(o.theme), th = THEMES[name], calm = reduced();
  const el = document.createElement('div'); el.className = 'wt-field'; el.style.setProperty('--wt-ink', name === 'snow' ? '#1E2430' : th.ink); el.style.setProperty('--wt-warm', name === 'snow' ? '#B4560A' : '#FFB05C'); if (o.size) el.style.setProperty('--wt-size', typeof o.size === 'number' ? o.size + 'px' : o.size);
  const input = document.createElement('input'); input.type = o.type || 'text'; input.placeholder = o.placeholder == null ? 'Your email' : o.placeholder; input.setAttribute('aria-label', o.label || input.placeholder || 'Text'); if (o.name) input.name = o.name; if (o.autocomplete) input.autocomplete = o.autocomplete; if (o.disabled) input.disabled = true; if (o.value) input.value = o.value; el.appendChild(input); host.appendChild(el);
  const focus = new Spring(0, 70, 14), shake = new Spring(0, 520, 17), warmX = new Spring(0, 90, 17); let heap, t = 0, half = 1, W = 1;
  const meas = document.createElement('canvas').getContext('2d');
  const caret = () => { const cs = getComputedStyle(input), i = input.selectionStart == null ? input.value.length : input.selectionStart; meas.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const s = input.type === 'password' ? '•'.repeat(i) : input.value.slice(0, i), px = parseFloat(cs.paddingLeft) + meas.measureText(s).width - input.scrollLeft; return clamp(px / (el.offsetWidth || 1), .04, .96) * 2 * W - W; };
  const build = (ratio) => {
    W = ratio; half = Math.max(.01, ratio - 1); const sc = new THREE.Scene(), sn = new THREE.Scene(), body = new THREE.Group(), top = new THREE.Group();
    const shade = under(th, 2 * W + 1.6, 1.5, half, -1.08), glow = fill(th, half, .99, name === 'night' ? .94 : 1, -.9, name === 'snow' ? new THREE.Color('#c9d5e6') : th.back0, name === 'snow' ? new THREE.Color('#f1f5fa') : th.back1); glow.material.uniforms.uK.value = .22; body.add(glow); sc.add(shade, body);
    const skin = glassMaterial(th, { wall: .93, refl: .5, lacquer: th.frame }); body.add(new THREE.Mesh(paint(capsule(half, 1, 30, 96, 2), th.snow), skin));
    const old = heap; heap = new Heap(th, half, { full: .5, seed: o.seed || 5, start: calm ? 1 : old ? old.level : .6 }); top.add(heap.mask, heap.mesh, heap.dots); sn.add(top);
    const fall = new Fall(th, Math.round(10 + W * 5), [-W - .2, W + .2, -.6, 2.1]); if (!calm) sn.add(fall.pts);
    return { w: 2 * W, h: 2, pad: [1.15, .8, .85, .8], scenes: [sc, sn], step(dt) {
      t += dt; focus.step(dt); shake.step(dt); warmX.step(dt); const f = clamp(focus.x, 0, 1.2), wx = warmX.x, dy = calm ? 0 : shake.x * .05;
      body.position.y = top.position.y = dy; input.style.transform = calm ? '' : `translateY(${(-dy * el.offsetHeight / 2).toFixed(2)}px)`;
      glow.material.uniforms.uX.value = wx; glow.material.uniforms.uI.value = (.1 + f * .55) * th.warmI * (name === 'snow' ? .6 : 1); shade.material.uniforms.uX.value = wx; shade.material.uniforms.uG.value = f * th.glow * .8;
      skin.uniforms.uWarmPos.value.set(wx, -.7, .4); skin.uniforms.uWarmI.value = f; heap.mat.uniforms.uWarmPos.value.set(wx, .2, 1.3); heap.mat.uniforms.uWarmI.value = f * .5 * th.warmI; heap.dots.material.uniforms.uPx.value = stage ? stage.px : 1;
      const busy = heap.step(dt, calm ? 1 : .09); if (!calm) fall.step(dt, t, stage ? stage.px : 1, 1, (p) => { if (Math.abs(p.x) < half + .7 && p.y < heap.top(p.x) - .06 && p.y > 0) { heap.land(p.x, .012); return true; } return false; });
      return !calm || busy || !focus.still || !shake.still || !warmX.still; } };
  };
  const stage = new Stage(el, { build, manual: o.manual }); el.insertBefore(stage.cv, input);
  const track = () => { warmX.to = caret(); stage.wake(); };
  const type = () => { track(); if (!calm) { heap.knock(warmX.to, .42, .5); shake.v -= 16; } if (o.onChange) o.onChange(input.value); };
  input.addEventListener('focus', () => { focus.to = 1; warmX.to = caret(); if (focus.x < .05) warmX.set(warmX.to); stage.wake(); }); input.addEventListener('blur', () => { focus.to = 0; stage.wake(); });
  input.addEventListener('input', type); for (const e of ['keyup', 'click', 'select']) input.addEventListener(e, track);
  if (o.manual) stage.frame(.016);
  return { element: el, input, stage, get value() { return input.value; }, set value(v) { input.value = v; }, type, tick: (dt) => stage.frame(dt), destroy() { stage.destroy(); el.remove(); } };
}
