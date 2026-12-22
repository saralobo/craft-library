// Winter set: the mount around the library's ten December pieces (source/winter). winter.js, and three.js with it, loads
// only when one of them is mounted, so the other pieces stay light. All of them on a page share one WebGL context.
import { loadWinter } from './winter-load.js';

// what each piece is called inside winter.js, the option that holds its value, and the height it takes when `size` is
// not given (the host keeps that height while the scene loads, so nothing jumps when it arrives)
const KINDS = {
  toggle: ['mountToggle', 'checked', 64], field: ['mountField', 'value', 60], slider: ['mountSlider', 'value', 44],
  radio: ['mountRadio', 'value', 64], checkbox: ['mountCheckbox', 'checked', 40], button: ['mountButton', null, 56],
  progress: ['mountProgress', 'value', 28], tabs: ['mountTabs', 'value', 72], bell: ['mountBell', 'count', 56], loader: ['mountLoader', null, 40]
};

// kind: one of KINDS. host: the element the piece goes in. o: { theme: 'night' | 'snow' | 'classic', size, ... } and the
// piece's own options. set(value) changes it from code without calling onChange, before or after the scene has loaded
export function mountWinter(kind, host, o = {}) {
  const [fn, key, height] = KINDS[kind];
  let piece = null, gone = false, value = key ? o[key] : undefined;
  const opts = { ...o };
  // the tabs answer to an index, the others to the value they report
  if (o.onChange) opts.onChange = (v, i) => { value = kind === 'tabs' ? i : v; o.onChange(v, i); };
  else if (key) opts.onChange = (v, i) => { value = kind === 'tabs' ? i : v; };
  const before = host.style.minHeight, size = o.size || height;
  host.style.minHeight = typeof size === 'number' ? size + 'px' : size;
  const ready = loadWinter().then((m) => {
    if (gone) return null;
    if (key) opts[key] = value;
    piece = m[fn](host, opts);
    host.style.minHeight = before;
    return piece;
  });
  return {
    ready,
    get value() { return piece && key ? piece[key] : value; },
    set(v) {
      value = v;
      if (!piece || !key || piece[key] === v) return;
      if (kind === 'field') piece.value = v == null ? '' : v; else piece.set(v);
    },
    press: () => { if (piece && piece.press) piece.press(); },
    ring: () => { if (piece && piece.ring) piece.ring(); },
    destroy() { gone = true; host.style.minHeight = before; if (piece) piece.destroy(); piece = null; }
  };
}
