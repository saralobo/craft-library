// Tumbler · Sara Lobo Library
// A password field whose strength meter is a pin tumbler lock, drawn in section. Typing slides a key into the lock;
// every rule the password meets cuts the key a little deeper under one pin, until that pin's gap sits on the shear
// line. When every pin is set, the key turns the plug a quarter turn, the pins show their ends and the lock clicks open.
// Break a rule and the plug turns back first, then that pin drops: the lock never does what a real one couldn't.
// Markup (styled by tumbler.css), built by tumbler(host, options):
//   <div class="tmb">
//     <label class="tmb-label">Create a password</label>
//     <input class="tmb-input" type="password" autocomplete="new-password">
//     <div class="tmb-lock"><canvas class="tmb-canvas" aria-hidden="true"></canvas></div>
//     <ul class="tmb-rules"><li>8+ chars</li><li>A–Z</li><li>0–9</li><li>#?!</li></ul>
//     <span class="tmb-live" aria-live="polite"></span>
//   </div>
// tumbler(host, options) returns { input, value, open, set(value), type(text), destroy }. options: { label,
// placeholder, rules: [{ label, name (what a screen reader
// hears, optional), test(value) → true | false | 0–1 }] (2 to 6), sound (false: silent), onChange(value,
// open), onOpen(), onClose() }. A rule that returns a number between 0 and 1 lifts its pin part of the way.
// Every motion is a spring stepped at 240 Hz on the frame's real time, so any of them can be caught mid-way.
(function () {
  var reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var RULES = [
    { label: '8+ chars', name: 'At least 8 characters', test: function (s) { return Math.min(s.length / 8, 1); } },
    { label: 'A–Z', name: 'An uppercase letter', test: function (s) { return /[A-Z]/.test(s); } },
    { label: '0–9', name: 'A number', test: function (s) { return /[0-9]/.test(s); } },
    { label: '#?!', name: 'A symbol', test: function (s) { return /[^A-Za-z0-9\s]/.test(s); } }
  ];
  var LABELS = { label: 'Create a password', placeholder: 'At least 8 characters', open: 'Strong password. The lock is open.', closed: 'The lock closed again.' };

  // ---- the lock's geometry, in CSS px on a 120px tall canvas. The housing starts X0 from the left (the key's bow sits
  // before it) and ends X1 from the right. S is the shear line, the plug's top; the plug is a cylinder of radius R.
  var X0 = 68, X1 = 24, H = 120;
  var TOP = 8, S = 58, R = 22, AX = S + R, BOT = S + 2 * R + 8;
  var SEAT = S + 32;                       // where a key pin's tip rests with no cut under it
  var KEY_PINS = [20, 14, 24, 17, 22, 16]; // each chamber's key pin length: its bitting. Lift needed = SEAT - S - length
  var DRIVER = 20, PIN_W = 11, HOLE_W = 15;
  var TURN = Math.PI / 2;

  // springs: [stiffness, damping]. Critical damping is 2√k; under it the spring overshoots a little
  var PIN = [620, 34], PIN_DOWN = [420, 30], KEY_IN = [300, 30], PLUG = [42, 9], PLUG_BACK = [80, 15], JOLT = [900, 26], GLINT = [70, 17];
  if (reduce.matches) { PIN = PIN_DOWN = [700, 53]; KEY_IN = [600, 49]; PLUG = PLUG_BACK = [260, 33]; }
  function spring(x, kc) { return { x: x, v: 0, t: x, k: kc[0], c: kc[1] }; }
  function setKC(s, kc) { s.k = kc[0]; s.c = kc[1]; }
  function step(s, dt) {
    var n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (var i = 0; i < n; i++) { s.v += (-s.k * (s.x - s.t) - s.c * s.v) * h; s.x += s.v * h; }
  }
  function still(s, e) { return Math.abs(s.x - s.t) < (e || .05) && Math.abs(s.v) < (e || .05) * 8; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ---- sound: made here, no files. A pin setting is a faint tick; the plug reaching its stop is a two-part metal click
  var audio = null;
  function ac() {
    if (audio) return audio.state === 'suspended' ? (audio.resume(), audio) : audio;
    var G = typeof globalThis !== 'undefined' ? globalThis : self, C = G.AudioContext || G.webkitAudioContext;
    try { audio = C ? new C() : null; } catch (e) { audio = null; }
    return audio;
  }
  function burst(a, at, freq, q, gain, decay) {
    var len = Math.ceil(a.sampleRate * (decay * 4)), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (a.sampleRate * decay));
    var src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q; g.gain.value = gain;
    src.connect(bp); bp.connect(g); g.connect(a.destination); src.start(at);
  }
  function thunk(a, at, gain) {
    var o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(210, at); o.frequency.exponentialRampToValueAtTime(70, at + .07);
    g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(.0001, at + .09);
    o.connect(g); g.connect(a.destination); o.start(at); o.stop(at + .1);
  }
  function tick() { var a = ac(); if (a) burst(a, a.currentTime, 5200, 9, .05, .006); }
  function click(open) {
    var a = ac(); if (!a) return;
    var t = a.currentTime;
    burst(a, t, open ? 2900 : 2400, 6, open ? .22 : .12, .009);
    thunk(a, t, open ? .12 : .07);
    if (open) burst(a, t + .048, 4300, 8, .1, .006);
  }

  // ---- colours: graphite housing cut in section (hatched), a steel plug, steel driver pins, brass key pins and a
  // nickel key. Brass is the one warm note: it marks the parts the password moves
  var C = {
    face: '#1b1c1f', edge: 'rgba(255,255,255,.07)', hatch: 'rgba(255,255,255,.05)', hole: '#0a0a0b',
    plug: ['#17181a', '#2c2d31', '#3b3c41', '#25262a', '#121315'],
    steel: ['#55585d', '#d8dbe0', '#8a8d93', '#45484d'],
    brass: ['#6e5120', '#f2d28c', '#b48a3e', '#5d441a'], brassEnd: '#e2bd6e',
    nickel: ['#9a9da3', '#e6e8eb', '#b4b7bc', '#7d8086'], coil: '#8f9298', line: 'rgba(255,255,255,.8)'
  };
  function grad(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(i / (stops.length - 1), stops[i]);
    return g;
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function tumbler(host, o) {
    o = o || {};
    var rules = (o.rules && o.rules.length >= 2 ? o.rules : RULES).slice(0, 6), n = rules.length;
    var words = {}; for (var k in LABELS) words[k] = LABELS[k];
    if (o.label) words.label = o.label;
    if (o.placeholder != null) words.placeholder = o.placeholder;
    var sound = o.sound !== false;

    var id = 'tmb-' + Math.random().toString(36).slice(2, 8);
    host.innerHTML = '<div class="tmb"><label class="tmb-label" for="' + id + '"></label>' +
      '<input class="tmb-input" id="' + id + '" type="password" autocomplete="new-password" spellcheck="false" aria-describedby="' + id + '-r">' +
      '<div class="tmb-lock"><canvas class="tmb-canvas" aria-hidden="true"></canvas></div>' +
      '<ul class="tmb-rules" id="' + id + '-r"></ul><span class="tmb-live" aria-live="polite"></span></div>';
    var root = host.firstChild, input = root.querySelector('.tmb-input'), cv = root.querySelector('.tmb-canvas');
    var list = root.querySelector('.tmb-rules'), live = root.querySelector('.tmb-live'), ctx = cv.getContext('2d');
    root.querySelector('.tmb-label').textContent = words.label;
    input.placeholder = words.placeholder;
    root.style.setProperty('--tmb-x0', X0 + 'px'); root.style.setProperty('--tmb-x1', X1 + 'px');
    // each rule shows its short label; a screen reader hears its name, when it has one
    var items = rules.map(function (r) {
      var li = document.createElement('li'), seen = document.createElement('span');
      seen.textContent = r.label; li.appendChild(seen);
      if (r.name) { seen.setAttribute('aria-hidden', 'true'); var sr = document.createElement('span'); sr.className = 'tmb-live'; sr.textContent = r.name; li.appendChild(sr); }
      list.appendChild(li); return li;
    });

    var W = 360, dpr = 1, pins = [], cx = [];
    // each chamber: its key pin, how far that pin must rise, and the spring that lifts it (the pin and the driver above
    // it move as one: the driver's spring keeps them touching)
    for (var i = 0; i < n; i++) {
      var len = KEY_PINS[i % KEY_PINS.length];
      pins.push({ len: len, need: SEAT - S - len, p: 0, lift: spring(0, PIN), set: false, b: 0, phase: i * 1.7 });
    }
    var key = spring(-1, KEY_IN);              // 0: all the way in; -1: out of sight to the left
    var plug = spring(0, PLUG);                // the plug's turn, 0 to a quarter turn, against a stop at each end
    var jolt = spring(0, JOLT);                // the whole lock's small kick at the click
    var glint = spring(-.2, GLINT), glow = 0;  // a light that runs along the shear line once it opens
    var open = false, wantOpen = false, armed = 0, value = '', time = 0, raf = 0, last = 0, seen = true, gone = false;

    function layout() {
      var r = cv.getBoundingClientRect();
      W = Math.max(240, Math.round(r.width) || 360);
      dpr = Math.min((typeof devicePixelRatio === 'number' ? devicePixelRatio : 1), 3);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var span = W - X0 - X1;
      cx = pins.map(function (_, i) { return X0 + (i + .5) * span / n; });
      draw();
    }

    // ---- reading the password: each rule gives its pin a target between 0 and 1
    function read(v, typed) {
      var was = value; value = v;
      key.t = v.length ? 0 : -1;
      pins.forEach(function (p, i) {
        var r = rules[i].test(v); p.p = r === true ? 1 : r === false || r == null ? 0 : clamp(+r || 0, 0, 1);
        // a keystroke knocks the pins that aren't set: the key's cuts riding under them
        if (typed && !reduce.matches && p.p < 1) p.lift.v += (v.length > was.length ? 26 : -18) * (.6 + Math.random() * .8);
      });
      if (typed && !reduce.matches && v.length !== was.length && v.length && was.length) key.v += v.length > was.length ? .07 : -.07;
      if (typed !== null && o.onChange) o.onChange(v, open);
      wake();
    }

    function settled() { return pins.every(function (p) { return p.p >= 1 && still(p.lift, .08); }); }

    function update(dt) {
      time += dt;
      var turned = plug.x > .02;
      pins.forEach(function (p, i) {
        // a pin can only move while the plug is home: turned, the plug's body holds the drivers up
        if (!turned) {
          var t = p.need * p.p;
          setKC(p.lift, t < p.lift.t - .1 ? PIN_DOWN : PIN);
          p.lift.t = t;
        }
        step(p.lift, dt);
        if (turned) { p.lift.x = p.lift.t; p.lift.v = 0; }
        var isSet = p.p >= 1 && Math.abs(p.lift.x - p.need) < .7 && Math.abs(p.lift.v) < 20;
        if (isSet !== p.set) {
          p.set = isSet; items[i].classList.toggle('is-set', isSet);
          if (isSet && sound && !reduce.matches) tick();
        }
      });
      step(key, dt);

      // all set and resting: after a breath, the key turns the plug. A rule broken: the plug turns back first
      var all = pins.every(function (p) { return p.p >= 1; });
      if (all && !wantOpen && settled()) { armed += dt; if (armed > .14) { wantOpen = true; setKC(plug, PLUG); plug.t = TURN + .35; } }
      if (!all) { armed = 0; if (wantOpen) { wantOpen = false; setKC(plug, PLUG_BACK); plug.t = -.12; } }
      step(plug, dt);
      // the stops: the plug hits them and bounces back a little, and that is the click
      if (plug.x >= TURN) {
        plug.x = TURN;
        if (plug.v > 0) { if (!open) opened(plug.v); plug.v = -plug.v * .18; plug.t = TURN; }
      } else if (plug.x <= 0) {
        plug.x = 0;
        if (plug.v < 0) { if (open) closed(); plug.v = -plug.v * .12; plug.t = 0; }
      }
      step(jolt, dt); step(glint, dt);
      glow += ((open ? 1 : 0) - glow) * Math.min(1, dt * 6);
    }

    function opened(speed) {
      open = true;
      if (!reduce.matches) { jolt.v += Math.min(60, speed * 14); glint.x = -.2; glint.v = 0; glint.t = 1.25; }
      if (sound) click(true);
      if (navigator.vibrate && !reduce.matches) try { navigator.vibrate(8); } catch (e) {}
      live.textContent = words.open;
      if (o.onChange) o.onChange(value, true);
      if (o.onOpen) o.onOpen();
    }
    function closed() {
      open = false;
      if (sound) click(false);
      live.textContent = words.closed;
      if (o.onChange) o.onChange(value, false);
      if (o.onClose) o.onClose();
    }

    // ---- drawing
    function draw() {
      // a pin that isn't set floats on its spring: it breathes, with two slow sines and less than half a pixel
      pins.forEach(function (p) {
        p.b = reduce.matches || p.set || plug.x > .02 ? 0 : (Math.sin(time * 2 * Math.PI / 2.6 + p.phase) * .25 + Math.sin(time * 2 * Math.PI / 4.3 + p.phase) * .15) * (1 - p.p * .5);
      });
      var c = ctx, th = plug.x, co = Math.cos(th), si = Math.sin(th), right = W - X1, plugR = right - 10;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      c.save();
      c.translate(0, jolt.x * .6);

      // the housing, cut in section: a face with fine hatching, holes for the chambers and the bore for the plug
      rr(c, X0, TOP - 2, right - X0, BOT - TOP + 2, 12);
      c.fillStyle = C.face; c.fill();
      c.save(); c.clip();
      c.beginPath();
      rr(c, X0, TOP - 2, right - X0, BOT - TOP + 2, 12);
      c.rect(X0 - 1, S, plugR - X0 + 1, 2 * R);
      cx.forEach(function (x) { c.rect(x - HOLE_W / 2, TOP + 4, HOLE_W, S - TOP - 4); });
      c.clip('evenodd');
      c.strokeStyle = C.hatch; c.lineWidth = 1;
      c.beginPath();
      for (var hx = X0 - H; hx < right + H; hx += 5) { c.moveTo(hx, BOT); c.lineTo(hx + BOT, 0); }
      c.stroke();
      c.restore();
      c.lineWidth = 1; c.strokeStyle = C.edge;
      rr(c, X0 + .5, TOP - 1.5, right - X0 - 1, BOT - TOP + 1, 11.5); c.stroke();

      // the chambers in the housing, above the shear line
      cx.forEach(function (x) {
        c.fillStyle = C.hole; c.fillRect(x - HOLE_W / 2, TOP + 4, HOLE_W, S - TOP - 4);
      });

      // the plug: a steel cylinder. Its faint lengthwise lines turn with it, so the turn reads even between the pins
      c.fillStyle = grad(c, 0, S, 0, S + 2 * R, C.plug);
      c.fillRect(X0, S, plugR - X0, 2 * R);
      // (the clip also keeps the room left of the housing, where the key's bow sits)
      c.save();
      c.beginPath(); c.rect(X0, S, plugR - X0, 2 * R); c.rect(0, 0, X0, H); c.clip();
      for (var a = 0; a < 12; a++) {
        var ang = a * Math.PI / 6 + th, z = Math.sin(ang);
        if (z <= .05) continue;
        var ly = AX - R * Math.cos(ang);
        c.strokeStyle = 'rgba(255,255,255,' + (.06 * z).toFixed(3) + ')';
        c.beginPath(); c.moveTo(X0, ly); c.lineTo(plugR, ly); c.stroke();
      }

      // what turns with the plug, squashed toward its axis by the turn: the lower holes, the key pins and the key
      c.save();
      c.translate(0, AX); c.scale(1, Math.max(co, .001)); c.translate(0, -AX);
      var kx = key.x * (W + 40);
      pins.forEach(function (p, i) {
        var x = cx[i];
        c.fillStyle = C.hole; c.fillRect(x - HOLE_W / 2, S, HOLE_W, SEAT - S + 2);
      });
      drawKey(c, kx);
      pins.forEach(function (p, i) {
        var x = cx[i], top = SEAT - p.len - p.lift.x - p.b;
        drawPin(c, x, top, p.len, C.brass, true);
      });
      c.restore();

      // turned toward us, the key shows its edge, and each hole and pin its round end
      if (si > .01) {
        if (key.x > -.5) {
          c.fillStyle = grad(c, 0, AX - 3, 0, AX + 3, C.nickel);
          var ey = AX + (SEAT + 4 - AX) * co, by = AX + (SEAT - 4 - AX) * co;   // the blade's and the bow's middles
          c.fillRect(X0 - 16 + kx, ey - 1.4 * si, plugR - 6 - (X0 - 16), 2.8 * si);
          rr(c, X0 - 47 + kx, by - 2.5 * si, 40, 5 * si, 2.5 * si); c.fill();
        }
        pins.forEach(function (p, i) {
          var x = cx[i], top = AX + (SEAT - p.len - p.lift.x - p.b - AX) * co;
          c.fillStyle = C.hole;
          c.beginPath(); c.ellipse(x, AX + (S - AX) * co, HOLE_W / 2, HOLE_W / 2 * si, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = C.brassEnd;
          c.beginPath(); c.ellipse(x, top, PIN_W / 2, PIN_W / 2 * si, 0, 0, Math.PI * 2); c.fill();
          c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .75; c.stroke();
        });
      }
      c.restore();
      // the shear line: the gap between the plug and the housing
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(X0, S - .5, plugR - X0, 1);
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(X0, S + 2 * R - .5, plugR - X0, 1);

      // the drivers and their springs, in the housing. A driver rests on its key pin; once the plug turns it rests on
      // the plug. They breathe a little, as springs do
      pins.forEach(function (p, i) {
        var x = cx[i], keyTop = SEAT - p.len - p.lift.x - p.b;
        var bottom = th > .02 ? Math.min(keyTop, S) : keyTop, dTop = bottom - DRIVER;
        drawCoil(c, x, TOP + 5, dTop - 1);
        drawPin(c, x, dTop, bottom - dTop, C.steel, false);
        // a set pin: its gap sits on the shear line, and the gap catches the light
        if (p.set) {
          c.fillStyle = 'rgba(255,240,205,' + (.55 + .25 * glow).toFixed(3) + ')';
          c.fillRect(x - HOLE_W / 2 - 3, S - .5, HOLE_W + 6, 1);
        }
      });

      // opened: a light runs once along the shear line
      if (glint.x > -.2 && glint.x < 1.2) {
        var gx = X0 + glint.x * (plugR - X0), g = c.createLinearGradient(gx - 60, 0, gx + 60, 0);
        g.addColorStop(0, 'rgba(255,236,190,0)'); g.addColorStop(.5, 'rgba(255,236,190,.95)'); g.addColorStop(1, 'rgba(255,236,190,0)');
        c.fillStyle = g; c.fillRect(Math.max(X0, gx - 60), S - 1, Math.min(120, plugR - Math.max(X0, gx - 60)), 2);
      }
      if (glow > .01) {
        c.fillStyle = 'rgba(255,236,190,' + (.22 * glow).toFixed(3) + ')';
        c.fillRect(X0, S - .5, plugR - X0, 1);
      }
      c.restore();
    }

    // a pin: a small cylinder lit from the left. Key pins have a chamfered tip at the bottom, where the key rides
    function drawPin(c, x, y, h, stops, tip) {
      if (h <= 0) return;
      var l = x - PIN_W / 2;
      c.fillStyle = grad(c, l, 0, l + PIN_W, 0, stops);
      c.beginPath();
      if (tip) {
        c.moveTo(l + 1.5, y); c.lineTo(l + PIN_W - 1.5, y); c.quadraticCurveTo(l + PIN_W, y, l + PIN_W, y + 1.5);
        c.lineTo(l + PIN_W, y + h - 3.5); c.lineTo(x + 1.6, y + h); c.lineTo(x - 1.6, y + h); c.lineTo(l, y + h - 3.5);
        c.lineTo(l, y + 1.5); c.quadraticCurveTo(l, y, l + 1.5, y);
      } else {
        rr(c, l, y, PIN_W, h, 2);
      }
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(l + 1.5, y + .5, PIN_W - 3, .75);
    }

    // a coil spring between the top of the chamber and the driver, drawn as a zigzag that squeezes as the driver rises
    function drawCoil(c, x, y0, y1) {
      var turns = 7, h = y1 - y0, wv = 4.4;
      if (h < 2) return;
      c.strokeStyle = C.coil; c.lineWidth = 1.2; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(x, y0);
      for (var i = 0; i < turns * 2; i++) c.lineTo(x + (i % 2 ? -wv : wv), y0 + h * (i + .5) / (turns * 2));
      c.lineTo(x, y1); c.stroke();
    }

    // the key: a nickel blade whose top edge is cut to the pins' heights, and a round bow outside the lock. kx moves it
    function drawKey(c, kx) {
      if (key.x < -.98) return;
      var bottom = SEAT + 8, spine = SEAT, plugR = W - X1 - 10, tipX = plugR - 6 + kx, bowX = X0 - 30 + kx;
      c.save();
      c.beginPath(); c.rect(0, 0, plugR, H); c.clip();
      c.fillStyle = grad(c, 0, S + 6, 0, bottom, C.nickel);
      c.beginPath();
      c.moveTo(X0 - 16 + kx, bottom); c.lineTo(X0 - 16 + kx, spine + 2);
      var pts = [];
      pins.forEach(function (p, i) { var x = cx[i] + kx, y = SEAT - p.lift.x - p.b; pts.push([x - 3, y], [x + 3, y]); });
      // the cuts: a V under each pin, flat where the pin sits and at 45° on each side, the way a key is cut
      for (var x = X0 - 14 + kx; x < tipX - 8; x += 1) {
        var y = spine;
        for (var i = 0; i < pts.length; i += 2) {
          var px = (pts[i][0] + pts[i + 1][0]) / 2, d = Math.abs(x - px) - 3;
          y = Math.min(y, pts[i][1] + Math.max(0, d));
        }
        c.lineTo(x, y);
      }
      c.lineTo(tipX - 8, spine); c.lineTo(tipX, spine + 4); c.lineTo(tipX - 3, bottom); c.closePath();
      c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X0 - 16 + kx, bottom - 3.5, tipX - (X0 - 16 + kx) - 4, 1);   // the groove
      c.restore();
      // the bow, outside the housing
      var by = SEAT - 4;
      c.fillStyle = grad(c, 0, by - 18, 0, by + 18, C.nickel);
      c.beginPath(); c.arc(bowX, by, 17, 0, Math.PI * 2); c.fill();
      rr(c, bowX + 10, by - 7, X0 - bowX - 6, 15, 3); c.fill();
      c.fillStyle = getBg();
      c.beginPath(); c.arc(bowX - 5, by, 4.5, 0, Math.PI * 2); c.fill();
    }
    function getBg() { return getComputedStyle(root).getPropertyValue('--tmb-bg').trim() || '#121214'; }

    // ---- the loop: it runs while the lock is on screen (the springs breathe at rest)
    function frame(now) {
      raf = 0;
      if (gone) return;
      var dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      update(dt); draw();
      if (seen) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && seen && !gone) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    input.addEventListener('input', function () { if (sound) ac(); read(input.value, true); });
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(layout) : null;
    if (ro) ro.observe(cv);
    var io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (en) {
      seen = en[en.length - 1].isIntersecting; if (seen) wake();
    }) : null;
    if (io) io.observe(root);
    layout(); read('', null);

    // type(text): types it out a key at a time, as a person would (for demos and recordings)
    var typing = 0;
    function type(text, gap) {
      clearTimeout(typing);
      var i = 0;
      (function next() {
        if (i > text.length) return;
        input.value = text.slice(0, i++); read(input.value, true);
        typing = setTimeout(next, (gap || 170) * (.7 + Math.random() * .6));
      })();
    }

    return {
      input: input,
      get value() { return value; },
      get open() { return open; },
      set: function (v) { clearTimeout(typing); input.value = v || ''; read(input.value, false); },
      type: type,
      destroy: function () { gone = true; clearTimeout(typing); if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); host.innerHTML = ''; }
    };
  }

  window.tumbler = tumbler;
})();
