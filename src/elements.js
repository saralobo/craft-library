// <glass-nav>, <like-button>, <magnetic-icon>, <iridescent-card>, <piggy-bank>, <magic-sphere>, <sweep-sphere>, <panorama-reel>, <map-pin>, <token-wheel>, <thumbs-reaction>, <fold-orb>, <leporello-book>, <record-crate> and the nine <winter-…> tags: the
// pieces as HTML tags, for pages without React. They render into the page itself (no shadow root), so the glass can
// blend with what is behind it.
import { mountLike } from './like.js';
import { mountMagnet } from './magnet.js';
import { mountGlassNav } from './glassnav.js';
import { mountIridescentCard } from './card-mount.js';
import { mountPiggyBank } from './piggy-mount.js';
import { mountThinking } from './thinking.js';
import { mountPanoramaReel } from './panorama-mount.js';
import { mountMapPin } from './pin-mount.js';
import { mountTokenWheel } from './tokens-mount.js';
import { mountWinter } from './winter-mount.js';
import { mountThumbsReaction } from './joinha.js';
import { mountFoldOrb } from './orb.js';
import { mountLeporello } from './leporello.js';
import { mountRecordCrate } from './crate.js';
import { css } from './style.js';
import { sign } from './sign.js';

sign();

function define(name, mount, options) {
  if (typeof customElements === 'undefined' || customElements.get(name)) return;
  customElements.define(name, class extends HTMLElement {
    connectedCallback() {
      if (this.piece) return;                                    // moved, not new: it keeps its state
      css('craft-hosts', 'like-button,magnetic-icon,thumbs-reaction{display:inline-block;line-height:0;vertical-align:middle}fold-orb,leporello-book,record-crate{display:block}');
      this.piece = mount(this, options(this));
    }
  });
}
const send = (el, type, detail) => el.dispatchEvent(new CustomEvent(type, { detail, bubbles: true }));

define('like-button', mountLike, (el) => ({
  liked: el.hasAttribute('liked'),
  label: el.getAttribute('label') || undefined,
  onChange: (liked) => { el.toggleAttribute('liked', liked); send(el, 'change', { liked }); }
}));
define('magnetic-icon', mountMagnet, (el) => ({
  label: el.getAttribute('label') || undefined,
  size: el.getAttribute('size') ? (isNaN(el.getAttribute('size')) ? el.getAttribute('size') : +el.getAttribute('size')) : undefined
}));
define('glass-nav', mountGlassNav, (el) => ({
  active: el.hasAttribute('active') ? +el.getAttribute('active') : undefined,
  labels: el.getAttribute('labels') ? el.getAttribute('labels').split(',').map((s) => s.trim()) : undefined,
  label: el.getAttribute('label') || undefined,
  onSelect: (index) => { el.setAttribute('active', index); send(el, 'select', { index }); }
}));

// the card fills the tag: a block, 100% wide (at least 300px, so a shrink-to-fit parent can't fold it) and 480px tall
// unless the page sizes it (zero specificity, so any rule wins). Each turn bubbles up from inside as a "cardturn"
// event, with e.detail.face.
define('iridescent-card', (el, o) => {
  css('craft-card-host', ':where(iridescent-card){display:block;position:relative;width:100%;min-width:300px;height:480px}');
  return mountIridescentCard(el, o);
}, (el) => ({
  name: el.getAttribute('name') || undefined,
  number: el.getAttribute('number') || undefined,
  expiry: el.getAttribute('expiry') || undefined,
  cvv: el.getAttribute('cvv') || undefined,
  logo: el.getAttribute('logo') || undefined,
  size: el.getAttribute('size') ? +el.getAttribute('size') : undefined,
  entrance: el.getAttribute('entrance') === 'false' ? false : undefined,
  label: el.getAttribute('label') || undefined
}));

// the piggy bank fills the tag: a block, 100% wide (at least 280px) and 560px tall unless the page sizes it. It plays
// the first time it comes into view; each play ends with a "piggydone" event. el.play() plays it again.
define('piggy-bank', (el, o) => {
  css('craft-piggy-host', ':where(piggy-bank){display:block;position:relative;width:100%;min-width:280px;height:560px}');
  const m = mountPiggyBank(el, o);
  el.play = m.play;
  return m;
}, (el) => ({
  autoplay: el.getAttribute('autoplay') === 'false' ? false : undefined,
  interactive: el.getAttribute('interactive') === 'false' ? false : undefined,
  label: el.getAttribute('label') || undefined
}));

// the thinking indicators: inline, beside text. size="32" (px) or any CSS length; label="Thinking" by default,
// label="" for the ball alone
const thinkingTag = (kind) => (el, o) => {
  css('craft-thinking-host', 'magic-sphere,sweep-sphere{display:inline-block;vertical-align:middle}');
  return mountThinking(el, { ...o, kind });
};
const thinkingOptions = (el) => ({
  size: el.getAttribute('size') ? (isNaN(el.getAttribute('size')) ? el.getAttribute('size') : +el.getAttribute('size')) : undefined,
  label: el.hasAttribute('label') ? el.getAttribute('label') : undefined
});
define('magic-sphere', thinkingTag('sphere'), thinkingOptions);
define('sweep-sphere', thinkingTag('sweep'), thinkingOptions);

// the panorama fills the tag: a block, 100% wide and 640px tall unless the page sizes it. heading="…" is its title (a
// title attribute would also show as a tooltip); video and stills take JSON. el.replay() plays the opening again.
const json = (s) => { if (!s) return undefined; try { return JSON.parse(s); } catch (e) { console.warn('panorama-reel: not JSON', s); return undefined; } };
define('panorama-reel', (el, o) => {
  css('craft-panorama-host', ':where(panorama-reel){display:block;position:relative;width:100%;height:640px}');
  const m = mountPanoramaReel(el, o);
  el.replay = m.replay;
  return m;
}, (el) => ({
  title: el.getAttribute('heading') ?? undefined,
  text: el.getAttribute('text') ?? undefined,
  textItalic: el.getAttribute('text-italic') ?? undefined,
  video: json(el.getAttribute('video')),
  stills: json(el.getAttribute('stills')),
  labels: el.getAttribute('labels') === 'false' ? false : undefined,
  intro: el.getAttribute('intro') === 'false' ? false : undefined,
  cursor: el.getAttribute('cursor') === 'false' ? false : undefined,
  fonts: el.getAttribute('fonts') === 'false' ? false : undefined
}));

// the map pin fills the tag: a block, 100% wide and 560px tall unless the page sizes it. Each address the pin is sent to
// fires "pinchange" and a confirmation "pinconfirm", both with e.detail { address, neighbourhood, place }. The words:
// label-title, label-confirm, label-confirmed. el.replay() flies the pin off and back in.
define('map-pin', (el, o) => {
  css('craft-pin-host', ':where(map-pin){display:block;position:relative;width:100%;height:560px}');
  const m = mountMapPin(el, o);
  el.replay = m.replay;
  return m;
}, (el) => ({
  labels: { title: el.getAttribute('label-title') ?? undefined, confirm: el.getAttribute('label-confirm') ?? undefined, confirmed: el.getAttribute('label-confirmed') ?? undefined },
  label: el.getAttribute('label') || undefined,
  autoplay: el.getAttribute('autoplay') === 'false' ? false : undefined,
  fonts: el.getAttribute('fonts') === 'false' ? false : undefined
}));

// the token wheel fills the tag: a block, 100% wide and 900px tall unless the page sizes it. Its white pill fires
// "tokenscontinue". The words: label-eyebrow, label-title, label-cta, initials. frame="false" fills the tag with the
// screen (a real phone), controls="false" hides the round buttons, turned lays it on its side; from code, el.turn(true)
// lays it down, el.turn(false) stands it up and el.replay() plays the opening again.
const off = (el, name) => (el.getAttribute(name) === 'false' ? false : undefined);
define('token-wheel', (el, o) => {
  css('craft-tokens-host', ':where(token-wheel){display:block;position:relative;width:100%;height:900px}');
  const m = mountTokenWheel(el, o);
  el.replay = m.replay; el.turn = m.turn; el.gyroscope = m.gyroscope;
  return m;
}, (el) => ({
  labels: { eyebrow: el.getAttribute('label-eyebrow') ?? undefined, title: el.getAttribute('label-title') ?? undefined, cta: el.getAttribute('label-cta') ?? undefined, initials: el.getAttribute('initials') ?? undefined },
  frame: off(el, 'frame'), controls: off(el, 'controls'), autoplay: off(el, 'autoplay'), fonts: off(el, 'fonts'), gyroscope: off(el, 'gyroscope'),
  turned: el.hasAttribute('turned') && el.getAttribute('turned') !== 'false'
}));

// the winter set: <winter-toggle>, <winter-slider>, <winter-radio>, <winter-checkbox>, <winter-button>,
// <winter-progress>, <winter-tabs>, <winter-bell> and <winter-loader>. theme="night | snow | classic", size, and each
// piece's own attributes; options and tabs are comma-separated. A change fires "winterchange" with e.detail.value (and
// e.detail.index for the radio and the tabs); a click on the button and the bell is a plain click. Changing checked, value
// or count moves the piece there, el.set(value) does the same from code, and changing the theme draws it again.
const winter = (kind, key, options) => {
  const tag = 'winter-' + kind;
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;
  const list = (s) => s.split(',').map((x) => x.trim());
  const valueOf = (el) => (key === 'checked' ? el.hasAttribute('checked') : key && el.hasAttribute(key) ? (kind === 'radio' ? el.getAttribute(key) : +el.getAttribute(key)) : undefined);
  customElements.define(tag, class extends HTMLElement {
    static get observedAttributes() { return ['theme', 'size', 'disabled', ...(key ? [key] : [])]; }
    connectedCallback() {
      if (this.piece) return;                                    // moved, not new: it keeps its state
      css('craft-winter-hosts', ':where(winter-toggle,winter-radio,winter-checkbox,winter-button,winter-bell,winter-loader){display:inline-block;vertical-align:middle}:where(winter-slider,winter-progress,winter-tabs){display:block;width:100%}');
      this.draw(valueOf(this));
    }
    draw(value) {
      const o = { onChange: (v, index) => { send(this, 'winterchange', index == null ? { value: v } : { value: v, index }); } };
      for (const k of ['theme', 'size', ...options]) if (this.hasAttribute(k)) {
        const v = this.getAttribute(k);
        o[k] = k === 'disabled' ? true : k === 'options' || k === 'tabs' ? list(v) : k === 'size' && v !== '' && !isNaN(v) ? +v : v;
      }
      if (key && value !== undefined) o[key] = value;
      this.piece = mountWinter(kind, this, o);
      this.set = this.piece.set;
    }
    get value() { return this.piece ? this.piece.value : valueOf(this); }
    attributeChangedCallback(name, old, now) {
      if (!this.piece || old === now) return;
      if (name === key) { this.piece.set(valueOf(this)); return; }
      const value = this.piece.value;
      this.piece.destroy(); this.draw(value);
    }
  });
};
winter('toggle', 'checked', ['label', 'disabled']);
winter('slider', 'value', ['min', 'max', 'step', 'label', 'disabled']);
winter('radio', 'value', ['options', 'label', 'name']);
winter('checkbox', 'checked', ['text', 'label', 'name', 'disabled']);
winter('button', null, ['text', 'done', 'variant', 'type', 'disabled']);
winter('progress', 'value', ['label']);
winter('tabs', 'value', ['tabs', 'label']);
winter('bell', 'count', ['label']);
winter('loader', null, ['text']);

// the thumbs: inline, in the text colour. size="24" (px) or any CSS length; value="up" or "down" starts it chosen, with
// no animation. Each choice fires "change" with e.detail.value ("up", "down" or null). The names: label-up,
// label-down, label. From code, el.set("up"), el.play("up") (the reaction again) and el.value
define('thumbs-reaction', (el, o) => {
  const m = mountThumbsReaction(el, o);
  el.set = m.set; el.play = m.play;
  Object.defineProperty(el, 'value', { configurable: true, get: () => m.value(), set: (v) => m.set(v) });
  return m;
}, (el) => ({
  value: el.getAttribute('value') || undefined,
  size: el.getAttribute('size') ? (isNaN(el.getAttribute('size')) ? el.getAttribute('size') : +el.getAttribute('size')) : undefined,
  labels: { up: el.getAttribute('label-up') || undefined, down: el.getAttribute('label-down') || undefined },
  label: el.getAttribute('label') || undefined,
  onChange: (value) => send(el, 'change', { value })
}));

// the orb: a block, 100% wide, height="420" (px) or any CSS length. tone="steel|mist|blue", state="idle|typing|listening|
// thinking|speaking", follow="#field" (a selector: it watches that field's caret while it has focus), level="0.6"
// (your own audio; leave it out for the built-in voice), mic (listening uses the microphone). Changing an attribute
// moves it; from code, el.state = "thinking", el.tone = "mist", el.level = 0.6 (null: the built-in voice), el.pulse()
// (one keystroke), el.lookAt(clientX, clientY) (null: stop), el.follow(field). controls adds its dashboard (the tones
// and the states; labels='{"states":{"idle":"…"}}' renames them); each choice there fires "change" with
// e.detail { tone, state } and moves the attributes with it
define('fold-orb', (el, o) => {
  const m = mountFoldOrb(el, o), num = (v) => v == null || v === '' ? null : +v;
  const sel = el.getAttribute('follow');
  if (sel && !o.follow) { const f = () => m.follow(document.querySelector(sel)); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f, { once: true }); else f(); }
  el.pulse = m.pulse; el.lookAt = m.lookAt; el.follow = m.follow;
  el.addEventListener('orbchange', (e) => {
    if (e.target === el) return;
    e.stopPropagation();
    if (el.getAttribute('tone') !== e.detail.tone) el.setAttribute('tone', e.detail.tone);
    if (el.getAttribute('state') !== e.detail.state) el.setAttribute('state', e.detail.state);
    send(el, 'change', e.detail);
  });
  Object.defineProperty(el, 'state', { configurable: true, get: () => el.getAttribute('state') || 'idle', set: (v) => el.setAttribute('state', v) });
  Object.defineProperty(el, 'tone', { configurable: true, get: () => el.getAttribute('tone') || 'steel', set: (v) => el.setAttribute('tone', v) });
  Object.defineProperty(el, 'level', { configurable: true, get: () => num(el.getAttribute('level')), set: (v) => { if (v == null) el.removeAttribute('level'); else el.setAttribute('level', v); } });
  new MutationObserver((list) => list.forEach((r) => {
    if (r.attributeName === 'state') m.set(el.getAttribute('state') || 'idle');
    else if (r.attributeName === 'tone') m.tone(el.getAttribute('tone') || 'steel');
    else if (r.attributeName === 'level') m.level(num(el.getAttribute('level')));
    else if (r.attributeName === 'height') m.height(el.getAttribute('height'));
  })).observe(el, { attributes: true, attributeFilter: ['state', 'tone', 'level', 'height'] });
  return m;
}, (el) => ({
  tone: el.getAttribute('tone') || undefined,
  state: el.getAttribute('state') || undefined,
  height: el.getAttribute('height') || undefined,
  level: el.hasAttribute('level') && el.getAttribute('level') !== '' ? +el.getAttribute('level') : undefined,
  mic: el.hasAttribute('mic') && el.getAttribute('mic') !== 'false',
  label: el.getAttribute('label') || undefined,
  controls: el.hasAttribute('controls') && el.getAttribute('controls') !== 'false',
  labels: (() => { try { return el.getAttribute('labels') ? JSON.parse(el.getAttribute('labels')) : undefined; } catch (e) { return undefined; } })()
}));

// the leporello: a block, 100% wide; give it a height (style="height:560px" or height="560"). With no pages it shows the
// library's own book. pages='[{"title":"…","text":"…","image":"a.jpg"}, …]' (JSON), kicker, heading, autoplay="false",
// label-open, label-close. Events on the tag: leporellochange, leporelloopen, leporelloclose (e.detail.index). From
// code: el.open(), el.close(), el.next(), el.prev(), el.go(i), el.play(), el.pause()
define('leporello-book', (el, o) => {
  const m = mountLeporello(el, o);
  ['open', 'close', 'next', 'prev', 'go', 'play', 'pause'].forEach((k) => { el[k] = m[k]; });
  return m;
}, (el) => {
  const a = (n) => el.getAttribute(n), json = (v) => { try { return v ? JSON.parse(v) : undefined; } catch (e) { return undefined; } };
  return {
    pages: json(a('pages')),
    kicker: el.hasAttribute('kicker') ? a('kicker') : undefined,
    title: el.hasAttribute('heading') ? a('heading') : undefined,
    autoplay: a('autoplay') === 'false' ? false : undefined,
    height: a('height') || undefined,
    labels: { open: a('label-open') || undefined, close: a('label-close') || undefined }
  };
});

// the record crate: a block, 100% wide; give it a height (style="height:640px" or height="640"; at least 420). With no
// records it shows the library's own. records='[{"title":"…","artist":"…","year":"1986","cover":"a.jpg","track":"…","duration":240}, …]'
// (JSON), layout="phone"|"desktop" (default: by its width), autoplay="false", playing, start="2", avatar, base. Events
// on the tag: cratechange, crateopen, crateclose, crateplay, cratepause, crateskip (e.detail.index). From code:
// el.open(i), el.close(), el.play(), el.pause(), el.toggle(), el.next(), el.prev(), el.go(i)
define('record-crate', (el, o) => {
  const m = mountRecordCrate(el, o);
  ['open', 'close', 'play', 'pause', 'toggle', 'next', 'prev', 'go'].forEach((k) => { el[k] = m[k]; });
  return m;
}, (el) => {
  const a = (n) => el.getAttribute(n), json = (v) => { try { return v ? JSON.parse(v) : undefined; } catch (e) { return undefined; } };
  return {
    records: json(a('records')),
    layout: a('layout') || undefined,
    autoplay: a('autoplay') === 'false' ? false : undefined,
    playing: el.hasAttribute('playing') && a('playing') !== 'false' ? true : undefined,
    start: a('start') != null && a('start') !== '' ? +a('start') : undefined,
    avatar: a('avatar') || undefined,
    base: a('base') || undefined,
    height: a('height') || undefined
  };
});

export { mountWinter, mountLike, mountMagnet, mountGlassNav, mountIridescentCard, mountPiggyBank, mountThinking, mountPanoramaReel, mountMapPin, mountTokenWheel, mountThumbsReaction, mountFoldOrb, mountLeporello, mountRecordCrate };
