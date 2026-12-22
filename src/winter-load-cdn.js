// where the winter set comes from in the one-file CDN build: winter.cdn.js (three.js from jsDelivr), next to craft.js,
// fetched the first time a winter piece is mounted
const me = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
const base = me ? me.slice(0, me.lastIndexOf('/') + 1) : 'https://cdn.jsdelivr.net/npm/craft-library@0/dist/';
export const loadWinter = () => import(base + 'winter.cdn.js');
