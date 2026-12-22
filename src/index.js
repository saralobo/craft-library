// The pieces as React components. Each renders an empty host and mounts the library's own piece into it, so what
// shows is the same markup, CSS and motion as on the site.
import { createElement, useEffect, useRef } from 'react';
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
import { sign } from './sign.js';

sign();

const HOST = { display: 'inline-block', lineHeight: 0, verticalAlign: 'middle' };

// a callback prop that can change on every render without remounting the piece
function useLatest(fn) { const r = useRef(fn); r.current = fn; return r; }

export function LikeButton({ defaultLiked = false, label, onChange, className, style }) {
  const host = useRef(null), change = useLatest(onChange);
  useEffect(() => {
    const m = mountLike(host.current, { liked: defaultLiked, label, onChange: (v) => change.current && change.current(v) });
    return () => m.destroy();
  }, [label]);
  return createElement('span', { ref: host, className, style: { ...HOST, ...style } });
}

export function MagneticIcon({ label, size, onClick, className, style }) {
  const host = useRef(null), click = useLatest(onClick);
  useEffect(() => {
    const m = mountMagnet(host.current, { label, size, onClick: (e) => click.current && click.current(e) });
    return () => m.destroy();
  }, [label, size]);
  return createElement('span', { ref: host, className, style: { ...HOST, ...style } });
}

// active: the chosen item (0–4). Changing it moves the capsule there; onSelect reports every choice.
export function GlassNav({ active = 2, labels, label, onSelect, className, style }) {
  const host = useRef(null), bar = useRef(null), select = useLatest(onSelect);
  useEffect(() => {
    const m = bar.current = mountGlassNav(host.current, { active, labels, label, onSelect: (i) => select.current && select.current(i) });
    return () => { m.destroy(); bar.current = null; };
  }, [label, labels && labels.join('\n')]);
  useEffect(() => { const m = bar.current; if (m && m.active !== active) m.select(active); }, [active]);
  // the wrapper must stay out of any stacking context (no transform, opacity, filter or isolation), or the glass stops blending
  return createElement('span', { ref: host, className, style });
}

// The card fills the box it renders (100% wide and `height` tall, 480px by default) and sits centred in it. The box
// keeps at least 300px of width, so a parent that shrinks to its content (a centring flex row) can't fold it to nothing.
// It loads its 3D scene (three.js) the first time it mounts. onTurn reports each turn with the face now showing.
export function IridescentCard({ height = 480, size, name, number, expiry, cvv, logo, entrance, label, onTurn, className, style }) {
  const host = useRef(null), turn = useLatest(onTurn);
  const num = Array.isArray(number) ? number.join(' ') : number;
  useEffect(() => {
    const m = mountIridescentCard(host.current, { size, name, number: num, expiry, cvv, logo, entrance, label, onTurn: (f) => turn.current && turn.current(f) });
    return () => m.destroy();
  }, [size, name, num, expiry, cvv, logo, entrance, label]);
  return createElement('div', { ref: host, className, style: { position: 'relative', width: '100%', minWidth: 300, height, ...style } });
}

// The piggy bank fills the box it renders (100% wide and `height` tall, 560px by default; it is made for a phone screen)
// and plays its moment the first time it comes into view; a tap plays it again. replay: change it (a counter) to play
// it again from code. It loads its 3D scene (three.js) the first time it mounts. onDone reports the end of each play.
export function PiggyBank({ height = 560, autoplay, interactive, replay, label, onDone, className, style }) {
  const host = useRef(null), pig = useRef(null), last = useRef(replay), done = useLatest(onDone);
  useEffect(() => {
    const m = pig.current = mountPiggyBank(host.current, { autoplay, interactive, label, onDone: () => done.current && done.current() });
    return () => { m.destroy(); pig.current = null; };
  }, [autoplay, interactive, label]);
  useEffect(() => { if (last.current === replay) return; last.current = replay; if (pig.current) pig.current.play(); }, [replay]);
  return createElement('div', { ref: host, className, style: { position: 'relative', width: '100%', minWidth: 280, height, ...style } });
}

// The Magic sphere and the Sweep: a "thinking" indicator, a ball of dots with the word beside it. size: the ball, px or
// any CSS length (32 by default; under 64px it draws finer, denser dots made to sit beside text). label: the word
// ("Thinking" by default; '' for the ball alone). The host keeps its line height, so the word is never clipped.
function thinkingComponent(kind, name) {
  function Thinking({ size, label, className, style }) {
    const host = useRef(null);
    useEffect(() => {
      const m = mountThinking(host.current, { kind, size, label });
      return () => m.destroy();
    }, [size, label]);
    return createElement('span', { ref: host, className, style: { display: 'inline-block', verticalAlign: 'middle', ...style } });
  }
  Thinking.displayName = name;
  return Thinking;
}
export const MagicSphere = thinkingComponent('sphere', 'MagicSphere');
export const SweepSphere = thinkingComponent('sweep', 'SweepSphere');

// The Panorama fills the box it renders (100% wide and `height` tall, 640px by default): a hero for moving pictures.
// With no `video` and no `stills` it shows the library's own clip and pictures; pass yours to make it your own (the
// pictures must come from your site or one that allows CORS). replay: change it (a counter) to play the opening again.
export function PanoramaReel({ height = 640, title, text, textItalic, video, stills, labels, intro, cursor, fonts, replay, className, style }) {
  const host = useRef(null), dome = useRef(null), last = useRef(replay);
  const key = JSON.stringify([title, text, textItalic, video, stills, labels, intro, cursor, fonts]);
  useEffect(() => {
    const m = dome.current = mountPanoramaReel(host.current, { title, text, textItalic, video, stills, labels, intro, cursor, fonts });
    return () => { m.destroy(); dome.current = null; };
  }, [key]);
  useEffect(() => { if (last.current === replay) return; last.current = replay; if (dome.current) dome.current.replay(); }, [replay]);
  return createElement('div', { ref: host, className, style: { position: 'relative', width: '100%', height, ...style } });
}

// The map pin fills the box it renders (100% wide and `height` tall, 560px by default) with a city map and a glass pin:
// a click on a street sends the pin to its curb, and the card under the map confirms the address. onChange and onConfirm
// get { address, neighbourhood, place }. labels: { title, confirm, confirmed }, the card's words. replay: change it (a
// counter) to fly the pin off and back in. It loads its 3D scene (three.js) the first time it mounts.
export function MapPin({ height = 560, labels, label, autoplay, fonts, replay, onChange, onConfirm, className, style }) {
  const host = useRef(null), pin = useRef(null), last = useRef(replay), change = useLatest(onChange), confirm = useLatest(onConfirm);
  const key = JSON.stringify([labels, label, autoplay, fonts]);
  useEffect(() => {
    const m = pin.current = mountMapPin(host.current, { labels, label, autoplay, fonts, onChange: (a) => change.current && change.current(a), onConfirm: (a) => confirm.current && confirm.current(a) });
    return () => { m.destroy(); pin.current = null; };
  }, [key]);
  useEffect(() => { if (last.current === replay) return; last.current = replay; if (pin.current) pin.current.replay(); }, [replay]);
  return createElement('div', { ref: host, className, style: { position: 'relative', width: '100%', height, ...style } });
}

// The token wheel fills the box it renders (100% wide and `height` tall, 900px by default): an account onboarding screen
// whose silver tokens turn on a wheel. With the frame (the default) the screen sits in a phone that scales to fit the box,
// with two round buttons beside it, turn it on its side and replay; turned lays it down from code, and the tokens fall
// and pile up against the edge. frame={false} fills the box with the screen itself, for a real phone, where the phone's
// own tilt moves the tokens. onContinue: the white pill. It loads its 3D scene (three.js) the first time it mounts.
export function TokenWheel({ height = 900, labels, frame, controls, autoplay, fonts, gyroscope, turned, replay, onContinue, className, style }) {
  const host = useRef(null), wheel = useRef(null), last = useRef(replay), cont = useLatest(onContinue);
  const key = JSON.stringify([labels, frame, controls, autoplay, fonts, gyroscope]);
  useEffect(() => {
    const m = wheel.current = mountTokenWheel(host.current, { labels, frame, controls, autoplay, fonts, gyroscope, turned, onContinue: () => cont.current && cont.current() });
    return () => { m.destroy(); wheel.current = null; };
  }, [key]);
  useEffect(() => { const m = wheel.current; if (m && turned != null && m.turned !== !!turned) m.turn(!!turned); }, [turned]);
  useEffect(() => { if (last.current === replay) return; last.current = replay; if (wheel.current) wheel.current.replay(); }, [replay]);
  return createElement('div', { ref: host, className, style: { position: 'relative', width: '100%', height, ...style } });
}

// The winter set: nine everyday pieces for December. theme: 'night', 'snow' or 'classic'. size: the piece's height, px or
// any CSS length. The value prop (checked, value or count) moves the piece there; leave it out and use the default one to
// let the piece keep its own. Changing the theme, or any other option, draws the piece again and keeps its value.
// They load their 3D scene (three.js) the first time one mounts, and all of them share one WebGL context.
function winterComponent(kind, name, key, options, fluid) {
  const Default = key && 'default' + key[0].toUpperCase() + key.slice(1);
  function Winter(props) {
    const { className, style, onChange, onClick } = props, given = key ? props[key] : undefined;
    const host = useRef(null), piece = useRef(null), now = useRef(given !== undefined ? given : Default ? props[Default] : undefined);
    const change = useLatest(onChange), click = useLatest(onClick), o = {};
    for (const k of ['theme', 'size', ...options]) if (props[k] !== undefined) o[k] = props[k];
    useEffect(() => {
      const m = piece.current = mountWinter(kind, host.current, { ...o, ...(key && now.current !== undefined ? { [key]: now.current } : {}),
        onChange: (v, i) => { now.current = kind === 'tabs' ? i : v; if (change.current) change.current(v, i); },
        onClick: (e) => click.current && click.current(e) });
      return () => { m.destroy(); piece.current = null; };
    }, [JSON.stringify(o)]);
    useEffect(() => { if (given === undefined) return; now.current = given; if (piece.current) piece.current.set(given); }, [given]);
    return createElement(fluid ? 'div' : 'span', { ref: host, className, style: { display: fluid ? 'block' : 'inline-block', width: fluid ? '100%' : undefined, verticalAlign: 'middle', ...style } });
  }
  Winter.displayName = name;
  return Winter;
}
export const WinterToggle = winterComponent('toggle', 'WinterToggle', 'checked', ['label', 'disabled']);
export const WinterSlider = winterComponent('slider', 'WinterSlider', 'value', ['min', 'max', 'step', 'label', 'disabled'], true);
export const WinterRadio = winterComponent('radio', 'WinterRadio', 'value', ['options', 'label', 'name']);
export const WinterCheckbox = winterComponent('checkbox', 'WinterCheckbox', 'checked', ['text', 'label', 'name', 'disabled']);
export const WinterButton = winterComponent('button', 'WinterButton', null, ['text', 'done', 'variant', 'type', 'disabled']);
export const WinterProgress = winterComponent('progress', 'WinterProgress', 'value', ['label'], true);
export const WinterTabs = winterComponent('tabs', 'WinterTabs', 'value', ['tabs', 'label'], true);
export const WinterBell = winterComponent('bell', 'WinterBell', 'count', ['label']);
export const WinterLoader = winterComponent('loader', 'WinterLoader', null, ['text']);

// A thumbs up and a thumbs down (24px by default, in the text colour). A tap on the up thumb opens a ring of dots and the
// thumb jumps and lands on a soft contact; holding it charges a bigger jump. The down thumb only bows its head. value
// sets it without the animation (and follows the prop when it changes); onChange reports every choice: "up", "down" or
// null.
export function ThumbsReaction({ value, size, labels, label, onChange, className, style }) {
  const host = useRef(null), pair = useRef(null), change = useLatest(onChange);
  const key = JSON.stringify([size, labels, label]);
  useEffect(() => {
    const m = pair.current = mountThumbsReaction(host.current, { value, size, labels, label, onChange: (v) => change.current && change.current(v) });
    return () => { m.destroy(); pair.current = null; };
  }, [key]);
  useEffect(() => { const m = pair.current; if (m && value !== undefined && m.value() !== (value || null)) m.set(value); }, [value]);
  return createElement('span', { ref: host, className, style: { ...HOST, ...style } });
}

// An AI assistant orb (WebGL, no dependencies), 100% wide and `height` tall, painting its own ground in one of three
// tones. state moves it between "idle", "typing", "listening", "thinking" and "speaking" without a jump; follow (a ref,
// an element or a selector) makes it watch that field's caret while it has focus; level (0–1) drives the voice states
// from your own audio, or a built-in voice does. controls adds its dashboard inside it (the three tones and the five
// states); onChange({ tone, state }) reports each choice made there.
export function FoldOrb({ tone = 'steel', state = 'idle', height = 420, follow, level, mic = false, label, controls = false, labels, onChange, className, style }) {
  const host = useRef(null), orb = useRef(null), change = useLatest(onChange);
  const key = JSON.stringify([mic, label, controls, labels]);
  useEffect(() => {
    const m = orb.current = mountFoldOrb(host.current, { tone, state, height, follow, level, mic, label, controls, labels, onChange: (v) => change.current && change.current(v) });
    return () => { m.destroy(); orb.current = null; };
  }, [key]);
  useEffect(() => { if (orb.current) orb.current.tone(tone); }, [tone]);
  useEffect(() => { if (orb.current) orb.current.set(state); }, [state]);
  useEffect(() => { if (orb.current) orb.current.level(level == null ? null : level); }, [level]);
  useEffect(() => { if (orb.current) orb.current.height(height); }, [height]);
  useEffect(() => { if (orb.current) orb.current.follow(follow); }, [follow, follow && follow.current]);
  return createElement('div', { ref: host, className, style: { position: 'relative', width: '100%', ...style } });
}

// A brand book folded in a strip (CSS 3D), 100% wide and `height` tall, painting its own dark ground. With no pages it
// shows the library's own book (the Olea brand book). The middle page opens into a page of its own on a click.
export function Leporello({ pages, kicker, title, labels, autoplay = true, height = 560, onChange, onOpen, onClose, className, style }) {
  const host = useRef(null), book = useRef(null), change = useLatest(onChange), open = useLatest(onOpen), close = useLatest(onClose);
  const key = JSON.stringify([pages, kicker, title, labels, autoplay]);
  useEffect(() => {
    const m = book.current = mountLeporello(host.current, { pages, kicker, title, labels, autoplay, height,
      onChange: (i) => change.current && change.current(i), onOpen: (i) => open.current && open.current(i), onClose: (i) => close.current && close.current(i) });
    return () => { m.destroy(); book.current = null; };
  }, [key]);
  useEffect(() => { if (book.current) book.current.height(height); }, [height]);
  return createElement('div', { ref: host, className, style: { position: 'relative', width: '100%', height: typeof height === 'number' ? height + 'px' : height, ...style } });
}

// A record collection browsed like a crate, with its player and mini player, 100% wide and `height` tall (at least 420).
// With no records it shows the library's own. Play turns the cover into the spinning record; the player grows out of it.
export function RecordCrate({ records, layout, autoplay = true, playing, start, avatar, labels, base, height = 640, onChange, onOpen, onClose, onPlay, onPause, onSkip, className, style }) {
  const host = useRef(null), app = useRef(null);
  const h = { change: useLatest(onChange), open: useLatest(onOpen), close: useLatest(onClose), play: useLatest(onPlay), pause: useLatest(onPause), skip: useLatest(onSkip) };
  const key = JSON.stringify([records, layout, autoplay, playing, start, avatar, labels, base]);
  useEffect(() => {
    const call = (k) => (i) => h[k].current && h[k].current(i);
    const m = app.current = mountRecordCrate(host.current, { records, layout, autoplay, playing, start, avatar, labels, base, height,
      onChange: call('change'), onOpen: call('open'), onClose: call('close'), onPlay: call('play'), onPause: call('pause'), onSkip: call('skip') });
    return () => { m.destroy(); app.current = null; };
  }, [key]);
  useEffect(() => { if (app.current) app.current.height(height); }, [height]);
  return createElement('div', { ref: host, className, style: { position: 'relative', width: '100%', height: typeof height === 'number' ? height + 'px' : height, ...style } });
}

export { mountWinter, mountLike, mountMagnet, mountGlassNav, mountIridescentCard, mountPiggyBank, mountThinking, mountPanoramaReel, mountMapPin, mountTokenWheel, mountThumbsReaction, mountFoldOrb, mountLeporello, mountRecordCrate };
