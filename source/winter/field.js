/* Ice field · Winter set, Sara Lobo Library (saralobolibrary.com). A text field cut from a block of ice, with snow along
   the top. What is written in it is out in the weather too: each letter shakes a little snow loose from above, and it
   settles on the letters, in every ledge they have. Made with craft by Sara Lobo. */
import { THREE, THEMES, themeOf, Stage, Spring, Heap, Fall, flat, under, style, clamp, lerp, reduced } from './core.js';
const CSS = `.wt-field{position:relative;display:block;width:100%;height:var(--wt-size,60px);box-sizing:border-box;font-family:inherit;color:var(--wt-ink)}
.wt-field input{position:absolute;inset:0;z-index:1;width:100%;height:100%;box-sizing:border-box;margin:0;padding:calc(var(--wt-size,60px)*.12) calc(var(--wt-size,60px)*.42) 0;border:0;border-radius:calc(var(--wt-size,60px)*.24);background:none;color:inherit;font:inherit;font-weight:600;font-size:max(16px,calc(var(--wt-size,60px)*.34));line-height:1.2;letter-spacing:0;caret-color:var(--wt-ink);outline:none;-webkit-appearance:none;appearance:none}
.wt-field input::placeholder{color:inherit;opacity:.74}.wt-field input:disabled{opacity:.45}.wt-field canvas+input+canvas{position:absolute;inset:0;z-index:2;width:100%;height:100%;pointer-events:none}
.wt-field input:-webkit-autofill{-webkit-text-fill-color:var(--wt-ink);transition:background-color 99999s}`;
// deep ice, clear ice, the white inside it, the ink
const ICE = { night: ['#5f9cc4', '#a3cde6', '#eef8fd', '#0c2438'], snow: ['#6fa9d4', '#abd3ec', '#d6eaf7', '#0f2c45'], classic: ['#7fb3d6', '#b7d9ed', '#ffffff', '#0f2c45'] };
const CORNER = .52;
export function mountField(host, o = {}) {
  style('wt-field-css', CSS); const name = themeOf(o.theme), th = THEMES[name], calm = reduced(), [ca, cb, cc] = ICE[name].map((h) => new THREE.Color(h));
  const el = document.createElement('div'); el.className = 'wt-field'; el.style.setProperty('--wt-ink', ICE[name][3]); if (o.size) el.style.setProperty('--wt-size', typeof o.size === 'number' ? o.size + 'px' : o.size);
  const input = document.createElement('input'); input.type = o.type || 'text'; input.placeholder = o.placeholder == null ? 'Your email' : o.placeholder; input.setAttribute('aria-label', o.label || input.placeholder || 'Text'); if (o.name) input.name = o.name; if (o.autocomplete) input.autocomplete = o.autocomplete; if (o.disabled) input.disabled = true; if (o.value) input.value = o.value; el.appendChild(input); host.appendChild(el);
  const focus = new Spring(0, 70, 14), shake = new Spring(0, 520, 17); let heap, t = 0, half = 1, W = 1;
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), meas = document.createElement('canvas').getContext('2d'), ink2 = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  // ─── the snow on the letters: how much each one holds, 0 → 1. The placeholder has been out all night
  let text = null, load = [], stale = true; const shown = () => (input.value ? (input.type === 'password' ? '•'.repeat(input.value.length) : input.value) : input.placeholder);
  const font = () => { const cs = getComputedStyle(input); return [`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, cs]; };
  const read = () => { const s = shown(), was = text; if (s === was) return; let a = 0; const hold = input.value && wasTyped ? load : []; if (hold.length) while (a < s.length && a < was.length && s[a] === was[a]) a++; let b = 0; if (hold.length) while (b < s.length - a && b < was.length - a && s[s.length - 1 - b] === was[was.length - 1 - b]) b++;
    load = Array.from(s, (_, i) => (calm || !input.value || !wasTyped && first ? 1 : i < a ? hold[i] : i >= s.length - b ? hold[was.length - (s.length - i)] : -.25)); text = s; wasTyped = !!input.value; first = false; stale = true; }; let wasTyped = false, first = true;
  const caps = (dy) => {
    const d = Math.min(3, devicePixelRatio || 1), w = Math.round(el.offsetWidth * d), h = Math.round(el.offsetHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } if (!w || !h) return; const [f, cs] = font(), px = parseFloat(cs.fontSize), pl = parseFloat(cs.paddingLeft), pt = parseFloat(cs.paddingTop);
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, w, h); ctx.save(); ctx.beginPath(); ctx.rect(pl - 2, 0, el.offsetWidth - pl * 2 + 4, el.offsetHeight); ctx.clip(); ctx.font = meas.font = f; ctx.textBaseline = 'alphabetic'; const m = meas.measureText('x'), y = pt + (el.offsetHeight - pt) / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + dy, xs = load.map((_, i) => pl + meas.measureText(text.slice(0, i)).width - input.scrollLeft);
    const deep = px * .2, N = 12; ctx.fillStyle = '#fff'; for (let k = 1; k <= N; k++) for (let i = 0; i < load.length; i++) { const a = clamp(load[i]); if (a > .02 && text[i] !== ' ') { const u = k / N, lean = Math.sin(i * 2.3 + 1) * .03 * px * u; ctx.fillText(text[i], xs[i] + lean, y - deep * a * u * (.8 + .2 * Math.sin(i * 1.7))); } }
    ctx.globalCompositeOperation = 'destination-out'; ctx.fillText(text, xs[0] || 0, y + px * .012); ctx.globalCompositeOperation = 'source-in'; const g = ctx.createLinearGradient(0, y - px * .9, 0, y + px * .2); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eaf4fb'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
    // a breath of shade under it, or white on ice would be lost
    ink2.width = w; ink2.height = h; const c2 = ink2.getContext('2d'); c2.drawImage(cv, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h); ctx.shadowColor = 'rgba(22,66,104,.55)'; ctx.shadowBlur = px * .05 * d; ctx.drawImage(ink2, 0, 0); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
  };
  const caret = () => { const i = input.selectionStart == null ? input.value.length : input.selectionStart, [f, cs] = font(); meas.font = f; return clamp((parseFloat(cs.paddingLeft) + meas.measureText(shown().slice(0, input.value ? i : 0)).width - input.scrollLeft) / (el.offsetWidth || 1), .04, .96) * 2 * W - W; };
  const build = (ratio) => {
    W = ratio; half = Math.max(.01, ratio - 1); const sc = new THREE.Scene(), sn = new THREE.Scene(), body = new THREE.Group(), top = new THREE.Group();
    const U = { uA: { value: ca }, uB: { value: cb }, uC: { value: cc }, uW: { value: W }, uF: { value: 0 }, uP: { value: .01 }, uR: { value: CORNER }, uDim: { value: name === 'night' ? .85 : 1 } };
    // the block: its face, worn edges that catch the sky, white frost creeping in from them, a few cracks and bubbles.
    // The middle stays clear, because that is where the words are
    const ice = new THREE.Mesh(new THREE.PlaneGeometry(2 * W + .3, 2.3), flat(`uniform vec3 uA,uB,uC;uniform float uW,uF,uP,uR,uDim;
      float sd(vec2 p){p+=(vec2(vn(vec3(p*1.5,1.)),vn(vec3(p*1.5,7.)))-.5)*.1;vec2 q=abs(p)-vec2(uW-.03,.97)+uR;return length(max(q,0.))+min(max(q.x,q.y),0.)-uR;}
      vec2 hv(vec2 c){return vec2(h31(vec3(c,3.)),h31(vec3(c,9.)));}
      // broken planes inside the ice: x how near a fracture is, y the tone of the piece
      vec2 frac(vec2 p){vec2 b=floor(p),f=p-b;float m=9.,m2=9.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),o=g+hv(b+g)-f;float d=dot(o,o);if(d<m){m2=m;m=d;id=h31(vec3(b+g,5.));}else if(d<m2)m2=d;}return vec2(sqrt(m2)-sqrt(m),id);}
      float bev(vec2 p){return clamp(-(sd(p)+.05*(vn(vec3(p*2.2,14.))-.5))/.25,0.,1.);}
      void main(){vec2 p=vP.xy;float d=sd(p),a=smoothstep(uP,-uP,d);float e=.03,b=bev(p);vec2 g=vec2(b-bev(p+vec2(e,0.)),b-bev(p+vec2(0.,e)))/e*.25;
      vec3 n=normalize(vec3(g*1.25,1.));n.xy+=(vec2(vn(vec3(p*3.,3.)),vn(vec3(p*3.,8.)))-.5)*.16;n=normalize(n);
      float side=1.-smoothstep(.86,1.,b);float clear=smoothstep(.75,.25,abs(p.y+.05))*(1.-side);
      // the clear face: you look down into it, deeper towards the middle, across planes that broke at an angle
      vec2 q=vec2(p.x*.62+p.y*.5,p.y*.95-p.x*.12);vec2 f1=frac(q*1.15+3.),f2=frac(q*2.3+11.);
      vec3 c=mix(uA,uB,clamp(.36-.22*p.y+(f1.y-.5)*.5+(f2.y-.5)*.22+uF*.2,0.,1.));
      float cr=smoothstep(.035,.0,f1.x)*.5+smoothstep(.03,.0,f2.x)*.22;c=mix(c,uC,cr*(1.-clear*.55)*uDim*step(.35,vn(vec3(p*1.4,17.))));
      // the worked edge: one plane above, one below, two at the ends, each with its own light
      float up=dot(n,normalize(vec3(-.35,.85,.4))),dn=max(0.,-n.y);vec3 s=mix(uA*.62,uC,smoothstep(-.35,.95,up));s=mix(s,uA*.5,smoothstep(.25,.7,dn)*.75);s+=uB*smoothstep(.62,.8,dn)*smoothstep(.5,.0,b)*.55;
      s=mix(s,uC,smoothstep(.45,.8,fb(vec3(p*3.6,6.)))*.45*uDim);c=mix(c,s,side*.9);
      float lip=exp(-pow((b-.9)/.09,2.))*smoothstep(.4,.62,vn(vec3(p*1.7,23.)));c=mix(c,uC,lip*.75*uDim);
      // frost where the edge meets the face, never in a line
      float fr=smoothstep(.55,.9,fb(vec3(p*4.2,4.))+.42*(1.-smoothstep(.0,.62,-d))-.05);c=mix(c,uC,fr*.55*uDim*(1.-clear));
      vec2 bg=p*6.5,ce=floor(bg);float hs=h31(vec3(ce,3.));vec2 o=hv(ce+40.)*.6+.2;float bd=length(fract(bg)-o),br=.05+.1*fract(hs*17.);c+=uC*step(.84,hs)*smoothstep(.05,.0,abs(bd-br))*.3*(1.-clear*.8)*(1.-side)*uDim;
      // long glints across the face
      float gl=p.x*.8+p.y*1.1;float g1=smoothstep(.16,.0,abs(gl-uW*.42))+.6*smoothstep(.06,.0,abs(gl-uW*.42-.32));c+=uC*g1*.24*(1.-side*.6);
      c+=vec3(1.)*pow(clamp(dot(n,normalize(vec3(-.5,.7,.52))),0.,1.),40.)*.7*side;c+=uC*uF*.08*clear;
      gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a);}`, U)); body.add(ice);
    const shade = under(th, 2 * W + 1.6, 1.5, W - .7, -1.04); shade.material.uniforms.uA.value = th.shadowA * .8; sc.add(shade, body);
    const old = heap; heap = new Heap(th, half, { full: .4, seed: o.seed || 5, start: calm ? 1 : old ? old.level : .8 });
    heap.rho = (x) => { const a = Math.max(0, Math.abs(x) - (W - CORNER)); return .95 - CORNER + Math.sqrt(Math.max(0, CORNER * CORNER - a * a)); }; { const P = [], I = [], N = 60, M = 24; for (let i = 0; i <= N; i++) { const x = lerp(-W + .03, W - .03, i / N), q = heap.rho(x) - .004; for (let j = 0; j <= M; j++) { const a = j / M * Math.PI - Math.PI / 2; P.push(x, Math.cos(a) * q, Math.sin(a) * q); } } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const g = heap.mask.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); heap.mask.material.side = THREE.DoubleSide; }
    heap.shape(); if (name === 'snow') { heap.mat.uniforms.uSky.value = new THREE.Color('#a9bfe6'); heap.mat.uniforms.uGround.value = new THREE.Color('#6d88b8'); heap.mat.uniforms.uExpo.value = .98; } top.add(heap.mask, heap.mesh, heap.dots); sn.add(top);
    const fall = new Fall(th, Math.round(8 + W * 3.5), [-W - .2, W + .2, .7, 2.1]); if (!calm) sn.add(fall.pts);
    return { w: 2 * W, h: 2, pad: [1.15, .8, .85, .8], scenes: [sc, sn], step(dt) {
      t += dt; focus.step(dt); shake.step(dt); const f = clamp(focus.x), dy = calm ? 0 : shake.x * .04, py = -dy * el.offsetHeight / 2;
      body.position.y = top.position.y = dy; input.style.transform = calm ? '' : `translateY(${py.toFixed(2)}px)`; U.uF.value = f; U.uP.value = 1.2 / (stage ? stage.px : 40); heap.dots.material.uniforms.uPx.value = stage ? stage.px : 1;
      read(); let settling = false; for (let i = 0; i < load.length; i++) if (load[i] < 1) { load[i] = Math.min(1, load[i] + dt * (load[i] < 0 ? 1 : .75)); settling = true; } if (settling || stale || !shake.still || cv.width !== Math.round(el.offsetWidth * Math.min(3, devicePixelRatio || 1))) { caps(py); stale = false; }
      const busy = heap.step(dt, calm ? 1 : .12); if (!calm) fall.step(dt, t, stage ? stage.px : 1, 1, (p) => { if (Math.abs(p.x) < W - .1 && p.y < heap.top(p.x) - .06) { heap.land(p.x, .012); return true; } return false; });
      return !calm || busy || settling || !focus.still || !shake.still; } };
  };
  const stage = new Stage(el, { build, manual: o.manual }); el.insertBefore(stage.cv, input); el.appendChild(cv);
  if (typeof document !== 'undefined' && document.fonts) document.fonts.ready.then(() => { stale = true; stage.wake(); });
  const type = () => { read(); if (!calm) { heap.knock(caret(), .26, .3); shake.v -= 9; } stage.wake(); if (o.onChange) o.onChange(input.value); };
  input.addEventListener('focus', () => { focus.to = 1; stage.wake(); }); input.addEventListener('blur', () => { focus.to = 0; stage.wake(); });
  input.addEventListener('input', type); for (const e of ['keyup', 'click', 'select', 'scroll']) input.addEventListener(e, () => { stale = true; stage.wake(); });
  if (o.manual) stage.frame(.016);
  return { element: el, input, stage, get value() { return input.value; }, set value(v) { input.value = v; stale = true; stage.wake(); }, type, tick: (dt) => stage.frame(dt), destroy() { stage.destroy(); el.remove(); } };
}
