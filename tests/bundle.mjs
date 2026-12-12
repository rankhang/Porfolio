import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const {outputs} = JSON.parse(readFileSync('dist/portfolio/stats.json', 'utf8'));

function staticInputs(entry) {
  const root = Object.keys(outputs).find(file => outputs[file].entryPoint === entry);
  assert.ok(root, 'Missing separate entry point for ' + entry);
  const visited = new Set();
  const sources = new Set();
  function visit(file) {
    if (visited.has(file)) return;
    visited.add(file);
    const chunk = outputs[file];
    for (const source of Object.keys(chunk.inputs)) sources.add(source);
    for (const dependency of chunk.imports) {
      if (!dependency.external && dependency.kind !== 'dynamic-import') visit(dependency.path);
    }
  }
  visit(root);
  return [...sources];
}

const game = 'src/app/crypto-trading-game/';
const initial = staticInputs('src/main.ts');
const login = staticInputs(game + 'crypto-trading-game.component.ts');
const trading = staticInputs(game + 'home-game/home-game.component.ts');
const chart = source => source.includes('/chart.js/') || source.includes('/ng2-charts/');

assert.ok(!initial.some(source => source.startsWith(game) || chart(source)), 'Game leaked into portfolio');
assert.ok(!login.some(source => source.startsWith(game + 'home-game/') || chart(source)), 'Trading leaked into login');
assert.ok(trading.some(chart), 'Expected the trading screen to load charts');
console.log('Verified separate portfolio, login and trading bundles.');
