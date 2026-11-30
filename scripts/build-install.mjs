#!/usr/bin/env node
// Install page values generated from a built AI-KIDO package (ai-kido distribution/scripts/build.mjs <out>/<host>):
// version, catalog counts, Node baseline, distribution count and table. Editorial text stays in the pages and in
// content/install-hosts.json (one entry per package, EN/FR); only elements marked `data-aikido="…"` and the pinned
// version in commands and release links are written.
//   node scripts/build-install.mjs check  [--package <built package>]   markers and data; with a package, pages up to date
//   node scripts/build-install.mjs update --package <built package>     rewrite install.html and fr/install.html
// Apply `update` only for a published release: the site describes the version visitors can install.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PAGES = { en: 'install.html', fr: 'fr/install.html' };
const MARKERS = ['version', 'commands', 'agents', 'skills', 'hosts', 'hosts-word', 'node', 'hosts-table', 'description', 'og-description'];
const WORDS = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'],
  fr: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'],
};
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const list = (items, lang) => items.length < 2 ? items.join('')
  : `${items.slice(0, -1).join(', ')} ${lang === 'fr' ? 'et' : 'and'} ${items.at(-1)}`;

/** Values of a built package: catalog.json (version, counts, hosts in order) and RUNTIME.md (Node baseline). */
export function packageValues(pkg) {
  const catalog = JSON.parse(readFileSync(join(pkg, 'catalog.json'), 'utf8'));
  const node = /Node\.js (\d+)\+/.exec(readFileSync(join(pkg, 'RUNTIME.md'), 'utf8'))?.[1];
  if (!/^\d+\.\d+\.\d+$/.test(catalog.version ?? '') || !node) throw new Error('Package without catalog version or Node baseline');
  const hosts = Object.entries(catalog.hosts ?? {}).filter(([, host]) => host.enabled !== false).map(([id]) => id);
  return { version: catalog.version, commands: catalog.commands.length, agents: catalog.agents.length,
    skills: catalog.systemSkills.length, hosts, node };
}

function data() {
  return JSON.parse(readFileSync(join(site, 'content/install-hosts.json'), 'utf8'));
}

/** Page rewritten for the package values; throws when a marker or a host text is missing. */
export function render(html, lang, values, texts = data()) {
  for (const marker of MARKERS) if (!html.includes(`data-aikido="${marker}"`)) throw new Error(`${PAGES[lang]}: marker ${marker} missing`);
  const missing = values.hosts.filter(id => !texts.hosts[id]?.[lang]);
  if (missing.length) throw new Error(`content/install-hosts.json: no ${lang} text for ${missing.join(', ')}`);
  const word = WORDS[lang][values.hosts.length] ?? String(values.hosts.length);
  const span = (key, value) => (text) => text.replace(new RegExp(`(<span data-aikido="${key}">)[^<]*(</span>)`, 'g'),
    (match, open, close, offset, whole) => `${open}${value(whole.slice(offset + open.length, whole.indexOf('<', offset + open.length)))}${close}`);
  const hostList = list(values.hosts.map(id => texts.hosts[id][lang].short), lang);
  const meta = (key, template) => (text) => text.replace(new RegExp(`(data-aikido="${key}" content=")[^"]*(")`),
    `$1${escape(template.replace('{hostsWord}', word).replace('{hostList}', hostList))}$2`);
  const rows = values.hosts.map(id => { const host = texts.hosts[id][lang];
    return `              <tr><th scope="row">${escape(host.label)}</th><td><code>${id}</code></td><td>${escape(host.appears)}</td></tr>`; });
  const steps = [
    span('version', () => values.version), span('commands', () => values.commands), span('agents', () => values.agents),
    span('skills', () => values.skills), span('hosts', () => values.hosts.length), span('node', () => values.node),
    span('hosts-word', (current) => /^[A-ZÀ-Ý]/.test(current) ? word[0].toUpperCase() + word.slice(1) : word),
    meta('description', texts.descriptions[lang].description), meta('og-description', texts.descriptions[lang].og),
    (text) => text.replace(/(<tbody data-aikido="hosts-table">)[\s\S]*?(\n\s*<\/tbody>)/, `$1\n${rows.join('\n')}$2`),
    (text) => text.replace(/(@aikido-method\/cli@|aikido-dist-v|lcalmejane\/aikido\/blob\/|lcalmejane\/aikido\/releases\/tag\/)\d+\.\d+\.\d+/g, `$1${values.version}`),
  ];
  return steps.reduce((text, step) => step(text), html);
}

export function run(command, pkg) {
  const values = pkg ? packageValues(pkg) : undefined;
  const texts = data();
  const report = { schemaVersion: 1, status: 'ok', version: values?.version ?? null, pages: {} };
  for (const [lang, page] of Object.entries(PAGES)) {
    const path = join(site, page);
    const html = readFileSync(path, 'utf8');
    // Without a package, the page is rendered against itself: markers, data and host texts must all be present.
    const current = values ?? { version: '0.0.0', commands: 0, agents: 0, skills: 0, node: '0',
      hosts: [...html.matchAll(/<td><code>([a-z0-9-]+)<\/code><\/td>/g)].map(match => match[1]) };
    const next = render(html, lang, current, texts);
    if (!values) { report.pages[page] = 'markers ok'; continue; }
    if (next === html) report.pages[page] = 'up to date';
    else if (command === 'update') { writeFileSync(path, next); report.pages[page] = 'updated'; }
    else { report.pages[page] = 'outdated'; report.status = 'failed'; }
  }
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [command, ...args] = process.argv.slice(2);
    const index = args.indexOf('--package');
    const pkg = index >= 0 ? resolve(args[index + 1]) : undefined;
    if (!['check', 'update'].includes(command) || (command === 'update' && !pkg) || (pkg && !existsSync(join(pkg, 'catalog.json')))) {
      throw new Error('Usage: build-install.mjs check [--package DIR] | update --package DIR (a built AI-KIDO package)');
    }
    const report = run(command, pkg);
    process.stdout.write(`${JSON.stringify(report)}\n`);
    if (report.status !== 'ok') process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Install page generation failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}
