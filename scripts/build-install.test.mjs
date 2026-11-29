import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PAGES, render, run } from './build-install.mjs';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const page = (lang) => readFileSync(join(site, PAGES[lang]), 'utf8');
const published = { version: '1.5.5', commands: 44, agents: 16, skills: 11, node: '24',
  hosts: ['claude-code', 'claude-cowork', 'copilot-vscode', 'copilot-github', 'codex', 'kiro-cli', 'zoo-code', 'roo-code-legacy', 'antigravity'] };

test('rendering the published 1.5.5 values leaves the pages unchanged (only marked values are generated)', () => {
  for (const lang of ['en', 'fr']) {
    const html = page(lang);
    const rendered = render(html, lang, published);
    // The description lists follow the catalog order (VS Code before GitHub Copilot); everything else is identical.
    const strip = (text) => text.replace(/data-aikido="(description|og-description)" content="[^"]*"/g, '');
    assert.equal(strip(rendered), strip(html), lang);
  }
});

test('a new release rewrites version, counts, words, table and descriptions, and refuses a host without text', () => {
  const next = { ...published, version: '1.6.0', skills: 12, hosts: [...published.hosts, 'copilot-cowork'] };
  const en = render(page('en'), 'en', next);
  assert.ok(!en.includes('1.5.5'));
  assert.match(en, /npx @aikido-method\/cli@1\.6\.0 detect/);
  assert.match(en, /<span data-aikido="hosts-word">Ten<\/span> distributions/);
  assert.match(en, /<span data-aikido="skills">12<\/span>/);
  assert.match(en, /<code>copilot-cowork<\/code><\/td><td>Skills uploaded one by one/);
  assert.match(en, /ten distributions for Claude Code, .*Antigravity and Microsoft Copilot Cowork, plus/);
  const fr = render(page('fr'), 'fr', next);
  assert.match(fr, /<span data-aikido="hosts-word">Dix<\/span> distributions/);
  assert.match(fr, /dix distributions pour Claude Code, .* et Microsoft Copilot Cowork, avec/);
  assert.throws(() => render(page('en'), 'en', { ...next, hosts: [...next.hosts, 'new-host'] }), /no en text for new-host/);
});

test('check without a package validates markers and host texts of both pages', () => {
  assert.deepEqual(run('check').pages, { 'install.html': 'markers ok', 'fr/install.html': 'markers ok' });
});
