// Fast checks that need only Node: node --test tests/data.test.mjs
import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const store = new Map();
globalThis.localStorage = {getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)), removeItem: key => store.delete(key)};
globalThis.window = globalThis.window || Object.assign(new EventTarget(), {location: {hostname: 'localhost'}});
globalThis.location = globalThis.location || window.location;
const {importBundle} = await import('../project-files.js');
const {RESEARCH_LIMIT, saveResearch, savedResearch} = await import('../research-store.js?v=home3');
const {ANSWER, HARNESS, crew, papers, pods} = await import('../demo-data.js');
const {CREWS, EXPERT_ROUNDS, METHODS, SOLO_ROUNDS, WORKED, demoReply, demoSummary, draftNotes} = await import('../panel-crews.js');
const {LOOKS} = await import('../crew-looks.js');
beforeEach(() => store.clear());

test('a full reef keeps all of its own work when a project is merged in', () => {
  const mine = Array.from({length: RESEARCH_LIMIT}, (_, i) => ({id: `mine-${i}`, updated: i + 1}));
  localStorage.setItem('deepsea-research-v1', JSON.stringify(mine));
  const result = importBundle({format: 'octopi-project', research: Array.from({length: 10}, (_, i) => ({id: `theirs-${i}`, updated: 9000 + i}))});
  const kept = new Set(savedResearch().map(record => record.id));
  assert.ok(mine.every(record => kept.has(record.id)));
  assert.equal(kept.size, RESEARCH_LIMIT);
  assert.equal(result.skipped, 10);
});

test('merging fills free room and takes the newer copy of a shared record', () => {
  localStorage.setItem('deepsea-research-v1', JSON.stringify([{id: 'a', updated: 1, title: 'old'}, {id: 'b', updated: 9, title: 'mine'}]));
  const result = importBundle({format: 'octopi-project', research: [{id: 'a', updated: 5, title: 'new'}, {id: 'b', updated: 2, title: 'theirs'}, {id: 'c', updated: 3}]});
  assert.deepEqual(Object.fromEntries(savedResearch().map(record => [record.id, record.title])), {a: 'new', b: 'mine', c: undefined});
  assert.equal(result.skipped, 0);
});

test('demo runs make room before live research does', () => {
  for (let i = 0; i < RESEARCH_LIMIT - 1; i += 1) saveResearch({id: `live-${i}`, question: 'q', kind: 'Live research'});
  saveResearch({id: 'demo', question: 'q', kind: 'Demo research'});
  saveResearch({id: 'one-more', question: 'q', kind: 'Live research'});
  const ids = savedResearch().map(record => record.id);
  assert.ok(!ids.includes('demo'));
  assert.ok(ids.includes('live-0'));
  assert.equal(ids.length, RESEARCH_LIMIT);
});

test('every citation in the demo is a real entry, and every paper is discussed', () => {
  const said = [...pods.flatMap(pod => pod.lines), ...crew.opening, ...crew.closing];
  const cited = new Set(said.flatMap(line => line[2]));
  for (const id of cited) assert.ok(papers[id], `no paper ${id}`);
  assert.deepEqual(Object.keys(papers).filter(id => !cited.has(id)), []);
  for (const [id, paper] of Object.entries(papers)) {
    assert.match(id, /^\d{4}\.\d{5}$/);
    assert.match(paper.date, /^20\d\d-\d\d-\d\d$/);
    // An arXiv id starts with the year and month it was submitted; dates may run a little later, never earlier.
    assert.ok(`20${id.slice(0, 2)}-${id.slice(2, 4)}` <= paper.date.slice(0, 7), `${id} is dated ${paper.date}`);
    assert.ok(paper.title && paper.short && paper.by && paper.says && paper.likes >= 0);
    assert.ok(paper.cites === undefined || (Number.isInteger(paper.cites) && paper.cites >= 0));
  }
  for (const pod of pods) for (const id of pod.finding.papers) assert.ok(pod.lines.some(line => line[2].includes(id)), `${pod.id} never discussed ${id}`);
  for (const line of said) assert.ok(line[0] < 4 && line[1]);
  assert.ok(ANSWER && HARNESS.papers.length);
});

test('the worked example cites only sources it lists', () => {
  const numbers = [...WORKED.report.split('\n\nSources\n')[0].matchAll(/\[(\d+)\]/g)].map(match => Number(match[1]));
  assert.ok(numbers.length && Math.max(...numbers) <= WORKED.sources.length);
  assert.equal(new Set(numbers).size, WORKED.sources.length);
});

test('every panel size and editing method has something to say in every round', () => {
  const notes = draftNotes('We are the first college to do this. It costs $5 in order to start.\n\nClick here.');
  const play = (mode, members, rounds) => {
    const turns = members.map(() => 0);
    for (const round of rounds) for (const i of round.who.filter(who => who < members.length)) { const reply = demoReply(members[i], turns[i], mode, notes); turns[i] += 1; assert.ok(reply?.length > 10, `${mode} ${members[i].name} is silent`); }
    assert.ok(demoSummary(mode, members, notes).length > 80);
  };
  for (const size of [2, 4]) play('experts', CREWS.experts.slice(0, size), EXPERT_ROUNDS);
  play('experts', CREWS.experts.slice(1, 2), SOLO_ROUNDS);
  for (const method of Object.values(METHODS)) play('documents', CREWS.documents, method.rounds);
  for (const text of ['', 'word', 'No end', '???']) for (const [first, second] of Object.values(draftNotes(text))) assert.ok(first && second);
});

test('no octopus holds more than two items, no item twice, and some arms are free', () => {
  const items = [...read('clay-props.js').split('export const PROPS')[1].split('};')[0].matchAll(/^ {2}(\w+): \[/gm)].map(match => match[1]);
  assert.ok(items.length > 10);
  const outfits = [...Object.values(LOOKS), ...pods.flatMap(pod => pod.crew)].map(member => member.props || []);
  for (const props of outfits) { assert.ok(props.length <= 2); assert.equal(new Set(props).size, props.length); for (const name of props) assert.ok(items.includes(name), `no item called ${name}`); }
  assert.ok(outfits.some(props => !props.length));
});

test('every file a page or module asks for exists, in one version', () => {
  const versions = new Map();
  for (const file of readdirSync(root).filter(name => /\.(js|html)$/.test(name))) {
    for (const [, name, query] of read(file).matchAll(/(?:src|href|from|import)\s*[=(]?\s*["']\.?\/?([\w./-]+\.(?:js|css|html|webp|png|svg))(\?v=[\w.-]+)?["')]/g)) {
      if (/^three\//.test(name)) continue; // resolved by the import map
      assert.ok(existsSync(new URL(name, root)), `${file} asks for ${name}`);
      if (name.endsWith('.js')) versions.set(name, new Set([...(versions.get(name) || []), query || '']));
    }
  }
  // Two versions of one module would load it twice, with two copies of its state.
  assert.deepEqual([...versions].filter(([, seen]) => seen.size > 1).map(([name, seen]) => [name, ...seen]), []);
});

test('the Garden preload lists exactly what the Garden loads', () => {
  const loads = new Set();
  const walk = ref => {
    if (loads.has(ref)) return;
    loads.add(ref);
    if (/^[\w-]+\.js/.test(ref)) for (const [, next] of read(ref.split('?')[0]).matchAll(/(?:from\s*|import\s*)['"]\.\/([^'"]+)['"]/g)) walk(next);
  };
  for (const [, ref] of read('garden.html').matchAll(/(?:href|src)="([\w-]+\.(?:css|js)(?:\?[^"]*)?)"/g)) walk(ref);
  const listed = [...read('garden-preload.js').matchAll(/^ {2}"([^"]+)"/gm)].map(match => match[1]);
  assert.deepEqual(listed.filter(ref => !/^vendor|garden\.html/.test(ref)).sort(), [...loads].filter(ref => !/^vendor|preload/.test(ref)).sort());
  for (const ref of listed) assert.ok(existsSync(new URL(ref.split('?')[0], root)), ref);
});
