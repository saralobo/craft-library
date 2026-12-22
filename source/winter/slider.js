/* Snowball slider · Winter set, Sara Lobo Library (saralobolibrary.com). A range slider in fresh snow: the thumb is a
   snowball that rolls, picks up snow and grows with the value, and leaves a clean groove of light behind it.
   Made with craft by Sara Lobo. */
import { THREE, THEMES, themeOf, Stage, Spring, capsule, paint, litMaterial, glassMaterial, fill, flat, under, style, clamp, lerp, reduced, flakes, rng } from './core.js';
const CSS = `.wt-slider{position:relative;display:block;width:100%;height:var(--wt-size,44px);box-sizing:border-box;color:var(--wt-ink)}
.wt-slider input{position:absolute;z-index:1;inset:-6px 0;width:100%;height:calc(100% + 12px);margin:0;opacity:0;cursor:grab;touch-action:pan-y}.wt-slider input:active{cursor:grabbing}.wt-slider input:disabled{cursor:not-allowed}
.wt-slider:has(input:focus-visible){outline:2px solid currentColor;outline-offset:8px;border-radius:999px}`;
export function mountSlider(host, o = {}) {
  style('wt-slider-css', CSS); const name = themeOf(o.theme), th = THEMES[name], calm = reduced(), R = rng(11);
  const el = document.createElement('div'); el.className = 'wt-slider'; el.style.setProperty('--wt-ink', th.ink); if (o.size) el.style.setProperty('--wt-size', typeof o.size === 'number' ? o.size + 'px' : o.size);
  const input = document.createElement('input'); input.type = 'range'; input.min = o.min == null ? 0 : o.min; input.max = o.max == null ? 100 : o.max; input.step = o.step == null ? 1 : o.step; input.value = o.value == null ? 40 : o.value; input.setAttribute('aria-label', o.label || 'Value'); if (o.disabled) { input.disabled = true; el.style.opacity = .45; } el.appendChild(input); host.appendChild(el);
  const frac = () => (input.value - input.min) / ((input.max - input.min) || 1), pos = new Spring(frac(), 260, 26), glow = new Spring(0, 90, 16); let W = 1, roll = 0, t = 0, px0 = null; const quat = new THREE.Quaternion(), axis = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const rad = (v) => lerp(.6, 1.22, Math.sqrt(clamp(v)));
  const span = (v) => lerp(-W + .82, W - 1.2, v);
  const build = (ratio) => {
    W = ratio; const half = Math.max(.01, ratio - 1), a = new THREE.Scene(), b = new THREE.Scene(), g = new THREE.Scene();
    const shade = under(th, 2 * W + 1.6, 1.5, half, -1.08); a.add(shade); const skin = glassMaterial(th, { wall: .86, lacquer: th.frame, refl: .55 }); g.add(new THREE.Mesh(paint(capsule(half, 1, 30, 96, 2), th.snow), skin));
    const U = { uSnow: { value: th.snow }, uSky: { value: th.sky }, uGround: { value: th.ground }, uKey: { value: th.key.clone().multiplyScalar(th.keyI) }, uW: { value: th.warm }, uX: { value: 0 }, uHalf: { value: half }, uE: { value: th.expo }, uI: { value: 1 }, uR: { value: 1 }, uWI: { value: th.warmI }, uG: { value: 0 } };
    // the snow is a height field seen from above; the groove is cut out of it up to the ball
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 2), flat(`uniform vec3 uSnow,uSky,uGround,uKey,uW;uniform float uX,uHalf,uE,uI,uR,uWI,uG;
      float gr(vec2 p){float dx=max(0.,p.x-uX)*2.2+max(0.,-uHalf-.02-p.x)*1.;float w=.4+.035*sin(p.x*5.)+.05*(vn(vec3(p*3.,1.))-.5);float d=length(vec2(dx,p.y))/w;return 1.-smoothstep(.55,1.12,d);}
      float ht(vec2 p){float q=gr(p);float e=length(vec2(max(abs(p.x)-uHalf,0.),p.y));float ridge=exp(-pow((abs(p.y)-.5)/.12,2.))*step(p.x,uX)*.09;return (fb(vec3(p*2.1,2.))*.17+vn(vec3(p*11.,4.))*.012+ridge)*(1.-q)-q*.34-smoothstep(.6,.9,e)*.2;}
      void main(){vec2 p=vP.xy;float d=length(vec2(max(abs(p.x)-uHalf,0.),p.y))-.875;float a=smoothstep(.012,-.012,d);float e=.012;float h=ht(p);vec3 n=normalize(vec3(h-ht(p+vec2(e,0.)),h-ht(p+vec2(0.,e)),e*1.15));
      float k=clamp((dot(n,normalize(vec3(-.45,.72,.62)))+.3)/1.3,0.,1.);float q=gr(p);vec3 am=mix(uGround,uSky,n.y*.4+.6);am=mix(am,vec3(dot(am,vec3(.3,.5,.2)))*1.15,.6);vec3 c=uSnow*(am*.62+uKey*k*k)*mix(1.,.06,q);
      float l=q*smoothstep(uHalf*2.+2.,0.,uX-p.x)*.55+q*.45;float sp=smoothstep(.988,1.,h31(floor(vec3(p*74.,1.))))*(1.-q);c+=sp*uKey*k*1.3;
      c+=mix(uW,vec3(1.,.72,.36),smoothstep(.34,.0,abs(p.y))*.8)*uWI*(q*(.42+1.05*exp(-max(0.,uX-p.x)*.42)+uG*.25)*(.35+.65*smoothstep(.42,.05,abs(p.y)))+exp(-abs(d+.03)*0.)*0.);vec3 lw=vec3(0.,-sign(p.y)*.8,.4);c+=uSnow*uW*uWI*max(0.,dot(n,normalize(lw)))*exp(-pow(max(0.,abs(p.y)-.36),2.)*14.)*step(p.x,uX+.1)*(1.-q)*.9;
      c*=mix(1.,.5,smoothstep(-.22,0.,d));float bx=length((p-vec2(uX+.12,-.12))/uR);c*=mix(.42,1.,smoothstep(.75,1.3,bx));c*=uE;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(pow(c,vec3(1./2.2))*a,a);}`, U)); a.add(bed);
    const lit = litMaterial(th, { grain: 3.4, reach: 1.5 }), geo = new THREE.SphereGeometry(1, 72, 48), v = new THREE.Vector3(), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .025 * Math.sin(v.x * 4 + 1) * Math.sin(v.y * 5) + .02 * Math.sin(v.z * 7 + v.x * 3); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } geo.computeVertexNormals();
    const ball = new THREE.Mesh(paint(geo, th.snow, 1), lit); b.add(ball);
    const N = 26, puff = flakes(N, th, .09), P = Array.from({ length: N }, () => ({ l: 0, x: 0, y: 0, vx: 0, vy: 0 })); b.add(puff); let k = 0, owed = 0;
    return { w: 2 * W, h: 2, pad: [.6, .8, .85, .8], scenes: [a, g, b], step(dt) {
      t += dt; pos.step(dt); glow.step(dt); const x = span(pos.x), r = rad(pos.x), dx = px0 == null ? 0 : x - px0; px0 = x; if (!calm) { q.setFromAxisAngle(axis, dx / r); quat.premultiply(q).normalize(); }
      ball.position.set(x, 0, .35); ball.scale.setScalar(r * .94); ball.quaternion.copy(quat); U.uX.value = x; U.uR.value = r; U.uG.value = glow.x; shade.material.uniforms.uX.value = lerp(-W, x, .6); shade.material.uniforms.uG.value = th.glow * .4 * (.3 + pos.x);
      lit.uniforms.uWarmPos.value.set(x - r * 1.15, -.1, .5); lit.uniforms.uWarmI.value = (.4 + glow.x * .3) * th.warmI; skin.uniforms.uWarmPos.value.set(x - 1.4, 0, .5); skin.uniforms.uWarmI.value = .6 * th.warmI;
      let alive = false; if (!calm) { owed += Math.abs(dx) * 7; while (owed > 1) { owed--; const f = P[k++ % N]; f.l = 1; f.x = x + Math.sign(dx) * r * .5; f.y = (R() > .5 ? 1 : -1) * r * (.6 + R() * .3); f.vx = dx / dt * .25 + (R() - .5); f.vy = Math.sign(f.y) * (.4 + R() * 1.2); } }
      const A = puff.geometry.attributes; P.forEach((f, i) => { if (f.l > 0) { f.l -= dt * 1.9; f.vy -= 2.4 * dt; f.x += f.vx * dt; f.y += f.vy * dt; alive = true; } A.position.setXYZ(i, f.x, f.y, 1.4); A.aA.setX(i, clamp(f.l)); }); A.position.needsUpdate = A.aA.needsUpdate = true; puff.material.uniforms.uPx.value = stage ? stage.px : 1;
      return alive || !pos.still || !glow.still; } };
  };
  const stage = new Stage(el, { build, manual: o.manual });
  const say = () => { pos.to = frac(); if (calm) pos.set(pos.to); stage.wake(); };
  // the native range puts its thumb by its own width; here the ball goes where the pointer is
  const byPointer = (e) => { const b = el.getBoundingClientRect(), X = ((e.clientX - b.left) / b.width * 2 - 1) * W, f = clamp((X - span(0)) / (span(1) - span(0))), s = +input.step || 0, mn = +input.min, mx = +input.max; let v = mn + f * (mx - mn); if (s) v = mn + Math.round((v - mn) / s) * s; v = clamp(v, mn, mx); if (+input.value !== v) { input.value = v; changed(); } };
  const changed = () => { say(); if (o.onChange) o.onChange(+input.value); };
  input.addEventListener('input', changed);
  input.addEventListener('pointerdown', (e) => { if (input.disabled || e.button) return; e.preventDefault(); input.focus({ preventScroll: true }); try { input.setPointerCapture(e.pointerId); } catch (_) {} glow.to = 1; byPointer(e); const mv = (ev) => byPointer(ev), up = () => { input.removeEventListener('pointermove', mv); input.removeEventListener('pointerup', up); input.removeEventListener('pointercancel', up); glow.to = 0; stage.wake(); }; input.addEventListener('pointermove', mv); input.addEventListener('pointerup', up); input.addEventListener('pointercancel', up); stage.wake(); });
  if (o.manual) stage.frame(.016);
  return { element: el, input, stage, get value() { return +input.value; }, set(v) { input.value = v; say(); }, tick: (dt) => stage.frame(dt), destroy() { stage.destroy(); el.remove(); } };
}
