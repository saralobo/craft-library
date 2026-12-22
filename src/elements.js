// <glass-nav>, <like-button>, <magnetic-icon>, <iridescent-card>, <piggy-bank>, <magic-sphere>, <sweep-sphere>, <panorama-reel>, <map-pin>, <token-wheel> and the ten <winter-…> tags: the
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
import { css } from './style.js';
import { sign } from './sign.js';

sign();

function define(name, mount, options) {
  if (typeof customElements === 'undefined' || customElements.get(name)) return;
  customElements.define(name, class extends HTMLElement {
    connectedCallback() {
      if (this.piece) return;                                    // moved, not new: it keeps its state
      css('craft-hosts', 'like-button,magnetic-icon{display:inline-block;line-height:0;vertical-align:middle}');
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

// the winter set: <winter-toggle>, <winter-field>, <winter-slider>, <winter-radio>, <winter-checkbox>, <winter-button>,
// <winter-progress>, <winter-tabs>, <winter-bell> and <winter-loader>. theme="night | snow | classic", size, and each
// piece's own attributes; options and tabs are comma-separated. A change fires "winterchange" with e.detail.value (and
// e.detail.index for the radio and the tabs); a click on the button and the bell is a plain click. Changing checked, value
// or count moves the piece there, el.set(value) does the same from code, and changing the theme draws it again.
const winter = (kind, key, options) => {
  const tag = 'winter-' + kind;
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;
  const list = (s) => s.split(',').map((x) => x.trim());
  const valueOf = (el) => (key === 'checked' ? el.hasAttribute('checked') : key && el.hasAttribute(key) ? (kind === 'field' || kind === 'radio' ? el.getAttribute(key) : +el.getAttribute(key)) : undefined);
  customElements.define(tag, class extends HTMLElement {
    static get observedAttributes() { return ['theme', 'size', 'disabled', ...(key ? [key] : [])]; }
    connectedCallback() {
      if (this.piece) return;                                    // moved, not new: it keeps its state
      css('craft-winter-hosts', ':where(winter-toggle,winter-radio,winter-checkbox,winter-button,winter-bell,winter-loader){display:inline-block;vertical-align:middle}:where(winter-field,winter-slider,winter-progress,winter-tabs){display:block;width:100%}');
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
winter('field', 'value', ['type', 'placeholder', 'label', 'name', 'autocomplete', 'disabled']);
winter('slider', 'value', ['min', 'max', 'step', 'label', 'disabled']);
winter('radio', 'value', ['options', 'label', 'name']);
winter('checkbox', 'checked', ['text', 'label', 'name', 'disabled']);
winter('button', null, ['text', 'done', 'variant', 'type', 'disabled']);
winter('progress', 'value', ['label']);
winter('tabs', 'value', ['tabs', 'label']);
winter('bell', 'count', ['label']);
winter('loader', null, ['text']);

export { mountWinter, mountLike, mountMagnet, mountGlassNav, mountIridescentCard, mountPiggyBank, mountThinking, mountPanoramaReel, mountMapPin, mountTokenWheel };
