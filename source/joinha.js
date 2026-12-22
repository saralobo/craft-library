// Joinha · Sara Lobo Library
// A thumbs up and a thumbs down, drawn in the manner of SF Symbols (from scratch: Apple's licence keeps its own
// symbols in apps for its platforms). Nothing here is a recorded animation: every frame is simulated.
//   up   · a tap and the thumb leaves the ground on its own speed while a ring of dots opens from its middle; it leans
//          back in the air and comes down upright onto a contact spring (silicone: it gives a little, sends back about
//          a fifth with one small hop, and the tip of the thumb lands a moment after its base). Hold to charge: the
//          longer the press, the deeper it crouches and trembles, and the higher the jump and the wider the ring.
//   down · no party: it fills, sinks a little and nods forward from the wrist, then comes back slowly.
// A second tap clears it; choosing one clears the other. A tap in the middle of a motion adds to it.
// Markup (styled by joinha.css):   <div class="joinha"></div>
// Every .joinha on the page is filled as the page loads (data-value="up|down", data-label-up, data-label-down,
// aria-label on it are read). For one added later, call joinha(el, options), which returns
// { set(value, animate), play(value), value(), destroy() }. Options: value ('up', 'down' or null), labels { up, down },
// label (the group's name), onchange(value). Each choice also fires a "joinhachange" event (detail.value) on the element.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // the drawing, on a 32 grid: one continuous outline with four finger pads, and the cuff apart
  var HAND = 'M12 27.8H22.9A1.7 1.7 0 0 0 22.9 24.4H23.9A1.75 1.75 0 0 0 23.9 20.9H24.6A1.75 1.75 0 0 0 24.6 17.4H25A1.9 1.9 0 0 0 25 13.6H20.2C18.6 13.6 17.9 12.6 18 11L18.3 7.6A3 3 0 0 0 12.4 6.9C12.2 8.6 11.6 10.9 10.6 12.3C10.1 13 9.8 13.6 9.8 14.4V25.6A2.2 2.2 0 0 0 12 27.8Z';
  var CUFF = 'M5 13.2H6.2A1.8 1.8 0 0 1 8 15V26A1.8 1.8 0 0 1 6.2 27.8H5A1.8 1.8 0 0 1 3.2 26V15A1.8 1.8 0 0 1 5 13.2Z';
  var BASE = 27.8, SPAN = 23.6, CX = 15.05, G = 360, V0 = 120;
  // silicone: how stiff the ground contact is (k), how much it loses (z), how far the squash shows (vis), how the
  // thumb's tip follows the base (jf, jz) and how far it leans back in the air (tilt, degrees)
  var MAT = { k: 1500, z: .42, vis: 1.5, jf: 7, jz: .32, tilt: 12 };
  var uid = 0, HP = null, CP = null;

  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  // the outline, sampled into points once: each frame those points are moved by the springs
  function points() {
    if (HP) return;
    var m = el('svg', { width: '0', height: '0', 'aria-hidden': 'true' }); m.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    (document.body || document.documentElement).appendChild(m);
    function sample(d, n) { var p = el('path', { d: d }, m), L = p.getTotalLength(), pts = []; for (var i = 0; i < n; i++) { var q = p.getPointAtLength(L * i / n); pts.push([q.x, q.y]); } return pts; }
    HP = sample(HAND, 176); CP = sample(CUFF, 44); m.remove();
  }
  // the strain at a height h (0 at the base, 1 at the thumb's tip): the up thumb squashes on the ground and its tip lags;
  // the down thumb nods with two chained springs
  function strain(S, h) { return S.dir > 0 ? S.ec + (S.et - S.ec) * h * h : S.e1 * 4 * h * (1 - h) + S.e2 * h * (2 * h - 1); }
  function deform(pts, S, k) {
    var d = '';
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0], y = pts[i][1], h = clamp((BASE - y) / SPAN, 0, 1), E = strain(S, h);
      var yy = BASE - (BASE - y) * (1 + E), xx = CX + (x - CX) * (1 - .5 * E);
      if (k !== 1) { xx = CX + (xx - CX) * k; yy = 16.4 + (yy - 16.4) * k; }
      d += (i ? 'L' : 'M') + xx.toFixed(2) + ' ' + yy.toFixed(2);
    }
    return d + 'Z';
  }

  /* one thumb: its springs, its fill and its dots */
  function Body(btn, dir) {
    this.dir = dir; this.btn = btn; this.t = 0; this.events = []; this.parts = [];
    // up: height y (+ is down; past 0 it presses into the ground), speed v, the contact squash ec and the tip's lag et
    this.y = 0; this.v = 0; this.ec = 0; this.et = 0; this.vet = 0; this.launching = false; this.tL = 0; this.TL = 0; this.tilt = 0;
    this.pressA = 0; this.pressUntil = 0;
    // down: a soft squash (two chained springs), a sag and a nod
    this.e1 = 0; this.ve1 = 0; this.e2 = 0; this.ve2 = 0; this.jy = 0; this.vjy = 0; this.rot = 0; this.vrot = 0;
    this.fs = 0; this.vfs = 0; this.ft = 0; this.charging = false; this.charge = 0; this.c0 = 0; this.on = false; this.awake = false;
    var id = 'joinha' + (uid++), svg = el('svg', { class: 'joinha-svg', viewBox: '0 0 32 32', 'aria-hidden': 'true', focusable: 'false' });
    var f = el('filter', { id: id, x: '-60%', y: '-60%', width: '220%', height: '220%' }, el('defs', {}, svg));
    this.blur = el('feGaussianBlur', { stdDeviation: '0 0' }, f); this.smearUrl = 'url(#' + id + ')'; this.smearOn = false;
    this.dots = el('g', {}, svg); this.body = el('g', {}, svg);
    var flip = el('g', { transform: dir < 0 ? 'translate(.95 32) scale(1 -1)' : 'translate(.95 0)' }, this.body);
    this.fill = el('path', { class: 'joinha-fill' }, flip); this.out = el('path', { class: 'joinha-out' }, flip);
    var slot = document.createElement('span'); slot.className = 'joinha-slot'; slot.appendChild(svg); btn.appendChild(slot); this.slot = slot;
  }
  Body.prototype.at = function (dt, fn) { this.events.push({ t: this.t + dt, fn: fn }); wake(this); };
  Body.prototype.step = function (dt) {
    var S = this, M = MAT;
    S.t += dt;
    for (var i = S.events.length - 1; i >= 0; i--) if (S.t >= S.events[i].t) S.events.splice(i, 1)[0].fn();
    if (S.charging) S.charge = clamp((S.t - S.c0) / .75, 0, 1);
    var n = Math.max(1, Math.ceil(dt * 480)), h = dt / n, wf = 2 * Math.PI * 3.1;
    var k = M.k, c = 2 * M.z * Math.sqrt(k), wt = 2 * Math.PI * M.jf, wr = 2 * Math.PI * 2.4, ws = 2 * Math.PI * 3;
    for (var s = 0; s < n; s++) {
      var af = -wf * wf * (S.fs - S.ft) - 2 * .62 * wf * S.vfs; S.vfs += af * h; S.fs += S.vfs * h;
      if (S.dir > 0) {
        // gravity, a press while you hold, and the ground: a spring that pushes but never pulls (a hair of tolerance,
        // so it rests without chattering)
        var press = (S.charging ? S.charge * k * 3.2 : 0) + (S.t < S.pressUntil ? S.pressA : 0), a = G + press;
        if (S.y >= -.05 && !S.launching) a -= Math.max(0, G + k * S.y + c * S.v);
        S.v += a * h; S.y += S.v * h;
        if (S.launching && S.y < 0) S.launching = false;
        S.ec = S.y > 0 ? -M.vis * S.y / SPAN : 0;
        var at = -wt * wt * (S.et - S.ec) - 2 * M.jz * wt * S.vet; S.vet += at * h; S.et += S.vet * h;
      } else {
        var w1 = 2 * Math.PI * 4.8, w2 = 2 * Math.PI * 6, k1 = w1 * w1, k2 = w2 * w2, d1 = 2 * .42 * w1, d2 = 2 * .38 * w2, tg = S.charging ? -.1 * S.charge : 0;
        var a1 = -k1 * (S.e1 - tg) - d1 * S.ve1 + k2 * (S.e2 - S.e1) + d2 * (S.ve2 - S.ve1), a2 = -k2 * (S.e2 - S.e1) - d2 * (S.ve2 - S.ve1);
        S.ve1 += a1 * h; S.ve2 += a2 * h; S.e1 += S.ve1 * h; S.e2 += S.ve2 * h;
        var as = -ws * ws * S.jy - 2 * .85 * ws * S.vjy; S.vjy += as * h; S.jy += S.vjy * h;
        var ar = -wr * wr * S.rot - 2 * .7 * wr * S.vrot; S.vrot += ar * h; S.rot += S.vrot * h;
      }
    }
    if (S.charging && S.dir > 0) S.vet += (Math.random() - .5) * S.charge * 3;
    // the lean in the air: back, then upright, and already still when it lands (sin² has no speed at either end)
    if (S.dir > 0 && S.TL) { var p = (S.t - S.tL) / S.TL; S.tilt = p > 0 && p < 1 ? -M.tilt * Math.pow(Math.sin(Math.PI * p), 2) : 0; if (p >= 1) S.TL = 0; }
    for (var q = S.parts.length - 1; q >= 0; q--) { var P = S.parts[q]; P.age += dt; if (!P.step(P, dt)) { P.el.remove(); S.parts.splice(q, 1); } }
    var still = S.dir > 0
      ? Math.abs(S.y) + Math.abs(S.v) / 50 + Math.abs(S.et) + Math.abs(S.vet) / 20 < 2e-3
      : Math.abs(S.e1) + Math.abs(S.e2) + Math.abs(S.ve1) + Math.abs(S.ve2) + Math.abs(S.jy) + Math.abs(S.vjy) / 20 + Math.abs(S.rot) / 20 + Math.abs(S.vrot) / 40 < 2e-3;
    if (still && !S.charging && !S.events.length && !S.parts.length && !S.TL && S.t >= S.pressUntil && Math.abs(S.fs - S.ft) < 1e-3 && Math.abs(S.vfs) < 1e-3) {
      S.y = S.v = S.ec = S.et = S.vet = S.e1 = S.e2 = S.ve1 = S.ve2 = S.jy = S.vjy = S.rot = S.vrot = 0; S.fs = S.ft; S.awake = false;
    }
  };
  Body.prototype.render = function () {
    var S = this, kf = .45 + .55 * S.fs, tr;
    S.out.setAttribute('d', deform(HP, S, 1) + deform(CP, S, 1));
    S.fill.setAttribute('d', deform(HP, S, kf) + deform(CP, S, kf));
    S.fill.style.opacity = clamp(S.fs * 4, 0, 1).toFixed(3);
    if (S.dir > 0) tr = 'translate(0 ' + Math.min(0, S.y).toFixed(2) + ')' + (S.tilt ? ' rotate(' + S.tilt.toFixed(2) + ' 16 21)' : '');
    else tr = 'translate(0 ' + S.jy.toFixed(2) + ')' + (S.rot ? ' rotate(' + S.rot.toFixed(2) + ' 16 6)' : '');
    S.body.setAttribute('transform', tr);
    // a motion blur along the jump, only while it is fast
    var smear = S.dir > 0 && S.y < 0 ? clamp(Math.abs(S.v) * .009 - .25, 0, 1.4) : 0;
    if (smear > .02) { S.blur.setAttribute('stdDeviation', '0 ' + smear.toFixed(2)); if (!S.smearOn) { S.body.setAttribute('filter', S.smearUrl); S.smearOn = true; } }
    else if (S.smearOn) { S.body.removeAttribute('filter'); S.smearOn = false; }
    for (var i = 0; i < S.parts.length; i++) S.parts[i].draw(S.parts[i]);
  };
  // the ring: dots leave the middle of the hand the moment you let go, stretch along their flight and shrink away.
  // Small icons get bigger dots, so they still read (1× at 64px, up to 1.9× at 22px and under)
  Body.prototype.ring = function (k) {
    var S = this, n = 10 + Math.round(2 * k), off = rnd(0, 360), y0 = Math.min(0, S.y);
    var size = S.slot.getBoundingClientRect().width || 24, ds = clamp(Math.pow(64 / size, .6), 1, 1.9);
    for (var i = 0; i < n; i++) {
      var a = (off + 360 * i / n) * Math.PI / 180, sp = (i % 2 ? 58 : 74) * (.85 + .35 * k);
      S.dot(16 + Math.cos(a) * 9, 16.5 + Math.sin(a) * 9 + y0, Math.cos(a) * sp, Math.sin(a) * sp, (i % 2 ? .9 : 1.3) * ds);
    }
  };
  Body.prototype.dot = function (x, y, vx, vy, r) {
    var S = this, P = { x: x, y: y, vx: vx, vy: vy, r: r, age: 0, life: .58, el: el('ellipse', { class: 'joinha-dot', rx: '0', ry: '0' }, S.dots) };
    P.step = function (P, dt) { var dr = Math.exp(-6 * dt); P.vx *= dr; P.vy *= dr; P.x += P.vx * dt; P.y += P.vy * dt; return P.age < P.life; };
    P.draw = function (P) {
      var t = P.age / P.life, sp = Math.hypot(P.vx, P.vy), st = Math.min(1.1, sp / 95), rr = P.r * (1 - .45 * t);
      var o = t < .55 ? 1 : 1 - (t - .55) / .45, ang = Math.atan2(P.vy, P.vx) * 180 / Math.PI;
      P.el.setAttribute('rx', (rr * (1 + st)).toFixed(3)); P.el.setAttribute('ry', (rr * (1 - .3 * st)).toFixed(3));
      P.el.setAttribute('transform', 'translate(' + P.x.toFixed(2) + ' ' + P.y.toFixed(2) + ') rotate(' + ang.toFixed(1) + ')');
      P.el.style.opacity = clamp(o, 0, 1).toFixed(3);
    };
    S.parts.push(P);
  };
  Body.prototype.react = function (k) {
    var S = this; S.on = true; S.ft = 1;
    if (reduce.matches) { wake(S); return; }
    if (S.dir < 0) {
      // it bows its head: sinks a little and tips forward from the wrist, then comes back slowly
      var I = .75 + .35 * k; S.vjy += 105 * I; S.vrot += 210 * I; S.ve1 -= 1.4 * I; wake(S); return;
    }
    S.ring(k);
    // a short press into the ground (the crouch), then it leaves on its own speed
    S.pressA = MAT.k * 2.2 * (.7 + .5 * k); S.pressUntil = S.t + .09;
    S.at(.09, function () {
      S.pressUntil = 0;
      var V = V0 * (.78 + .42 * k), y0 = Math.max(0, S.y);
      S.v = -V; S.launching = true;
      S.tL = S.t; S.TL = (V + Math.sqrt(Math.max(0, V * V - 2 * G * y0))) / G;
    });
    wake(S);
  };
  Body.prototype.clear = function () { var S = this; S.on = false; S.ft = 0; if (!reduce.matches) { if (S.dir > 0) S.vet -= .6; else S.ve1 -= 1.2; } wake(S); };
  Body.prototype.still = function (on) {
    var S = this;
    S.parts.forEach(function (P) { P.el.remove(); }); S.parts = []; S.events = [];
    S.y = S.v = S.ec = S.et = S.vet = S.tilt = S.TL = S.pressA = S.pressUntil = 0; S.launching = false; S.charging = false;
    S.e1 = S.ve1 = S.e2 = S.ve2 = S.jy = S.vjy = S.rot = S.vrot = S.vfs = 0;
    S.on = !!on; S.ft = S.fs = on ? 1 : 0; wake(S);
  };

  /* one loop for every thumb that is moving; it sleeps when they all rest */
  var awake = [], running = false, last = 0;
  function wake(S) { if (awake.indexOf(S) < 0) awake.push(S); S.awake = true; if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  function loop(now) {
    var dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000)); last = now;
    for (var i = awake.length - 1; i >= 0; i--) { var S = awake[i]; S.step(dt); S.render(); if (!S.awake) awake.splice(i, 1); }
    if (awake.length) requestAnimationFrame(loop); else running = false;
  }

  function joinha(root, o) {
    if (root.__joinha) return root.__joinha;
    o = o || {}; points();
    var labels = o.labels || {};
    root.classList.add('joinha');
    root.setAttribute('role', 'group');
    if (o.label || !root.hasAttribute('aria-label')) root.setAttribute('aria-label', o.label || root.getAttribute('aria-label') || 'Rate');
    root.textContent = '';
    var B = {}, value = null;
    [['up', 1, labels.up || 'Like'], ['down', -1, labels.down || 'Dislike']].forEach(function (d) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'joinha-btn'; btn.dataset.joinha = d[0];
      btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', d[2]);
      root.appendChild(btn);
      B[d[0]] = new Body(btn, d[1]);
    });
    function show() { ['up', 'down'].forEach(function (v) { B[v].btn.setAttribute('aria-pressed', value === v ? 'true' : 'false'); }); }
    function tell() {
      if (o.onchange) o.onchange(value);
      root.dispatchEvent(new CustomEvent('joinhachange', { bubbles: true, detail: { value: value } }));
    }
    // choose v as a tap would: k is the charge (0 a quick tap, 1 a full hold). A quick tap on the chosen one clears it
    function choose(v, k, held) {
      if (value === v && !held) { B[v].clear(); value = null; show(); return; }
      var other = v === 'up' ? 'down' : 'up';
      if (value === other) B[other].clear();
      value = v; B[v].react(k); show();
    }
    var off = [];
    ['up', 'down'].forEach(function (v) {
      var S = B[v], btn = S.btn, at = 0;
      function press() { S.charging = true; S.c0 = S.t; S.charge = 0; at = performance.now(); wake(S); }
      function release() {
        if (!S.charging) return;
        var held = performance.now() - at > 170, k = held ? S.charge : .35;
        S.charging = false; choose(v, k, held); tell();
      }
      function down(e) { if (e.button) return; try { btn.setPointerCapture(e.pointerId); } catch (_) {} press(); }
      function key(e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } }
      function keyup(e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } }
      function menu(e) { e.preventDefault(); }
      btn.addEventListener('pointerdown', down); btn.addEventListener('pointerup', release); btn.addEventListener('pointercancel', release);
      btn.addEventListener('keydown', key); btn.addEventListener('keyup', keyup); btn.addEventListener('contextmenu', menu);
      off.push(function () { btn.removeEventListener('pointerdown', down); btn.removeEventListener('pointerup', release); btn.removeEventListener('pointercancel', release); btn.removeEventListener('keydown', key); btn.removeEventListener('keyup', keyup); btn.removeEventListener('contextmenu', menu); });
    });
    function set(v, animate) {
      v = v === 'up' || v === 'down' ? v : null;
      if (animate) { if (v) choose(v, .5, true); else if (value) { B[value].clear(); value = null; show(); } return; }
      value = v; B.up.still(v === 'up'); B.down.still(v === 'down'); show();
    }
    set(o.value);
    var api = {
      set: set,
      // the reaction again, as a tap would play it (from rest, so it can be shown on a loop)
      play: function (v) { v = v === 'down' ? 'down' : 'up'; set(null); choose(v, .5, true); },
      value: function () { return value; },
      destroy: function () {
        off.forEach(function (f) { f(); });
        ['up', 'down'].forEach(function (v) { var S = B[v], i = awake.indexOf(S); if (i >= 0) awake.splice(i, 1); });
        root.textContent = ''; root.__joinha = null;
      }
    };
    return (root.__joinha = api);
  }

  function scan() {
    Array.prototype.forEach.call(document.querySelectorAll('.joinha'), function (r) {
      if (r.__joinha) return;
      var v = r.getAttribute('data-value');
      joinha(r, { value: v, labels: { up: r.getAttribute('data-label-up') || undefined, down: r.getAttribute('data-label-down') || undefined } });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
  window.joinha = joinha;
})();
