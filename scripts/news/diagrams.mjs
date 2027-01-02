// Schémas SVG générés à partir de content/news/diagrams/<id>.json (textes EN/FR dans le JSON).
// Types : flow, cycle, layers, hub, funnel, versus, tree, timeline, bars (statistique), pyramid (hiérarchique), quadrant (deux axes), light (lumière dans le temps).
// Statiques par défaut ; `"animate": true` fait circuler les flèches des types de flux (FLOW_TYPES) uniquement.
import { esc, wrapText } from './util.mjs';
import { W, tx, box, arrowDown, wrap, centerText } from './dg-kit.mjs';

const GAP = 24;

/** Légende des acteurs (d.actors : { clé: { label, color: 1..6 } }) : pastilles colorées et nommées, retour à la ligne à 360. */
function actorLegend(d, lang, y) {
  const out = []; let x = 20, rowH = 24;
  for (const a of Object.values(d.actors)) {
    const t = tx(a.label, lang), w = 22 + t.length * 6.8;
    if (x + w > W - 16) { x = 20; y += rowH; }
    out.push(`<g class="dg-actor dg-c${a.color}"><circle class="dg-chip" cx="${x + 7}" cy="${y + 8}" r="6"/><text class="dg-legend" x="${x + 18}" y="${y + 12}">${esc(t)}</text></g>`);
    x += w + 10;
  }
  return { y: y + rowH + 6, svg: out.join('') };
}

function flow(d, lang) {
  let y = 12; const out = [];
  if (d.actors) { const l = actorLegend(d, lang, y); out.push(l.svg); y = l.y; }
  d.nodes.forEach((n, i) => {
    const a = d.actors && d.actors[n.actor];
    const b = box({ x: 20, y, w: 320, label: tx(n.label, lang), note: tx(n.note, lang), cls: [n.accent ? 'dg-accent' : '', a ? `dg-actor dg-c${a.color}` : ''].join(' ').trim(), i, kicker: a && tx(a.label, lang), step: a && i + 1 });
    out.push(b.svg); y += b.h;
    if (i < d.nodes.length - 1) { out.push(arrowDown(180, y, y + GAP)); y += GAP; }
  });
  return { h: y + 12, inner: out.join('') };
}

function cycle(d, lang) {
  let y = 12; const out = []; const mids = [];
  d.nodes.forEach((n, i) => {
    const b = box({ x: 16, y, w: 290, label: tx(n.label, lang), note: tx(n.note, lang), cls: n.accent ? 'dg-accent' : '', i });
    out.push(b.svg); mids.push(y + b.h / 2); y += b.h;
    if (i < d.nodes.length - 1) { out.push(arrowDown(161, y, y + GAP)); y += GAP; }
  });
  const a = mids[0]; const z = mids[mids.length - 1];
  out.push(`<g class="dg-link"><path class="dg-flow" d="M306 ${z} H340 V${a} H312" fill="none"/><path class="dg-head" d="M314 ${a - 5} L306 ${a} L314 ${a + 5} Z"/></g>`);
  return { h: y + 12, inner: out.join('') };
}

function fork(d, lang) {
  const out = [];
  const first = d.nodes[0];
  const last = d.nodes[d.nodes.length - 1];
  const agents = d.nodes.slice(1, -1);
  const top = box({ x: 20, y: 12, w: 320, label: tx(first.label, lang), note: tx(first.note, lang), cls: 'dg-accent' });
  out.push(top.svg);
  const splitY = 12 + top.h + 16;
  const agentY = splitY + 24;
  const gap = 12;
  const width = (W - 24 - gap * (agents.length - 1)) / agents.length;
  const branches = agents.map((n, i) => {
    const x = 12 + i * (width + gap);
    return { x, b: box({ x, y: agentY, w: width, label: tx(n.label, lang), note: tx(n.note, lang), i: i + 1 }) };
  });
  const height = Math.max(...branches.map(({ b }) => b.h));
  out.push(`<path class="dg-flow" d="M180 ${12 + top.h} V${splitY}"/>`);
  branches.forEach(({ x, b }) => {
    const cx = x + width / 2;
    out.push(`<path class="dg-flow" d="M180 ${splitY} H${cx}"/>`, arrowDown(cx, splitY, agentY));
    out.push(b.svg.replace(`height="${b.h}"`, `height="${height}"`));
  });
  const joinY = agentY + height + 24;
  branches.forEach(({ x }) => out.push(`<path class="dg-flow" d="M${x + width / 2} ${agentY + height} V${joinY} H180"/>`));
  const endY = joinY + 24;
  out.push(arrowDown(180, joinY, endY));
  const bottom = box({ x: 20, y: endY, w: 320, label: tx(last.label, lang), note: tx(last.note, lang), cls: 'dg-accent', i: d.nodes.length - 1 });
  out.push(bottom.svg);
  return { h: endY + bottom.h + 12, inner: out.join('') };
}

function layers(d, lang) {
  let y = 12; const out = [];
  d.nodes.forEach((n, i) => {
    const b = box({ x: 20, y, w: 320, label: tx(n.label, lang), note: tx(n.note, lang), cls: `dg-layer dg-l${Math.min(i, 4)}`, i });
    out.push(b.svg); y += b.h + 8;
  });
  return { h: y + 4, inner: out.join('') };
}

function hub(d, lang) {
  const c = box({ x: 90, y: 12, w: 180, label: tx(d.center.label, lang), note: tx(d.center.note, lang), cls: 'dg-accent dg-hub', i: 0 });
  const out = [c.svg]; let y = 12 + c.h + 16; const top = 12 + c.h;
  const rows = []; for (let k = 0; k < d.nodes.length; k += 2) rows.push(d.nodes.slice(k, k + 2));
  const body = [];
  rows.forEach((r, ri) => {
    const bs = r.map((n, j) => box({ x: j === 0 ? 12 : 200, y, w: 148, label: tx(n.label, lang), note: tx(n.note, lang), i: ri * 2 + j + 1, chars: 17 }));
    const h = Math.max(...bs.map((b) => b.h));
    bs.forEach((b, j) => {
      // Cases d'une même rangée : même hauteur.
      const x = j === 0 ? 12 : 200; const n = r[j];
      const bb = box({ x, y, w: 148, label: tx(n.label, lang), note: tx(n.note, lang), i: ri * 2 + j + 1, chars: 17 });
      body.push(bb.svg.replace(`height="${bb.h}"`, `height="${h}"`));
      const my = y + h / 2; const x1 = j === 0 ? 160 : 200; const x2 = j === 0 ? 162 : 198;
      body.push(`<line class="dg-flow" x1="${x1}" y1="${my}" x2="${x2}" y2="${my}"/>`);
    });
    y += h + 12;
  });
  out.push(`<line class="dg-flow" x1="180" y1="${top}" x2="180" y2="${y - 12 - (rows.length ? 0 : 0)}"/>`);
  return { h: y + 4, inner: out.join('') + body.join('') };
}

function funnel(d, lang) {
  const n = d.nodes.length; let y = 12; const out = [];
  d.nodes.forEach((nd, i) => {
    const w = Math.round(320 - (n > 1 ? (i * 160) / (n - 1) : 0));
    const b = box({ x: Math.round((W - w) / 2), y, w, label: tx(nd.label, lang), note: tx(nd.note, lang), cls: i === n - 1 ? 'dg-accent' : '', i });
    out.push(b.svg); y += b.h;
    if (i < n - 1) { out.push(arrowDown(180, y, y + 18)); y += 18; }
  });
  return { h: y + 12, inner: out.join('') };
}

function versus(d, lang) {
  const out = []; let y = 12;
  const sides = [d.left, d.right];
  const heads = sides.map((s, j) => box({ x: j === 0 ? 12 : 188, y, w: 160, label: tx(s.title, lang), cls: j === 0 ? 'dg-muted' : 'dg-accent', i: j }));
  const hh = Math.max(...heads.map((b) => b.h));
  heads.forEach((b) => out.push(b.svg.replace(`height="${b.h}"`, `height="${hh}"`)));
  out.push(`<g class="dg-node" style="--i:1"><circle class="dg-vs" cx="180" cy="${12 + hh / 2}" r="14"/><text class="dg-t dg-b" x="180" y="${12 + hh / 2 + 4}" text-anchor="middle">VS</text></g>`);
  y += hh + 12;
  const rows = Math.max(d.left.items.length, d.right.items.length);
  for (let r = 0; r < rows; r++) {
    const bs = sides.map((s, j) => (s.items[r] ? box({ x: j === 0 ? 12 : 188, y, w: 160, label: tx(s.items[r], lang), cls: j === 0 ? 'dg-muted' : '', i: r + 2, chars: 20 }) : null));
    const h = Math.max(...bs.filter(Boolean).map((b) => b.h));
    bs.forEach((b) => { if (b) out.push(b.svg.replace(`height="${b.h}"`, `height="${h}"`)); });
    y += h + 8;
  }
  return { h: y + 4, inner: out.join('') };
}

function tree(d, lang) {
  let y = 12; const out = []; const parents = [];
  d.nodes.forEach((n, i) => {
    const dep = n.depth || 0; const x = 16 + dep * 26; const w = 344 - x;
    const b = box({ x, y, w, label: tx(n.label, lang), note: tx(n.note, lang), cls: dep === 0 ? 'dg-accent' : '', i });
    if (dep > 0 && parents[dep - 1]) {
      const p = parents[dep - 1]; const px = p.x + 12; const my = y + b.h / 2;
      out.push(`<path class="dg-flow" d="M${px} ${p.bottom} V${my} H${x}" fill="none"/>`);
    }
    out.push(b.svg); parents[dep] = { x, bottom: y + b.h }; parents.length = dep + 1;
    y += b.h + 12;
  });
  return { h: y, inner: out.join('') };
}

function timeline(d, lang) {
  let y = 14; const out = []; const dots = [];
  d.nodes.forEach((n, i) => {
    const lines = wrapText(tx(n.label, lang), 38);
    const when = tx(n.when, lang);
    const h = (when ? 18 : 0) + lines.length * 17 + 12;
    dots.push(`<g class="dg-node" style="--i:${i}"><circle class="dg-dot" cx="30" cy="${y + 8}" r="7"/>`
      + (when ? `<text class="dg-s dg-b" x="52" y="${y + 12}">${esc(when)}</text>` : '')
      + `<text class="dg-t" x="52" y="${y + 12 + (when ? 18 : 0)}">${lines.map((l, k) => `<tspan x="52" dy="${k === 0 ? 0 : 17}">${esc(l)}</tspan>`).join('')}</text></g>`);
    y += h;
  });
  out.push(`<line class="dg-flow" x1="30" y1="22" x2="30" y2="${y - 14}"/>`);
  return { h: y + 4, inner: out.join('') + dots.join('') };
}

/** Infographie statistique : barres horizontales proportionnelles. nodes[].value (nombre), nodes[].unit (texte), label, note. */
function bars(d, lang) {
  const max = Math.max(...d.nodes.map((n) => Number(n.value) || 0), 1);
  const out = []; let y = 14;
  d.nodes.forEach((n, i) => {
    const lines = wrapText(tx(n.label, lang), 44);
    lines.forEach((l, k) => out.push(`<text class="dg-t" x="16" y="${y + 12 + k * 17}">${esc(l)}</text>`));
    y += lines.length * 17 + 4;
    const w = Math.max(6, Math.round((Number(n.value) / max) * 230));
    out.push(`<g class="dg-node${n.accent ? ' dg-accent' : ''}" style="--i:${i}"><rect class="dg-track" x="16" y="${y}" width="230" height="20" rx="10"/><rect class="dg-bar" x="16" y="${y}" width="${w}" height="20" rx="10"/><text class="dg-t dg-b" x="254" y="${y + 15}">${esc(tx(n.unit, lang) || Number(n.value).toLocaleString(lang))}</text></g>`);
    y += 24;
    if (n.note) { const nl = wrapText(tx(n.note, lang), 52); nl.forEach((l, k) => out.push(`<text class="dg-s" x="16" y="${y + 11 + k * 15}">${esc(l)}</text>`)); y += nl.length * 15 + 2; }
    y += 10;
  });
  return { h: y + 2, inner: out.join('') };
}

/** Infographie hiérarchique : pyramide, du sommet (le plus important) à la base. */
function pyramid(d, lang) {
  const n = d.nodes.length; let y = 12; const out = [];
  d.nodes.forEach((nd, i) => {
    const w = Math.round(120 + (n > 1 ? (i * 220) / (n - 1) : 200));
    const b = box({ x: Math.round((W - w) / 2), y, w, label: tx(nd.label, lang), note: tx(nd.note, lang), cls: i === 0 ? 'dg-accent' : 'dg-layer dg-l1', i });
    out.push(b.svg); y += b.h + 6;
  });
  return { h: y + 6, inner: out.join('') };
}

/** Deux axes croisés : 4 cases (cell: tl, tr, bl, br) et, au besoin, une bande pleine largeur (cell: band). axes: { x: {left,right}, y: {top,bottom} } (textes EN/FR). */
function quadrant(d, lang) {
  const out = []; let y = 10;
  const cw = 164; const xs = { l: 14, r: 186 };
  const head = (txt, x, anchor) => out.push(`<text class="dg-s dg-b" x="${x}" y="${y + 11}" text-anchor="${anchor}">${esc(txt)}</text>`);
  head(tx(d.axes.x.left, lang), xs.l + cw / 2, 'middle'); head(tx(d.axes.x.right, lang), xs.r + cw / 2, 'middle');
  y += 22;
  let i = 0;
  for (const [row, key] of [['t', 'top'], ['b', 'bottom']]) {
    out.push(`<text class="dg-s" x="14" y="${y + 11}">${esc(tx(d.axes.y[key], lang))}</text>`); y += 20;
    const bs = ['l', 'r'].map((c) => { const n = d.nodes.find((q) => q.cell === row + c); return n ? { n, b: box({ x: xs[c], y, w: cw, label: tx(n.label, lang), note: tx(n.note, lang), cls: n.accent ? 'dg-accent' : n.muted ? 'dg-muted' : '', i: i++, chars: 20 }) } : null; });
    const h = Math.max(...bs.filter(Boolean).map((q) => q.b.h), 30);
    bs.forEach((q) => { if (q) out.push(q.b.svg.replace(`height="${q.b.h}"`, `height="${h}"`)); });
    y += h + 12;
  }
  for (const n of d.nodes.filter((q) => q.cell === 'band')) {
    const b = box({ x: 14, y, w: 332, label: tx(n.label, lang), note: tx(n.note, lang), cls: 'dg-accent', i: i++ });
    out.push(b.svg); y += b.h + 8;
  }
  return { h: y + 2, inner: out.join('') };
}

/** Couleur à la position t (0 à 1) d'un dégradé de couleurs #rrggbb. */
function colorAt(colors, t) {
  const p = Math.min(1, Math.max(0, t)) * (colors.length - 1); const k = Math.min(Math.floor(p), colors.length - 2);
  const rgb = (c) => [1, 3, 5].map((j) => parseInt(c.slice(j, j + 2), 16)); const b = rgb(colors[k + 1]);
  return `#${rgb(colors[k]).map((v, j) => Math.round(v + (b[j] - v) * (p - k)).toString(16).padStart(2, '0')).join('')}`;
}

/** Lumière d'une lampe dans le temps, une bande par nœud : stops [[position %, couleur]…], ou levels [0..1…] colorés selon colors. ticks : [[position %, texte]…]. */
function light(d, lang) {
  const X = 16; const BW = 328; const H = 30; const out = []; let y = 14;
  d.nodes.forEach((n, i) => {
    out.push(`<text class="dg-t dg-b" x="${X}" y="${y + 12}">${esc(tx(n.label, lang))}</text>`); y += 18;
    if (n.note) { const nl = wrapText(tx(n.note, lang), 54); nl.forEach((l, k) => out.push(`<text class="dg-s" x="${X}" y="${y + 11 + k * 15}">${esc(l)}</text>`)); y += nl.length * 15 + 5; }
    if (n.levels) {
      const step = BW / n.levels.length;
      n.levels.forEach((v, k) => { const h = Math.max(3, Math.round(v * H)); out.push(`<rect x="${(X + k * step).toFixed(1)}" y="${y + H - h}" width="${(step - 2).toFixed(1)}" height="${h}" rx="2" fill="${colorAt(n.colors, v)}"/>`); });
    } else {
      const id = `dg-${d.id}-${lang}-${i}`;
      out.push(`<defs><linearGradient id="${id}">${n.stops.map(([at, c]) => `<stop offset="${at}%" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect x="${X}" y="${y}" width="${BW}" height="${H}" rx="8" fill="url(#${id})"/>`);
    }
    y += H;
    if (n.ticks) { n.ticks.forEach(([at, t]) => out.push(`<text class="dg-s" x="${(X + (at * BW) / 100).toFixed(1)}" y="${y + 14}">${esc(t)}</text>`)); y += 16; }
    y += 18;
  });
  return { h: y - 4, inner: out.join('') };
}

const TYPES = { flow, cycle, fork, layers, hub, funnel, versus, tree, timeline, bars, pyramid, quadrant, light };
export const DIAGRAM_TYPES = Object.keys(TYPES);
/** Types qui montrent un flux : les seuls pour lesquels `animate: true` a un sens. */
export const FLOW_TYPES = ['flow', 'cycle', 'fork', 'funnel', 'tree', 'timeline'];

/** Rend un schéma (clé = id) pour une langue. Statique sauf `animate: true`. */
export function renderDiagram(d, lang) {
  const r = TYPES[d.type](d, lang);
  return wrap(r.h, tx(d.title, lang), tx(d.desc, lang), r.inner, d.type, d.animate === true);
}
