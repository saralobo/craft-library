/* Orb · Sara Lobo Library
   An AI assistant orb that pays attention without a face. A sphere of clear glass with two twisted inner folds of
   light, ray-traced in one WebGL shader (no dependencies). It turns its fold and its rim toward the caret while you
   type, its folds ripple with a voice, it defocuses into a soft spectral blur while it thinks.
   Three tones, siblings in different colours: 'steel' (mid grey, the orb glows white), 'mist' (a light ground, the orb
   is clear glass that refracts it) and 'blue' (night blue, the orb glows blue). It fills its box and paints its own
   ground.
     var api = orb(element, { tone: 'steel', state: 'idle' });
     api.set('typing' | 'listening' | 'thinking' | 'speaking' | 'idle'); api.tone('mist');
     api.follow(inputElement);  // looks at its caret while it has focus, reacts to each keystroke
     api.level(0.6);            // drive listening / speaking from your own audio (0–1); api.level(null): built-in voice
     api.pulse(); api.lookAt(clientX, clientY); api.destroy();
   With { controls: true } it carries its own dashboard, a glass bar along the bottom with the three tones and the five
   states (labels: { tones: { steel, mist, blue }, states: { idle, typing, listening, thinking, speaking } }); each
   choice there fires an "orbchange" event (detail { tone, state }) on the element.
   Every motion runs on its own dt-based spring, so any change can interrupt any other without a jump. */
(function () {
  'use strict';

  var TONES = {
    steel: { top: [0.215, 0.22, 0.232], bot: [0.062, 0.064, 0.07], floor: [0.13, 0.135, 0.145], shadow: 0, vig: 0.32, ink: 0, disp: 0.65, halo: 0.75, orb: [0.84, 0.86, 0.90], rim: [1, 1, 1], haloC: [0.42, 0.43, 0.47] },
    mist: { top: [0.948, 0.95, 0.958], bot: [0.795, 0.80, 0.815], floor: [0.05, 0.05, 0.055], shadow: 0.17, vig: 0.12, ink: 1, disp: 1.0, halo: 0, orb: [0.66, 0.70, 0.78], rim: [1, 1, 1], haloC: [0, 0, 0] },
    blue: { top: [0.008, 0.016, 0.046], bot: [0.003, 0.006, 0.018], floor: [0.03, 0.14, 0.58], shadow: 0, vig: 0, ink: 0, disp: 1.0, halo: 1, orb: [0.46, 0.64, 1.0], rim: [0.5, 0.74, 1.0], haloC: [0.10, 0.30, 1.0] }
  };
  var STATES = { idle: 1, typing: 1, listening: 1, thinking: 1, speaking: 1 };

  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
  var FS = [
    'precision highp float;',
    'uniform vec2 uRes,uC;uniform float uR;',
    'uniform vec3 uTop,uBot,uFloor;uniform float uShadow,uVig;',
    'uniform float uT,uAttend,uLevel,uPulse,uBlur,uPhase,uFill,uSpeak,uInk,uDispK,uHaloK;',
    'uniform vec3 uBands,uGaze,uLight,uOrbCol,uRimCol,uHaloCol;uniform mat3 uRot;',
    'float sq(float x){return x*x;}',
    'float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}',
    // the ground: a vertical gradient, a soft floor light, a vignette and, on light grounds, a contact shadow
    'vec3 ground(vec2 f){vec2 uv=f/uRes;vec3 c=mix(uBot,uTop,smoothstep(0.0,0.85,uv.y));float bx=uv.x-0.5;',
    ' c+=uFloor*exp(-sq(uv.y/0.2))*(0.55+0.45*exp(-sq(bx/0.45)));c*=1.0-uVig*sq(bx*1.5);',
    ' vec2 q=(f-uC)/uR;c*=1.0-uShadow*exp(-sq((q.y+1.5)/0.17)-sq(q.x/0.72));return c;}',
    'vec3 tm(vec3 x){return 1.0-exp(-max(x,0.0)*1.1);}',
    'float Fp(float f,float S){return sign(f)*(1.0-exp(-S*abs(f)))/S;}',
    'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
    // the two folds: the sphere's skin turned into itself, twisted along an axis
    'float sheetA(vec3 q){vec2 xz=rot(2.3*q.y+uPhase)*q.xz;vec3 r=vec3(xz.x,q.y,xz.y);',
    ' float rr=0.80+0.05*sin(3.0*r.y+uT*0.4)+0.06*uBands.x*uLevel;',
    ' return length(r-vec3(0.46+0.14*sin(2.2*q.y+0.6),0.0,0.0))-rr+uLevel*0.035*sin(11.0*r.y-8.0*uT)*(0.4+uBands.y);}',
    'float sheetB(vec3 q){vec2 yz=rot(-2.0*q.x-0.7*uPhase+2.2)*q.yz;vec3 r=vec3(q.x,yz.x,yz.y);',
    ' return length(r-vec3(-0.52,0.12+0.12*sin(2.0*q.x+1.4),0.0))-(0.76+0.04*sin(2.4*r.z+uT*0.3))+uLevel*0.03*sin(9.0*r.x+7.0*uT)*(0.4+uBands.z);}',
    'void main(){',
    ' vec2 f=gl_FragCoord.xy;vec3 bg=ground(f);vec3 col=bg,light=vec3(0.0);vec2 p=(f-uC)/uR;',
    ' if(dot(p,p)<9.0){',
    '  const float K=0.3535534;vec3 ro=vec3(0.0,0.0,3.0),rd=normalize(vec3(p*K,-1.0));',
    '  float rad=1.0+0.028*uLevel;float b=dot(ro,rd),c=dot(ro,ro)-rad*rad,h=b*b-c;',
    '  float dmin=sqrt(max(dot(ro,ro)-b*b,0.0)),e=max(dmin-rad,0.0);',
    '  light+=uHaloCol*uHaloK*(0.16*exp(-e*14.0)+0.06*exp(-e*3.2))*(0.6+0.9*uFill+0.8*uLevel+0.5*uAttend);',
    // the silhouette is blended over ~1.6 device pixels: never a stair-stepped cut
    '  float ps=tan(asin(rad/3.0))/K,pl=length(p);float cov=smoothstep(ps+0.8/uR,ps-0.8/uR,pl);',
    '  if(cov>0.0){',
    '   float sh=sqrt(max(h,0.0)),t0=-b-sh,t1=-b+sh;vec3 n0=normalize(ro+rd*t0);',
    '   float cosv=max(dot(n0,-rd),0.0),fres=1.0-cosv;float gl=max(dot(n0,uGaze),0.0),ll=max(dot(n0,uLight),0.0);',
    '   float dl=max(ps-pl,0.0)/ps;float lip=0.55+0.45*smoothstep(0.0,0.016,dl);',
    '   vec3 band=vec3(exp(-dl/0.030),exp(-dl/0.037),exp(-dl/0.046))*lip;',
    // march the folds; each step integrates the sheet glow exactly for a linear field, one offset per colour channel
    '   const int N=44;float dt=(t1-t0)/float(N);float S=mix(56.0,11.0,uBlur),dsp=(0.016+0.085*uBlur)*uDispK;',
    '   vec3 x=ro+rd*t0,q=uRot*x;float fa=sheetA(q),fb=sheetB(q);',
    '   vec3 FA=vec3(Fp(fa+dsp,S),Fp(fa,S),Fp(fa-dsp,S)),FB=vec3(Fp(fb+dsp,S),Fp(fb,S),Fp(fb-dsp,S));',
    '   float pfa=fa,pfb=fb;vec3 acc=vec3(0.0);',
    '   for(int i=1;i<=N;i++){',
    '    x=ro+rd*(t0+float(i)*dt);q=uRot*x;fa=sheetA(q);fb=sheetB(q);',
    '    vec3 nFA=vec3(Fp(fa+dsp,S),Fp(fa,S),Fp(fa-dsp,S)),nFB=vec3(Fp(fb+dsp,S),Fp(fb,S),Fp(fb-dsp,S));',
    '    float da=fa-pfa,db=fb-pfb;',
    '    vec3 ia=abs(da)>1e-4?(nFA-FA)/da:exp(-S*abs(vec3(fa+dsp,fa,fa-dsp)));',
    '    vec3 ib=abs(db)>1e-4?(nFB-FB)/db:exp(-S*abs(vec3(fb+dsp,fb,fb-dsp)));',
    '    vec3 xn=x/rad;float lit=0.3+1.3*smoothstep(-0.3,1.0,dot(xn,uLight))+0.6*uAttend*smoothstep(0.0,1.0,dot(xn,uGaze));',
    '    float ga=1.0-min(abs(da)/dt,1.0),gb=1.0-min(abs(db)/dt,1.0);',
    '    float wa=mix(0.035,1.0,ga*ga*mix(1.0,0.3,uBlur)+uBlur*0.7),wb=mix(0.035,1.0,gb*gb*mix(1.0,0.3,uBlur)+uBlur*0.7);',
    '    acc+=(ia*wa+0.75*ib*wb)*lit;FA=nFA;FB=nFB;pfa=fa;pfb=fb;',
    '   }',
    '   acc*=dt*S*0.11*(1.0+0.8*uLevel+0.35*uSpeak);float thick=t1-t0;',
    '   if(uInk<0.5){',
    // a dark ground: the ball emits light
    '    float rimW=0.14+3.2*ll*ll*ll+1.3*uAttend*gl*gl+1.4*uPulse*gl+0.9*uLevel;',
    '    vec3 inner=(0.72*band+0.28*vec3(pow(fres,4.0),pow(fres,3.4),pow(fres,2.9)))*uRimCol*rimW*1.9;',
    '    inner+=uOrbCol*0.09*pow(ll,3.0)*(0.3+0.7*fres);inner+=acc*uOrbCol+acc*acc*vec3(0.30,0.32,0.36);',
    '    inner+=uOrbCol*thick*0.08*uFill;light+=inner*cov;col=bg*mix(1.0,exp(-thick*0.9),cov);',
    '   }else{',
    // a light ground: clear glass refracting the ground, darker toward its edge, folds read as ink, a white crescent
    '    float k=0.55*fres+0.10;vec2 off=-n0.xy*uR*k;float dk=0.05*uDispK;',
    '    vec3 tr=vec3(ground(f+off*(1.0-dk)).r,ground(f+off).g,ground(f+off*(1.0+dk)).b);',
    '    tr*=mix(vec3(1.0),uOrbCol,clamp(thick*0.32,0.0,0.6));tr=mix(tr,vec3(0.96),uFill*0.5*smoothstep(0.0,1.2,thick));',
    '    tr*=1.0-0.45*band;tr*=1.0-clamp(acc*(0.40+0.3*uLevel),0.0,0.85);',
    '    float spec=(0.6*band.g+0.4*pow(fres,3.0))*pow(ll,3.0)*(1.0+1.5*uAttend*gl*gl+uPulse*gl)*smoothstep(0.004,0.02,dl);',
    '    tr+=vec3(1.0)*spec*0.95;tr+=clamp(acc*acc*0.05,0.0,0.5);col=mix(bg,tr,cov);',
    '   }',
    '  }',
    ' }',
    ' gl_FragColor=vec4(col+tm(light)+(hash12(f)-0.5)*(1.5/255.0),1.0);',
    '}'
  ].join('\n');

  // ---------- motion ----------
  function Spring(x, k, zeta) { this.x = x; this.v = 0; this.target = x; this.k = k; this.c = 2 * zeta * Math.sqrt(k); }
  Spring.prototype.step = function (dt) {
    var n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (var i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.target) - this.c * this.v) * h; this.x += this.v * h; }
    return this.x;
  };
  function damp(x, t, l, dt) { return x + (t - x) * (1 - Math.exp(-l * dt)); }
  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function hash1(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x) { var i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash1(i) * (1 - u) + hash1(i + 1) * u; }
  function norm(v) { var n = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= n; v[1] /= n; v[2] /= n; return v; }
  // the rotation that takes +z to the unit vector g, inverted (world → the orb's own frame), as a column-major mat3
  function frameTo(g, out) {
    var z = [0, 0, 1], d = g[2];
    if (d > 0.99999) { out.set([1, 0, 0, 0, 1, 0, 0, 0, 1]); return; }
    var ax = [-g[1], g[0], 0]; norm(ax);                    // z × g
    var a = Math.acos(clamp(d, -1, 1)), c = Math.cos(-a), s = Math.sin(-a), t = 1 - c, x = ax[0], y = ax[1], w = ax[2];
    out[0] = t * x * x + c; out[3] = t * x * y - s * w; out[6] = t * x * w + s * y;
    out[1] = t * x * y + s * w; out[4] = t * y * y + c; out[7] = t * y * w - s * x;
    out[2] = t * x * w - s * y; out[5] = t * y * w + s * x; out[8] = t * w * w + c;
  }
  // a voice: lobes at the speech rate, gated into phrases; the assistant's own voice is steadier than a person's
  function simVoice(t, ai, bands) {
    var rate = ai ? 3.4 : 4.2;
    var syl = Math.pow(Math.abs(Math.sin(Math.PI * rate * t + 2.6 * vnoise(t * 0.8 + (ai ? 40 : 0)))), ai ? 1.3 : 1.8);
    var gate = ai ? smooth(0.18, 0.4, vnoise(t * 0.55 + 7)) : smooth(0.32, 0.52, vnoise(t * 0.7 + 11));
    var lv = syl * gate * (0.5 + 0.5 * vnoise(t * 2.1 + 5));
    bands[0] = lv * (0.75 + 0.5 * vnoise(t * 6.5 + 1)); bands[1] = lv * (0.45 + 0.5 * vnoise(t * 6.5 + 9)); bands[2] = lv * (0.2 + 0.4 * vnoise(t * 6.5 + 17));
    return lv;
  }

  // host APIs are read as globals, not off window: the package runs this file with a window of its own
  var reduceMQ = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  var measureCtx = null;

  function orb(host, o) {
    o = o || {};
    var tone = TONES[o.tone] ? o.tone : 'steel', state = STATES[o.state] ? o.state : 'idle';
    host.classList.add('orb');
    if (!host.hasAttribute('role')) host.setAttribute('role', 'img');
    if (!host.hasAttribute('aria-label')) host.setAttribute('aria-label', o.label || 'AI assistant');
    var canvas = document.createElement('canvas');
    canvas.className = 'orb-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    var noop = function () { return api; };
    var api = { set: noop, tone: noop, level: noop, pulse: noop, lookAt: noop, follow: noop, destroy: function () { canvas.remove(); } };
    if (!gl) { host.classList.add('orb-nogl'); return api; }

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { host.classList.add('orb-nogl'); return api; }
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['uRes', 'uC', 'uR', 'uTop', 'uBot', 'uFloor', 'uShadow', 'uVig', 'uT', 'uAttend', 'uLevel', 'uPulse', 'uBlur', 'uPhase', 'uFill', 'uSpeak',
      'uInk', 'uDispK', 'uHaloK', 'uBands', 'uGaze', 'uLight', 'uOrbCol', 'uRimCol', 'uHaloCol', 'uRot'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    // ---------- the dashboard (optional): tones and states inside the piece, so it can be tried as it is shown ----------
    var ui = null, uiTones = {}, uiStates = {}, uiInd = null, uiRow = null;
    var LB = o.labels || {}, LT = LB.tones || {}, LS = LB.states || {};
    var TONE_NAME = { steel: LT.steel || 'Steel', mist: LT.mist || 'Mist', blue: LT.blue || 'Blue' };
    var STATE_NAME = { idle: LS.idle || 'Idle', typing: LS.typing || 'Typing', listening: LS.listening || 'Listening', thinking: LS.thinking || 'Thinking', speaking: LS.speaking || 'Speaking' };
    function btn(cls, label, role) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('role', role); b.setAttribute('aria-checked', 'false'); if (label) b.setAttribute('aria-label', label); return b; }
    if (o.controls) {
      ui = document.createElement('div'); ui.className = 'orb-ui';
      var gT = document.createElement('div'); gT.className = 'orb-tones'; gT.setAttribute('role', 'radiogroup'); gT.setAttribute('aria-label', LB.tone || 'Tone');
      Object.keys(TONES).forEach(function (k) {
        var b = btn('orb-tone', TONE_NAME[k], 'radio'); b.dataset.tone = k; b.title = TONE_NAME[k];
        b.appendChild(document.createElement('i'));
        b.addEventListener('click', function () { api.tone(k); tell(); });
        gT.appendChild(b); uiTones[k] = b;
      });
      var sep = document.createElement('span'); sep.className = 'orb-sep'; sep.setAttribute('aria-hidden', 'true');
      uiRow = document.createElement('div'); uiRow.className = 'orb-states'; uiRow.setAttribute('role', 'radiogroup'); uiRow.setAttribute('aria-label', LB.state || 'State');
      uiInd = document.createElement('span'); uiInd.className = 'orb-ind'; uiInd.setAttribute('aria-hidden', 'true'); uiRow.appendChild(uiInd);
      Object.keys(STATES).forEach(function (k) {
        var b = btn('orb-state', '', 'radio'); b.dataset.state = k; b.textContent = STATE_NAME[k];
        b.addEventListener('click', function () { api.set(k); tell(); });
        uiRow.appendChild(b); uiStates[k] = b;
      });
      ui.appendChild(gT); ui.appendChild(sep); ui.appendChild(uiRow);
      host.appendChild(ui);
    }
    function tell() { host.dispatchEvent(new CustomEvent('orbchange', { bubbles: true, detail: { tone: tone, state: state } })); }
    // the marks follow the choice: the swatch's ring, and a pill that slides under the chosen state
    function showUI() {
      host.setAttribute('data-orb-tone', tone);
      if (!ui) return;
      for (var k in uiTones) uiTones[k].setAttribute('aria-checked', String(k === tone));
      for (var j in uiStates) uiStates[j].setAttribute('aria-checked', String(j === state));
      var b = uiStates[state];
      if (b && b.offsetWidth) { uiInd.style.width = b.offsetWidth + 'px'; uiInd.style.transform = 'translateX(' + b.offsetLeft + 'px)'; uiInd.style.height = b.offsetHeight + 'px'; uiInd.style.top = b.offsetTop + 'px'; }
    }

    // ---------- state ----------
    var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 1;
    var t = 0, prev = 0, raf = 0, onScreen = true, dead = false;
    var gx = new Spring(0, 26, 1), gy = new Spring(0, 26, 1), gz = new Spring(1, 26, 1);
    var attend = new Spring(0, 46, 1), pulseS = new Spring(0, 150, 1), think = new Spring(0, 22, 1), speak = new Spring(0, 34, 1);
    var blur = new Spring(0.3, 24, 1), fill = new Spring(0, 22, 1);
    var phase = 0, pvel = 0.14, kick = 0, lastKey = -99, level = 0, bands = [0, 0, 0], rawB = [0, 0, 0];
    var gaze = [0, 0, 1], light = norm([0.62, 0.55, 0.35]), lightT = [0, 0, 0], rotM = new Float32Array(9);
    var cur = JSON.parse(JSON.stringify(TONES[tone])), want = TONES[tone];
    var extLevel = null, followEl = null, focused = false, look = null;
    var caret = { x: 0, y: 0 }, sim = { x: -1.7, next: 0.45, pause: 0 };
    var mic = { on: false, an: null, ctx: null, stream: null, td: null, fd: null, asked: false };
    var SPEED = { idle: 0.14, typing: 0.2, listening: 0.32, thinking: 1.15, speaking: 0.42 };

    function size() {
      var r = host.getBoundingClientRect();
      dpr = Math.min(typeof devicePixelRatio === 'number' && devicePixelRatio > 0 ? devicePixelRatio : 1, 2);
      W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      var room = r.height;
      if (ui) { var u = ui.getBoundingClientRect(); room = Math.max(r.height * 0.55, u.top - r.top - 8); }
      cx = r.width / 2; cy = room * (ui ? 0.5 : 0.46); R = Math.max(8, Math.min(r.width, room) * 0.3);
      if (ui) showUI();
    }
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(size) : null;
    if (ro) { ro.observe(host); if (ui) ro.observe(ui); } else addEventListener('resize', size);
    var io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; }, { rootMargin: '80px' }) : null;
    if (io) io.observe(host);
    size();

    function key() { pulseS.v += 15; kick += 0.55; lastKey = t; }
    function mode() { return followEl && focused ? 'typing' : state; }

    // the caret of the followed field, in the orb's own coordinates
    function readCaret() {
      if (!followEl) return;
      var r = host.getBoundingClientRect(), fr = followEl.getBoundingClientRect(), cs = getComputedStyle(followEl);
      measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
      measureCtx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var v = followEl.value || '', at = followEl.selectionStart == null ? v.length : followEl.selectionStart;
      var w = measureCtx.measureText(v.slice(0, at)).width - (followEl.scrollLeft || 0) + (parseFloat(cs.paddingLeft) || 0);
      caret.x = fr.left - r.left + clamp(w, 0, fr.width); caret.y = fr.top - r.top + fr.height / 2;
    }
    function onInput() { readCaret(); key(); }
    function onFocus() { focused = true; readCaret(); }
    function onBlur() { focused = false; }

    function startMic() {
      if (mic.asked || !navigator.mediaDevices) return; mic.asked = true;
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (s) {
        if (dead) { s.getTracks().forEach(function (k) { k.stop(); }); return; }
        var C = new (typeof AudioContext === 'function' ? AudioContext : webkitAudioContext)(), an = C.createAnalyser();
        an.fftSize = 1024; an.smoothingTimeConstant = 0.5; C.createMediaStreamSource(s).connect(an);
        mic.on = true; mic.ctx = C; mic.an = an; mic.stream = s; mic.td = new Float32Array(an.fftSize); mic.fd = new Uint8Array(an.frequencyBinCount);
      }).catch(function () {});
    }
    function stopMic() {
      if (mic.stream) mic.stream.getTracks().forEach(function (k) { k.stop(); });
      if (mic.ctx) mic.ctx.close();
      mic.on = false; mic.asked = false; mic.stream = mic.ctx = mic.an = null;
    }
    function readMic(b) {
      mic.an.getFloatTimeDomainData(mic.td);
      var s = 0, i; for (i = 0; i < mic.td.length; i++) s += mic.td[i] * mic.td[i];
      var db = 20 * Math.log10(Math.sqrt(s / mic.td.length) + 1e-7);
      mic.an.getByteFrequencyData(mic.fd);
      var hz = mic.ctx.sampleRate / mic.an.fftSize, band = function (lo, hi) { var a = 0, n = 0; for (var k = Math.floor(lo / hz); k <= Math.ceil(hi / hz); k++) { a += mic.fd[k] || 0; n++; } return clamp((a / n / 255 - 0.28) / 0.5, 0, 1); };
      b[0] = band(90, 300); b[1] = band(300, 2000); b[2] = band(2000, 6500);
      return clamp((db + 54) / 34, 0, 1);
    }

    function step(dt) {
      t += dt;
      var m = mode(), reduce = reduceMQ && reduceMQ.matches, sw = reduce ? 0 : 1;
      // where it attends
      var tx = 0, ty = 0, tz = 1, att = 0;
      if (m === 'typing') {
        if (followEl && focused) readCaret();
        else {
          // a simulated line of typing below the orb: the caret runs left to right, a key at a time, then starts over
          if (t >= sim.next) {
            if (sim.x >= 1.7) { sim.x = -1.7; sim.next = t + 1.1; }
            else { sim.x += 0.11 + 0.06 * hash1(t * 9.1); key(); sim.next = t + 0.07 + 0.095 * hash1(t * 3.7) + (hash1(t * 5.3) > 0.82 ? 0.11 : 0); }
          }
          caret.x = cx + sim.x * R; caret.y = cy + 3.1 * R;
        }
        att = t - lastKey < 1.3 ? 1 : 0.55;
        tx = (caret.x - cx) / R; ty = -(caret.y - cy) / R; tz = 1.7;
      } else if (look) { tx = (look[0] - cx) / R; ty = -(look[1] - cy) / R; tz = 1.7; }
      else if (m === 'listening') ty = -0.08;
      else if (m === 'thinking') { tx = 0.34 * Math.cos(t * 0.75); ty = 0.24 * Math.sin(t * 0.97); }
      else if (m === 'speaking') ty = 0.04;
      else { tx = sw * 0.14 * Math.sin(t / 4.3); ty = sw * 0.09 * Math.sin(t / 5.7 + 1); }
      var n = Math.hypot(tx, ty, tz) || 1;
      gx.target = tx / n; gy.target = ty / n; gz.target = tz / n;
      gx.step(dt); gy.step(dt); gz.step(dt);
      gaze[0] = gx.x; gaze[1] = gy.x; gaze[2] = gz.x; norm(gaze);
      attend.target = att; attend.step(dt); pulseS.step(dt);
      think.target = m === 'thinking' ? 1 : 0; think.step(dt);
      speak.target = m === 'speaking' ? 1 : 0; speak.step(dt);
      // the voice
      var lv = 0; rawB[0] = rawB[1] = rawB[2] = 0;
      if (m === 'listening' || m === 'speaking') {
        if (extLevel != null) { lv = clamp(extLevel, 0, 1); rawB[0] = lv * 0.9; rawB[1] = lv * 0.6; rawB[2] = lv * 0.3; }
        else if (m === 'listening' && mic.on) lv = readMic(rawB);
        else lv = simVoice(t, m === 'speaking', rawB);
      }
      level = damp(level, lv, lv > level ? 28 : 6, dt);
      for (var i = 0; i < 3; i++) bands[i] = damp(bands[i], rawB[i], rawB[i] > bands[i] ? 24 : 7, dt);
      // the folds turn, faster when it thinks; a key gives them a small push
      kick = damp(kick, 0, 2.2, dt);
      pvel = damp(pvel, (reduce ? 0.3 : 1) * SPEED[m] + kick, 5, dt); phase += pvel * dt;
      blur.target = m === 'thinking' ? 1 : m === 'typing' ? 0 : m === 'listening' ? 0.12 : m === 'speaking' ? 0.18 : 0.3; blur.step(dt);
      fill.target = m === 'thinking' ? 1 : m === 'speaking' ? 0.12 : 0; fill.step(dt);
      // the tone cross-fades
      var k = 1 - Math.exp(-5 * dt);
      for (var key2 in cur) {
        if (Array.isArray(cur[key2])) for (var j = 0; j < 3; j++) cur[key2][j] += (want[key2][j] - cur[key2][j]) * k;
        else cur[key2] += (want[key2] - cur[key2]) * k;
      }
      // the key light: top left on a light ground, top right on a dark one; it comes round to what the orb attends to
      var lx = cur.ink > 0.5 ? -0.55 : 0.62;
      if (m === 'thinking') { lightT[0] = Math.cos(t * 0.9); lightT[1] = Math.sin(t * 0.9); lightT[2] = 0.3; }
      else { lightT[0] = lx + sw * 0.22 * Math.sin(t / 6.1); lightT[1] = 0.58 + sw * 0.18 * Math.sin(t / 7.3 + 2); lightT[2] = 0.38; }
      norm(lightT);
      var a = 0.85 * attend.x;
      for (i = 0; i < 3; i++) lightT[i] += (gaze[i] - lightT[i]) * a;
      norm(lightT);
      var kl = 1 - Math.exp(-2.6 * dt);
      for (i = 0; i < 3; i++) light[i] += (lightT[i] - light[i]) * kl;
      norm(light);
    }

    function draw() {
      gl.viewport(0, 0, W, H);
      gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uC, cx * dpr, H - cy * dpr); gl.uniform1f(U.uR, R * dpr);
      gl.uniform3fv(U.uTop, cur.top); gl.uniform3fv(U.uBot, cur.bot); gl.uniform3fv(U.uFloor, cur.floor);
      gl.uniform1f(U.uShadow, cur.shadow); gl.uniform1f(U.uVig, cur.vig); gl.uniform1f(U.uInk, cur.ink); gl.uniform1f(U.uDispK, cur.disp); gl.uniform1f(U.uHaloK, cur.halo);
      gl.uniform3fv(U.uOrbCol, cur.orb); gl.uniform3fv(U.uRimCol, cur.rim); gl.uniform3fv(U.uHaloCol, cur.haloC);
      gl.uniform1f(U.uT, t); gl.uniform1f(U.uAttend, attend.x); gl.uniform1f(U.uLevel, level); gl.uniform1f(U.uPulse, clamp(pulseS.x, 0, 1.2));
      gl.uniform1f(U.uBlur, blur.x); gl.uniform1f(U.uPhase, phase); gl.uniform1f(U.uFill, fill.x); gl.uniform1f(U.uSpeak, speak.x);
      gl.uniform3f(U.uBands, bands[0], bands[1], bands[2]); gl.uniform3fv(U.uGaze, gaze); gl.uniform3fv(U.uLight, light);
      frameTo(gaze, rotM); gl.uniformMatrix3fv(U.uRot, false, rotM);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function frame(now) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      var dt = prev ? Math.min(1 / 30, Math.max(0, (now - prev) / 1000)) : 0; prev = now;
      if (!onScreen || document.hidden) return;
      step(dt); draw();
    }
    step(0); draw();
    raf = requestAnimationFrame(frame);

    api = {
      set: function (s) { if (STATES[s]) { state = s; if (s === 'listening' && o.mic) startMic(); if (s !== 'listening') stopMic(); showUI(); } return api; },
      tone: function (n) { if (TONES[n]) { tone = n; want = TONES[n]; showUI(); } return api; },
      level: function (v) { extLevel = v == null ? null : +v; return api; },
      pulse: function () { key(); return api; },
      lookAt: function (x, y) {
        if (x == null) { look = null; return api; }
        var r = host.getBoundingClientRect(); look = [x - r.left, y - r.top]; return api;
      },
      follow: function (el) {
        if (followEl) { followEl.removeEventListener('input', onInput); followEl.removeEventListener('focus', onFocus); followEl.removeEventListener('blur', onBlur); followEl.removeEventListener('keyup', readCaret); followEl.removeEventListener('click', readCaret); }
        followEl = el || null; focused = !!(followEl && document.activeElement === followEl);
        if (followEl) { followEl.addEventListener('input', onInput); followEl.addEventListener('focus', onFocus); followEl.addEventListener('blur', onBlur); followEl.addEventListener('keyup', readCaret); followEl.addEventListener('click', readCaret); }
        return api;
      },
      get state() { return state; },
      get toneName() { return tone; },
      destroy: function () {
        dead = true; cancelAnimationFrame(raf); api.follow(null); stopMic();
        if (ro) ro.disconnect(); else removeEventListener('resize', size);
        if (io) io.disconnect();
        var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        canvas.remove(); if (ui) ui.remove(); host.classList.remove('orb'); host.removeAttribute('data-orb-tone');
      }
    };
    if (o.follow) api.follow(typeof o.follow === 'string' ? document.querySelector(o.follow) : o.follow);
    if (o.level != null) api.level(o.level);
    api.set(state);
    return api;
  }

  orb.tones = Object.keys(TONES);
  orb.states = Object.keys(STATES);
  window.orb = orb;
})();
